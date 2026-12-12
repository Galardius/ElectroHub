---
name: verify-and-push
description: Verify syntax, build, tests, and push changes cleanly to main.
---
# Verify and Push

Run this single check command first (auto-skips files not present in the repo):

```bash
node -e '
const fs = require("fs"), vm = require("vm"), { execSync } = require("child_process");
if (fs.existsSync("index.html")) {
  const html = fs.readFileSync("index.html", "utf8");
  [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)].forEach((m, i) => {
    if (/type\s*=\s*["'\'']application\/(?:ld\+)?json["'\'']/i.test(m[1])) return;
    if (m[2].trim()) new vm.Script(m[2], { filename: `index_script_${i}` });
  });
  console.log("index.html scripts: OK");
}
if (fs.existsSync("content.js")) {
  execSync("node -c content.js", { stdio: "inherit" });
}
' && npm run build && npm test && git status --porcelain
```

- If any check fails, fix only the failing error and re-run once.
- If all checks pass and `git status --porcelain` shows changes (including untracked files):
  - Stage only intended source/config files (never `.cloudflare/`, `node_modules/`, or temp files).
  - Commit with a concise Conventional Commit message and run `git push origin main`.
  - Do NOT run `npm run deploy` unless explicitly asked.
