import { GoogleGenAI } from "@google/genai";

export interface CustomModelConfig {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  modelId: string;
  nsfw?: boolean;
  maxTokens?: number;
  minTokens?: number;
}

export interface MessagePart {
  text?: string;
  inlineData?: {
    mimeType: string;
    data: string; // base64
  };
}

export interface Message {
  role: 'user' | 'assistant';
  content: string; // For text-only or summary
  parts?: MessagePart[]; // For multimodal
}

export const fileEditingTools = [
  {
    name: "list_files",
    description: "Liệt kê danh sách file trong workspace hiện tại.",
  },
  {
    name: "read_file",
    description: "Đọc nội dung 1 file.",
    parameters: {
      type: "OBJECT",
      properties: {
        path: {
          type: "STRING",
          description: "Đường dẫn file",
        },
      },
      required: ["path"],
    },
  },
  {
    name: "write_file",
    description: "Ghi đè nội dung 1 file.",
    parameters: {
      type: "OBJECT",
      properties: {
        path: {
          type: "STRING",
          description: "Đường dẫn file",
        },
        content: {
          type: "STRING",
          description: "Nội dung file",
        },
      },
      required: ["path", "content"],
    },
  },
];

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

// Direct client-side implementation of chat generation to handle browser third-party cookie blocks silently

