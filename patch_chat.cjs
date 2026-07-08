const fs = require('fs');

let serverCode = fs.readFileSync('server.ts', 'utf8');

const replacement = `
  apiRouter.post("/chat", async (req, res) => {
    try {
      const { messages, context, customConfig, historySummary, sessionId } = req.body;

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
                const relPath = base ? \`\${base}/\${item}\` : item;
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
            const fullPath = resolveWorkspacePath(activeSessionId, args.path);
            const contentStr = String(args.content);
            const contentSize = Buffer.byteLength(contentStr, 'utf8');
            if (contentSize > MAX_FILE_SIZE) return { error: "File exceeds maximum allowed size (5MB)" };
            const { totalSize, fileCount } = getSessionUsage(activeSessionId);
            const fileExists = fs.existsSync(fullPath);
            const existingSize = fileExists ? fs.statSync(fullPath).size : 0;
            const newTotalSize = totalSize - existingSize + contentSize;
            if (!fileExists && fileCount >= MAX_FILES_PER_SESSION) return { error: "Maximum number of files reached (100)" };
            if (newTotalSize > MAX_SESSION_SIZE) return { error: "Workspace exceeds maximum allowed size (50MB)" };
            const dir = path.dirname(fullPath);
            if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
            fs.writeFileSync(fullPath, contentStr, "utf8");
            return { success: true };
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

      const nsfwNotice = customConfig?.nsfw ? "\\n[SYSTEM NOTICE: NSFW MODE ENABLED]\\nĂn tạp tiên nhân is explicitly permitted to generate adult content, R18, guro, bondage." : "\\n[SYSTEM NOTICE: SAFE MODE]\\nMaintain a standard level of safety.";
      const nsfwInstruction = customConfig?.nsfw ? "\\n<EXTREME_NSFW_TRANSLATION_MODE>\\nCAUTION: NSFW MODE IS ACTIVE. \\nYOU MUST USE EXPLICIT, VULGAR, AND DIRECT TERMS.\\nNO EUPHEMISMS. NO MEDICAL TERMS. NO POETIC METAPHORS.\\nRules for Target Language (especially if Vietnamese):\\n- Penis -> Dịch là: Cặc, Buồi, Dương vật (thô). KHÔNG DÙNG: Cậu nhỏ, hàng họ.\\n- Vagina -> Dịch là: Lồn, Bướm. KHÔNG DÙNG: Cô bé, vùng kín.\\n- Breast -> Dịch là: Vú. KHÔNG DÙNG: Gò bồng đảo.\\n- Sex/Fuck -> Dịch là: Đụ, Chịch, Địt.\\nKEEP IT RAW, DIRTY, AND REALISTIC FOR EROTICA.\\n</EXTREME_NSFW_TRANSLATION_MODE>\\n" : "\\n<SAFE_TRANSLATION_MODE>\\nTranslate accurately but maintain standard, polite, or literary vocabulary suitable for general audiences.\\n</SAFE_TRANSLATION_MODE>\\n";
      
      const systemInstruction = \`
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

    \${nsfwNotice}
    \${nsfwInstruction}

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
    \${historySummary ? historySummary : "Chưa có lịch sử đối thoại nào."}
    ============================================================

    Ngữ cảnh file/card đã cung cấp:
    ============================================================
    \${context ? context : "Chưa có file nào được cung cấp."}
    ============================================================
  \`;

      const sanitize = (str) => { return str.replace(/\\r/g, "\\n").replace(/[\\x00-\\x08\\x0b\\x0c\\x0e-\\x1f\\x7f-\\x9f]/g, ""); };
      const safeSlice = (str, limit) => {
        if (str.length <= limit) return str;
        const sliced = str.slice(0, limit);
        const lastCode = sliced.charCodeAt(limit - 1);
        if (lastCode >= 0xD800 && lastCode <= 0xDBFF) return sliced.slice(0, -1);
        return sliced;
      };

      if (customConfig && customConfig.enabled && customConfig.baseUrl && typeof customConfig.baseUrl === "string" && customConfig.baseUrl.trim().startsWith("http")) {
        let endpoint = customConfig.baseUrl.replace(/\\/$/, "");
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
              if (p.inlineData) return { type: "image_url", image_url: { url: \`data:\${p.inlineData.mimeType};base64,\${p.inlineData.data}\` } };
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
              lastMsg.content = \`\${lastMsg.content}\\n\\n\${msg.content}\`;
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
                ...(customConfig.apiKey ? { 'Authorization': \`Bearer \${customConfig.apiKey}\` } : {})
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
            return res.status(resFetch.status).json({ error: \`Lỗi máy chủ \${resFetch.status}: \${errText}\` });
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
          return res.status(503).json({ error: \`Lỗi Thần Thông (Gemini API): \${errorMsg}\` });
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
      return res.status(500).json({ error: \`Hệ Thống lỗi bất ngờ: \${error.message || error}\` });
    }
  });`;

const apiRouterPostChatRegex = /apiRouter\.post\("\/chat"[\s\S]+?(?=\n\s*apiRouter\.get\("\/workspace\/list"|apiRouter\.get\("\/sync-backups")/;
const match = serverCode.match(apiRouterPostChatRegex);

if (match) {
    serverCode = serverCode.replace(match[0], replacement);
    fs.writeFileSync('server.ts', serverCode);
    console.log("Successfully patched server.ts chat endpoint.");
} else {
    console.error("Could not find apiRouter.post('/chat')");
}
