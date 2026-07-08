const fs = require('fs');

let serverCode = fs.readFileSync('server.ts', 'utf8');

// 1. Move Workspace Logic up
const workspaceRegex = /\/\/ --- Workspace Storage Logic ---[\s\S]+?(?=apiRouter\.get\("\/workspace\/list")/;
const workspaceMatch = serverCode.match(workspaceRegex);

if (!workspaceMatch) {
    console.error("Could not find workspace logic to move.");
    process.exit(1);
}

serverCode = serverCode.replace(workspaceMatch[0], "");

const backupPathRegex = /\/\/ File path for persistent backup in container[\s\S]+?const readBackupFileSecured = \(\) => \{[\s\S]+?return JSON\.parse\(raw\);\s*\}\s*\} catch \(e\) \{[\s\S]+?return \{ backups: \[\], currentSessionId: null, messages: \[\], historySummary: "" \};\s*\};/;

const backupMatch = serverCode.match(backupPathRegex);
if (backupMatch) {
    serverCode = serverCode.replace(backupMatch[0], "");
    serverCode = serverCode.replace('apiRouter.post("/chat", async (req, res) => {', backupMatch[0] + "\n\n" + workspaceMatch[0] + '\n  apiRouter.post("/chat", async (req, res) => {');
}

fs.writeFileSync('server.ts', serverCode);
console.log("Moved workspace logic up.");
