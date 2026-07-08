const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const targetStr = `  apiRouter.post("/chat", async (req, res) => {
    try {
      const { messages, context, customConfig, historySummary, sessionId } = req.body;`;

const replaceStr = `  apiRouter.post("/chat", async (req, res) => {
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
            const relPath = base ? \`\${base}/\${item}\` : item;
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
`;

if (code.includes(targetStr)) {
    code = code.replace(targetStr, replaceStr);
    fs.writeFileSync('server.ts', code);
    console.log("Patched server.ts /chat to multiplex workspace actions!");
} else {
    console.log("Could not find targetStr");
}
