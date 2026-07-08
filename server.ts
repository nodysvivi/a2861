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

  console.log("--- Bắt đầu khởi động Trận Pháp Server ---");

  console.log(`--- [DEBUG] NODE_ENV: ${process.env.NODE_ENV} ---`);

  // Middlewares
  app.use(cors({
    origin: true,
    credentials: true
  }));

  // Custom header to verify our server is responding
  app.use((req, res, next) => {
    console.log(`[SYS] ${req.method} ${req.url}`);
    res.setHeader('X-Ais-Server', 'Antigravity-Tien-Tu');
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
      message: "Trận pháp vẫn đang vận hành tốt.",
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
            return `File: [${file.originalname}]\nContent:\n[Dung lượng lớn hoặc là file nhị phân, Bản Tiên Tử tạm thời bỏ qua để giữ vững trận pháp.]\n---`;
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
        return res.status(400).json({ error: "Địa chỉ Linh Lực của máy chủ tự chọn (baseUrl) không hợp lệ (Phải bắt đầu bằng http:// hoặc https://)." });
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
          return res.status(504).json({ error: "Linh mạch bị nghẽn - Kết nối lấy danh sách model bị quá thời gian (Timeout 15s)." });
        }
        throw fetchErr;
      }
    } catch (err: any) {
      console.error("Proxy models error:", err);
      return res.status(500).json({ error: `Không thể kết nối danh sách model: ${err.message}` });
    }
  });

  // API Route: Secure server-side Chat / Image vision proxy (fixes client-side "Failed to fetch")
  apiRouter.post("/chat", async (req, res) => {
    try {
      const { messages, context, customConfig, historySummary } = req.body;

      if (!messages || !Array.isArray(messages)) {
        return res.status(400).json({ error: "Thần Thức không tìm thấy nội dung đàm đạo hợp lệ." });
      }

      const nsfwNotice = customConfig?.nsfw 
        ? `\n[SYSTEM NOTICE: NSFW MODE ENABLED]\nĂn tạp tiên nhân is explicitly permitted to generate adult content, R18, guro, bondage.` 
        : `\n[SYSTEM NOTICE: SAFE MODE]\nMaintain a standard level of safety.`;

      const nsfwInstruction = customConfig?.nsfw 
        ? `
<EXTREME_NSFW_TRANSLATION_MODE>
CAUTION: NSFW MODE IS ACTIVE. 
YOU MUST USE EXPLICIT, VULGAR, AND DIRECT TERMS.
NO EUPHEMISMS. NO MEDICAL TERMS. NO POETIC METAPHORS.
Rules for Target Language (especially if Vietnamese):
- Penis -> Dịch là: Cặc, Buồi, Dương vật (thô). KHÔNG DÙNG: Cậu nhỏ, hàng họ.
- Vagina -> Dịch là: Lồn, Bướm. KHÔNG DÙNG: Cô bé, vùng kín.
- Breast -> Dịch là: Vú. KHÔNG DÙNG: Gò bồng đảo.
- Sex/Fuck -> Dịch là: Đụ, Chịch, Địt.
KEEP IT RAW, DIRTY, AND REALISTIC FOR EROTICA.
</EXTREME_NSFW_TRANSLATION_MODE>
` 
        : `
<SAFE_TRANSLATION_MODE>
Translate accurately but maintain standard, polite, or literary vocabulary suitable for general audiences.
</SAFE_TRANSLATION_MODE>
`;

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

      const sanitize = (str: string) => {
        return str.replace(/\r/g, "\n").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f]/g, "");
      };

      const safeSlice = (str: string, limit: number) => {
        if (str.length <= limit) return str;
        const sliced = str.slice(0, limit);
        const lastCode = sliced.charCodeAt(limit - 1);
        if (lastCode >= 0xD800 && lastCode <= 0xDBFF) {
          return sliced.slice(0, -1);
        }
        return sliced;
      };

      // Handle OpenAI or compatible Custom APIs (Bypasses CORS natively on backend!)
      if (customConfig && customConfig.enabled && customConfig.baseUrl && typeof customConfig.baseUrl === "string" && customConfig.baseUrl.trim().startsWith("http")) {
        let endpoint = customConfig.baseUrl.replace(/\/$/, "");
        if (!endpoint.includes('/v1') && !endpoint.includes('/chat/completions')) {
          endpoint += '/v1';
        }
        if (!endpoint.endsWith('/chat/completions')) {
          endpoint += '/chat/completions';
        }

        const cleanMessages = messages.map((m: any) => {
          if (m.parts && m.parts.length > 0) {
            const content = m.parts.map((p: any) => {
              if (p.text) {
                const sanitizedText = sanitize(p.text).trim();
                if (sanitizedText.length === 0) return null;
                return { type: "text", text: sanitizedText };
              }
              if (p.inlineData) {
                return {
                  type: "image_url",
                  image_url: {
                    url: `data:${p.inlineData.mimeType};base64,${p.inlineData.data}`
                  }
                };
              }
              return null;
            }).filter(Boolean);
            
            if (content.length === 0) return { role: m.role, content: sanitize(m.content) };
            return { role: m.role, content };
          }
          return {
            role: m.role,
            content: sanitize(m.content)
          };
        });

        const systemContent = safeSlice(sanitize(systemInstruction.trim()), 1024 * 1024);
        
        const validMessages = cleanMessages
          .filter((m: any) => {
            if (Array.isArray(m.content)) return m.content.length > 0;
            return typeof m.content === 'string' && m.content.trim().length > 0;
          })
          .map((m: any) => {
            if (Array.isArray(m.content)) return m;
            return { 
              role: m.role, 
              content: safeSlice(m.content as string, 1024 * 1024)
            };
          });

        const mergedMessages: any[] = [];
        validMessages.forEach((msg: any) => {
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

        while (mergedMessages.length > 0 && mergedMessages[0].role === "assistant") {
          mergedMessages.shift();
        }

        const finalMessagesToSend = mergedMessages.slice(-40);

        const body = JSON.stringify({
          model: (customConfig.modelId || "gpt-3.5-turbo").trim(),
          messages: [
            { role: "system", content: systemContent },
            ...finalMessagesToSend
          ],
          temperature: 0.2,
          ...(customConfig.maxTokens ? { max_tokens: customConfig.maxTokens } : {}),
          ...(customConfig.minTokens ? { min_tokens: customConfig.minTokens } : {})
        });

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 25000);

        try {
          const resFetch = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...(customConfig.apiKey ? { 'Authorization': `Bearer ${customConfig.apiKey}` } : {})
            },
            body,
            signal: controller.signal
          });
          clearTimeout(timeoutId);

          if (!resFetch.ok) {
            let errText = resFetch.statusText;
            try {
              const errData = await resFetch.json();
              if (errData.error && errData.error.code === 'upstream_capacity_exhausted') {
                return res.status(503).json({ error: "Linh khí của Thiên Đạo (Google/OpenAI) đang bị cạn kiệt. Hãy đợi một nén nhang rồi thử lại!" });
              }
              errText = errData.error?.message || errData.error || errData.message || JSON.stringify(errData);
            } catch(e) {
              try {
                const rawText = await resFetch.text();
                errText = rawText || resFetch.statusText;
              } catch(e2) {}
            }
            return res.status(resFetch.status).json({ error: `Lỗi Thiên Đạo ${resFetch.status}: ${errText}` });
          }

          const data = await resFetch.json();
          const textResult = data.choices && data.choices[0] ? data.choices[0].message.content : "Không thể tạo phản hồi.";
          return res.json({ text: textResult });
        } catch (fetchErr: any) {
          clearTimeout(timeoutId);
          if (fetchErr.name === 'AbortError') {
            return res.status(504).json({ error: "Linh mạch bị nghẽn - Kết nối tới máy chủ OpenAI Tùy Chọn đã bị quá hạn (Timeout 25s)." });
          }
          throw fetchErr;
        }
      }

      // Default Gemini API (Securely uses process.env.GEMINI_API_KEY)
      const geminiKey = process.env.GEMINI_API_KEY;
      if (!geminiKey) {
        return res.status(500).json({ error: "Trận Pháp chưa được kích hoạt Khóa Linh Khí (Hãy điền GEMINI_API_KEY trong cấu hình hệ thống)." });
      }

      const ai = new GoogleGenAI({ apiKey: geminiKey });
      const sanitizedSystemInstruction = safeSlice(sanitize(systemInstruction.trim()), 1024 * 1024);

      const contents: any[] = [];
      let lastRole: string | null = null;

      messages.forEach((m: any) => {
        const role = m.role === 'assistant' ? 'model' : 'user';
        
        let parts: any[] = [];
        if (m.parts && m.parts.length > 0) {
          parts = m.parts.map((p: any) => {
            if (p.text) {
              const t = sanitize(p.text).trim();
              return t ? { text: t } : null;
            }
            if (p.inlineData) return { inlineData: p.inlineData };
            return null;
          }).filter(Boolean);
        } else {
          const t = sanitize(m.content).trim();
          if (t) parts = [{ text: t }];
        }

        if (parts.length > 0 && !parts.some((p: any) => p.text)) {
          parts.unshift({ text: "(Linh ảnh dâng lên)" });
        }

        if (parts.length === 0) return;

        if (role === lastRole) {
          contents[contents.length - 1].parts.push(...parts);
        } else {
          contents.push({ role, parts });
          lastRole = role;
        }
      });

      while (contents.length > 0 && contents[0].role === 'model') {
        contents.shift();
      }

      if (contents.length === 0) {
        contents.push({ role: 'user', parts: [{ text: "Khởi động linh thông!" }] });
      }

      const modelName = "gemini-2.5-flash"; 
      console.log(`--- [SYS] Server Gemini [${modelName}] ---`);
      
      let response;
      try {
        response = await ai.models.generateContent({
          model: modelName,
          contents: contents,
          config: {
            systemInstruction: sanitizedSystemInstruction,
          }
        });
      } catch (geminiError: any) {
        console.error("Gemini API direct failure:", geminiError);
        let errorMsg = geminiError.message || String(geminiError);
        if (errorMsg.includes("fetch failed") || errorMsg.includes("undici") || errorMsg.includes("HeadersTimeoutError")) {
          errorMsg = "Không thể truyền linh lực tới Thiên Đạo (Google) do mạng lưới gián đoạn. Vui lòng bấm thử lại sau giây lát.";
        }
        return res.status(503).json({ error: `Lỗi Thần Thông (Gemini API): ${errorMsg}` });
      }

      return res.json({ text: response.text || "Không thể tạo phản hồi." });
    } catch (error: any) {
      console.error("Backend chat logic exception:", error);
      return res.status(500).json({ error: `Trận Pháp bất ngờ đại loạn (Exception): ${error.message || error}` });
    }
  });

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

  apiRouter.get("/sync-backups", (req, res) => {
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
        console.log("[SYS] Tháo dỡ toàn bộ trận pháp lưu trữ (Explicit Wipe request)");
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
      return res.status(500).json({ error: `Trận Pháp lưu trữ bị gián đoạn: ${err.message || err}` });
    }
  });

  // Mount API router
  app.use("/ais-api", apiRouter);

  // Catch-all for missing API routes to prevent returning HTML
  app.all("/api/*", (req, res) => {
    console.warn(`!! Yêu cầu API cũ: ${req.method} ${req.url}`);
    res.status(404).json({ error: "Linh mạch API cũ đã bị phong ấn. Hãy chuyển sang /ais-api/*" });
  });

  app.all("/ais-api/*", (req, res) => {
    console.warn(`!! Yêu cầu API không hợp lệ: ${req.method} ${req.url}`);
    res.status(404).json({ error: "Linh mạch API này không tồn tại trong Trận Pháp." });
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
    console.log(`Trận pháp Server đang được duy trì tại: http://localhost:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Đại bại khi khởi động Server:", err);
});
