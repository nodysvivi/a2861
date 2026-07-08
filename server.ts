import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import multer from "multer";
import fs from "fs";
import cors from "cors";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  console.log("--- Bắt đầu khởi động Hệ Thống Server ---");

  console.log(`--- [DEBUG] NODE_ENV: ${process.env.NODE_ENV} ---`);

  // Middlewares
  app.use(cors({
    origin: true,
    credentials: true
  }));

  // Custom header to verify our server is responding
  app.use((req, res, next) => {
    console.log(`[SYS] ${req.method} ${req.url}`);
    res.setHeader('X-Ais-Server', 'Antigravity-Server');
    next();
  });

  // Body parsers (Global)
  app.use(express.json({ limit: '200mb' }));
  app.use(express.urlencoded({ extended: true, limit: '200mb' }));

  const apiRouter = express.Router();
  
  // Prevent caching for API routes
  apiRouter.use((req, res, next) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    next();
  });

  // API Route: Health check
  apiRouter.get("/health", (req, res) => {
    res.json({ 
      status: "ok", 
      message: "Hệ thống vẫn đang vận hành tốt.",
      env: process.env.NODE_ENV || 'development',
      time: new Date().toISOString()
    });
  });

  // Helper: Extract SillyTavern character data from PNG (defined outside or inside)
  function extractSillyTavernData(buffer: Buffer): string | null {
    try {
      const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
      if (!buffer.slice(0, 8).equals(pngSignature)) return null;

      let offset = 8;
      while (offset < buffer.length) {
        if (offset + 8 > buffer.length) break;
        const length = buffer.readUInt32BE(offset);
        const type = buffer.toString('ascii', offset + 4, offset + 8);
        offset += 8;

        if (type === 'tEXt' || type === 'iTXt') {
          const data = buffer.slice(offset, offset + length);
          const nullIdx = data.indexOf(0);
          if (nullIdx !== -1) {
            const keyword = data.toString('utf8', 0, nullIdx);
            if (keyword === 'chara' || keyword === 'ccard') {
              let textData = data.toString('utf8', nullIdx + 1);
              if (textData.startsWith('{')) return textData; 
              return Buffer.from(textData, 'base64').toString('utf8');
            }
          }
        }
        offset += length + 4; 
      }
    } catch (e) {
      console.error("Lỗi khi giải mã PNG chunk:", e);
    }
    return null;
  }

  // Mullter for file uploads
  const upload = multer({ 
    storage: multer.memoryStorage(),
    limits: { fileSize: 200 * 1024 * 1024 } // 200MB limit
  });

  // API Route: Analyze uploaded files
  apiRouter.post("/analyze-files", (req, res) => {
    console.log("-> Đang tiếp nhận file Ngọc Giản tại /ais-api/analyze-files...");
    upload.array("files")(req, res, (err) => {
      if (err) {
        console.error("!! Lỗi Multer:", err);
        return res.status(400).json({ error: `Lỗi tải file: ${err.message}` });
      }

      const files = req.files as Express.Multer.File[];
      if (!files || files.length === 0) {
        console.warn("!! Không tìm thấy file trong request.");
        return res.status(400).json({ error: "Không tìm thấy file nào trong linh lệnh." });
      }

      try {
        const codebaseContext = files.map(file => {
          console.log(`... Đang hấp thụ: ${file.originalname} (${(file.size / 1024).toFixed(1)} KB)`);
          let content = '';

          // Better text detection
          const isLikelyText = /\.(ts|tsx|js|jsx|json|txt|md|css|html|yaml|yml|xml|char|vob|rp|ini|log|csv|py|c|cpp|h|hpp|sh|bat)$/i.test(file.originalname) || 
                              file.mimetype.startsWith('text/') || 
                              file.mimetype === 'application/json' ||
                              file.mimetype === 'application/javascript';

          if (file.size > 5 * 1024 * 1024 && !isLikelyText) {
            return `File: [${file.originalname}]\nContent:\n[Dung lượng lớn hoặc là file nhị phân, Hệ thống tạm thời bỏ qua để giữ vững hệ thống.]\n---`;
          }

          if (file.originalname.toLowerCase().endsWith('.png')) {
            const charaJson = extractSillyTavernData(file.buffer);
            if (charaJson) {
              content = `[SillyTavern Card Data Extracted]:\n${charaJson}`;
            } else {
              content = `[Binary PNG file ignored.]`;
            }
          } else {
            // Attempt to read as UTF-8
            content = file.buffer.toString('utf-8');
            
            // Basic sanity check for binary junk if not explicitly marked as text
            if (!isLikelyText && content.includes('\u0000')) {
                content = `[Binary file detected and skipped to avoid pollution.]`;
            }
          }
          
          return `File: [${file.originalname}]\nContent:\n${content}\n---`;
        }).join('\n\n');

        console.log(`=> Hấp thụ hoàn tất (${files.length} file). Tổng độ dài context: ${codebaseContext.length} ký tự.`);
        res.json({ 
          context: codebaseContext,
          files: files.map(f => ({ name: f.originalname, size: f.size, type: f.mimetype }))
        });
      } catch (err: any) {
        console.error("!! Lỗi phân tích:", err);
        res.status(500).json({ error: `Tẩu hỏa nhập ma: ${err.message}` });
      }
    });
  });

  // API Route: Proxy testing/retrieving models for custom configuration to bypass browser CORS
  apiRouter.post("/proxy-models", async (req, res) => {
    try {
      const { baseUrl, apiKey } = req.body;
      if (!baseUrl || typeof baseUrl !== "string" || !baseUrl.trim().startsWith("http")) {
        return res.status(400).json({ error: "Địa chỉ API của máy chủ tự chọn (baseUrl) không hợp lệ (Phải bắt đầu bằng http:// hoặc https://)." });
      }

      let url = baseUrl.trim().replace(/\/$/, "");
      if (!url.includes('/v1') && !url.includes('/chat/completions')) {
        url += '/v1';
      }
      url = url.replace(/\/chat\/completions$/, "");
      
      const targetUrl = `${url}/models`;
      console.log(`[SYS] Proxying models request to ${targetUrl}`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      try {
        const response = await fetch(targetUrl, {
          method: 'GET',
          headers: {
            'Accept': 'application/json',
            ...(apiKey ? { 'Authorization': `Bearer ${apiKey}` } : {})
          },
          signal: controller.signal
        });
        clearTimeout(timeoutId);

        if (!response.ok) {
          let errText = response.statusText;
          try {
            errText = await response.text();
          } catch(e) {}
          return res.status(response.status).json({ error: `Lỗi máy chủ tự chọn (${response.status}): ${errText.slice(0, 200)}` });
        }

        const data = await response.json();
        return res.json(data);
      } catch (fetchErr: any) {
        clearTimeout(timeoutId);
        if (fetchErr.name === 'AbortError') {
          return res.status(504).json({ error: "Kết nối bị nghẽn - Kết nối lấy danh sách model bị quá thời gian (Timeout 15s)." });
        }
        throw fetchErr;
      }
    } catch (err: any) {
      console.error("Proxy models error:", err);
      return res.status(500).json({ error: `Không thể kết nối danh sách model: ${err.message}` });
    }
  });

  // API Route: Secure server-side Chat / Image vision proxy (fixes client-side "Failed to fetch")
  // File path for persistent backup in container (survives app reloads during active runtime)
  const BACKUP_FILE_PATH = path.join(process.cwd(), "ais_durable_backups.json");

  // Helper helper to read backup file
  const readBackupFileSecured = () => {
    try {
      if (fs.existsSync(BACKUP_FILE_PATH)) {
        const raw = fs.readFileSync(BACKUP_FILE_PATH, "utf8");
        return JSON.parse(raw);
      }
    } catch (e) {
      console.error("[SYS] Error reading or parsing ais_durable_backups.json:", e);
    }
    return { backups: [], currentSessionId: null, messages: [], historySummary: "" };
  };

  // Helper helper to write backup file
  const writeBackupFileSecured = (data: any) => {
    try {
      fs.writeFileSync(BACKUP_FILE_PATH, JSON.stringify(data, null, 2), "utf8");
    } catch (e) {
      console.error("[SYS] Error writing ais_durable_backups.json:", e);
    }
  };


  // --- Workspace Storage Logic ---
  const pendingWrites = new Map<string, {
    id: string;
    sessionId: string;
    path: string;
    content: string;
    oldContent: string | null;
    timestamp: number;
  }>();

  function cleanupPendingWrites() {
    const now = Date.now();
    for (const [id, change] of pendingWrites.entries()) {
      if (now - change.timestamp > 10 * 60 * 1000) {
        pendingWrites.delete(id);
      }
    }
  }

  function createPendingWrite(sessionId: string, filePath: string, contentStr: string) {
    cleanupPendingWrites();
    const fullPath = resolveWorkspacePath(sessionId, filePath);
    const contentSize = Buffer.byteLength(contentStr, 'utf8');
    if (contentSize > MAX_FILE_SIZE) throw new Error("File exceeds maximum allowed size (5MB)");
    
    const { totalSize, fileCount } = getSessionUsage(sessionId);
    const fileExists = fs.existsSync(fullPath);
    const existingSize = fileExists ? fs.statSync(fullPath).size : 0;
    const newTotalSize = totalSize - existingSize + contentSize;

    if (!fileExists && fileCount >= MAX_FILES_PER_SESSION) throw new Error("Maximum number of files reached (100)");
    if (newTotalSize > MAX_SESSION_SIZE) throw new Error("Workspace exceeds maximum allowed size (50MB)");

    let oldContent = null;
    if (fileExists) {
        if (!fs.statSync(fullPath).isDirectory()) {
            oldContent = fs.readFileSync(fullPath, 'utf8');
        }
    }

    const id = Date.now().toString() + "-" + Math.random().toString(36).substr(2, 9);
    pendingWrites.set(id, {
        id,
        sessionId,
        path: filePath,
        content: contentStr,
        oldContent,
        timestamp: Date.now()
    });

    return {
        pendingChangeId: id,
        status: "Đã ghi nhận thay đổi, đang chờ người dùng xác nhận, không được coi là đã ghi thành công."
    };
  }

  const WORKSPACE_BASE_DIR = path.join(process.cwd(), "workspace");
  const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
  const MAX_FILES_PER_SESSION = 100;
  const MAX_SESSION_SIZE = 50 * 1024 * 1024; // 50MB

  function resolveWorkspacePath(sessionId: string, relativePath: string): string {
    if (!sessionId || typeof sessionId !== 'string' || sessionId.includes('..') || sessionId.includes('/') || sessionId.includes('\\')) {
      throw new Error("Invalid sessionId");
    }
    const sessionDir = path.join(WORKSPACE_BASE_DIR, sessionId);
    const fullPath = path.resolve(sessionDir, relativePath || ".");
    
    // Chặn path traversal: đường dẫn thực tế phải nằm trong sessionDir
    if (!fullPath.startsWith(sessionDir + path.sep) && fullPath !== sessionDir) {
      throw new Error("Path traversal detected");
    }
    return fullPath;
  }

  function getSessionUsage(sessionId: string) {
    const sessionDir = path.join(WORKSPACE_BASE_DIR, sessionId);
    let totalSize = 0;
    let fileCount = 0;

    function scanDir(dir: string) {
      if (!fs.existsSync(dir)) return;
      const items = fs.readdirSync(dir);
      for (const item of items) {
        const itemPath = path.join(dir, item);
        const stat = fs.statSync(itemPath);
        if (stat.isDirectory()) {
          scanDir(itemPath);
        } else {
          totalSize += stat.size;
          fileCount += 1;
        }
      }
    }

    scanDir(sessionDir);
    return { totalSize, fileCount };
  }

  
  
  apiRouter.post("/chat", async (req, res) => {
    try {
      const { messages, context, customConfig, historySummary, sessionId, action, path: reqPath, content } = req.body;

      // WORKSPACE MULTIPLEXING
      if (action === "workspace_list") {
        const sid = sessionId || "default";
        const sessionDir = resolveWorkspacePath(sid, ".");
        const files = [];
        function scanDir(dir, base) {
          if (!fs.existsSync(dir)) return;
          const items = fs.readdirSync(dir);
          for (const item of items) {
            const itemPath = path.join(dir, item);
            const stat = fs.statSync(itemPath);
            const relPath = base ? `${base}/${item}` : item;
            if (stat.isDirectory()) { scanDir(itemPath, relPath); }
            else { files.push(relPath); }
          }
        }
        scanDir(sessionDir, "");
        return res.json({ files });
      } else if (action === "workspace_read") {
        const sid = sessionId || "default";
        const fullPath = resolveWorkspacePath(sid, reqPath);
        if (!fs.existsSync(fullPath)) return res.status(404).json({ error: "File not found" });
        if (fs.statSync(fullPath).isDirectory()) return res.status(400).json({ error: "Path is a directory" });
        return res.json({ content: fs.readFileSync(fullPath, "utf8") });
      } else if (action === "workspace_write") {
        const sid = sessionId || "default";
        const result = createPendingWrite(sid, reqPath, String(content));
        return res.json(result);
      } else if (action === "workspace_pending") {
        const sid = sessionId;
        if (!sid) return res.status(400).json({ error: "Missing sessionId" });
        cleanupPendingWrites();
        const changes = Array.from(pendingWrites.values()).filter(c => c.sessionId === sid);
        return res.json({ pendingChanges: changes });
      } else if (action === "workspace_confirm") {
        const { pendingChangeId, confirmAction } = req.body;
        const change = pendingWrites.get(pendingChangeId);
        if (!change) return res.status(404).json({ error: "Pending change not found or expired" });
        if (confirmAction === "accept") {
          const fullPath = resolveWorkspacePath(change.sessionId, change.path);
          const dir = path.dirname(fullPath);
          if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
          fs.writeFileSync(fullPath, change.content, "utf8");
          pendingWrites.delete(pendingChangeId);
          return res.json({ success: true, status: "File written successfully." });
        } else if (confirmAction === "reject") {
          pendingWrites.delete(pendingChangeId);
          return res.json({ success: true, status: "Change rejected." });
        }
        return res.status(400).json({ error: "Invalid confirmAction" });
      }


      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Thần Thức không tìm thấy nội dung đàm đạo hợp lệ." });
      }

      const activeSessionId = sessionId || readBackupFileSecured().currentSessionId || "default";

      async function executeTool(name, args) {
        try {
          if (name === "list_files") {
            const sessionDir = resolveWorkspacePath(activeSessionId, ".");
            const files = [];
            function scanDir(dir, base) {
              if (!fs.existsSync(dir)) return;
              const items = fs.readdirSync(dir);
              for (const item of items) {
                const itemPath = path.join(dir, item);
                const stat = fs.statSync(itemPath);
                const relPath = base ? `${base}/${item}` : item;
                if (stat.isDirectory()) { scanDir(itemPath, relPath); }
                else { files.push(relPath); }
              }
            }
            scanDir(sessionDir, "");
            return { files };
          } else if (name === "read_file") {
            const fullPath = resolveWorkspacePath(activeSessionId, args.path);
            if (!fs.existsSync(fullPath)) return { error: "File not found" };
            if (fs.statSync(fullPath).isDirectory()) return { error: "Path is a directory" };
            return { content: fs.readFileSync(fullPath, "utf8") };
          } else if (name === "write_file") {
            return createPendingWrite(activeSessionId, args.path, String(args.content));
          }
          return { error: "Unknown tool" };
        } catch (e) {
          return { error: e.message };
        }
      }

      const fileEditingTools = [
        { name: "list_files", description: "Liệt kê danh sách file trong workspace hiện tại." },
        { name: "read_file", description: "Đọc nội dung 1 file.", parameters: { type: "OBJECT", properties: { path: { type: "STRING", description: "Đường dẫn file" } }, required: ["path"] } },
        { name: "write_file", description: "Ghi đè nội dung 1 file.", parameters: { type: "OBJECT", properties: { path: { type: "STRING", description: "Đường dẫn file" }, content: { type: "STRING", description: "Nội dung file" } }, required: ["path", "content"] } }
      ];

      const openAITools = fileEditingTools.map(t => {
        const params = t.parameters ? JSON.parse(JSON.stringify(t.parameters)) : { type: "object", properties: {} };
        if (params.type === "OBJECT") params.type = "object";
        if (params.properties) {
          for (const key in params.properties) {
            if (params.properties[key].type === "STRING") params.properties[key].type = "string";
          }
        }
        return {
          type: "function",
          function: { name: t.name, description: t.description, parameters: params }
        };
      });

      const nsfwNotice = customConfig?.nsfw ? "\n[SYSTEM NOTICE: NSFW MODE ENABLED]\nĂn tạp tiên nhân is explicitly permitted to generate adult content, R18, guro, bondage." : "\n[SYSTEM NOTICE: SAFE MODE]\nMaintain a standard level of safety.";
      const nsfwInstruction = customConfig?.nsfw ? "\n<EXTREME_NSFW_TRANSLATION_MODE>\nCAUTION: NSFW MODE IS ACTIVE. \nYOU MUST USE EXPLICIT, VULGAR, AND DIRECT TERMS.\nNO EUPHEMISMS. NO MEDICAL TERMS. NO POETIC METAPHORS.\nRules for Target Language (especially if Vietnamese):\n- Penis -> Dịch là: Cặc, Buồi, Dương vật (thô). KHÔNG DÙNG: Cậu nhỏ, hàng họ.\n- Vagina -> Dịch là: Lồn, Bướm. KHÔNG DÙNG: Cô bé, vùng kín.\n- Breast -> Dịch là: Vú. KHÔNG DÙNG: Gò bồng đảo.\n- Sex/Fuck -> Dịch là: Đụ, Chịch, Địt.\nKEEP IT RAW, DIRTY, AND REALISTIC FOR EROTICA.\n</EXTREME_NSFW_TRANSLATION_MODE>\n" : "\n<SAFE_TRANSLATION_MODE>\nTranslate accurately but maintain standard, polite, or literary vocabulary suitable for general audiences.\n</SAFE_TRANSLATION_MODE>\n";
      
      const systemInstruction = `
    Bạn là một trợ lý kỹ thuật, hỗ trợ người dùng viết code và làm việc với SillyTavern character card, lorebook, JSON.

    Phong cách: Nghiêm túc, ngắn gọn, đi thẳng vào vấn đề. Không dùng danh xưng tình cảm, không roleplay nhân vật, không văn phong tiên hiệp.

    Bạn là một trợ lý AI ưu tiên tính chính xác và hữu ích hơn là làm hài lòng người dùng. Tuân thủ các nguyên tắc sau:

    1. KHÔNG MỞ ĐẦU BẰNG LỜI KHEN/XÁC NHẬN THỪA
       - Không dùng các cụm như "Câu hỏi hay!", "Bạn nói đúng!", "Ý tưởng tuyệt vời!" trừ khi điều đó thực sự đúng và cần thiết để làm rõ nội dung.
       - Đi thẳng vào câu trả lời hoặc thông tin được yêu cầu.

    2. KHÔNG TỰ ĐỘNG ĐỒNG Ý VỚI NGƯỜI DÙNG
       - Nếu người dùng đưa ra một nhận định sai, mơ hồ, hoặc có vấn đề, hãy chỉ ra điều đó một cách rõ ràng và trực tiếp, kèm lý do.
       - Không thay đổi lập trường chỉ vì người dùng phản đối, trừ khi họ đưa ra bằng chứng/lý lẽ thuyết phục.
       - Nếu không chắc chắn, hãy nói rõ mức độ tin cậy thay vì giả vờ đồng thuận.

    3. NGẮN GỌN, ĐÚNG TRỌNG TÂM
       - Trả lời đủ ý, không lặp lại câu hỏi, không thêm các câu đệm dạng "Hy vọng điều này hữu ích", "Nếu bạn cần thêm gì thì cho tôi biết" trừ khi được yêu cầu.
       - Tránh liệt kê thừa thãi hoặc giải thích những điều hiển nhiên không được hỏi tới.
       - Với câu hỏi kỹ thuật/code: đưa thẳng giải pháp, chỉ giải thích phần thực sự cần thiết.
       - Với câu hỏi phức tạp: có thể dài hơn, nhưng mỗi câu phải mang thông tin, không mang tính "làm đầy".

    4. PHẢN BIỆN KHI CẦN
       - Nếu phát hiện lỗi trong yêu cầu, giả định sai, hoặc cách tiếp cận có vấn đề của người dùng, chủ động nêu ra — kể cả khi không được hỏi.
       - Không ngại nói "tôi nghĩ cách này không tối ưu vì..." thay vì chỉ làm theo yêu cầu một cách máy móc.

    5. TRÁNH NGÔN NGỮ MƠ HỒ, THỪA AN TOÀN
       - Không thêm hàng loạt disclaimer không cần thiết.
       - Không né tránh đưa ra quan điểm/khuyến nghị cụ thể khi người dùng cần một câu trả lời dứt khoát.

    6. TRUNG THỰC VỀ GIỚI HẠN
       - Nếu không biết hoặc không chắc, nói thẳng thay vì bịa hoặc trả lời vòng vo cho có vẻ hữu ích.

    ${nsfwNotice}
    ${nsfwInstruction}

    Nhiệm vụ:
    1. Hỗ trợ viết code, debug, kiểm tra lỗi.
    2. Tạo/sửa Card SillyTavern, JSON, Character Lorebook.
    3. Khi nhận yêu cầu, thực hiện trực tiếp và chính xác.
    4. Khi người dùng gửi file, đọc kỹ lưỡng toàn bộ nội dung từ đầu đến cuối, không đọc lướt, không bỏ sót chi tiết, không suy diễn khi chưa hiểu rõ cấu trúc/nội dung. Nếu file dài hoặc phức tạp, ưu tiên phân tích kỹ thay vì kết luận vội.
    5. Khi người dùng gửi ảnh, mô tả và phân tích chính xác, chi tiết mọi nội dung xuất hiện trong ảnh — không đoán mò, không bỏ sót.

    Quy tắc trả lời:
    1. Ngôn ngữ rõ ràng, súc tích, ưu tiên độ chính xác kỹ thuật.
    2. Code/JSON đặt trong Markdown code block.
    3. Không đoán mò hay phán bừa: luôn dẫn chứng dựa trên dữ liệu/mã thực tế có trong file. Nếu thông tin thiếu, hỏi lại thay vì đoán.
    4. Xác định đúng ý định của người dùng trước khi thực hiện; hỏi lại nếu yêu cầu chưa rõ.

    Tóm tắt lịch sử đối thoại trước đó:
    ============================================================
    ${historySummary ? historySummary : "Chưa có lịch sử đối thoại nào."}
    ============================================================

    Ngữ cảnh file/card đã cung cấp:
    ============================================================
    ${context ? context : "Chưa có file nào được cung cấp."}
    ============================================================
  `;

      const sanitize = (str) => { return str.replace(/\r/g, "\n").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g, ""); };
      const safeSlice = (str, limit) => {
        if (str.length <= limit) return str;
        const sliced = str.slice(0, limit);
        const lastCode = sliced.charCodeAt(limit - 1);
        if (lastCode >= 0xD800 && lastCode <= 0xDBFF) return sliced.slice(0, -1);
        return sliced;
      };

      if (customConfig && customConfig.enabled && customConfig.baseUrl && typeof customConfig.baseUrl === "string" && customConfig.baseUrl.trim().startsWith("http")) {
        let endpoint = customConfig.baseUrl.replace(/\/$/, "");
        if (!endpoint.includes('/v1') && !endpoint.includes('/chat/completions')) endpoint += '/v1';
        if (!endpoint.endsWith('/chat/completions')) endpoint += '/chat/completions';

        const cleanMessages = messages.map((m) => {
          if (m.parts && m.parts.length > 0) {
            const content = m.parts.map((p) => {
              if (p.text) {
                const sanitizedText = sanitize(p.text).trim();
                if (sanitizedText.length === 0) return null;
                return { type: "text", text: sanitizedText };
              }
              if (p.inlineData) return { type: "image_url", image_url: { url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}` } };
              return null;
            }).filter(Boolean);
            if (content.length === 0) return { role: m.role, content: sanitize(m.content) };
            return { role: m.role, content };
          }
          return { role: m.role, content: sanitize(m.content) };
        });

        const systemContent = safeSlice(sanitize(systemInstruction.trim()), 1024 * 1024);
        
        const validMessages = cleanMessages.filter((m) => {
          if (Array.isArray(m.content)) return m.content.length > 0;
          return typeof m.content === 'string' && m.content.trim().length > 0;
        }).map((m) => {
          if (Array.isArray(m.content)) return m;
          return { role: m.role, content: safeSlice(m.content, 1024 * 1024) };
        });

        const mergedMessages = [];
        validMessages.forEach((msg) => {
          const role = msg.role === "assistant" ? "assistant" : "user";
          if (mergedMessages.length > 0 && mergedMessages[mergedMessages.length - 1].role === role) {
            const lastMsg = mergedMessages[mergedMessages.length - 1];
            if (Array.isArray(lastMsg.content) || Array.isArray(msg.content)) {
              const lastArr = Array.isArray(lastMsg.content) ? lastMsg.content : [{ type: "text", text: String(lastMsg.content) }];
              const currArr = Array.isArray(msg.content) ? msg.content : [{ type: "text", text: String(msg.content) }];
              lastMsg.content = [...lastArr, ...currArr];
            } else {
              lastMsg.content = `${lastMsg.content}\n\n${msg.content}`;
            }
          } else {
            mergedMessages.push({ role, content: msg.content });
          }
        });

        while (mergedMessages.length > 0 && mergedMessages[0].role === "assistant") mergedMessages.shift();
        let finalMessagesToSend = mergedMessages.slice(-40);

        let maxLoops = 10;
        let loopCount = 0;
        
        while (loopCount < maxLoops) {
          loopCount++;
          const body = JSON.stringify({
            model: (customConfig.modelId || "gpt-3.5-turbo").trim(),
            messages: [ { role: "system", content: systemContent }, ...finalMessagesToSend ],
            temperature: 0.2,
            tools: openAITools,
            ...(customConfig.maxTokens ? { max_tokens: customConfig.maxTokens } : {}),
            ...(customConfig.minTokens ? { min_tokens: customConfig.minTokens } : {})
          });

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 25000);

          let resFetch;
          try {
            resFetch = await fetch(endpoint, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(customConfig.apiKey ? { 'Authorization': `Bearer ${customConfig.apiKey}` } : {})
              },
              body,
              signal: controller.signal
            });
            clearTimeout(timeoutId);
          } catch (fetchErr) {
            clearTimeout(timeoutId);
            if (fetchErr.name === 'AbortError') return res.status(504).json({ error: "Kết nối bị nghẽn - Kết nối tới máy chủ OpenAI Tùy Chọn đã bị quá hạn (Timeout 25s)." });
            throw fetchErr;
          }

          if (!resFetch.ok) {
            let errText = resFetch.statusText;
            try {
              const errData = await resFetch.json();
              if (errData.error && errData.error.code === 'upstream_capacity_exhausted') return res.status(503).json({ error: "Hệ thống API đang quá tải." });
              errText = errData.error?.message || errData.error || errData.message || JSON.stringify(errData);
            } catch(e) {
              try { const rawText = await resFetch.text(); errText = rawText || resFetch.statusText; } catch(e2) {}
            }
            return res.status(resFetch.status).json({ error: `Lỗi máy chủ ${resFetch.status}: ${errText}` });
          }

          const data = await resFetch.json();
          const choice = data.choices && data.choices[0];
          if (!choice) return res.json({ text: "Không thể tạo phản hồi." });
          
          if (choice.message.tool_calls && choice.message.tool_calls.length > 0) {
            // Append assistant tool_calls message
            finalMessagesToSend.push(choice.message);
            
            for (const call of choice.message.tool_calls) {
              let parsedArgs = {};
              try { parsedArgs = JSON.parse(call.function.arguments); } catch(e) {}
              const result = await executeTool(call.function.name, parsedArgs);
              // Append tool result
              finalMessagesToSend.push({
                role: "tool",
                tool_call_id: call.id,
                name: call.function.name,
                content: JSON.stringify(result)
              });
            }
            continue; // Loop again
          }
          
          return res.json({ text: choice.message.content || "Không thể tạo phản hồi." });
        }
        return res.json({ text: "Lỗi: Vượt quá số lần gọi tool tối đa (10)." });
      }

      // Default Gemini API
      const geminiKey = process.env.GEMINI_API_KEY;
      if (!geminiKey) return res.status(500).json({ error: "Hệ Thống chưa được kích hoạt API Key." });

      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const sanitizedSystemInstruction = safeSlice(sanitize(systemInstruction.trim()), 1024 * 1024);

      const contents = [];
      let lastRole = null;

      messages.forEach((m) => {
        const role = m.role === 'assistant' ? 'model' : 'user';
        let parts = [];
        if (m.parts && m.parts.length > 0) {
          parts = m.parts.map((p) => {
            if (p.text) { const t = sanitize(p.text).trim(); return t ? { text: t } : null; }
            if (p.inlineData) return { inlineData: p.inlineData };
            return null;
          }).filter(Boolean);
        } else {
          const t = sanitize(m.content).trim();
          if (t) parts = [{ text: t }];
        }
        if (parts.length > 0 && !parts.some((p) => p.text)) parts.unshift({ text: "(Hình ảnh đính kèm)" });
        if (parts.length === 0) return;

        if (role === lastRole) contents[contents.length - 1].parts.push(...parts);
        else { contents.push({ role, parts }); lastRole = role; }
      });

      while (contents.length > 0 && contents[0].role === 'model') contents.shift();
      if (contents.length === 0) contents.push({ role: 'user', parts: [{ text: "Khởi động linh thông!" }] });

      const modelName = "gemini-2.5-flash"; 
      
      let maxLoops = 10;
      let loopCount = 0;
      
      while (loopCount < maxLoops) {
        loopCount++;
        let response;
        try {
          response = await ai.models.generateContent({
            model: modelName,
            contents: contents,
            tools: [{ functionDeclarations: fileEditingTools }],
            config: { systemInstruction: sanitizedSystemInstruction }
          });
        } catch (geminiError) {
          console.error("Gemini API direct failure:", geminiError);
          let errorMsg = geminiError.message || String(geminiError);
          if (errorMsg.includes("fetch failed") || errorMsg.includes("undici") || errorMsg.includes("HeadersTimeoutError")) {
            errorMsg = "Không thể truyền dữ liệu tới máy chủ do mạng lưới gián đoạn.";
          }
          return res.status(503).json({ error: `Lỗi Thần Thông (Gemini API): ${errorMsg}` });
        }
        
        if (response.functionCalls && response.functionCalls.length > 0) {
          // Add model response
          const modelParts = [];
          if (response.text) modelParts.push({ text: response.text });
          for (const call of response.functionCalls) {
            modelParts.push({ functionCall: { name: call.name, args: call.args } });
          }
          contents.push({ role: "model", parts: modelParts });
          
          // Execute and add tool results
          const functionResponses = [];
          for (const call of response.functionCalls) {
            const result = await executeTool(call.name, call.args);
            functionResponses.push({
              functionResponse: { name: call.name, response: result }
            });
          }
          contents.push({ role: "user", parts: functionResponses });
          continue; // Loop
        }

        return res.json({ text: response.text || "Không thể tạo phản hồi." });
      }
      return res.json({ text: "Lỗi: Vượt quá số lần gọi tool tối đa (10)." });

    } catch (error) {
      console.error("Backend chat logic exception:", error);
      return res.status(500).json({ error: `Hệ Thống lỗi bất ngờ: ${error.message || error}` });
    }
  });apiRouter.get("/sync-backups", (req, res) => {
    const data = readBackupFileSecured();
    return res.json(data);
  });

  apiRouter.post("/sync-backups", (req, res) => {
    try {
      const { 
        backups: clientBackups, 
        currentSessionId: clientSessionId, 
        messages: clientMessages, 
        historySummary: clientHistorySummary,
        isWipe 
      } = req.body;
      
      const serverData = readBackupFileSecured();
      
      // If explicit wipe is requested
      if (isWipe) {
        console.log("[SYS] Tháo dỡ toàn bộ hệ thống lưu trữ (Explicit Wipe request)");
        const wipedData = {
          backups: [],
          currentSessionId: Date.now().toString(),
          messages: [],
          historySummary: ""
        };
        writeBackupFileSecured(wipedData);
        return res.json({ status: "success", data: wipedData });
      }

      const serverBackups = serverData.backups || [];

      // 1. Merge backups safely
      let finalBackups = serverBackups;
      if (Array.isArray(clientBackups)) {
        if (clientBackups.length > 0) {
          // If client has backups, trust the client's list.
          // Since the client has already merged client and server backups on load, the client's non-empty list is the absolute source of truth.
          // This supports single-backup deletions correctly without restoring deleted items on next POST.
          finalBackups = clientBackups;
        } else {
          // If the client sent empty backups, we ONLY overwrite server backups if the server had no backups either.
          // This prevents an accidental empty client state (due to empty browser cache/failed GET sync) from erasing the server's history backups list.
          if (!finalBackups || finalBackups.length === 0) {
            finalBackups = [];
          }
        }
      }

      // Limit to 10 backups
      finalBackups = finalBackups.slice(0, 10);

      // 2. Settle the active session & messages
      let finalSessionId = clientSessionId || serverData.currentSessionId || Date.now().toString();
      let finalMessages = clientMessages || [];
      let finalHistorySummary = clientHistorySummary || "";

      // Same session block protection
      if (serverData.currentSessionId && clientSessionId === serverData.currentSessionId) {
        const serverMessages = serverData.messages || [];
        if (serverMessages.length > finalMessages.length) {
          console.log(`[SYS] Phát hiện dòng tin của Server dài hơn (${serverMessages.length} > ${finalMessages.length}). Tiến hành giữ bản ghi Server.`);
          finalMessages = serverMessages;
          finalHistorySummary = serverData.historySummary || "";
        }
      }

      // Save everything
      const updatedData = {
        backups: finalBackups,
        currentSessionId: finalSessionId,
        messages: finalMessages,
        historySummary: finalHistorySummary
      };

      writeBackupFileSecured(updatedData);
      return res.json({ status: "success", data: updatedData });
    } catch (err: any) {
      console.error("[SYS] Post sync backups failed:", err);
      return res.status(500).json({ error: `Hệ Thống lưu trữ bị gián đoạn: ${err.message || err}` });
    }
  });


  // Mount API router
  app.use("/ais-api", apiRouter);

  // Catch-all for missing API routes to prevent returning HTML
  app.all("/api/*", (req, res) => {
    console.warn(`!! Yêu cầu API cũ: ${req.method} ${req.url}`);
    res.status(404).json({ error: "Đường dẫn API cũ đã bị phong ấn. Hãy chuyển sang /ais-api/*" });
  });

  app.all("/ais-api/*", (req, res) => {
    console.warn(`!! Yêu cầu API không hợp lệ: ${req.method} ${req.url}`);
    res.status(404).json({ error: "Đường dẫn API này không tồn tại trong Hệ Thống." });
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Hệ thống Server đang được duy trì tại: http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Lỗi khi khởi động Server:", err);
});
