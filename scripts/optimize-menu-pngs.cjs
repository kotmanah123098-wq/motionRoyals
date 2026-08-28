const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const root = path.join(__dirname, '..');
const menuDir = path.join(root, 'public', 'images', 'menu');
const MAX_WIDTH = 1200;
const WEBP_QUALITY = 82;

function formatBytes(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

async function main() {
  const files = fs.readdirSync(menuDir)
    .filter(file => file.toLowerCase().endsWith('.png'))
    .sort();

  let sourceBytes = 0;
  let outputBytes = 0;

  for (const file of files) {
    const sourcePath = path.join(menuDir, file);
    const outputPath = path.join(menuDir, file.replace(/\.png$/i, '.webp'));
    const sourceStat = fs.statSync(sourcePath);

    await sharp(sourcePath)
      .resize({ width: MAX_WIDTH, withoutEnlargement: true })
      .webp({ quality: WEBP_QUALITY })
      .toFile(outputPath);

    const outputStat = fs.statSync(outputPath);
    sourceBytes += sourceStat.size;
    outputBytes += outputStat.size;

    const saved = 100 - (outputStat.size / sourceStat.size) * 100;
    console.log(`${file} -> ${path.basename(outputPath)} ${formatBytes(sourceStat.size)} to ${formatBytes(outputStat.size)} (${saved.toFixed(1)}% smaller)`);
  }

  console.log(`Optimized ${files.length} PNG files.`);
  console.log(`Total: ${formatBytes(sourceBytes)} to ${formatBytes(outputBytes)} (${(100 - (outputBytes / sourceBytes) * 100).toFixed(1)}% smaller).`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
