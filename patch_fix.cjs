const fs = require('fs');
let serverCode = fs.readFileSync('server.ts', 'utf8');

const backupStr = `  // Helper helper to read backup file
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
  };`;

const newStr = backupStr + `

  // Helper helper to write backup file
  const writeBackupFileSecured = (data: any) => {
    try {
      fs.writeFileSync(BACKUP_FILE_PATH, JSON.stringify(data, null, 2), "utf8");
    } catch (e) {
      console.error("[SYS] Error writing ais_durable_backups.json:", e);
    }
  };`;

serverCode = serverCode.replace(backupStr, newStr);
fs.writeFileSync('server.ts', serverCode);
console.log("Fixed missing writeBackupFileSecured");
