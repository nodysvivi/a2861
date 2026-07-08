import { useState, useRef, useEffect, memo, useCallback, useMemo } from "react";
import { motion } from "motion/react";
import { 
  Send, 
  Terminal, 
  Code2, 
  Copy, 
  Check, 
  Files, 
  Trash2, 
  Upload, 
  Loader2,
  Cpu,
  Zap,
  Settings2,
  ChevronDown,
  ChevronUp,
  User,
  Bot,
  Network,
  ListTree,
  Download,
  FileText,
  Layout,
  Eye,
  Flame,
  Sword,
  Forward,
  Plus,
  Image,
  AlertCircle,
  ExternalLink,
  RefreshCw,
  History,
  Bookmark,
  Archive,
  Sparkles,
  Scroll, FolderOpen, RefreshCcw
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
import json from 'react-syntax-highlighter/dist/esm/languages/prism/json';
import typescript from 'react-syntax-highlighter/dist/esm/languages/prism/typescript';
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript';
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx';
import jsx from 'react-syntax-highlighter/dist/esm/languages/prism/jsx';
import markdown from 'react-syntax-highlighter/dist/esm/languages/prism/markdown';
import css from 'react-syntax-highlighter/dist/esm/languages/prism/css';
import markup from 'react-syntax-highlighter/dist/esm/languages/prism/markup';
import { atomDark } from "react-syntax-highlighter/dist/esm/styles/prism";

SyntaxHighlighter.registerLanguage('json', json);
SyntaxHighlighter.registerLanguage('typescript', typescript);
SyntaxHighlighter.registerLanguage('javascript', javascript);
SyntaxHighlighter.registerLanguage('ts', typescript);
SyntaxHighlighter.registerLanguage('js', javascript);
SyntaxHighlighter.registerLanguage('tsx', tsx);
SyntaxHighlighter.registerLanguage('jsx', jsx);
SyntaxHighlighter.registerLanguage('markdown', markdown);
SyntaxHighlighter.registerLanguage('css', css);
SyntaxHighlighter.registerLanguage('html', markup);
SyntaxHighlighter.registerLanguage('xml', markup);

import { generateChat, Message, MessagePart } from "@/src/lib/gemini";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const KeyboardKey = memo(({ children }: { children: React.ReactNode }) => (
  <span className="bg-white/10 px-1 rounded border border-white/5 mx-0.5 text-[9px]">{children}</span>
));
KeyboardKey.displayName = "KeyboardKey";

const CodeBlock = memo(({ language, children }: { language: string, children: string }) => {
  return (
    <div className="rounded-xl overflow-hidden my-6 border border-[var(--border)] bg-[#050505] shadow-xl group">
      <div className="bg-white/5 px-4 py-2.5 text-[10px] font-sans font-bold text-[var(--text-secondary)] flex items-center justify-between border-b border-[var(--border)]">
        <span className="tracking-widest capitalize">{language}</span>
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
          <button 
            onClick={() => {
              const blob = new Blob([children.replace(/\n$/, '')], { type: 'text/plain' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `an-tap-tien-tu-code.${language || 'txt'}`;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              URL.revokeObjectURL(url);
            }}
            className="hover:text-[var(--accent)] flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded"
          >
            <Download size={12} /> TẢI VỀ
          </button>
          <button 
            onClick={() => navigator.clipboard.writeText(children)}
            className="hover:text-[var(--accent)] flex items-center gap-1.5 px-2 py-1 bg-white/5 rounded"
          >
            <Copy size={12} /> COPY
          </button>
        </div>
      </div>
      <SyntaxHighlighter
        style={atomDark}
        language={language}
        PreTag="div"
        customStyle={{ margin: 0, padding: '1.2rem', fontSize: '13px', background: 'transparent', lineHeight: '1.6' }}
      >
        {children.replace(/\n$/, "")}
      </SyntaxHighlighter>
    </div>
  );
});
CodeBlock.displayName = "CodeBlock";

const ChatMessage = memo(({ msg, isLast }: { msg: Message, isLast: boolean }) => {
  return (
    <motion.div 
      initial={isLast ? { opacity: 0, y: 10 } : false}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex flex-col gap-1.5 w-full",
        msg.role === "user" ? "items-end" : "items-start"
      )}
    >
      <div className="flex items-center gap-2 text-[10px] uppercase font-bold text-[var(--text-secondary)] px-2">
        {msg.role === "user" ? (
          <>PHÀM NHÂN <User size={12} /></>
        ) : (
          <><Bot size={12} className="text-[var(--accent)]" /> TIÊN TỬ CỦA HUYNH</>
        )}
      </div>
      
      <div className={cn(
        "rounded-2xl px-5 py-4",
        msg.role === "user" 
          ? "glass-card text-[14px] leading-relaxed break-words max-w-[85%]" 
          : "bg-transparent w-full border-none max-w-full overflow-hidden shadow-sm" 
      )}>
        {msg.role === "user" ? (
          <div className="space-y-3">
             {msg.parts?.map((p, i) => p.inlineData && (
                <div key={i} className="rounded-lg overflow-hidden border border-[var(--border)] max-w-sm">
                  <img src={`data:${p.inlineData.mimeType};base64,${p.inlineData.data}`} alt="User upload" className="w-full h-auto" />
                </div>
             ))}
             <div className="whitespace-pre-wrap">{msg.content}</div>
          </div>
        ) : (
          <div className="prose prose-invert prose-code:bg-transparent prose-pre:bg-transparent max-w-none markdown-body text-[15px]">
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                code({ node, inline, className, children, ...props }: any) {
                  const match = /language-(\w+)/.exec(className || "");
                  const language = match ? match[1] : "";
                  return !inline && match ? (
                    <CodeBlock language={language}>{String(children)}</CodeBlock>
                  ) : (
                    <code className={cn("bg-white/10 px-1.5 py-0.5 rounded text-[var(--accent)] font-mono text-xs", className)} {...props}>
                      {children}
                    </code>
                  );
                }
              }}
            >
              {msg.content}
            </ReactMarkdown>
          </div>
        )}
      </div>
    </motion.div>
  );
});
ChatMessage.displayName = "ChatMessage";

interface FileMeta {
  name: string;
  size: number;
  type: string;
  content?: string;
}

const ST_PRESETS = [
  {
    id: "chinh-van",
    name: "📚 Bọc Văn Xuôi - Tự Sự",
    find: "^(\\s*[^*\"\\s[\\]][^\\r\\n]*)$",
    replace: "<p class=\"chinh_van\">$1</p>",
    flags: "gm",
    description: "Nhận diện & bọc các đoạn miêu tả/văn cảnh (loại trừ thoại ngoại ngữ, hành động, hoặc suy nghĩ). Tuyệt đối KHÔNG sử dụng lookbehind để tránh bị nuốt chữ hoặc đơ trên điện thoại (Safari/iOS)!"
  },
  {
    id: "dialogue",
    name: "💬 Bọc Hội Thoại (Nháy Kép)",
    find: "\"([^\\n\"]+)\"",
    replace: "<span class=\"thoai\">\"$1\"</span>",
    flags: "g",
    description: "Tô điểm các câu thoại được đặt trong dấu ngoặc kép hàng loạt."
  },
  {
    id: "action",
    name: "⭐ Bọc Hành Động (Dấu Sao)",
    find: "\\*([^*]+)\\*",
    replace: "<span class=\"hanhdong\">*$1*</span>",
    flags: "g",
    description: "Định dạng các câu miêu tả cử động, hành vi, bối cảnh trong cặp dấu sao."
  },
  {
    id: "thought",
    name: "🔮 Bọc Suy Nghĩ (Ngoặc Đơn)",
    find: "\\(([^)]+)\\)",
    replace: "<span class=\"suy_nghi\">($1)</span>",
    flags: "g",
    description: "Bọc câu độc thoại nội tâm hoặc suy nghĩ nằm trong dấu ngoặc đơn."
  }
];

const DEFAULT_TEST_INPUT = `Trăng tròn như gương, tâm tư trong trẻo
"Gọi taxi tới hiện trường nhanh nhất có thể!"
*Nàng khẽ cúi đầu, lòng đầy băn khoăn.*
Bên ngoài cửa sổ kính mờ đục, cơn mưa phùn trút xuống rào rào vô cảm.`;

// Progressive compression helpers for QuotaExceeded recovery
const pruneHistoryBackups = (valueStr: string, level: number): string => {
  try {
    const arr = JSON.parse(valueStr);
    if (!Array.isArray(arr)) return valueStr;
    const pruned = arr.map((item: any, index: number) => {
      if (!item) return item;
      const newItem = { ...item };
      if (level === 1) {
        if (index >= 2 && Array.isArray(newItem.messages)) {
          newItem.messages = newItem.messages.slice(-5).map((m: any) => {
            if (m && typeof m.content === "string" && m.content.length > 1000) {
              return { ...m, content: m.content.slice(0, 1000) + "\n\n*[Lịch sử rút gọn để tránh quá tải]*" };
            }
            return m;
          });
        }
      } else if (level === 2) {
        if (index >= 1 && Array.isArray(newItem.messages)) {
          newItem.messages = []; // Clear older messages completely, they can load from backend
        }
      } else if (level === 3) {
        if (Array.isArray(newItem.messages)) {
          newItem.messages = newItem.messages.slice(-2).map((m: any) => {
            if (m && typeof m.content === "string" && m.content.length > 250) {
              return { ...m, content: m.content.slice(0, 250) + "\n\n*[Thu gọn tối đa]*" };
            }
            return m;
          });
        }
      }
      return newItem;
    });
    return JSON.stringify(pruned);
  } catch (err) {
    console.error("[SYS] Error pruning backups:", err);
    return valueStr;
  }
};

const pruneMessagesList = (valueStr: string, level: number): string => {
  try {
    const messages = JSON.parse(valueStr);
    if (!Array.isArray(messages)) return valueStr;
    let limit = 30;
    let charLimit = 2000;
    if (level === 2) {
      limit = 15;
      charLimit = 1000;
    } else if (level === 3) {
      limit = 8;
      charLimit = 400;
    }
    const sliced = messages.slice(-limit).map((m: any) => {
      if (m && typeof m.content === "string" && m.content.length > charLimit) {
        return { ...m, content: m.content.slice(0, charLimit) + "\n\n*[Rút gọn dữ liệu]*" };
      }
      return m;
    });
    return JSON.stringify(sliced);
  } catch (err) {
    console.error("[SYS] Error pruning messages:", err);
    return valueStr;
  }
};

const safeLocalStorage = {
  getItem: (key: string): string | null => {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      console.warn("Storage access denied:", e);
      return null;
    }
  },
  setItem: (key: string, value: string): void => {
    try {
      // Proactive protection: If files metadata or context exceed 1.5MB, do not saturate localStorage.
      // Keep it in React memory for the active session and print a warning.
      if ((key === "ais_files" || key === "ais_context") && value.length > 1.5 * 1024 * 1024) {
        console.warn(`[SYS] Bỏ qua sao lưu '${key}' xuống localStorage do kích thước quá lớn (${(value.length / 1024 / 1024).toFixed(2)} MB), tránh làm đầy bộ nhớ đệm.`);
        return;
      }
      localStorage.setItem(key, value);
    } catch (e: any) {
      console.warn("Storage write failed:", e);

      // Reactive protection: In case of QuotaExceededError or general storage saturation:
      const isQuotaError = 
        (e instanceof DOMException && (
          e.name === 'QuotaExceededError' ||
          e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
          e.code === 22 ||
          e.code === 1014
        )) || (e && typeof e.message === 'string' && (
          e.message.indexOf("quota") !== -1 ||
          e.message.indexOf("Quota") !== -1 ||
          e.message.indexOf("exceeded") !== -1 ||
          e.message.indexOf("Exceeded") !== -1
        ));

      if (isQuotaError) {
        console.warn(`[SYS] localStorage đầy khi lưu trữ '${key}'. Đang dọn dẹp để giải phóng bộ nhớ...`);
        try {
          // Phase 1: Clear non-essential large strings
          localStorage.removeItem("ais_context");
          localStorage.removeItem("ais_files");
          
          try {
            localStorage.setItem(key, value);
            console.log(`[SYS] Giải phóng bộ nhớ phụ thành công! Đã lưu trữ '${key}'.`);
            return;
          } catch (retryError) {
            console.warn(`[SYS] Vẫn thiếu bộ nhớ sau khi dọn dẹp phụ. Bắt đầu nén dữ liệu gốc...`);
          }

          // Phase 2: Apply multi-level pruning
          let prunedValue = value;
          if (key === "ais_chat_history_backups") {
            for (let level = 1; level <= 3; level++) {
              try {
                prunedValue = pruneHistoryBackups(prunedValue, level);
                localStorage.setItem(key, prunedValue);
                console.log(`[SYS] Nộp lưu thành công lịch sử lưu đã nén cấp độ ${level}!`);
                return;
              } catch (pruneErr) {
                console.warn(`[SYS] Nén lịch sử lưu cấp độ ${level} vẫn không đáp ứng.`);
              }
            }
          } else if (key === "ais_messages") {
            for (let level = 1; level <= 3; level++) {
              try {
                prunedValue = pruneMessagesList(prunedValue, level);
                localStorage.setItem(key, prunedValue);
                console.log(`[SYS] Nộp lưu thành công Dòng tin nén cấp độ ${level}!`);
                return;
              } catch (pruneErr) {
                console.warn(`[SYS] Nén Dòng tin cấp độ ${level} vẫn chưa đủ.`);
              }
            }
          }
          console.error("[SYS] Không thể cứu vãn dù đã giải phóng các kho lưu trữ phụ phụ & nén tối đa.");
        } catch (recoverErr) {
          console.error("[SYS] Đột phá phục hồi thất bại:", recoverErr);
        }
      }
    }
  },
  removeItem: (key: string): void => {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.warn("Storage remove denied:", e);
    }
  }
};

