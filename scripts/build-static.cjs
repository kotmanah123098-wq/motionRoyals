const fs = require('fs');
const path = require('path');
const { minify } = require('terser');
const { applySeoConfig } = require('./apply-seo-config.cjs');

const root = path.join(__dirname, '..');
const publicDir = path.join(root, 'public');
const source = path.join(root, 'index.html');
const destination = path.join(publicDir, 'index.html');
const qrMenuDestination = path.join(publicDir, 'menu', 'index.html');
const adminSource = path.join(root, 'admin.html');
const adminDestination = path.join(publicDir, 'admin', 'index.html');
const publicScriptsToMinify = ['public-legacy.js', 'public-app.js'];

function buildQrMenuHtml(html) {
  const bodyMarker = '<body class="menu-booting">';
  if (!html.includes(bodyMarker)) {
    throw new Error('Could not locate the public body marker for the QR menu build');
  }

  return html
    .replace('<title>Royals Resto — ресторан м’яса на вогні</title>', '<title>QR-меню Royals Resto</title>')
    .replace('<link rel="canonical" href="https://royals-resto.com/">', '<link rel="canonical" href="https://royals-resto.com/menu/">')
    .replace(/<link rel="preload" as="image" href="\/images\/backgrounds\/home-[^>]+>\r?\n/g, '')
    .replace(/<link rel="preload" as="image" href="\/assets\/brand\/royals-crown-premium\.png"[^>]+>\r?\n/g, '')
    .replace(/<link rel="preload" as="fetch" href="\/api\/menu"[^>]+>\r?\n/g, '')
    .replace(bodyMarker, '<body class="menu-booting qr-menu-page" data-page="qr-menu">');
}

async function minifyPublicScripts() {
  for (const fileName of publicScriptsToMinify) {
    const sourcePath = path.join(publicDir, 'js', fileName);
    const destinationPath = sourcePath.replace(/\.js$/, '.min.js');
    const result = await minify(fs.readFileSync(sourcePath, 'utf8'), {
      compress: { passes: 2 },
      mangle: false,
      format: { comments: false }
    });
    if (!result.code) throw new Error(`Could not minify ${fileName}`);
    fs.writeFileSync(destinationPath, `${result.code}\n`);
    console.log(`Minified ${fileName}`);
  }
}

async function main() {
  applySeoConfig(source);
  fs.mkdirSync(publicDir, { recursive: true });
  fs.mkdirSync(path.dirname(adminDestination), { recursive: true });
  fs.mkdirSync(path.dirname(qrMenuDestination), { recursive: true });
  await minifyPublicScripts();
  fs.copyFileSync(source, destination);
  fs.writeFileSync(qrMenuDestination, buildQrMenuHtml(fs.readFileSync(source, 'utf8')));
  fs.copyFileSync(adminSource, adminDestination);
  console.log('Copied index.html to public/index.html');
  console.log('Generated public/menu/index.html from index.html');
  console.log('Copied admin.html to public/admin/index.html');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
