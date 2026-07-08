const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const regexToRemove = /  const \[workspaceFiles, setWorkspaceFiles\] = useState<string\[\]>\(\[\]\);[\s\S]+?if \(activeMainTab === "files"\) fetchWorkspaceList\(\);\n    \} catch\(e\) \{\}\n  };\n/;
const match = code.match(regexToRemove);
if (match) {
    code = code.replace(match[0], '');
    
    const insertAfter = `  const [currentSessionId, setCurrentSessionId] = useState<string>(() => {
    let saved = safeLocalStorage.getItem("ais_current_session");
    if (!saved) {
      saved = Date.now().toString();
      safeLocalStorage.setItem("ais_current_session", saved);
    }
    return saved;
  });`;
    
    code = code.replace(insertAfter, insertAfter + "\n\n" + match[0]);
    fs.writeFileSync('src/App.tsx', code);
    console.log("Fixed currentSessionId reference error!");
} else {
    console.error("Could not find the block to remove.");
}