export default function App() {
  const [selectedPresetId, setSelectedPresetId] = useState("chinh-van");
  const [stFind, setStFind] = useState("^(\\s*[^*\"\\s[\\]][^\\r\\n]*)$");
  const [stReplace, setStReplace] = useState("<p class=\"chinh_van\">$1</p>");
  const [stFlags, setStFlags] = useState("gm");
  const [stTestInput, setStTestInput] = useState(DEFAULT_TEST_INPUT);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [messages, setMessages] = useState<Message[]>(() => {
    try {
      const saved = safeLocalStorage.getItem("ais_messages");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Error parsing messages from localStorage:", e);
      return [];
    }
  });
  const [inputValue, setInputValue] = useState(() => {
    return safeLocalStorage.getItem("ais_input_value") || "";
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const [files, setFiles] = useState<FileMeta[]>(() => {
    try {
      const saved = safeLocalStorage.getItem("ais_files");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Error parsing files from localStorage:", e);
      return [];
    }
  });
  const [context, setContext] = useState(() => {
    const saved = safeLocalStorage.getItem("ais_context");
    return saved ? saved : "";
  });
  const [serverStatus, setServerStatus] = useState<"idle" | "checking" | "online" | "offline">("idle");
  const [serverMetadata, setServerMetadata] = useState<any>(null);
  
  const [showSettings, setShowSettings] = useState(false);
  const [useCustomModel, setUseCustomModel] = useState(() => {
    const saved = safeLocalStorage.getItem("ais_use_custom");
    return saved === "true";
  });
  const [customBaseUrl, setCustomBaseUrl] = useState(() => {
    return safeLocalStorage.getItem("ais_base_url") || "https://api.openai.com/v1";
  });
  const [customApiKey, setCustomApiKey] = useState(() => {
    return safeLocalStorage.getItem("ais_api_key") || "";
  });
  const [customModelId, setCustomModelId] = useState(() => {
    return safeLocalStorage.getItem("ais_model_id") || "gpt-4o";
  });
  const [nsfwEnabled, setNsfwEnabled] = useState(() => {
    return safeLocalStorage.getItem("ais_nsfw") === "true";
  });
  const [customMaxTokens, setCustomMaxTokens] = useState<number>(() => {
    const saved = safeLocalStorage.getItem("ais_max_tokens");
    return saved ? parseInt(saved, 10) : 4096;
  });
  const [customMinTokens, setCustomMinTokens] = useState<number | "">(() => {
    const saved = safeLocalStorage.getItem("ais_min_tokens");
    return saved && saved !== "" ? parseInt(saved, 10) : "";
  });
  const [autoRetryEnabled, setAutoRetryEnabled] = useState(() => {
    const saved = safeLocalStorage.getItem("ais_auto_retry");
    return saved === null ? true : saved === "true";
  });
  const [autoRetryMin, setAutoRetryMin] = useState<number>(() => {
    const saved = safeLocalStorage.getItem("ais_auto_retry_min");
    return saved ? parseInt(saved, 10) : 1;
  });
  const [autoRetryMax, setAutoRetryMax] = useState<number>(() => {
    const saved = safeLocalStorage.getItem("ais_auto_retry_max");
    return saved ? parseInt(saved, 10) : 3;
  });
  const [retryStateText, setRetryStateText] = useState("");
  const [availableModels, setAvailableModels] = useState<string[]>([]);
  const [connectionStatus, setConnectionStatus] = useState<"idle" | "testing" | "success" | "error">("idle");
  const [connectionMsg, setConnectionMsg] = useState("");
  
  const [activeMainTab, setActiveMainTab] = useState<"config" | "chat" | "files">("chat");

  // Tab handling state
  const [activeTab, setActiveTab] = useState<'code' | 'file' | 'preview'>(() => {
    return (safeLocalStorage.getItem("ais_active_tab") as any) || 'code';
  });
  const [viewFileName, setViewFileName] = useState<string>('');
  const [viewFileContent, setViewFileContent] = useState<string>('');
  
  interface SelectedImage {
    file: File;
    preview: string;
  }
  const [selectedImages, setSelectedImages] = useState<SelectedImage[]>([]);
  const [imageError, setImageError] = useState<string>("");
  const [uploadError, setUploadError] = useState<string>("");

  // States to prevent application UI lag by folding long chat histories
  const [historySummary, setHistorySummary] = useState<string>(() => {
    return safeLocalStorage.getItem("ais_history_summary") || "";
  });
  const [showAllHistory, setShowAllHistory] = useState<boolean>(false);
  const [lastSummarizedCount, setLastSummarizedCount] = useState<number>(0);

  // --- REINFORCED CHAT BACKUPS SYSTEM (10 MOST RECENT SESSIONS) ---
  interface ChatSessionBackup {
    id: string;
    timestamp: string;
    messageCount: number;
    preview: string;
    messages: Message[];
    historySummary?: string;
  }

  const [backups, setBackups] = useState<ChatSessionBackup[]>(() => {
    try {
      const saved = safeLocalStorage.getItem("ais_chat_history_backups");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      console.error("Error loading chat backups from localStorage:", e);
      return [];
    }
  });

  const [currentSessionId, setCurrentSessionId] = useState<string>(() => {
    let saved = safeLocalStorage.getItem("ais_current_session");
    if (!saved) {
      saved = Date.now().toString();
      safeLocalStorage.setItem("ais_current_session", saved);
    }
    return saved;
  });

  const [workspaceFiles, setWorkspaceFiles] = useState<string[]>([]);
  const [pendingChanges, setPendingChanges] = useState<any[]>([]);
  
  const fetchWorkspaceList = async () => {
    try {
      const res = await fetch('/ais-api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'workspace_list', sessionId: currentSessionId, messages: [] }) });
      const data = await res.json();
      if (data.files) setWorkspaceFiles(data.files);
    } catch(e) {}
  };

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/ais-api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'workspace_pending', sessionId: currentSessionId, messages: [] }) });
        const data = await res.json();
        if (data.pendingChanges) setPendingChanges(data.pendingChanges);
      } catch(e) {}
    }, 2000);
    return () => clearInterval(interval);
  }, [currentSessionId]);
  
  useEffect(() => {
    if (activeMainTab === "files") {
      fetchWorkspaceList();
    }
  }, [activeMainTab, currentSessionId]);

  const handleConfirmWrite = async (id: string, action: 'accept' | 'reject') => {
    try {
      await fetch('/ais-api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'workspace_confirm', pendingChangeId: id, confirmAction: action, messages: [] })
      });
      setPendingChanges(prev => prev.filter(c => c.id !== id));
      if (activeMainTab === "files") fetchWorkspaceList();
    } catch(e) {}
  };


  const [showBackupsPanel, setShowBackupsPanel] = useState<boolean>(false);

  // Save currentSessionId to localStorage whenever it changes
  useEffect(() => {
    safeLocalStorage.setItem("ais_current_session", currentSessionId);
  }, [currentSessionId]);

  // Synchronize current messages to the backups queue
  useEffect(() => {
    if (messages.length === 0) return;

    const handler = setTimeout(() => {
      setBackups(prevBackups => {
        const now = new Date();
        const timeStr = now.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
        const dateStr = now.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
        const formattedTimestamp = `${timeStr} ngày ${dateStr}`;

        const firstUser = messages.find(m => m.role === "user");
        let previewText = firstUser ? firstUser.content : "Cuộc trò chuyện chưa có tóm tắt";
        if (previewText.startsWith("[LỆNH TỐI CAO]:")) {
          previewText = previewText.replace("[LỆNH TỐI CAO]:", "").trim();
        }
        if (previewText.length > 55) {
          previewText = previewText.slice(0, 55) + "...";
        }

        const existingIndex = prevBackups.findIndex(b => b.id === currentSessionId);
        const updatedBackup: ChatSessionBackup = {
          id: currentSessionId,
          timestamp: formattedTimestamp,
          messageCount: messages.length,
          preview: previewText,
          messages: [...messages],
          historySummary: historySummary
        };

        let newBackups = [...prevBackups];
        if (existingIndex !== -1) {
          // Update details, move to top
          newBackups.splice(existingIndex, 1);
          newBackups.unshift(updatedBackup);
        } else {
          // Add as new backup to top
          newBackups.unshift(updatedBackup);
        }

        // Clip to top 10 items
        if (newBackups.length > 10) {
          newBackups = newBackups.slice(0, 10);
        }

        safeLocalStorage.setItem("ais_chat_history_backups", JSON.stringify(newBackups));
        return newBackups;
      });
    }, 800);

    return () => clearTimeout(handler);
  }, [messages, currentSessionId, historySummary]);

  const restoreBackup = (backupId: string) => {
    const backup = backups.find(b => b.id === backupId);
    if (!backup) return;
    setCurrentSessionId(backup.id);
    setMessages(backup.messages);
    setHistorySummary(backup.historySummary || "");
    setLastSummarizedCount(Math.max(0, backup.messages.length - 5));
    setShowAllHistory(false);
    
    safeLocalStorage.setItem("ais_messages", JSON.stringify(backup.messages));
    safeLocalStorage.setItem("ais_current_session", backup.id);
    safeLocalStorage.setItem("ais_history_summary", backup.historySummary || "");
  };

  const deleteBackup = (backupId: string) => {
    setBackups(prev => {
      const filtered = prev.filter(b => b.id !== backupId);
      safeLocalStorage.setItem("ais_chat_history_backups", JSON.stringify(filtered));
      if (currentSessionId === backupId) {
        // If the active session is deleted, start a fresh session ID so they aren't bound to a deleted id
        setCurrentSessionId(Date.now().toString());
      }
      return filtered;
    });
  };

  const wipeAllBackups = async () => {
    setBackups([]);
    safeLocalStorage.removeItem("ais_chat_history_backups");
    const newSessionId = Date.now().toString();
    setCurrentSessionId(newSessionId);
    setMessages([]);
    setHistorySummary("");
    setLastSummarizedCount(0);
    safeLocalStorage.removeItem("ais_messages");
    safeLocalStorage.removeItem("ais_history_summary");
    safeLocalStorage.setItem("ais_current_session", newSessionId);

    try {
      await apiFetch("/ais-api/sync-backups", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          backups: [],
          currentSessionId: newSessionId,
          messages: [],
          historySummary: "",
          isWipe: true
        })
      });
      console.log("[SYS] Đã gửi yêu cầu dọn sạch hoàn toàn lịch sử lưu bản lưu ở Máy chủ.");
    } catch (e) {
      console.warn("[SYS] Không thể dọn dẹp lịch sử lưu trên Máy chủ (Bỏ qua do mạng):", e);
    }
  };

  const exportBackups = () => {
    try {
      if (backups.length === 0) {
        alert("Không gian chat trống rỗng, không có phiên trò chuyện lưu trữ để xuất!");
        return;
      }
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backups));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `ChatHistory_${Date.now()}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (e: any) {
      alert("Không thể xuất bản lưu: " + e.message);
    }
  };

  const handleImportBackupsClick = () => {
    importBackupsRef.current?.click();
  };

  const importBackups = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const imported = JSON.parse(text);
        if (Array.isArray(imported)) {
          const valid = imported.every(b => b && b.id && b.timestamp && Array.isArray(b.messages));
          if (!valid) {
            throw new Error("Cấu trúc bản lưu truyền nhập không đúng định dạng chuẩn trò chuyện.");
          }

          setBackups(prev => {
            const map = new Map<string, ChatSessionBackup>();
            prev.forEach(b => { if (b && b.id) map.set(b.id, b); });
            imported.forEach(b => { if (b && b.id) map.set(b.id, b); });
            const merged = Array.from(map.values());
            merged.sort((a, b) => String(b.id).localeCompare(String(a.id)));
            const sliced = merged.slice(0, 15);
            safeLocalStorage.setItem("ais_chat_history_backups", JSON.stringify(sliced));
            return sliced;
          });

          if (imported[0]) {
            const latest = imported[0];
            setCurrentSessionId(latest.id);
            setMessages(latest.messages);
            setHistorySummary(latest.historySummary || "");
            setLastSummarizedCount(Math.max(0, latest.messages.length - 5));
            setShowAllHistory(false);
            safeLocalStorage.setItem("ais_messages", JSON.stringify(latest.messages));
            safeLocalStorage.setItem("ais_current_session", latest.id);
            safeLocalStorage.setItem("ais_history_summary", latest.historySummary || "");
          }

          alert("✨ Đã kết hợp bộ nhớ tóm tắt thành công! Toàn bộ chương hồi trò chuyện đã được sáp nhập.");
        } else {
          throw new Error("bản lưu truyền nhập phải là danh sách các phiên trò chuyện.");
        }
      } catch (err: any) {
        alert("💥 Xử lý bản lưu thất bại: " + err.message);
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };
  // -------------------------------------------------------------

  const fileInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const importBackupsRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Persistence Effects - reinforced to save unconditionally so no loss ever
  useEffect(() => {
    safeLocalStorage.setItem("ais_messages", JSON.stringify(messages));
  }, [messages]);

  useEffect(() => {
    safeLocalStorage.setItem("ais_files", JSON.stringify(files));
  }, [files]);

  useEffect(() => {
    safeLocalStorage.setItem("ais_context", context);
  }, [context]);

  useEffect(() => {
    safeLocalStorage.setItem("ais_active_tab", activeTab);
  }, [activeTab]);

  useEffect(() => {
    safeLocalStorage.setItem("ais_history_summary", historySummary);
  }, [historySummary]);

  useEffect(() => {
    const handler = setTimeout(() => {
      safeLocalStorage.setItem("ais_input_value", inputValue);
    }, 500);
    return () => clearTimeout(handler);
  }, [inputValue]);

  const updateHistorySummaryIfNeeded = async (allMessages: Message[], forceAI: boolean = false) => {
    const oldMessagesCount = allMessages.length - 5;
    if (oldMessagesCount <= 0) {
      setHistorySummary("");
      setLastSummarizedCount(0);
      return;
    }

    if (oldMessagesCount === lastSummarizedCount && !forceAI) {
      return;
    }

    const oldHistory = allMessages.slice(0, -5);
    let structuredText = "";
    oldHistory.forEach((m) => {
      const prefix = m.role === 'user' ? "Người dùng yêu cầu" : "Trợ lý trả lời";
      let content = m.content;
      const codeRegex = /```[\s\S]*?```/g;
      const fileMatch = content.match(/tệp mới:\s*([^\n(]+)/i);
      const fileInfo = fileMatch ? ` [Tải tệp: ${fileMatch[1].trim()}]` : "";
      
      content = content.replace(codeRegex, "[Mã nguồn hoặc Sổ Thẻ Nhân Vật]");
      if (content.length > 250) {
        content = content.slice(0, 250) + "...";
      }
      structuredText += `- ${prefix}${fileInfo}: ${content}\n`;
    });

    setLastSummarizedCount(oldMessagesCount);

    const fallbackSummary = `[NHẬT KÝ LINH PHÁP (Tự động hiển thị)]: \n${structuredText}`;
    
    if (!forceAI) {
      setHistorySummary(fallbackSummary);
      return;
    }

    setHistorySummary(`[ĐANG TINH LUYỆN BẰNG LLM TIÊN NHÂN...] \n\n${fallbackSummary}`);

    try {
      const compressPrompt: Message[] = [
        {
          role: "user",
          content: `Vui lòng tóm tắt lịch sử trò chuyện này bằng tiếng Việt dưới phong cách chuyên nghiệp, thân thiện của trợ lý. Hãy nêu bật cực kỳ ngắn gọn các yêu cầu, lỗi đã được giải quyết (fix), và mã nguồn nào đã kết hợp để lưu giữ dấu ấn hệ thống. Không viết mã nguồn dài dòng, tối đa 3-5 câu.\n\nNhật ký đối thoại:\n${structuredText}`
        }
      ];
      
      const compressed = await generateChat(compressPrompt, "", {
        enabled: useCustomModel,
        baseUrl: customBaseUrl,
        apiKey: customApiKey,
        modelId: customModelId,
        nsfw: nsfwEnabled,
        maxTokens: customMaxTokens,
        minTokens: typeof customMinTokens === "number" ? customMinTokens : undefined
      }, "");
      
      const finalSummary = `[NHẬT KÝ LINH PHÁP - CÁC FIX ĐÃ THỰC HIỆN]:\n${compressed.trim()}\n\n[BẢN TIN CHI TIẾT]:\n${structuredText}`;
      setHistorySummary(finalSummary);
    } catch (err: any) {
      console.warn("Lỗi đồng bộ tóm tắt bằng LLM, dùng bản tóm tắt tự động:", err);
      const errorMsg = err?.message || String(err);
      const fallbackSummaryWithError = `[NHẬT KÝ LINH PHÁP - CÁC FIX ĐÃ THỰC HIỆN (Bản tự động - Gặp lỗi AI: ${errorMsg})]: \n${structuredText}`;
      setHistorySummary(fallbackSummaryWithError);
    }
  };

  // Tự động kích hoạt khi có hơn 5 tin nhắn và hệ thống không bận (chỉ lưu tóm tắt dạng danh sách nhanh không tốn API)
  useEffect(() => {
    const oldMessagesCount = messages.length - 5;
    if (messages.length > 5 && !isGenerating) {
      if (oldMessagesCount !== lastSummarizedCount) {
        const timer = setTimeout(() => {
          updateHistorySummaryIfNeeded(messages, false);
        }, 1200);
        return () => clearTimeout(timer);
      }
    } else if (messages.length <= 5) {
      setHistorySummary("");
      setLastSummarizedCount(0);
    }
  }, [messages.length, isGenerating, lastSummarizedCount]);

  useEffect(() => {
    const handler = setTimeout(() => {
      safeLocalStorage.setItem("ais_use_custom", String(useCustomModel));
      safeLocalStorage.setItem("ais_base_url", customBaseUrl);
      safeLocalStorage.setItem("ais_api_key", customApiKey);
      safeLocalStorage.setItem("ais_model_id", customModelId);
      safeLocalStorage.setItem("ais_nsfw", String(nsfwEnabled));
      safeLocalStorage.setItem("ais_max_tokens", String(customMaxTokens));
      safeLocalStorage.setItem("ais_min_tokens", String(customMinTokens));
      safeLocalStorage.setItem("ais_auto_retry", String(autoRetryEnabled));
      safeLocalStorage.setItem("ais_auto_retry_min", String(autoRetryMin));
      safeLocalStorage.setItem("ais_auto_retry_max", String(autoRetryMax));
    }, 1000);
    return () => clearTimeout(handler);
  }, [useCustomModel, customBaseUrl, customApiKey, customModelId, nsfwEnabled, customMaxTokens, customMinTokens, autoRetryEnabled, autoRetryMin, autoRetryMax]);

  const getBaseUrl = () => {
    let url = customBaseUrl.trim().replace(/\/$/, "");
    if (!url.includes('/v1') && !url.includes('/chat/completions')) url += '/v1';
    url = url.replace(/\/chat\/completions$/, "");
    return url;
  };

  const apiFetch = async (endpoint: string, options?: RequestInit) => {
    // Standardize to absolute path within the same origin (relative to site root)
    let path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const method = options?.method?.toUpperCase() || 'GET';
    
    // Use relative fetch - browser handles origin automatically
    let finalUrl = path;
    if (method === 'GET') {
      finalUrl += (path.includes('?') ? '&' : '?') + `t=${Date.now()}`;
    }

    console.log(`--- [DEBUG FETCH] --- ${method} ${finalUrl}`);

    try {
      const res = await fetch(finalUrl, {
        ...options,
        headers: {
          'Accept': 'application/json',
          ...options?.headers,
        }
      });

      const contentType = res.headers.get("content-type");
      const xAisServer = res.headers.get("X-Ais-Server");

       if (!res.ok) {
        if (contentType?.includes("application/json")) {
          const errData = await res.json();
          throw new Error(errData.error || `Lỗi Thiên Đạo (${res.status})`);
        }
        const text = await res.text();
        if (text.includes("Cookie check") || text.includes("<!doctype html") || text.includes("<!DOCTYPE html") || contentType?.includes("text/html")) {
          throw new Error("hệ thống yêu cầu xác thực Dữ liệu (Cookie check) hoặc Iframe bị chặn. Vui lòng bấm MỞ TRÊN TAB MỚI ở đầu trang.");
        }
        const serverSource = xAisServer ? `(Nguồn: ${xAisServer})` : "(Nguồn: Môi trường ngoài hệ thống)";
        console.warn(`Error response from ${finalUrl}:`, text.slice(0, 500));
        throw new Error(`Lỗi hệ thống từ ${serverSource} (${res.status}): ${text.slice(0, 100)}...`);
      }

      if (!contentType?.includes("application/json")) {
         const text = await res.text();
         if (text.includes("Cookie check") || text.includes("<!doctype html") || text.includes("<!DOCTYPE html") || contentType?.includes("text/html")) {
           throw new Error("hệ thống yêu cầu xác thực Dữ liệu (Cookie check) hoặc Iframe bị chặn. Vui lòng bấm MỞ TRÊN TAB MỚI ở đầu trang.");
         }
         const serverSource = xAisServer ? `(Nguồn: ${xAisServer})` : "(Nguồn: Môi trường ngoài hệ thống)";
         console.error(`Non-JSON response from ${finalUrl}:`, text.slice(0, 500));
         throw new Error(`Phản hồi từ ${serverSource} không phải tinh thạch (JSON). Có thể do xung đột định hướng (Routing) hoặc bị Cache kết giới. Vui lòng bấm MỞ TRÊN TAB MỚI để bứt phá.`);
      }

      return res.json();
    } catch (error: any) {
      console.error("[SYS] apiFetch error caught:", error);
      const errMsg = error.message || String(error);
      if (errMsg.includes("Failed to fetch") || errMsg.includes("fetch failed") || errMsg.includes("Load failed") || errMsg.includes("NetworkError")) {
        throw new Error("hệ thống không thể kết nối tới máy chủ backend (Failed to fetch). Việc này thường xảy ra do Iframe bị chặn kết nối chéo hoặc Cookie bị chặn. Vui lòng bấm MỞ TRÊN TAB MỚI tại thanh công cụ ở đỉnh đầu trang để vượt qua kết giới này!");
      }
      throw error;
    }
  };

  // --- REINFORCED CHAT SYNC SYSTEM (CLIENT & SERVER PEER-TO-PEER SYNC) ---
  const [isInitialSyncCompleted, setIsInitialSyncCompleted] = useState<boolean>(false);

  useEffect(() => {
    const loadAndSyncWithServer = async () => {
      try {
        console.log("[SYS] Khởi động đồng bộ Hồi Châu với Backend...");
        const response = await apiFetch("/ais-api/sync-backups");
        if (response) {
          const serverBackups = response.backups || [];
          const serverSessionId = response.currentSessionId;
          const serverMessages = response.messages || [];
          const serverHistorySummary = response.historySummary || "";

          // 1. Get client backups from localStorage
          let localBackups: ChatSessionBackup[] = [];
          try {
            const saved = safeLocalStorage.getItem("ais_chat_history_backups");
            localBackups = saved ? JSON.parse(saved) : [];
          } catch (e) {
            console.error("[SYS] Lỗi đọc backups từ localStorage:", e);
          }

          // 2. Merge local and server backups by ID
          const map = new Map<string, ChatSessionBackup>();
          serverBackups.forEach((b: ChatSessionBackup) => {
            if (b && b.id) map.set(b.id, b);
          });
          localBackups.forEach((b: ChatSessionBackup) => {
            if (b && b.id) {
              const existing = map.get(b.id);
              if (!existing || (b.messageCount || 0) >= (existing.messageCount || 0)) {
                map.set(b.id, b);
              }
            }
          });

          const finalMergedBackups = Array.from(map.values());
          finalMergedBackups.sort((a, b) => String(b.id).localeCompare(String(a.id)));
          const slicedBackups = finalMergedBackups.slice(0, 10);

          setBackups(slicedBackups);
          safeLocalStorage.setItem("ais_chat_history_backups", JSON.stringify(slicedBackups));

          // 3. Resolve active session & messages
          let localMessages: Message[] = [];
          try {
            const savedMsg = safeLocalStorage.getItem("ais_messages");
            localMessages = savedMsg ? JSON.parse(savedMsg) : [];
          } catch (e) {}

          let activeSessionId = currentSessionId;
          let activeMessages = messages.length > 0 ? messages : localMessages;
          let activeSummary = historySummary;

          // If local active messages are empty or shorter, and server has messages
          if (activeMessages.length === 0 && serverMessages.length > 0) {
            console.log("[SYS] Đã khôi phục đối thoại từ Server:", serverMessages.length);
            activeSessionId = serverSessionId || currentSessionId;
            activeMessages = serverMessages;
            activeSummary = serverHistorySummary;
          } else if (serverMessages.length > activeMessages.length && serverSessionId === currentSessionId) {
            console.log("[SYS] Máy chủ có bản trò chuyện đầy đủ hơn, nâng cấp trạng thái client.");
            activeMessages = serverMessages;
            activeSummary = serverHistorySummary;
          }

          if (activeSessionId !== currentSessionId) {
            setCurrentSessionId(activeSessionId);
            safeLocalStorage.setItem("ais_current_session", activeSessionId);
          }
          
          setMessages(activeMessages);
          safeLocalStorage.setItem("ais_messages", JSON.stringify(activeMessages));
          
          setHistorySummary(activeSummary);
          safeLocalStorage.setItem("ais_history_summary", activeSummary);

          setLastSummarizedCount(Math.max(0, activeMessages.length - 5));
        }
      } catch (error) {
        console.warn("[SYS] Đồng bộ ban đầu gặp lỗi (Bỏ qua do mạng/kết giới):", error);
      } finally {
        setIsInitialSyncCompleted(true);
      }
    };

    loadAndSyncWithServer();
  }, []);

  // Post back to server in real-time when conversation changes
  useEffect(() => {
    if (!isInitialSyncCompleted) return;

    const handler = setTimeout(async () => {
      try {
        await apiFetch("/ais-api/sync-backups", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            backups,
            currentSessionId,
            messages,
            historySummary
          })
        });
        console.log("[SYS] Đã đồng bộ an toàn lịch sử hiện tại và lịch sử lưu bản lưu tới Server.");
      } catch (err) {
        console.warn("[SYS] Lỗi đồng bộ thời gian thực:", err);
      }
    }, 1200);

    return () => clearTimeout(handler);
  }, [messages, backups, currentSessionId, historySummary, isInitialSyncCompleted]);

  const handleTestConnection = async () => {
    setConnectionStatus("testing");
    setConnectionMsg("Đang truyền tống dữ liệu để dò xét hệ thống...");
    try {
      const data = await apiFetch('ais-api/proxy-models', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          baseUrl: customBaseUrl,
          apiKey: customApiKey
        })
      });
      if (data.data) {
        setConnectionStatus("success");
        setConnectionMsg("✨ Hệ thống kết nối thành công! Đã sẵn sàng hoạt động.");
      } else {
        throw new Error("Phản hồi không phải là tinh thạch (chuẩn OpenAI).");
      }
    } catch (err: any) {
      setConnectionStatus("error");
      setConnectionMsg(`💥 Tẩu hoả nhập ma: ${err.message}`);
    }
  };

  const handleLoadModels = async () => {
    setConnectionStatus("testing");
    setConnectionMsg("Đang hút linh căn (Models) từ hệ thống...");
    try {
      const data = await apiFetch('ais-api/proxy-models', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          baseUrl: customBaseUrl,
          apiKey: customApiKey
        })
      });
      if (data.data && Array.isArray(data.data)) {
        const models = data.data.map((m: any) => String(m.id));
        setAvailableModels(models);
        setConnectionStatus("success");
        setConnectionMsg(`✨ Đã cắn nuốt thành công ${models.length} linh căn! Có thể chọn ở ô bên dưới (Click đúp hoặc gõ).`);
        if (models.length > 0 && !models.includes(customModelId)) {
          setCustomModelId(models[0]);
        }
      } else {
        throw new Error("Định dạng model không đúng, không đúng chuẩn OpenAI.");
      }
    } catch (err: any) {
      setConnectionStatus("error");
      setConnectionMsg(`💥 Bạo thể: ${err.message}`);
    }
  };

  const resizeImage = (file: File, maxWidth: number = 1024, maxHeight: number = 1024, quality: number = 0.85): Promise<{ file: File; preview: string }> => {
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          let width = img.width;
          let height = img.height;

          if (width > maxWidth || height > maxHeight) {
            if (width > height) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            } else {
              width = Math.round((width * maxHeight) / height);
              height = maxHeight;
            }
          }

          const canvas = document.createElement("canvas");
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(img, 0, 0, width, height);
          }

          const dataUrl = canvas.toDataURL("image/jpeg", quality);
          
          try {
            const arr = dataUrl.split(",");
            const mime = arr[0].match(/:(.*?);/)?.[1] || "image/jpeg";
            const bstr = atob(arr[1]);
            let n = bstr.length;
            const u8arr = new Uint8Array(n);
            while (n--) {
              u8arr[n] = bstr.charCodeAt(n);
            }
            
            const compressedFile = new File([u8arr], file.name.replace(/\.[^/.]+$/, "") + ".jpg", { type: mime });
            resolve({
              file: compressedFile,
              preview: dataUrl
            });
          } catch (err) {
            resolve({ file, preview: e.target?.result as string });
          }
        };
        img.onerror = () => {
          resolve({ file, preview: e.target?.result as string });
        };
        img.src = e.target?.result as string;
      };
      reader.onerror = () => {
        resolve({ file, preview: "" });
      };
      reader.readAsDataURL(file);
    });
  };

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImageError("");
    const files = Array.from(e.target.files || []);
    const validImages = files.filter(f => f.type.startsWith('image/'));
    
    if (validImages.length === 0) return;

    if (selectedImages.length + validImages.length > 5) {
      setImageError("Lỗi: hệ thống chỉ chứa được tối đa 5 ảnh cùng lúc.");
      const allowedCount = 5 - selectedImages.length;
      if (allowedCount <= 0) {
        if (imageInputRef.current) imageInputRef.current.value = "";
        return;
      }
      validImages.splice(allowedCount);
    }

    // Process and resize all select images concurrently
    const resizedResults = await Promise.all(
      validImages.map(file => resizeImage(file, 1024, 1024, 0.85))
    );

    setSelectedImages(prev => [
      ...prev,
      ...resizedResults
    ]);

    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const removeSelectedImage = (index: number) => {
    setImageError("");
    setSelectedImages(prev => prev.filter((_, idx) => idx !== index));
    if (imageInputRef.current) imageInputRef.current.value = "";
  };

  const handleRunViewFile = async (f: FileMeta) => {
    setViewFileName(f.name);
    if (f.name.toLowerCase().endsWith('.png') || f.name.toLowerCase().endsWith('.jpg') || f.name.toLowerCase().endsWith('.jpeg') || f.type.startsWith('image/')) {
      setViewFileContent("// File ảnh nhị phân. Hệ thống không thể hiển thị ảnh trực tiếp ở đây, vui lòng đọc các đoạn code / text.");
    } else if (f.content) {
      setViewFileContent(f.content);
    } else {
      setViewFileContent("// Nội dung tệp tin đã bị thất lạc trong hệ thống (Reload). Vui lòng tải lại tệp.");
    }
  };

  const checkServerHealth = async () => {
    setServerStatus("checking");
    try {
      const data = await apiFetch("ais-api/health");
      setServerStatus("online");
      setServerMetadata(data);
    } catch (err: any) {
      console.error("Server Health Check Fail:", err);
      setServerStatus("offline");
    }
  };

  // Check health on mount or manual reload, but NOT on every local state change to prevent double re-rendering lag
  useEffect(() => {
    checkServerHealth();
  }, []);

  // Set default view file when activeTab is 'file'
  useEffect(() => {
    if (activeTab === 'file' && files.length > 0 && !viewFileName) {
      handleRunViewFile(files[0]);
    }
  }, [activeTab, files, viewFileName]);

  const latestHtml = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'assistant') {
        const match = /```(?:html|xml)\n([\s\S]*?)```/.exec(messages[i].content);
        if (match) return match[1];
      }
    }
    return `
      <div style="display: flex; height: 100vh; align-items: center; justify-content: center; font-family: sans-serif; background: #111; color: #888;">
        <p>Trợ lý chưa xuất hiện đoạn HTML nào ở tin nhắn gần nhất. Khởi bẩm ngay để xuất code HTML đi!</p>
      </div>
    `;
  }, [messages]);

  const parsedSandboxHtml = useMemo(() => {
    try {
      if (!stFind) {
        return <div className="text-zinc-300 font-sans leading-relaxed whitespace-pre-wrap">{stTestInput}</div>;
      }
      
      const regex = new RegExp(stFind, stFlags);
      const processedHtml = stTestInput.replace(regex, stReplace);
      const paragraphs = processedHtml.split("\n");
      
      return paragraphs.map((p, idx) => {
        if (!p.trim()) return <div key={idx} className="h-2" />;
        
        let customClass = "text-zinc-400 leading-relaxed font-sans mb-1.5 inline-block";
        if (p.includes('class="chinh_van"')) {
          customClass = "text-[#f1f1f5] bg-white/[0.01] border-l-2 border-indigo-500 leading-relaxed font-sans px-2.5 py-1.5 rounded-r block my-1 shadow-sm";
        } else if (p.includes('class="thoai"')) {
          customClass = "text-cyan-400 font-sans font-medium italic block mb-1.5";
        } else if (p.includes('class="hanhdong"')) {
          customClass = "text-amber-300 italic font-mono text-[12px] block mb-1";
        } else if (p.includes('class="suy_nghi"')) {
          customClass = "text-purple-400 italic block mb-1.5";
        }
        
        const cleanText = p.replace(/<[^>]+>/g, "");
        return (
          <div key={idx} className={customClass}>
            {cleanText}
          </div>
        );
      });
    } catch(e: any) {
      return <div className="text-rose-400 font-mono text-xs">💥 Lỗi Regex: {e.message}</div>;
    }
  }, [stFind, stFlags, stTestInput, stReplace]);

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isGenerating]);

  const extractSillyTavernDataClient = async (file: File): Promise<string | null> => {
    try {
      const buffer = await file.arrayBuffer();
      const view = new DataView(buffer);
      
      const sig = [137, 80, 78, 71, 13, 10, 26, 10];
      if (buffer.byteLength < 8) return null;
      for (let i = 0; i < 8; i++) {
        if (view.getUint8(i) !== sig[i]) return null;
      }

      const decoder = new TextDecoder("utf-8");
      let offset = 8;
      while (offset < buffer.byteLength) {
        if (offset + 8 > buffer.byteLength) break;
        const length = view.getUint32(offset, false);
        
        const typeBytes = new Uint8Array(buffer, offset + 4, 4);
        const type = Array.from(typeBytes).map(b => String.fromCharCode(b)).join("");
        
        offset += 8;

        if (type === 'tEXt' || type === 'iTXt') {
          const chunkData = new Uint8Array(buffer, offset, length);
          const nullIdx = chunkData.indexOf(0);
          if (nullIdx !== -1) {
            const keyword = decoder.decode(chunkData.subarray(0, nullIdx));
            if (keyword === 'chara' || keyword === 'ccard') {
              let textData = decoder.decode(chunkData.subarray(nullIdx + 1));
              if (textData.startsWith('{')) {
                return textData;
              }
              try {
                return atob(textData);
              } catch (e) {
                try {
                  const b64 = decodeURIComponent(escape(atob(textData)));
                  return b64;
                } catch (e2) {}
              }
              return textData;
            }
          }
        }
        offset += length + 4;
      }
    } catch (e) {
      console.error("Lỗi khi giải mã PNG chunk phía trình duyệt:", e);
    }
    return null;
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    // Giới hạn 10MB cho mỗi một tệp (1 file)
    const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
    const oversizedFiles = selectedFiles.filter(f => f.size > MAX_FILE_SIZE);
    
    if (oversizedFiles.length > 0) {
      const names = oversizedFiles.map(f => f.name).join(", ");
      setUploadError(`Vượt giới hạn dung lượng! Tệp vượt giới hạn 10MB: ${names}. Vui lòng cung cấp tệp nhỏ hơn hoặc bằng 10MB để hệ thống kịp thời xử lý!`);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setIsUploading(true);
    setUploadError("");

    try {
      const results = await Promise.all(selectedFiles.map(async file => {
        let content = '';
        const isLikelyText = /\.(ts|tsx|js|jsx|json|txt|md|css|html|yaml|yml|xml|char|vob|rp|ini|log|csv|py|c|cpp|h|hpp|sh|bat)$/i.test(file.name) || 
                            file.type.startsWith('text/') || 
                            file.type === 'application/json' ||
                            file.type === 'application/javascript';

        if (file.name.toLowerCase().endsWith('.png')) {
          const charaJson = await extractSillyTavernDataClient(file);
          if (charaJson) {
            content = `[SillyTavern Card Data Extracted]:\n${charaJson}`;
          } else {
            content = `[Binary PNG file ignored.]`;
          }
        } else if (isLikelyText || file.size < MAX_FILE_SIZE) {
          try {
            content = await file.text();
            if (!isLikelyText && content.includes('\u0000')) {
              content = `[Binary file detected and skipped to avoid pollution.]`;
            }
          } catch (e) {
            content = `[Error reading file as text: ${e instanceof Error ? e.message : String(e)}]`;
          }
        } else {
          content = `[Dung lượng quá lớn hơn 10MB hoặc là file nhị phân phức tạp, Trợ lý xin phép dời gót bỏ qua để giữ vững pháp trận.]`;
        }

        return { name: file.name, size: file.size, type: file.type, content };
      }));

      // Add to files state
      setFiles(prev => [...prev, ...results]);

      // Concatenate content to context
      const newContext = results.map(r => `File: [${r.name}]\nContent:\n${r.content}\n---`).join('\n\n');
      setContext(prev => prev + (prev ? "\n\n" : "") + newContext);

      // Auto-notify the AI/User that new files are absorbed
      const names = selectedFiles.map(f => f.name).join(", ");
      const totalSize = (selectedFiles.reduce((acc, f) => acc + f.size, 0) / 1024).toFixed(1);
      setMessages(prev => [...prev, { 
        role: "assistant", 
        content: `✅ **Đã xử lý tệp mới:** ${names} (${totalSize} KB)\n\nĐã đọc và ghi nhớ nội dung mã nguồn bạn vừa gửi. Bạn muốn hỗ trợ việc gì tiếp theo? ` 
      }]);
    } catch (error: any) {
      console.error("Error analyzing files client-side:", error);
      setUploadError(error.message || "Lỗi khi phân tích tệp.");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeFile = (index: number) => {
    const newFiles = files.filter((_, i) => i !== index);
    setFiles(newFiles);
    // If all files are removed, clear the context. 
    // Otherwise, we'd need to re-analyze all remaining files to be accurate.
    if (newFiles.length === 0) {
      setContext("");
    } else {
      // Small notice that context might be stale
      console.warn("Một tệp đã bị xóa, nhưng dữ liệu (context) cũ vẫn còn lưu giữ. Hãy 'Xóa Chat' nếu muốn làm mới hoàn toàn.");
    }
  };

  const clearAllFiles = () => {
    setFiles([]);
    setContext("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    safeLocalStorage.removeItem("ais_files");
    safeLocalStorage.removeItem("ais_context");
    setMessages(prev => [...prev, { role: "assistant", content: "✨ **Đã xoá xong.** Lịch sử trò chuyện cũ đã được xoá. trợ lý sẵn sàng bắt đầu cuộc trò chuyện mới." }]);
  };

  const clearChat = () => {
    const newSessionId = Date.now().toString();
    setCurrentSessionId(newSessionId);
    setMessages([]);
    setHistorySummary("");
    setLastSummarizedCount(0);
    setShowAllHistory(false);
    safeLocalStorage.removeItem("ais_messages");
    safeLocalStorage.removeItem("ais_history_summary");
    safeLocalStorage.setItem("ais_current_session", newSessionId);
  };

  const handleSend = async (forcedCommand?: string) => {
    const textToSend = forcedCommand || inputValue;
    if (!textToSend.trim() && selectedImages.length === 0) return;
    if (isGenerating) return;

    let userMsg: Message = { role: "user", content: textToSend };

    if (selectedImages.length > 0) {
      setIsGenerating(true);
      try {
        const imageParts = await Promise.all(
          selectedImages.map(async (img) => {
            const reader = new FileReader();
            const base64Promise = new Promise<string>((resolve, reject) => {
              reader.onload = () => {
                const result = reader.result as string;
                resolve(result.split(',')[1]);
              };
              reader.onerror = reject;
              reader.readAsDataURL(img.file);
            });
            const base64Data = await base64Promise;
            return {
              inlineData: {
                mimeType: img.file.type,
                data: base64Data
              }
            };
          })
        );
        userMsg.parts = [
          { text: textToSend },
          ...imageParts
        ];
      } catch (err) {
        console.error("Image processing error:", err);
      }
    }

    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    if (!forcedCommand) setInputValue("");
    setSelectedImages([]);
    setImageError("");
    setIsGenerating(true);
    setRetryStateText("");

    const isRetryEnabled = autoRetryEnabled;
    const minVal = Number(autoRetryMin) || 1;
    const maxVal = Number(autoRetryMax) || 3;
    const targetRetries = isRetryEnabled ? maxVal : 0;
    
    let attempts = 0;
    let success = false;
    let lastError: any = null;
    let finalResult = "";

    try {
      while (attempts <= targetRetries) {
        try {
          if (attempts > 0) {
            setRetryStateText(`hệ thống tắc nghẽn, tự động thử lại lần thứ ${attempts}/${targetRetries}...`);
            console.log(`[SYS] Initiating auto-retry attempt ${attempts}/${targetRetries} for main chat stream.`);
          }
          finalResult = await generateChat(newMessages, context, {
            enabled: useCustomModel,
            baseUrl: customBaseUrl,
            apiKey: customApiKey,
            modelId: customModelId,
            nsfw: nsfwEnabled,
            maxTokens: customMaxTokens,
            minTokens: typeof customMinTokens === "number" ? customMinTokens : undefined
          }, historySummary);
          success = true;
          break;
        } catch (error: any) {
          lastError = error;
          const errorMsg = (error.message || String(error)).toLowerCase();
          console.error(`[SYS] API failed on attempt ${attempts}/${targetRetries}. Error:`, error.message || error);
          
          if (isRetryEnabled && attempts < targetRetries) {
            attempts++;
            const isRateLimit = errorMsg.includes("429") || errorMsg.includes("rate limit") || errorMsg.includes("limit") || errorMsg.includes("quá tải") || errorMsg.includes("tốc độ") || errorMsg.includes("次/分钟") || errorMsg.includes("速率限制");
            const isBadGateway = errorMsg.includes("502") || errorMsg.includes("503") || errorMsg.includes("504") || errorMsg.includes("bad gateway") || errorMsg.includes("timeout") || errorMsg.includes("quá hạn") || errorMsg.includes("tắc nghẽn");

            let baseDelay = 1500;
            let titleType = "Dữ liệu yếu";

            if (isRateLimit) {
              titleType = "Đạt giới hạn máy chủ (Tốc độ tối đa)";
              // Rate limit needs a large delay, e.g., 6 seconds on first retry, 12 seconds on second, etc. To clear windows.
              baseDelay = 6000 * attempts;
              if (baseDelay < 6000) baseDelay = 6000;
            } else if (isBadGateway) {
              titleType = "hệ thống gián đoạn tạm thời (Gateway overloaded)";
              baseDelay = 2500 * Math.pow(1.8, attempts);
            } else {
              baseDelay = 1500 * attempts;
            }

            const backoffMs = baseDelay + Math.floor(Math.random() * 800);
            console.warn(`[SYS] Scheduled automatic retry ${attempts}/${targetRetries} in ${backoffMs}ms due to: ${error.message || error}`);
            
            // Ticking countdown in the UI
            const totalSeconds = Math.ceil(backoffMs / 1000);
            for (let sec = totalSeconds; sec > 0; sec--) {
              setRetryStateText(`Truyền tin thất bại do: ${error.message || "Bất ổn"}. Khởi động phép thử phục hồi (${attempts}/${targetRetries}) sau ${sec} giây...`);
              await new Promise(resolve => setTimeout(resolve, 1000));
            }
          } else {
            console.warn(`[SYS] Retry threshold reached or retry disabled. Exiting retry loop.`);
            break;
          }
        }
      }

      if (success) {
        setMessages([...newMessages, { role: "assistant", content: finalResult }]);
      } else {
        throw lastError || new Error("Máy chủ không phản hồi.");
      }
    } catch (error: any) {
      console.error("[SYS] Direct chat error caught:", error);
      const isRetryTriggered = attempts > 0;
      const retryDetails = `\n\n*(hệ thống Hồi Phục: Tự động thử lại = ${isRetryEnabled ? "BẬT" : "TẮT"}, Số lần thử tối đa đã định: ${targetRetries} lần, Đã thử lại: ${attempts}/${targetRetries} lần bất thành)*`;
      const errorContent = `### ❌ Lỗi truyền tin\n**Cảnh báo hệ thống:** \`${error.message || "Không xác định"}\`\n\nBạn hãy kiểm tra lại API Key hoặc đường truyền mạng.${retryDetails}`;
      setMessages([...newMessages, { role: "assistant", content: errorContent }]);
    } finally {
      setIsGenerating(false);
      setRetryStateText("");
    }
  };

  const handleCommand = () => {
    if (!inputValue.trim()) return;
    handleSend(`[LỆNH TỐI CAO]: ${inputValue}`);
  };

  const handleContinueWork = () => {
    handleSend("Hãy tiếp tục công việc dựa trên các file (tệp) đã tải lên.");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-screen w-full bg-[var(--bg)] text-[var(--text-primary)] overflow-hidden font-sans">
      <header className="h-20 flex justify-between items-center px-10 border-b border-[var(--border)] shrink-0">
        <div className="flex items-center gap-4">
          <div className="text-2xl font-bold tracking-tighter serif-title uppercase">
            CODE<span className="text-[var(--accent)]">FLOW</span>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span className={cn("w-2 h-2 rounded-full animate-pulse", useCustomModel ? "bg-amber-500" : "bg-emerald-500")} />
          Model: {useCustomModel ? customModelId || "Custom Model" : "Gemini 3.1 Pro (Thinking Mode)"}
        </div>
      </header>

      <main className="flex-1 flex flex-col min-h-0 px-4 lg:px-10 py-4 lg:py-8">
        {/* Mobile Main Tabs */}
        <div className="lg:hidden flex border-b border-[var(--border)] mb-6 shrink-0 overflow-x-auto custom-scrollbar">
          <button onClick={() => setActiveMainTab('config')} className={cn("px-4 py-3 text-[10px] font-bold whitespace-nowrap uppercase tracking-wider transition-all", activeMainTab === 'config' ? "text-[var(--accent)] border-b-2 border-[var(--accent)]" : "text-[var(--text-secondary)] opacity-60 hover:opacity-100")}>Cấu hình</button>
          <button onClick={() => setActiveMainTab('chat')} className={cn("px-4 py-3 text-[10px] font-bold whitespace-nowrap uppercase tracking-wider transition-all", activeMainTab === 'chat' ? "text-[var(--accent)] border-b-2 border-[var(--accent)]" : "text-[var(--text-secondary)] opacity-60 hover:opacity-100")}>Chat & Code</button>
          <button onClick={() => setActiveMainTab('files')} className={cn("px-4 py-3 text-[10px] font-bold whitespace-nowrap uppercase tracking-wider transition-all", activeMainTab === 'files' ? "text-[var(--accent)] border-b-2 border-[var(--accent)]" : "text-[var(--text-secondary)] opacity-60 hover:opacity-100")}>Danh sách Tệp</button>
        </div>

        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[280px_1fr_280px] gap-8 min-h-0">
        {/* Left Column Configs */}
        <section className={cn("flex-col gap-5 overflow-y-auto custom-scrollbar pr-1 pb-1 min-h-0", activeMainTab === 'config' ? "flex" : "hidden lg:flex")}>
          {/* Configurations Card */}
          <div className="glass-card rounded-2xl p-4 flex flex-col shrink-0">
            <div 
              className="flex justify-between items-center cursor-pointer group" 
              onClick={() => setShowSettings(!showSettings)}
            >
              <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.1em] text-[var(--text-secondary)] font-bold group-hover:text-[var(--text-primary)] transition-colors">
                <Settings2 size={14} className="opacity-40 group-hover:opacity-100" />
                <span>Cấu hình API bên ngoài</span>
              </div>
              {showSettings ? <ChevronUp size={14} className="opacity-40" /> : <ChevronDown size={14} className="opacity-40" />}
            </div>
            
            <div className={cn("overflow-hidden transition-all duration-300 ease-in-out", showSettings ? "max-h-[800px] mt-4 opacity-100" : "max-h-0 opacity-0")}>
              <div className="space-y-4">
                <label className="flex items-center gap-2 text-[13px] font-semibold cursor-pointer">
                  <input 
                    type="checkbox" 
                    checked={useCustomModel}
                    onChange={(e) => setUseCustomModel(e.target.checked)}
                    className="accent-[var(--accent)]"
                  />
                  Sử dụng OpenAI-Compatible API
                </label>
                
                <div className={cn("space-y-3 transition-opacity", useCustomModel ? "opacity-100" : "opacity-40 pointer-events-none")}>
                  <div className="space-y-1.5 flex flex-col">
                    <label className="text-[10px] uppercase text-[var(--text-secondary)] font-bold">Base URL (Endpoint)</label>
                    <input 
                      value={customBaseUrl}
                      onChange={(e) => setCustomBaseUrl(e.target.value)}
                      placeholder="https://api.openai.com/v1"
                      className="bg-[#050505] border border-[var(--border)] rounded-lg p-2 text-[13px] focus:outline-none focus:border-[var(--accent)] font-mono"
                    />
                  </div>
                  <div className="space-y-1.5 flex flex-col">
                    <label className="text-[10px] uppercase text-[var(--text-secondary)] font-bold">API Key (Tùy chọn)</label>
                    <input 
                      type="password"
                      value={customApiKey}
                      onChange={(e) => setCustomApiKey(e.target.value)}
                      placeholder="sk-..."
                      className="bg-[#050505] border border-[var(--border)] rounded-lg p-2 text-[13px] focus:outline-none focus:border-[var(--accent)] font-mono"
                    />
                  </div>

                  <div className="flex items-center gap-2 mt-1">
                    <button 
                      onClick={handleTestConnection}
                      disabled={connectionStatus === 'testing'}
                      className="flex-1 bg-[var(--border)] hover:bg-white/10 rounded pt-1.5 pb-1.5 text-[10px] font-bold text-[var(--text-primary)] transition-all flex items-center justify-center gap-1 uppercase disabled:opacity-50"
                    >
                      <Network size={12}/> Thí Thuật (Test)
                    </button>
                    <button 
                      onClick={handleLoadModels}
                      disabled={connectionStatus === 'testing'}
                      className="flex-1 bg-[var(--bg)] border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)] rounded pt-1.5 pb-1.5 text-[10px] font-bold text-[var(--text-secondary)] transition-all flex items-center justify-center gap-1 uppercase disabled:opacity-50"
                    >
                      <ListTree size={12}/> Tải Models
                    </button>
                  </div>

                  {connectionMsg && (
                    <div className={cn(
                      "text-[11px] px-3 py-2 rounded-lg border leading-relaxed",
                      connectionStatus === 'success' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400" : 
                      connectionStatus === 'error' ? "bg-rose-500/10 border-rose-500/20 text-rose-400" : 
                      "bg-amber-500/10 border-amber-500/20 text-amber-400"
                    )}>
                      {connectionStatus === 'testing' ? <Loader2 size={12} className="inline animate-spin mr-1 -mt-0.5"/> : null}
                      {connectionMsg}
                    </div>
                  )}

                  <div className="space-y-1.5 flex flex-col">
                    <label className="text-[10px] uppercase text-[var(--text-secondary)] font-bold">Model ID / Model ID</label>
                    <input 
                      list="available-models-list"
                      value={customModelId}
                      onChange={(e) => setCustomModelId(e.target.value)}
                      placeholder="Gõ tên hoặc chọn (nếu đã tải)..."
                      className="bg-[#050505] border border-[var(--border)] rounded-lg p-2 text-[13px] focus:outline-none focus:border-[var(--accent)] font-mono"
                    />
                    <datalist id="available-models-list">
                      {availableModels.map(m => (
                        <option key={m} value={m} />
                      ))}
                    </datalist>
                  </div>

                  <div className="grid grid-cols-2 gap-3.5 mt-2">
                    <div className="space-y-1.5 flex flex-col">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase text-[var(--text-secondary)] font-bold">Min Tokens (Khai Đầu)</label>
                        <span className="text-[9px] text-cyan-400 font-mono">{customMinTokens === "" ? "Bản Sơ" : customMinTokens}</span>
                      </div>
                      <input 
                        type="number"
                        min="0"
                        value={customMinTokens}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomMinTokens(val === "" ? "" : parseInt(val, 10));
                        }}
                        placeholder="Mặc định..."
                        className="bg-[#050505] border border-[var(--border)] rounded-lg p-2 text-[13px] focus:outline-none focus:border-[var(--accent)] font-mono"
                      />
                    </div>
                    
                    <div className="space-y-1.5 flex flex-col">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] uppercase text-[var(--text-secondary)] font-bold">Max Tokens (Cực Hạn)</label>
                        <span className="text-[9px] text-cyan-400 font-mono">{customMaxTokens}</span>
                      </div>
                      <input 
                        type="number"
                        min="1"
                        max="32768"
                        value={customMaxTokens}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCustomMaxTokens(val === "" ? 4096 : parseInt(val, 10));
                        }}
                        placeholder="Mặc định (4096)..."
                        className="bg-[#050505] border border-[var(--border)] rounded-lg p-2 text-[13px] focus:outline-none focus:border-[var(--accent)] font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* NSFW Toggle Card */}
          <div className="glass-card rounded-2xl p-4 flex flex-col shrink-0">
             <label className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.1em] text-[var(--text-secondary)] font-bold group-hover:text-rose-500 transition-colors">
                  <Flame size={14} className="opacity-70 group-hover:opacity-100" />
                  <span>Chế độ Cấm Thuật (NSFW)</span>
                </div>
                <input 
                  type="checkbox" 
                  checked={nsfwEnabled}
                  onChange={(e) => setNsfwEnabled(e.target.checked)}
                  className="accent-rose-500 w-4 h-4 cursor-pointer"
                />
             </label>
             <div className="mt-2 text-[10px] text-slate-500 leading-relaxed">
               Cho phép trợ lý dịch thuật và tạo nội dung nhạy cảm, R18. Khuyến cáo chỉ dùng với API Custom (Uncensored).
             </div>
          </div>

          {/* Auto-Retry Toggle Card */}
          <div className="glass-card rounded-2xl p-4 flex flex-col shrink-0 gap-3">
             <label className="flex items-center justify-between cursor-pointer group">
                <div className="flex items-center gap-2 text-[11px] uppercase tracking-[0.1em] text-[var(--text-secondary)] font-bold group-hover:text-amber-500 transition-colors">
                  <RefreshCw size={13} className="opacity-70 group-hover:opacity-100 animate-spin-slow" />
                  <span>Tự động thử lại lệnh</span>
                </div>
                <input 
                  type="checkbox" 
                  checked={autoRetryEnabled}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAutoRetryEnabled(checked);
                    safeLocalStorage.setItem("ais_auto_retry", String(checked));
                  }}
                  className="accent-amber-500 w-4 h-4 cursor-pointer"
                />
             </label>
             <div className="text-[10px] text-slate-500 leading-relaxed">
               Khi dữ liệu truyền tin thất bại (Failed to fetch, 429, 400, 500, 504), hệ thống tự động phục hồi kết giới và gửi lại lệnh.
             </div>

             {autoRetryEnabled && (
               <div className="pt-2 border-t border-[var(--border)]/50 flex flex-col gap-2">
                 <div className="flex items-center justify-between">
                   <span className="text-[10px] uppercase font-bold text-slate-400">Dải Thử Lại (Min - Max):</span>
                   <span className="text-[11px] font-mono text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded-md">
                     {autoRetryMin} - {autoRetryMax} lần
                   </span>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-2 mt-1">
                   <div className="flex flex-col gap-1">
                     <span className="text-[9px] text-slate-500 font-bold uppercase">Tối thiểu (Min)</span>
                     <select
                       value={autoRetryMin}
                       onChange={(e) => {
                         const val = parseInt(e.target.value, 10);
                         setAutoRetryMin(val);
                         if (autoRetryMax < val) {
                           setAutoRetryMax(val);
                         }
                       }}
                       className="bg-[#050505] border border-[var(--border)] rounded-lg p-1.5 text-[11px] font-mono text-slate-300 focus:outline-none focus:border-[var(--accent)] cursor-pointer"
                     >
                       <option value={1}>1 lần</option>
                       <option value={2}>2 lần</option>
                       <option value={3}>3 lần</option>
                       <option value={4}>4 lần</option>
                     </select>
                   </div>

                   <div className="flex flex-col gap-1">
                     <span className="text-[9px] text-slate-500 font-bold uppercase">Tối đa (Max)</span>
                     <select
                       value={autoRetryMax}
                       onChange={(e) => {
                         const val = parseInt(e.target.value, 10);
                         setAutoRetryMax(val);
                         if (autoRetryMin > val) {
                           setAutoRetryMin(val);
                         }
                       }}
                       className="bg-[#050505] border border-[var(--border)] rounded-lg p-1.5 text-[11px] font-mono text-slate-300 focus:outline-none focus:border-[var(--accent)] cursor-pointer"
                     >
                       <option value={1}>1 lần</option>
                       <option value={2}>2 lần</option>
                       <option value={3}>3 lần</option>
                       <option value={4}>4 lần</option>
                       <option value={5}>5 lần</option>
                       <option value={6}>6 lần</option>
                       <option value={7}>7 lần</option>
                       <option value={8}>8 lần</option>
                       <option value={9}>9 lần</option>
                       <option value={10}>10 lần</option>
                     </select>
                   </div>
                 </div>
               </div>
             )}
          </div>
        
          {/* Launch Standalone Card - Phòng Tránh Mất Lịch Sử do Kiệt Giới Iframe */}
          <div className="bg-[#151210] border border-amber-600/30 shadow-[0_0_15px_rgba(245,158,11,0.06)] rounded-2xl p-4 flex flex-col shrink-0 gap-2.5" id="launch_standalone_card">
             <div className="text-[11px] uppercase tracking-[0.1em] text-amber-400 font-bold flex items-center gap-2">
               <ExternalLink size={13} className="text-amber-500 animate-pulse" />
               <span>Bứt Phá Kiết Giới (Launch App)</span>
             </div>
             
             <div className="text-[10px] text-slate-400 leading-relaxed bg-black/30 p-2.5 rounded-lg border border-amber-500/10 font-sans">
               ⚠️ <strong className="text-amber-300">Dữ liệu Cảnh Báo:</strong> Chạy trong Iframe nhúng khiến bộ nhớ đệm tự động bị xoá sạch khi đóng/tải lại tab. Hãy mở trên Tab Mới để trò chuyện độc lập, giữ lưu lịch sử vĩnh viễn!
             </div>

             <a 
               href={typeof window !== 'undefined' ? window.location.href : '#'}
               target="_blank"
               rel="noopener noreferrer"
               className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-gradient-to-r from-amber-500 to-amber-600 text-black hover:from-amber-400 hover:to-amber-500 font-sans font-bold rounded-xl text-center text-xs shadow-[0_3px_12px_rgba(245,158,11,0.2)] hover:shadow-[0_5px_18px_rgba(245,158,11,0.35)] transition-all cursor-pointer uppercase tracking-wider text-[11px] leading-tight"
               id="btn_launch_app_sidebar"
             >
               <ExternalLink size={12} className="stroke-[2.5]" />
               MỞ TRÊN TAB MỚI (LAUNCH APP)
             </a>
          </div>
          </section>

        {/* Center Main Tabbed Interface */}
        <section className={cn("flex-col min-h-0 glass-card rounded-2xl overflow-hidden shadow-2xl relative", activeMainTab === 'chat' ? "flex" : "hidden lg:flex")}>
          
          {/* Tabs Header */}
          <div className="flex border-b border-[var(--border)] bg-[#050505]/80 px-4 pt-3 gap-2 flex-shrink-0">
            <button 
              onClick={() => setActiveTab('code')}
              className={cn("px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider rounded-t-lg flex items-center gap-2 border border-b-0 transition-all", activeTab === 'code' ? "bg-[var(--surface)] text-[var(--accent)] border-[var(--border)]" : "bg-transparent text-[var(--text-secondary)] border-transparent hover:text-white")}
            >
              <Code2 size={13}/> Chat & Code
            </button>
            <button 
              onClick={() => { setActiveTab('file'); if(files.length > 0 && !viewFileName) handleRunViewFile(files[0]); }}
              className={cn("px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider rounded-t-lg flex items-center gap-2 border border-b-0 transition-all", activeTab === 'file' ? "bg-[var(--surface)] text-[var(--accent)] border-[var(--border)]" : "bg-transparent text-[var(--text-secondary)] border-transparent hover:text-white")}
            >
              <FileText size={13}/> Xem File
            </button>
            <button 
              onClick={() => setActiveTab('preview')}
              className={cn("px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider rounded-t-lg flex items-center gap-2 border border-b-0 transition-all", activeTab === 'preview' ? "bg-[var(--surface)] text-[var(--accent)] border-[var(--border)]" : "bg-transparent text-[var(--text-secondary)] border-transparent hover:text-white")}
            >
              <Layout size={13}/> Preview
            </button>
          </div>

          <div className="flex-1 overflow-hidden relative flex flex-col min-h-0">
            {activeTab === 'code' && (
              <div className="flex-1 flex flex-col min-h-0 relative">
                {/* Chat Header inside tab */}
                <div className="flex items-center justify-between px-6 py-2 border-b border-[var(--border)] bg-white/5 shrink-0">
                  <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--text-secondary)] uppercase tracking-widest">
                    <Terminal size={12} /> MÀN HÌNH CHAT
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button 
                      onClick={() => setShowBackupsPanel(!showBackupsPanel)}
                      className={cn(
                        "flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold rounded transition-all border font-sans uppercase tracking-wider",
                        showBackupsPanel 
                          ? "bg-amber-500/20 text-amber-300 border-amber-500/40" 
                          : "bg-white/5 text-slate-300 border-slate-800 hover:bg-white/10 hover:border-slate-700"
                      )}
                      title="bản lưu lịch sử - Lưu giữ an toàn 10 cuộc trò chuyện gần nhất"
                    >
                      <History size={11} className={cn("opacity-75", showBackupsPanel ? "animate-spin text-amber-400" : "")} />
                      LỊCH SỬ CHAT ({backups.length})
                    </button>
                    <button 
                      onClick={clearChat}
                      className="flex items-center gap-1.5 px-2 py-1 text-[10px] font-bold text-rose-400 hover:bg-rose-500/10 rounded transition-colors group"
                      title="Bắt đầu chương trò chuyện mới (Đoạn đối thoại hiện tại sẽ được tự động nén lại thành bản lưu lưu trữ)"
                    >
                      <Trash2 size={12} className="opacity-70 group-hover:opacity-100 text-rose-400" />
                      XÓA CHAT
                    </button>
                  </div>
                </div>

                {/* Embedded Iframe Warning Banner */}
                {typeof window !== 'undefined' && window.self !== window.top && (
                  <div className="bg-[#2a130f] border-b border-rose-900/40 px-6 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0 animate-in fade-in">
                    <div className="flex items-start gap-2.5 text-rose-200">
                      <AlertCircle size={15} className="text-rose-400 shrink-0 mt-0.5 animate-bounce" />
                      <div className="text-[10.5px] leading-relaxed">
                        <strong className="text-rose-300">💥 ỨNG DỤNG ĐANG CHẠY TRONG IFRAME BỊ GIỚI HẠN!</strong>
                        <p className="opacity-90 mt-0.5">
                          Trình duyệt sẽ <strong>tự động xoá sạch bộ nhớ tạm (reset lịch sử)</strong> khi bạn đóng hoặc tải lại tab nhúng này (do chính sách bảo mật iframe chéo trang). Hãy bấm <strong>"MỞ TRÊN TAB MỚI" (Launch App)</strong> ở góc trên bên phải để trò chuyện trực tiếp và giữ lưu vĩnh viễn không bao giờ mất!
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                      <button
                        type="button"
                        onClick={exportBackups}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-[9px] font-bold text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 border border-emerald-500/20 rounded transition-all uppercase tracking-wider bg-black/30"
                        title="Tải tệp JSON chứa toàn bộ Hồi Ký lưu trữ phòng thân"
                      >
                        <Download size={11} /> Xuất Hồi Ký Phòng Thân
                      </button>
                      <button
                        type="button"
                        onClick={handleImportBackupsClick}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-[9px] font-bold text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 border border-amber-500/20 rounded transition-all uppercase tracking-wider bg-black/30"
                        title="Kết hợp bản lưu đã lưu trước đây để phục hồi cuộc trò chuyện"
                      >
                        <Upload size={11} /> Nhập Hồi Ký
                      </button>
                    </div>
                  </div>
                )}

                {/* Reinforced Backups Panel Drawer */}
                {showBackupsPanel && (
                  <div className="bg-[#0b0b0d] border-b border-[var(--border)] px-6 py-4 flex flex-col gap-3 shrink-0 animate-in slide-in-from-top duration-300 text-left">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bookmark size={13} className="text-amber-400 animate-pulse" />
                        <span className="text-xs font-bold text-amber-400 tracking-wider uppercase">🌀 bản lưu lịch sử (Cơ chế Chống Mất Tích Lịch Sử)</span>
                        <span className="font-mono text-[8px] bg-amber-500/15 text-amber-300 border border-amber-500/25 px-1.5 py-0.5 rounded tracking-wide font-semibold uppercase shrink-0">Bảo toàn bộ nhớ</span>
                      </div>
                      {backups.length > 0 && (
                        <button
                          onClick={() => {
                            if (window.confirm("Bạn có chắc chắn muốn xoá toàn bộ lịch sử bản lưu? Thao tác này không thể hoàn tác!")) {
                              wipeAllBackups();
                            }
                          }}
                          className="text-[9px] font-bold text-rose-400/85 hover:text-rose-400 hover:bg-rose-500/10 border border-rose-500/20 px-2 py-0.5 rounded transition-all"
                        >
                          TẨY SẠCH HỒI KÝ
                        </button>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 leading-relaxed max-w-[850px]">
                      Hệ thống tự động lưu lại cuộc trò chuyện của bạn thành <strong>bản lưu lịch sử (lưu 10 lần gần nhất)</strong>. Mọi nội dung sửa lỗi và tệp đính kèm đều được giữ nguyên vẹn. Bạn có thể <strong>Khôi phục</strong> bất kỳ bản lưu nào hoặc bấm "Xoá Chat" để bắt đầu đoạn hội thoại mới mà không lo mất dữ liệu cũ!
                    </p>

                    {/* Quick Ex/Import Safeguard Belt */}
                    <div className="flex flex-wrap items-center gap-2 border-b border-slate-900/80 pb-2.5">
                      <button
                        type="button"
                        onClick={exportBackups}
                        className="flex items-center gap-1.5 px-3 py-1 text-[9px] font-bold text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 border border-emerald-500/20 rounded transition-all uppercase tracking-wider"
                        title="Tải toàn bộ lịch sử lưu bản lưu (Backups JSON) xuống thiết bị để dự phòng vĩnh viễn"
                      >
                        <Download size={11} /> Xuất Hồi Ký JSON (Sao Lưu Phòng Thân)
                      </button>
                      <button
                        type="button"
                        onClick={handleImportBackupsClick}
                        className="flex items-center gap-1.5 px-3 py-1 text-[9px] font-bold text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 border border-amber-500/20 rounded transition-all uppercase tracking-wider"
                        title="Chọn tệp bản lưu (JSON) đã sao lưu phía trước để khôi phục chương trò chuyện lập tức"
                      >
                        <Upload size={11} /> Nhập Hồi Ký JSON (Kết Hợp bộ nhớ tóm tắt)
                      </button>
                      <input 
                        type="file" 
                        ref={importBackupsRef} 
                        className="hidden" 
                        accept=".json" 
                        onChange={importBackups} 
                      />
                    </div>

                    {backups.length === 0 ? (
                      <div className="border border-dashed border-slate-800/80 rounded-lg p-5 text-center text-[10.5px] text-slate-500 font-mono">
                        Không gian chat trống rỗng. Hãy trò chuyện ít nhất 1 câu để trợ lý nén lại thành bản lưu lịch sử lưu vào bộ nhớ!
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[195px] overflow-y-auto custom-scrollbar pr-1 shadow-inner md:max-h-[220px]">
                        {backups.map((b) => {
                          const isActive = b.id === currentSessionId;
                          return (
                            <div 
                              key={b.id} 
                              className={cn(
                                "flex flex-col gap-1.5 p-2.5 rounded-lg border text-left transition-all relative group",
                                isActive 
                                  ? "bg-amber-500/5 border-amber-500/35 shadow-inner" 
                                  : "bg-black/20 border-slate-900/60 hover:bg-black/40 hover:border-slate-800"
                              )}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <div className={cn("w-1.5 h-1.5 rounded-full shrink-0", isActive ? "bg-amber-400 animate-pulse shadow-[0_0_8px_rgba(245,158,11,0.6)]" : "bg-slate-600")} />
                                  <span className="text-[9.5px] font-bold text-slate-300 font-mono tracking-tight shrink-0">{b.timestamp}</span>
                                  {isActive && <span className="text-[7.5px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1 py-0.2 rounded uppercase scale-90 tracking-wider">Hiện tại</span>}
                                </div>
                                <span className="text-[8.5px] text-[var(--accent)] font-bold shrink-0">{b.messageCount} chương trò chuyện</span>
                              </div>
                              <p className="text-[10px] text-slate-400 line-clamp-1 italic font-serif leading-relaxed pr-10">
                                "{b.preview}"
                              </p>
                              
                              <div className="flex items-center justify-end gap-1.5 mt-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => restoreBackup(b.id)}
                                  className={cn(
                                    "px-2 py-0.5 rounded text-[9px] font-bold transition-all border uppercase tracking-wider",
                                    isActive 
                                      ? "bg-amber-500/25 text-amber-200 border-amber-500/40 cursor-default" 
                                      : "bg-[var(--accent)]/10 hover:bg-[var(--accent)]/15 text-[var(--accent)] border-[var(--accent)]/20 hover:shadow"
                                  )}
                                  disabled={isActive}
                                >
                                  {isActive ? "Đang Trì Ngự" : "Khôi Phục"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteBackup(b.id)}
                                  className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/15 rounded transition-all ml-1 shrink-0"
                                  title="Xoá bản lưu này"
                                >
                                  <Trash2 size={11} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Chat Container */}
                <div 
                  ref={scrollRef}
                  className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6"
                >
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center opacity-30 gap-4">
                      <Terminal size={48} className="text-[var(--accent)] opacity-50" />
                      <p className="text-sm max-w-[300px] leading-relaxed">
                        Hệ thống đã sẵn sàng.<br/>Nhập mô tả của bạn để bắt đầu.
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Banner when history is folded */}
                      {messages.length > 5 && !showAllHistory && (
                        <div className="bg-[#0c0c0e]/90 border border-dashed border-slate-800 rounded-xl p-4 flex flex-col gap-3 text-xs text-slate-400 shadow-inner">
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2 font-bold text-[var(--accent)] uppercase tracking-wider">
                              <Files size={14} className="animate-pulse text-[var(--accent)]" />
                              <span>✨ hệ thống Thu Gọn ({messages.length - 5} đoạn hội thoại trước)</span>
                            </div>
                            <button 
                              onClick={() => setShowAllHistory(true)}
                              className="px-3 py-1 bg-white/5 hover:bg-[var(--accent)]/15 text-[var(--accent)] rounded border border-[var(--accent)]/25 transition-all font-bold uppercase tracking-wider text-[10px]"
                            >
                              📖 Khởi thông lịch sử
                            </button>
                          </div>
                          <p className="leading-relaxed text-slate-400">
                            Để bảo trì tốc độ của hệ thống (giảm lag hiển thị), đã thu gọn {messages.length - 5} đoạn hội thoại cũ vào bộ nhớ tóm tắt. Hệ thống vẫn tự động đọc lại nội dung sửa lỗi và tích hợp đầy đủ ngữ cảnh để tiếp tục hỗ trợ bạn!
                          </p>
                          {historySummary && (
                            <details className="cursor-pointer group">
                              <summary className="text-[10px] font-bold text-slate-500 group-hover:text-slate-300 transition-colors uppercase select-none flex items-center justify-between gap-1.5 list-none">
                                <span>▶ Click để xem bộ nhớ tóm tắt Tóm Tắt (AI Nhật Ký)</span>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    updateHistorySummaryIfNeeded(messages, true);
                                  }}
                                  className="px-2 py-0.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 rounded text-[9px] transition-all font-bold uppercase tracking-wider"
                                >
                                  ✨ Tinh Luyện AI
                                </button>
                              </summary>
                              <div className="mt-2 bg-black/40 rounded-lg p-3 text-[11px] font-mono border border-slate-900/60 leading-relaxed text-slate-400 max-h-[160px] overflow-y-auto custom-scrollbar whitespace-pre-line">
                                {historySummary}
                              </div>
                            </details>
                          )}
                        </div>
                      )}

                      {/* Control to re-fold when expanded */}
                      {messages.length > 5 && showAllHistory && (
                        <div className="flex justify-end pt-1">
                          <button 
                            onClick={() => setShowAllHistory(false)}
                            className="px-3 py-1.5 bg-rose-500/5 hover:bg-rose-500/15 text-rose-400 border border-rose-500/35 rounded-lg transition-all font-bold uppercase tracking-wider text-[10px] flex items-center gap-1.5"
                          >
                            ⚡ Thu gọn linh trận bảo trì (Giảm Lag)
                          </button>
                        </div>
                      )}

                      {/* Render visible set of messages */}
                      {(showAllHistory ? messages : messages.slice(-5)).map((msg, idx) => {
                        const originalIndex = showAllHistory ? idx : (messages.length - 5 + idx);
                        return (
                          <ChatMessage 
                            key={originalIndex} 
                            msg={msg} 
                            isLast={originalIndex === messages.length - 1} 
                          />
                        );
                      })}
                    </>
                  )}
                  
                  {isGenerating && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col gap-1.5 items-start">
                      <div className="flex items-center gap-2 text-[10px] uppercase font-bold text-[var(--text-secondary)] px-2">
                        <Bot size={12} className="text-[var(--accent)]" /> ĂN TẠP TIÊN TỬ
                      </div>
                      <div className="px-5 py-4 flex flex-col gap-2">
                        <div className="flex items-center gap-3 text-[14px] text-[var(--accent)] font-medium">
                          <Loader2 size={16} className="animate-spin" /> Đang vận công suy nghĩ và phân tích...
                        </div>
                        {retryStateText && (
                          <div className="text-[11px] text-amber-500 font-mono animate-pulse flex items-center gap-2 pl-7 mt-1">
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-amber-500 animate-ping shrink-0" />
                            <span>{retryStateText}</span>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </div>

                {/* Input Form Box */}
                <div className="glass-card m-4 rounded-xl shadow-lg shrink-0 flex flex-col p-2 space-y-2 focus-within:border-[var(--accent)]/50 transition-colors">
                   {selectedImages.length > 0 && (
                     <div className="px-3 pt-2 flex flex-col gap-2 border-b border-[var(--border)]/30 pb-2">
                       <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                         <span className="flex items-center gap-1.5">
                           <span className="animate-ping inline-block w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                           🔮 Hình ảnh đính kèm ({selectedImages.length}/5)
                         </span>
                         {imageError && <span className="text-rose-400 font-sans text-[10px] normal-case">{imageError}</span>}
                       </div>
                       <div className="flex items-center gap-3 flex-wrap">
                         {selectedImages.map((img, idx) => (
                           <div key={idx} className="flex items-center gap-2 bg-[#0c0c0e]/60 border border-[var(--border)]/70 rounded-lg p-1 pr-2.5 max-w-[185px] shadow-sm relative group overflow-hidden">
                             <div className="relative w-10 h-10 rounded overflow-hidden border border-[var(--border)] shrink-0">
                               <img src={img.preview} className="w-full h-full object-cover" />
                               <button 
                                 onClick={() => removeSelectedImage(idx)}
                                 className="absolute inset-0 bg-black/75 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-rose-400 hover:text-rose-300"
                                 title="Gỡ ảnh này"
                               >
                                 <Trash2 size={14} />
                                </button>
                             </div>
                             <span className="text-[10px] text-slate-300 font-mono truncate select-none">
                               {img.file.name}
                             </span>
                           </div>
                         ))}
                       </div>
                     </div>
                   )}
                   <textarea
                     value={inputValue}
                     onChange={(e) => setInputValue(e.target.value)}
                     onKeyDown={handleKeyDown}
                     placeholder="Nhập mô tả của bạn để bắt đầu..."
                     className="w-full bg-transparent border-none text-[14px] leading-relaxed resize-none focus:outline-none placeholder:text-slate-600 px-3 pt-2 min-h-[60px] max-h-[250px] custom-scrollbar"
                   />
                   <div className="flex justify-between items-center px-2 pb-1">
                     <div className="flex items-center gap-4">
                       <span className="text-[10px] font-mono text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                          <KeyboardKey>↵</KeyboardKey> Gửi
                       </span>
                       <button 
                         onClick={() => imageInputRef.current?.click()}
                         disabled={isGenerating}
                         className="text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors p-1"
                         title="Đính kèm ảnh (Image Vision - Tối đa 5 ảnh)"
                       >
                         <Image size={18} />
                       </button>
                       <input 
                         type="file" 
                         accept="image/*" 
                         className="hidden" 
                         ref={imageInputRef}
                         onChange={handleImageSelect}
                         multiple
                       />
                     </div>
                     <div className="flex items-center gap-2 flex-wrap">
                        {context && (
                           <button
                             onClick={handleContinueWork}
                             disabled={isGenerating}
                             title="Yêu cầu trợ lý tiếp tục làm việc dựa trên dữ liệu tệp"
                             className="bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded-lg px-2 py-1.5 flex items-center gap-1.5 text-[10px] font-bold transition-all whitespace-nowrap"
                           >
                             <Forward size={12} /> TIẾP TỤC
                           </button>
                        )}
                        <button
                          onClick={handleCommand}
                          disabled={!inputValue.trim() || isGenerating}
                          title="Gửi tin nhắn (Ưu tiên)"
                          className="bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 rounded-lg p-2.5 px-3 font-bold transition-all flex items-center gap-2 text-xs"
                        >
                          GỬI LỆNH <Sword size={14} />
                        </button>
                        <button
                          onClick={() => handleSend()}
                          disabled={!inputValue.trim() || isGenerating}
                          className="bg-[var(--accent)] hover:brightness-110 disabled:grayscale disabled:opacity-30 text-black rounded-lg uppercase tracking-widest p-2.5 px-4 font-bold transition-all flex items-center gap-2 text-xs active:scale-95"
                        >
                          GỬI <Send size={14} />
                        </button>
                     </div>
                   </div>
                </div>
              </div>
            )}

            {activeTab === 'file' && (
              <div className="flex h-full min-h-0 bg-[#050505]">
                {/* File List Pane */}
                <div className="w-[180px] shrink-0 border-r border-[var(--border)] bg-[#050505] p-2 flex flex-col h-full custom-scrollbar">
                  <div className="flex-1 overflow-y-auto space-y-1">
                    {files.map((f, i) => (
                      <button 
                        key={i}
                        onClick={() => handleRunViewFile(f)}
                        className={cn(
                          "w-full text-left px-3 py-2 text-[11px] font-mono rounded overflow-hidden text-ellipsis whitespace-nowrap transition-colors", 
                          viewFileName === f.name ? "bg-[var(--accent)]/20 text-[var(--accent)]" : "text-gray-400 hover:bg-white/5 hover:text-white"
                        )}
                      >
                        {f.name}
                      </button>
                    ))}
                    {files.length === 0 && (
                      <div className="text-[11px] opacity-40 p-4 text-center">Chưa có tệp nào.</div>
                    )}
                  </div>
                  
                  {files.length > 0 && (
                    <button 
                      onClick={clearAllFiles}
                      className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 text-[10px] font-bold text-rose-400 border border-rose-500/20 hover:bg-rose-500/10 rounded-lg transition-all uppercase tracking-wider"
                    >
                      <Trash2 size={12} /> TẨY LINH (XÓA HẾT)
                    </button>
                  )}
                </div>
                {/* File Content View */}
                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                  <pre className="text-[12px] font-mono text-gray-300 whitespace-pre-wrap break-all leading-relaxed">
                    {viewFileContent}
                  </pre>
                </div>
              </div>
            )}

            {activeTab === 'preview' && (
              <div className="w-full h-full bg-[#fafafa]">
                <iframe
                  srcDoc={latestHtml}
                  className="w-full h-full border-none"
                  sandbox="allow-scripts allow-forms allow-same-origin"
                />
              </div>
            )}

          </div>
        </section>

        {/* Right Column: Context Board */}
        <section className={cn("flex-col gap-5 overflow-y-auto custom-scrollbar pl-1 pb-1 min-h-0", activeMainTab === 'files' ? "flex" : "hidden lg:flex")}>
          {/* Current Workspace Files Panel */}
          <div className="glass-card rounded-xl border border-emerald-500/20 bg-black/40 overflow-hidden shrink-0">
            <div className="px-4 py-2 border-b border-white/5 flex items-center justify-between bg-emerald-500/5">
              <h3 className="text-[12px] font-bold text-emerald-400 flex items-center gap-2">
                <FolderOpen size={14} /> Workspace Hiện Tại
              </h3>
              <button onClick={fetchWorkspaceList} className="text-emerald-400/60 hover:text-emerald-400 transition-colors" title="Làm mới">
                <RefreshCcw size={12} />
              </button>
            </div>
            <div className="p-3">
              {workspaceFiles.length === 0 ? (
                <div className="text-center py-6 text-slate-500 text-[11px] italic">Workspace trống.</div>
              ) : (
                <div className="flex flex-col gap-2 max-h-[250px] overflow-y-auto custom-scrollbar">
                  {workspaceFiles.map(f => (
                    <div key={f} className="flex items-center gap-2 p-2 rounded bg-black/30 border border-white/5 hover:border-emerald-500/30 transition-colors text-[11px] text-slate-300 font-mono">
                      <FileText size={12} className="text-emerald-500/70 shrink-0" />
                      <span className="truncate break-all whitespace-pre-wrap">{f}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Context Card */}
          <div className="flex-1 min-h-[300px] glass-card rounded-2xl p-4 flex flex-col space-y-4">
            <div className="text-[11px] uppercase tracking-[0.1em] text-[var(--text-secondary)] font-bold flex justify-between items-center">
              <span>Danh sách tệp</span>
              <div className="flex items-center gap-3">
                {files.length > 0 && (
                  <button 
                    onClick={clearAllFiles}
                    className="text-rose-400 hover:text-rose-300 transition-colors flex items-center gap-1 text-[9px]"
                    title="Tẩy sạch toàn bộ tệp và Ngữ Cảnh"
                  >
                    <Trash2 size={10} /> TẨY LINH
                  </button>
                )}
                <div className="flex items-center gap-1 text-[var(--accent)] text-[9px]">
                  <Cpu size={10} /> {context.length > 0 ? `${(context.length / 1024).toFixed(1)} KB Dữ liệu` : "0 KB"}
                </div>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto custom-scrollbar space-y-2">
              {files.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-30 gap-3">
                  <Upload size={32} />
                  <div className="text-xs space-y-1">
                    <p>Kéo thả / Chọn tệp</p>
                  </div>
                </div>
              ) : (
                files.map((file, idx) => (
                  <motion.div 
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    key={`${file.name}-${idx}`} 
                    className="flex items-center justify-between bg-white/[0.03] border border-[var(--border)] px-3 py-2.5 rounded-lg group"
                  >
                    <div className="flex items-center gap-2 overflow-hidden">
                      <Code2 size={13} className="text-[var(--accent)] flex-shrink-0" />
                      <span className="text-[11px] font-mono truncate">{file.name}</span>
                    </div>
                    <button 
                      onClick={() => removeFile(idx)}
                      className="opacity-0 group-hover:opacity-100 p-1 text-rose-500 transition-all hover:bg-rose-500/10 rounded"
                    >
                      <Trash2 size={12} />
                    </button>
                  </motion.div>
                ))
              )}
            </div>

            {uploadError && (
              <div className="bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px] p-3 rounded-xl leading-relaxed space-y-2">
                <div className="font-semibold flex items-center gap-1">
                  <AlertCircle size={12} className="text-rose-400 shrink-0" />
                  <span>Lỗi truyền tệp</span>
                </div>
                <p className="break-words font-mono text-[10px] bg-[#000000]/20 p-1.5 rounded">{uploadError}</p>
              </div>
            )}

            <div 
              onClick={() => fileInputRef.current?.click()}
              className="mt-auto border border-dashed border-[var(--border)] p-4 rounded-xl text-center text-xs text-[var(--text-secondary)] cursor-pointer hover:bg-white/[0.02] hover:border-[var(--accent)] hover:text-[var(--accent)] transition-all flex flex-col items-center gap-2"
            >
              {isUploading ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              {isUploading ? "ĐANG HẤP THỤ..." : (
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold">Dâng thêm tệp</span>
                  <span className="text-[9px] opacity-70">(Hỗ trợ tối đa 10MB / file)</span>
                </div>
              )}
            </div>
            <input 
              type="file" 
              multiple 
              className="hidden" 
              ref={fileInputRef} 
              onChange={handleFileUpload}
            />
          </div>

          {/* Interactive SillyTavern Regex Assistant Card */}
          <div className="glass-card rounded-2xl p-4 flex flex-col gap-4 shrink-0">
            <div className="text-[11px] uppercase tracking-[0.1em] text-[var(--text-secondary)] font-bold flex justify-between items-center">
              <span>Cấu hình bọc thoại & chính văn</span>
              <span className="text-[9px] bg-rose-500/20 text-rose-400 px-1.5 py-0.5 rounded font-mono font-bold uppercase">SillyTavern iOS Fix</span>
            </div>

            <div className="text-xs text-slate-400 leading-relaxed bg-[#0c0c0e]/60 rounded-xl p-3 border border-[var(--border)]/70">
              💡 <span className="text-[var(--accent)] font-semibold">Tử Huyệt Hỗ Trợ:</span> Safari trên iOS và điện thoại <b className="text-rose-400 uppercase">không hỗ trợ lookbehind</b> <code className="text-xs text-rose-300 bg-black/40 px-1 py-0.5 rounded font-mono">(?&lt;=...)</code>. Nếu sử dụng lookbehind, bộ máy Regex sẽ bị lỗi cú pháp, làm <b className="text-rose-400">nuốt mất toàn bộ chính văn</b>!
              <div className="mt-2 text-[var(--text-primary)] font-semibold">Bí kíp: Dùng mốc neo đầu dòng <code className="text-[var(--accent)] text-xs font-mono">^</code> bọc cùng cờ <code className="text-emerald-400 text-xs font-mono">m</code> (Multiline), giải quyết tột cùng bài toán bọc thoại phẳng!</div>
            </div>

            <div className="space-y-1.5 flex flex-col">
              <label className="text-[10px] uppercase text-[var(--text-secondary)] font-bold">Danh sách Presets Cơ chế</label>
              <select 
                value={selectedPresetId}
                onChange={(e) => {
                  const preset = ST_PRESETS.find(p => p.id === e.target.value);
                  if (preset) {
                    setSelectedPresetId(preset.id);
                    setStFind(preset.find);
                    setStReplace(preset.replace);
                    setStFlags(preset.flags);
                  }
                }}
                className="bg-[#050505] border border-[var(--border)] rounded-lg p-2 text-xs focus:outline-none focus:border-[var(--accent)] font-semibold text-slate-300 cursor-pointer"
              >
                {ST_PRESETS.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div className="text-[11px] text-slate-500 leading-relaxed italic px-1">
              {ST_PRESETS.find(p => p.id === selectedPresetId)?.description}
            </div>

            <div className="space-y-3 bg-[#050505]/60 border border-[var(--border)]/55 p-3 rounded-xl">
              {/* Find Input */}
              <div className="space-y-1">
                <div className="flex justify-between items-center font-mono">
                  <span className="text-[9px] uppercase text-[var(--text-secondary)] font-bold">Search Regex (Mẫu Tìm)</span>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(stFind);
                      setCopiedField("find");
                      setTimeout(() => setCopiedField(null), 1500);
                    }}
                    className="text-[9px] text-[var(--accent)] hover:underline flex items-center gap-1 font-bold font-sans uppercase"
                  >
                    {copiedField === "find" ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
                    {copiedField === "find" ? "ĐÃ COPY" : "COPY"}
                  </button>
                </div>
                <input 
                  value={stFind} 
                  onChange={(e) => setStFind(e.target.value)}
                  className="w-full bg-[#030303] border border-zinc-900 rounded p-1.5 text-xs text-emerald-400 font-mono focus:outline-none focus:border-emerald-500/50"
                />
              </div>

              {/* Replace Input */}
              <div className="space-y-1">
                <div className="flex justify-between items-center font-mono">
                  <span className="text-[9px] uppercase text-[var(--text-secondary)] font-bold">Replace (Thay Thế)</span>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(stReplace);
                      setCopiedField("replace");
                      setTimeout(() => setCopiedField(null), 1500);
                    }}
                    className="text-[9px] text-[var(--accent)] hover:underline flex items-center gap-1 font-bold font-sans uppercase"
                  >
                    {copiedField === "replace" ? <Check size={10} className="text-emerald-400" /> : <Copy size={10} />}
                    {copiedField === "replace" ? "ĐÃ COPY" : "COPY"}
                  </button>
                </div>
                <input 
                  value={stReplace} 
                  onChange={(e) => setStReplace(e.target.value)}
                  className="w-full bg-[#030303] border border-zinc-900 rounded p-1.5 text-xs text-blue-400 font-mono focus:outline-none focus:border-blue-500/50"
                />
              </div>

              {/* Flags */}
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <span className="text-[9px] uppercase text-[var(--text-secondary)] font-bold font-mono block">Cờ (Flags)</span>
                  <input 
                    value={stFlags} 
                    onChange={(e) => setStFlags(e.target.value)}
                    className="w-full bg-[#030303] border border-zinc-900 rounded p-1.5 text-xs text-amber-500 font-mono text-center focus:outline-none"
                    placeholder="gm"
                  />
                </div>
                <div className="flex items-end justify-center pb-1">
                  <span className="text-[9px] text-zinc-500 font-mono text-[8px] select-none text-right">g (global) + m (multiline)</span>
                </div>
              </div>
            </div>

            {/* Sandbox */}
            <div className="space-y-2 pt-1 border-t border-[var(--border)]">
              <span className="text-[10px] uppercase text-[var(--text-secondary)] font-semibold flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Khu vực Thử Nghiệm (Interactive Sandbox)
              </span>
              
              <div className="space-y-1">
                <span className="text-[9px] text-slate-500 uppercase font-mono block">Văn bản thô:</span>
                <textarea 
                  value={stTestInput} 
                  onChange={(e) => setStTestInput(e.target.value)}
                  className="w-full bg-[#050505] border border-[var(--border)] rounded-lg p-2 text-[11px] font-sans leading-relaxed focus:outline-none h-[75px] custom-scrollbar"
                />
              </div>

              <div className="space-y-1">
                <span className="text-[9px] text-slate-400 uppercase font-mono flex justify-between items-center">
                  <span>Xem dạng mô phỏng SillyTavern UI:</span>
                </span>
                
                <div className="bg-[#0f0f12] border border-[var(--border)] rounded-xl p-3 space-y-2 h-[120px] overflow-y-auto custom-scrollbar shadow-inner text-[13px] relative">
                  <div className="absolute top-1 right-2 text-[8px] font-mono text-zinc-600 bg-zinc-950/80 px-1 py-0.2 rounded border border-zinc-950 select-none">ST CHAT BOX</div>
                  {parsedSandboxHtml}
                </div>
              </div>
            </div>
          </div>

          {/* Diagnostic Widget */}
          <div className="glass-card rounded-2xl p-4 space-y-3">
            <div className="text-[11px] uppercase tracking-[0.1em] text-[var(--text-secondary)] font-bold flex justify-between items-center">
              <span>hệ thống Trạng Thái</span>
              <button onClick={checkServerHealth} className="hover:text-[var(--accent)] transition-colors">
                <Network size={12} />
              </button>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center text-[11px]">
                <span className="text-gray-500">Trạng thái:</span>
                <span className={cn(
                  "font-bold px-2 py-0.5 rounded-full text-[9px]",
                  serverStatus === 'online' ? "bg-emerald-500/10 text-emerald-500" :
                  serverStatus === 'offline' ? "bg-rose-500/10 text-rose-500" :
                  "bg-amber-500/10 text-amber-500"
                )}>
                  {serverStatus === 'online' ? 'HOẠT ĐỘNG' : 
                   serverStatus === 'offline' ? 'MẤT KẾT NỐI' : 'ĐANG DÒ XÉT...'}
                </span>
              </div>
              {serverMetadata && (
                <div className="pt-2 border-t border-[var(--border)] space-y-1 text-[10px]">
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Môi trường:</span>
                    <span className="text-gray-300 font-mono italic">{serverMetadata.env}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-gray-500">Tên Server:</span>
                    <span className="text-gray-300">Antigravity-Server</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
              </div>
      </main>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>
    </div>
  );
}
