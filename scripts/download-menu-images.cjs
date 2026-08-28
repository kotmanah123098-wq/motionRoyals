const fs = require('fs');
const path = require('path');
const { DEFAULT_MENU } = require('../lib/server/default-menu.js');

const outDir = path.join(__dirname, '..', 'public', 'images', 'menu');
fs.mkdirSync(outDir, { recursive: true });

const categoryTerms = {
  zakusky: 'restaurant appetizer platter food photography',
  salaty: 'gourmet salad food photography',
  mangal: 'grilled meat charcoal food photography',
  vertel: 'rotisserie roast meat food photography',
  ryba: 'grilled fish seafood food photography',
  garnyry: 'restaurant side dish vegetables food photography',
  napoi: 'premium drink beverage food photography'
};

async function download(url, file) {
  const response = await fetch(url, {
    headers: { 'User-Agent': 'RoyalsRestoMenuSeeder/1.0' },
    redirect: 'follow'
  });
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  fs.writeFileSync(file, bytes);
}

async function main() {
  let count = 0;
  for (const [category, items] of Object.entries(DEFAULT_MENU)) {
    for (const item of items) {
      const file = path.join(outDir, path.basename(item.img));
      if (fs.existsSync(file) && fs.statSync(file).size > 1024) continue;
      const query = encodeURIComponent(`${item.n} ${categoryTerms[category] || 'restaurant food photography'}`);
      const fallback = encodeURIComponent(`${categoryTerms[category] || 'restaurant food photography'}`);
      const urls = [
        `https://source.unsplash.com/900x650/?${query}`,
        `https://loremflickr.com/900/650/${fallback}`,
        `https://picsum.photos/seed/${path.basename(item.img, '.jpg')}/900/650`
      ];
      let lastError;
      for (const url of urls) {
        try {
          await download(url, file);
          lastError = null;
          break;
        } catch (error) {
          lastError = error;
        }
      }
      if (lastError) throw lastError;
      count += 1;
      console.log(`Downloaded ${path.basename(file)}`);
    }
  }
  console.log(`Downloaded ${count} menu images to ${outDir}`);
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