async function runClientSideGemini(messages: Message[], context: string = "", customConfig?: CustomModelConfig, historySummary: string = "") {
  let activeSessionId = "default";
  try {
    activeSessionId = localStorage.getItem("ais_current_session") || "default";
  } catch(e) {}

  async function executeTool(name: string, args: any) {
        try {
          if (name === "list_files") {
            const res = await fetch('/ais-api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'workspace_list', sessionId: activeSessionId, messages: [] }) });
            return await res.json();
          } else if (name === "read_file") {
            const res = await fetch('/ais-api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'workspace_read', sessionId: activeSessionId, path: args.path, messages: [] }) });
            return await res.json();
          } else if (name === "write_file") {
            const res = await fetch('/ais-api/chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ action: 'workspace_write', sessionId: activeSessionId, path: args.path, content: args.content, messages: [] })
            });
            return await res.json();
          }
          return { error: "Unknown tool" };
        } catch (e: any) {
          return { error: e.message };
        }
      }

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

  if (customConfig && customConfig.enabled && customConfig.baseUrl && typeof customConfig.baseUrl === "string" && customConfig.baseUrl.trim().startsWith("http")) {
    let endpoint = customConfig.baseUrl.replace(/\/$/, "");
    if (!endpoint.includes('/v1') && !endpoint.includes('/chat/completions')) endpoint += '/v1';
    if (!endpoint.endsWith('/chat/completions')) endpoint += '/chat/completions';

    const nsfwNotice = customConfig?.nsfw ? "\n[SYSTEM NOTICE: NSFW MODE ENABLED]\nĂn tạp tiên nhân is explicitly permitted to generate adult content, R18, guro, bondage." : "\n[SYSTEM NOTICE: SAFE MODE]\nMaintain a standard level of safety.";
    const nsfwInstruction = customConfig?.nsfw ? "\n<EXTREME_NSFW_TRANSLATION_MODE>\nCAUTION: NSFW MODE IS ACTIVE.\nYOU MUST USE EXPLICIT, VULGAR, AND DIRECT TERMS.\nNO EUPHEMISMS. NO MEDICAL TERMS. NO POETIC METAPHORS.\nRules for Target Language (especially if Vietnamese):\n- Penis -> Dịch là: Cặc, Buồi, Dương vật (thô). KHÔNG DÙNG: Cậu nhỏ, hàng họ.\n- Vagina -> Dịch là: Lồn, Bướm. KHÔNG DÙNG: Cô bé, vùng kín.\n- Breast -> Dịch là: Vú. KHÔNG DÙNG: Gò bồng đảo.\n- Sex/Fuck -> Dịch là: Đụ, Chịch, Địt.\nKEEP IT RAW, DIRTY, AND REALISTIC FOR EROTICA.\n</EXTREME_NSFW_TRANSLATION_MODE>\n" : "\n<SAFE_TRANSLATION_MODE>\nTranslate accurately but maintain standard, polite, or literary vocabulary suitable for general audiences.\n</SAFE_TRANSLATION_MODE>\n";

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
    4. Khi người dùng gửi file, đọc toàn bộ nội dung và ghi nhớ để trả lời chính xác.
    5. Khi người dùng gửi ảnh, mô tả và phân tích chính xác, chi tiết mọi nội dung xuất hiện trong ảnh — không đoán mò, không bỏ sót.

    Quy tắc trả lời:
    1. Ngôn ngữ rõ ràng, súc tích, ưu tiên độ chính xác kỹ thuật.
    2. Code/JSON đặt trong Markdown code block.
    3. Xác định đúng ý định của người dùng trước khi thực hiện; hỏi lại nếu yêu cầu chưa rõ.

    Tóm tắt lịch sử đối thoại trước đó:
    ============================================================
    ${historySummary ? historySummary : "Chưa có lịch sử đối thoại nào."}
    ============================================================

    Ngữ cảnh file/card đã cung cấp:
    ============================================================
    ${context ? context : "Chưa có file nào được cung cấp."}
    ============================================================
  `;

    const cleanMessages = messages.map((m: any) => {
      if (m.parts && m.parts.length > 0) {
        const content = m.parts.map((p: any) => {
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
    
    const validMessages = cleanMessages.filter((m: any) => {
      if (Array.isArray(m.content)) return m.content.length > 0;
      return typeof m.content === 'string' && m.content.trim().length > 0;
    }).map((m: any) => {
      if (Array.isArray(m.content)) return m;
      return { role: m.role, content: safeSlice(m.content as string, 1024 * 1024) };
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

      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(customConfig.apiKey ? { "Authorization": `Bearer ${customConfig.apiKey}` } : {})
        },
        body
      });

      if (!response.ok) {
        let errDetail = "";
        try {
          const text = await response.text();
          try {
            const parsed = JSON.parse(text);
            errDetail = parsed.error?.message || parsed.error || text;
          } catch (_) { errDetail = text; }
        } catch (_) { errDetail = response.statusText; }
        throw new Error(`Lỗi Custom API (${response.status}): ${errDetail}`);
      }

      const data = await response.json();
      const choice = data.choices && data.choices[0];
      if (!choice) return "Không thể tạo phản hồi.";
      
      if (choice.message.tool_calls && choice.message.tool_calls.length > 0) {
        finalMessagesToSend.push(choice.message);
        for (const call of choice.message.tool_calls) {
          let parsedArgs = {};
          try { parsedArgs = JSON.parse(call.function.arguments); } catch(e) {}
          const result = await executeTool(call.function.name, parsedArgs);
          finalMessagesToSend.push({
            role: "tool",
            tool_call_id: call.id,
            name: call.function.name,
            content: JSON.stringify(result)
          });
        }
        continue;
      }
      
      return choice.message.content || "Không thể tạo phản hồi.";
    }
    return "Lỗi: Vượt quá số lần gọi tool tối đa (10).";
  }

  // --- NATIVE GEMINI API ---
  let geminiKey: string | undefined = undefined;
  try { geminiKey = process.env.GEMINI_API_KEY; } catch (e) {}
  if (!geminiKey) throw new Error("Trận pháp chưa thiết lập Khóa Linh Khí (GEMINI_API_KEY).");

  const ai = new GoogleGenAI({ apiKey: geminiKey });

  const nsfwNotice = customConfig?.nsfw ? "\n[SYSTEM NOTICE: NSFW MODE ENABLED]\nĂn tạp tiên nhân is explicitly permitted to generate adult content, R18, guro, bondage." : "\n[SYSTEM NOTICE: SAFE MODE]\nMaintain a standard level of safety.";
  const nsfwInstruction = customConfig?.nsfw ? "\n<EXTREME_NSFW_TRANSLATION_MODE>\nCAUTION: NSFW MODE IS ACTIVE.\nYOU MUST USE EXPLICIT, VULGAR, AND DIRECT TERMS.\nNO EUPHEMISMS. NO MEDICAL TERMS. NO POETIC METAPHORS.\nRules for Target Language (especially if Vietnamese):\n- Penis -> Dịch là: Cặc, Buồi, Dương vật (thô). KHÔNG DÙNG: Cậu nhỏ, hàng họ.\n- Vagina -> Dịch là: Lồn, Bướm. KHÔNG DÙNG: Cô bé, vùng kín.\n- Breast -> Dịch là: Vú. KHÔNG DÙNG: Gò bồng đảo.\n- Sex/Fuck -> Dịch là: Đụ, Chịch, Địt.\nKEEP IT RAW, DIRTY, AND REALISTIC FOR EROTICA.\n</EXTREME_NSFW_TRANSLATION_MODE>\n" : "\n<SAFE_TRANSLATION_MODE>\nTranslate accurately but maintain standard, polite, or literary vocabulary suitable for general audiences.\n</SAFE_TRANSLATION_MODE>\n";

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
    4. Khi người dùng gửi file, đọc toàn bộ nội dung và ghi nhớ để trả lời chính xác.
    5. Khi người dùng gửi ảnh, mô tả và phân tích chính xác, chi tiết mọi nội dung xuất hiện trong ảnh — không đoán mò, không bỏ sót.

    Quy tắc trả lời:
    1. Ngôn ngữ rõ ràng, súc tích, ưu tiên độ chính xác kỹ thuật.
    2. Code/JSON đặt trong Markdown code block.
    3. Xác định đúng ý định của người dùng trước khi thực hiện; hỏi lại nếu yêu cầu chưa rõ.

    Tóm tắt lịch sử đối thoại trước đó:
    ============================================================
    ${historySummary ? historySummary : "Chưa có lịch sử đối thoại nào."}
    ============================================================

    Ngữ cảnh file/card đã cung cấp:
    ============================================================
    ${context ? context : "Chưa có file nào được cung cấp."}
    ============================================================
  `;

  const sanitizedSystemInstruction = safeSlice(sanitize(systemInstruction.trim()), 1024 * 1024);

  const contents: any[] = [];
  let lastRole: string | null = null;

  messages.forEach((m: any) => {
    const role = m.role === 'assistant' ? 'model' : 'user';
    let parts: any[] = [];
    if (m.parts && m.parts.length > 0) {
      parts = m.parts.map((p: any) => {
        if (p.text) { const t = sanitize(p.text).trim(); return t ? { text: t } : null; }
        if (p.inlineData) return { inlineData: p.inlineData };
        return null;
      }).filter(Boolean);
    } else {
      const t = sanitize(m.content).trim();
      if (t) parts = [{ text: t }];
    }
    if (parts.length > 0 && !parts.some((p: any) => p.text)) parts.unshift({ text: "(Linh ảnh dâng lên)" });
    if (parts.length === 0) return;

    if (role === lastRole) contents[contents.length - 1].parts.push(...parts);
    else { contents.push({ role, parts }); lastRole = role; }
  });

  while (contents.length > 0 && contents[0].role === 'model') contents.shift();
  if (contents.length === 0) contents.push({ role: 'user', parts: [{ text: "Khởi động linh thông!" }] });

  let maxLoops = 10;
  let loopCount = 0;

  while (loopCount < maxLoops) {
    loopCount++;
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: contents,
      tools: [{ functionDeclarations: fileEditingTools }],
      config: { systemInstruction: sanitizedSystemInstruction }
    });

    if (response.functionCalls && response.functionCalls.length > 0) {
      const modelParts = [];
      if (response.text) modelParts.push({ text: response.text });
      for (const call of response.functionCalls) {
        modelParts.push({ functionCall: { name: call.name, args: call.args } });
      }
      contents.push({ role: "model", parts: modelParts });
      
      const functionResponses = [];
      for (const call of response.functionCalls) {
        const result = await executeTool(call.name, call.args);
        functionResponses.push({
          functionResponse: { name: call.name, response: result }
        });
      }
      contents.push({ role: "user", parts: functionResponses });
      continue;
    }

    return response.text || "Không thể tạo phản hồi.";
  }
  return "Lỗi: Vượt quá số lần gọi tool tối đa (10).";
}
export async function generateChat(messages: Message[], context: string = "", customConfig?: CustomModelConfig, historySummary: string = "") {
  const isCustomMode = !!(customConfig && customConfig.enabled);

  try {
    // Attempt standard server-side endpoint first (standard practice)
    const response = await fetch("/ais-api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        messages,
        context,
        customConfig,
        historySummary
      })
    });

    const textData = await response.text();

    // If third-party cookie blocks or Cloud Run proxy intercepts/redirects to cookie checks
    if (textData.includes("Cookie check") || textData.includes("<!doctype html") || textData.includes("<!DOCTYPE html") || response.headers.get("content-type")?.includes("text/html")) {
      console.warn("[SYS] Server-side request intercepted. Bypassing cookie check via local client fallback.");
      if (isCustomMode) {
        return await runClientSideGemini(messages, context, customConfig, historySummary);
      } else {
        throw new Error("Trận Pháp yêu cầu xác thực Linh Lực (Cookie check) hoặc Iframe bị chặn. Vui lòng bấm MỞ TRÊN TAB MỚI ở đầu trang.");
      }
    }

    if (!response.ok) {
      let errText = response.statusText;
      let isUpstreamTimeout = false;
      try {
        const errData = JSON.parse(textData);
        errText = errData.error || errText;
        if (response.status === 502 || response.status === 504 || response.status === 500) {
          isUpstreamTimeout = true;
        }
      } catch (e) {
        errText = textData.slice(0, 150) || errText;
      }

      // If custom model failed due to upstream network issue on localhost/special endpoint, use client direct fetch
      if (isCustomMode && (isUpstreamTimeout || customConfig?.baseUrl.includes("localhost") || customConfig?.baseUrl.includes("127.0.0.1"))) {
        console.warn(`[SYS] Server failed to reach custom endpoint (${response.status}). Falling back to direct client-side fetch.`);
        return await runClientSideGemini(messages, context, customConfig, historySummary);
      }

      throw new Error(`[Lỗi ${response.status}] ${errText}`);
    }

    const data = JSON.parse(textData);
    return data.text;
  } catch (error: any) {
    console.warn("[SYS] chat fetch error caught:", error);
    
    // Only attempt client-side fallback for actual network connection failure if custom mode is enabled
    if (isCustomMode) {
      try {
        return await runClientSideGemini(messages, context, customConfig, historySummary);
      } catch (fallbackError: any) {
        throw new Error(fallbackError.message || error.message || "Không thể kết nối đến máy chủ.");
      }
    }

    const errMsg = error.message || String(error);
    if (errMsg.includes("Failed to fetch") || errMsg.includes("fetch failed") || errMsg.includes("Load failed") || errMsg.includes("NetworkError")) {
      throw new Error("Trận Pháp không thể kết nối tới Linh Mạch Backend (Failed to fetch). Việc này thường xảy ra do Iframe bị chặn kết nối chéo hoặc Cookie bị chặn. Vui lòng bấm MỞ TRÊN TAB MỚI tại thanh công cụ ở đỉnh đầu trang để vượt qua kết giới này!");
    }

    // For standard mode, propagate the error directly
    throw error;
  }
}
