const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

function readHtmlWithScripts(file) {
  const html = fs.readFileSync(path.join(root, file), 'utf8');
  return html.replace(/<script\s+src="([^"]+)"><\/script>/g, (tag, src) => {
    if (!src.startsWith('/js/')) return tag;
    const sourceSrc = src.replace(/\.min\.js$/, '.js');
    const scriptPath = path.join(root, 'public', sourceSrc.replace(/^\/+/, ''));
    const script = fs.readFileSync(scriptPath, 'utf8');
    return `<script>\n${script}\n</script>`;
  });
}

module.exports = {
  readHtmlWithScripts,
  root
};
