const fs = require('fs');
let code = fs.readFileSync('src/App.tsx', 'utf8');

const oldList = "const res = await fetch(`/ais-api/workspace/list?sessionId=${currentSessionId}`);";
const newList = "const res = await fetch('/ais-api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'workspace_list', sessionId: currentSessionId, messages: [] }) });";

const oldPending = "const res = await fetch(`/ais-api/workspace/pending?sessionId=${currentSessionId}`);";
const newPending = "const res = await fetch('/ais-api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'workspace_pending', sessionId: currentSessionId, messages: [] }) });";

code = code.replace(oldList, newList);
code = code.replace(oldPending, newPending);

fs.writeFileSync('src/App.tsx', code);
console.log("Patched fetch calls in App.tsx");
