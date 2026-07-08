const fs = require('fs');

let code = fs.readFileSync('server.ts', 'utf8');

const workspaceLogicRegex = /\/\/ --- Workspace Storage Logic ---/;
const pendingVars = `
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
`;

code = code.replace(workspaceLogicRegex, pendingVars);

const executeToolWriteRegex = /\} else if \(name === "write_file"\) \{[\s\S]+?return \{ success: true \};\s*\}/;
const executeToolWriteReplacement = `} else if (name === "write_file") {
            return createPendingWrite(activeSessionId, args.path, String(args.content));
          }`;

if (!code.match(executeToolWriteRegex)) {
    console.error("Could not find executeTool write_file logic!");
    process.exit(1);
}

code = code.replace(executeToolWriteRegex, executeToolWriteReplacement);

const workspacePostRegex = /apiRouter\.post\("\/workspace\/file", \(req, res\) => \{[\s\S]+?return res\.json\(\{ success: true \}\);\s*\} catch \(error: any\) \{/;
const workspacePostReplacement = `apiRouter.post("/workspace/confirm-write", (req, res) => {
    try {
      const { pendingChangeId, action } = req.body;
      if (!pendingChangeId || !action) {
        return res.status(400).json({ error: "Missing pendingChangeId or action" });
      }

      const change = pendingWrites.get(pendingChangeId);
      if (!change) {
        return res.status(404).json({ error: "Pending change not found or expired" });
      }

      if (action === "accept") {
        const fullPath = resolveWorkspacePath(change.sessionId, change.path);
        const dir = path.dirname(fullPath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(fullPath, change.content, "utf8");
        pendingWrites.delete(pendingChangeId);
        return res.json({ success: true, status: "File written successfully." });
      } else if (action === "reject") {
        pendingWrites.delete(pendingChangeId);
        return res.json({ success: true, status: "Change rejected." });
      } else {
        return res.status(400).json({ error: "Invalid action" });
      }
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  });

  apiRouter.post("/workspace/file", (req, res) => {
    try {
      const { sessionId, path: filePath, content } = req.body;
      if (!sessionId || !filePath || content === undefined) {
        return res.status(400).json({ error: "Missing sessionId, path, or content" });
      }
      const result = createPendingWrite(sessionId, filePath, String(content));
      return res.json(result);
    } catch (error: any) {`;

if (!code.match(workspacePostRegex)) {
    console.error("Could not find workspace/file logic!");
    process.exit(1);
}

code = code.replace(workspacePostRegex, workspacePostReplacement);

fs.writeFileSync('server.ts', code);
console.log("Patched server.ts with pending writes successfully");

