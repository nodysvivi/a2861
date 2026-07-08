const fs = require('fs');
let code = fs.readFileSync('server.ts', 'utf8');

const regexToRemove = /  apiRouter\.get\("\/workspace\/list"[\s\S]+?apiRouter\.post\("\/workspace\/file", \(req, res\) => \{\n    try \{\n      const \{ sessionId, path: reqPath, content \} = req\.body;\n      if \(!sessionId \|\| !reqPath \|\| !content\) \{\n        return res\.status\(400\)\.json\(\{ error: "Thiếu dữ liệu" \}\);\n      \}\n      const result = createPendingWrite\(sessionId, reqPath, String\(content\)\);\n      return res\.json\(result\);\n    \} catch \(error: any\) \{\n      return res\.status\(400\)\.json\(\{ error: error\.message \}\);\n    \}\n  \}\);\n/g;

code = code.replace(regexToRemove, '');
fs.writeFileSync('server.ts', code);
console.log("Cleaned up old workspace routes!");
