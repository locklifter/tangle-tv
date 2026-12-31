// Phones ask about every file again at each visit, so the parts of the game travel together: in index.html, what stands
// between <!--one app.js--> and <!--/one--> is sent as one app.js, and the styles as one style.css.
// server.js does it when it starts. For a copy of the game that is served as it is, such as the TV app's: node join.js <its folder>
const fs = require('fs'), path = require('path');
const join = dir => {
  const files = {}, parts = [];
  files['index.html'] = fs.readFileSync(path.join(dir, 'index.html'), 'utf8').replace(/<!--one ([\w.-]+)-->([^]*?)<!--\/one-->/g, (_, name, tags) => {
    const names = [...tags.matchAll(/(?:src|href)="([^"]+)"/g)].map(m => m[1]);
    files[name] = names.map(f => fs.readFileSync(path.join(dir, f), 'utf8')).join('\n'); parts.push(...names);
    return name.endsWith('.js') ? `<script src="${name}"></script>` : `<link rel="stylesheet" href="${name}">`;
  });
  return { files, parts };
};
module.exports = join;
if (require.main === module) {
  const dir = process.argv[2], { files, parts } = join(dir);
  for (const f of parts) fs.unlinkSync(path.join(dir, f));
  for (const f in files) fs.writeFileSync(path.join(dir, f), files[f]);
}
