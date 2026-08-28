const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const root = path.join(__dirname, '..');
const menuDir = path.join(root, 'public', 'images', 'menu');
const sizes = [
  { suffix: '360', width: 360, quality: 76 },
  { suffix: '640', width: 640, quality: 78 }
];

function isBaseMenuImage(file) {
  return /\.(?:jpe?g|webp)$/i.test(file) && !/-\d+\.webp$/i.test(file);
}

async function writeVariant(sourcePath, baseName, variant) {
  const outputPath = path.join(menuDir, `${baseName}-${variant.suffix}.webp`);
  await sharp(sourcePath)
    .resize({ width: variant.width, withoutEnlargement: true })
    .webp({ quality: variant.quality })
    .toFile(outputPath);
  return outputPath;
}

async function main() {
  const files = fs.readdirSync(menuDir).filter(isBaseMenuImage).sort();
  const uniqueBases = new Map();

  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const baseName = path.basename(file, ext);
    const current = uniqueBases.get(baseName);
    if (!current || ext === '.webp') {
      uniqueBases.set(baseName, path.join(menuDir, file));
    }
  }

  let written = 0;
  for (const [baseName, sourcePath] of uniqueBases) {
    for (const variant of sizes) {
      await writeVariant(sourcePath, baseName, variant);
      written += 1;
    }
  }

  console.log(`Generated ${written} responsive menu image variants.`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
