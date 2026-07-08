const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const targetStr = `        <section className={cn("flex-col gap-5 overflow-y-auto custom-scrollbar pl-1 pb-1 min-h-0", activeMainTab === 'files' ? "flex" : "hidden lg:flex")}>
          {/* Context Card */}`;

const replaceStr = `        <section className={cn("flex-col gap-5 overflow-y-auto custom-scrollbar pl-1 pb-1 min-h-0", activeMainTab === 'files' ? "flex" : "hidden lg:flex")}>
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

          {/* Context Card */}`;

if (code.includes(targetStr)) {
    code = code.replace(targetStr, replaceStr);
    fs.writeFileSync('src/App.tsx', code);
    console.log("Patched files tab!");
} else {
    console.log("Could not find targetStr");
}
