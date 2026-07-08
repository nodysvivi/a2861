const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

// 1. Add states
const stateStr = `  const [activeMainTab, setActiveMainTab] = useState<"config" | "chat" | "files">("chat");`;
const newStateStr = stateStr + `
  const [workspaceFiles, setWorkspaceFiles] = useState<string[]>([]);
  const [pendingChanges, setPendingChanges] = useState<any[]>([]);
  
  const fetchWorkspaceList = async () => {
    try {
      const res = await fetch(\`/ais-api/workspace/list?sessionId=\${currentSessionId}\`);
      const data = await res.json();
      if (data.files) setWorkspaceFiles(data.files);
    } catch(e) {}
  };

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(\`/ais-api/workspace/pending?sessionId=\${currentSessionId}\`);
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
      await fetch('/ais-api/workspace/confirm-write', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pendingChangeId: id, action })
      });
      setPendingChanges(prev => prev.filter(c => c.id !== id));
      if (activeMainTab === "files") fetchWorkspaceList();
    } catch(e) {}
  };
`;
code = code.replace(stateStr, newStateStr);

// 2. Add pending UI modal
const modalTarget = `      {/* Main Layout */}`;
const modalUI = `
      {/* Pending Changes Modal UI */}
      {pendingChanges.length > 0 && (
        <div className="fixed top-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full">
          {pendingChanges.map(change => (
            <div key={change.id} className="bg-slate-900 border border-amber-500/50 rounded-lg shadow-xl p-3 flex flex-col gap-2 animate-in slide-in-from-right-4">
              <div className="text-[11px] text-amber-400 font-bold uppercase tracking-wider flex items-center justify-between">
                <span>⚠️ Yêu cầu sửa file</span>
                <span className="text-[10px] text-slate-400 normal-case bg-black/30 px-1.5 rounded">{change.path}</span>
              </div>
              
              <div className="text-[10px] bg-black/50 p-2 rounded overflow-x-auto border border-white/5 max-h-[150px] overflow-y-auto">
                <div className="text-emerald-400/80 mb-1 font-semibold border-b border-white/5 pb-1">Nội dung mới:</div>
                <pre className="font-mono whitespace-pre-wrap">{change.content}</pre>
                
                {change.oldContent && (
                  <>
                    <div className="text-rose-400/80 mt-2 mb-1 font-semibold border-b border-white/5 pb-1">Nội dung cũ:</div>
                    <pre className="font-mono whitespace-pre-wrap opacity-60 line-through">{change.oldContent}</pre>
                  </>
                )}
              </div>
              
              <div className="flex justify-end gap-2 mt-1">
                <button onClick={() => handleConfirmWrite(change.id, 'reject')} className="px-3 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 rounded text-[10px] uppercase font-bold tracking-wider transition-colors">
                  Từ chối
                </button>
                <button onClick={() => handleConfirmWrite(change.id, 'accept')} className="px-3 py-1 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 rounded text-[10px] uppercase font-bold tracking-wider transition-colors">
                  Chấp nhận
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Main Layout */}`;
code = code.replace(modalTarget, modalUI);

// 3. Add to "files" tab
const filesTabTarget = `<div className={cn("flex flex-col h-full", activeMainTab === "files" ? "flex" : "hidden")}>`;
const filesTabAddition = `<div className={cn("flex flex-col h-full overflow-hidden", activeMainTab === "files" ? "flex" : "hidden")}>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {/* Current Workspace Files Panel */}
                  <div className="glass-card rounded-xl border border-emerald-500/20 bg-black/40 overflow-hidden">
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
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {workspaceFiles.map(f => (
                            <div key={f} className="flex items-center gap-2 p-2 rounded bg-black/30 border border-white/5 hover:border-emerald-500/30 transition-colors text-[11px] text-slate-300 font-mono">
                              <FileText size={12} className="text-emerald-500/70" />
                              <span className="truncate">{f}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
`;
code = code.replace(filesTabTarget, filesTabAddition);

fs.writeFileSync('src/App.tsx', code);
console.log("Patched App.tsx");
