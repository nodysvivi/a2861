const fs = require('fs');
let code = fs.readFileSync('src/lib/gemini.ts', 'utf8');

const targetStr = `      async function executeTool(name: string, args: any) {
        try {
          if (name === "list_files") {
            const res = await fetch(\`/ais-api/workspace/list?sessionId=\${activeSessionId}\`);
            return await res.json();
          } else if (name === "read_file") {
            const res = await fetch(\`/ais-api/workspace/file?sessionId=\${activeSessionId}&path=\${encodeURIComponent(args.path)}\`);
            return await res.json();
          } else if (name === "write_file") {
            const res = await fetch(\`/ais-api/workspace/file\`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ sessionId: activeSessionId, path: args.path, content: args.content })
            });
            return await res.json();
          }
          return { error: "Unknown tool" };
        } catch (e: any) {
          return { error: e.message };
        }
      }`;

const replaceStr = `      async function executeTool(name: string, args: any) {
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
      }`;

if (code.includes('name === "list_files"')) {
    const regex = /async function executeTool\(name: string, args: any\) \{[\s\S]+?return \{ error: e\.message \};\n\s*\}/;
    code = code.replace(regex, replaceStr.trim());
    fs.writeFileSync('src/lib/gemini.ts', code);
    console.log("Patched src/lib/gemini.ts");
} else {
    console.log("Could not find block in gemini.ts");
}
