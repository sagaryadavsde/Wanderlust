const fs = require("fs");
const path = require("path");
const ejs = require("ejs");

const root = path.join(__dirname, "..", "views");
const files = [];
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(fullPath);
    else if (entry.isFile() && fullPath.endsWith(".ejs")) files.push(fullPath);
  }
}
walk(root);
let failed = false;
for (const file of files) {
  try {
    ejs.compile(fs.readFileSync(file, "utf8"), { filename: file });
    console.log(`EJS OK: ${path.relative(root, file)}`);
  } catch (error) {
    failed = true;
    console.error(`EJS FAIL: ${path.relative(root, file)} - ${error.message}`);
  }
}
if (failed) process.exit(1);
console.log(`Checked ${files.length} EJS templates.`);
