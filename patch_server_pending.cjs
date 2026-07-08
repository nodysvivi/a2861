const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const getPendingStr = `  apiRouter.get("/workspace/pending", (req, res) => {
    try {
      const sessionId = req.query.sessionId as string;
      if (!sessionId) return res.status(400).json({ error: "Missing sessionId" });
      
      cleanupPendingWrites();
      const changes = Array.from(pendingWrites.values()).filter(c => c.sessionId === sessionId);
      return res.json({ pendingChanges: changes });
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  });`;

if (!code.includes('/workspace/pending')) {
    code = code.replace('apiRouter.post("/workspace/confirm-write"', getPendingStr + '\n\n  apiRouter.post("/workspace/confirm-write"');
    fs.writeFileSync('server.ts', code);
    console.log("Added /workspace/pending route");
} else {
    console.log("Already has /workspace/pending");
}
