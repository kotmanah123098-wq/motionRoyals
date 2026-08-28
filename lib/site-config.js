const siteConfig = {
  siteUrl: 'https://royals-resto.com/',
  siteName: 'Royals Resto',
  restaurantName: 'Royals Resto',
  title: 'Royals Resto — ресторан м’яса на вогні',
  description: 'Royals Resto — преміальний ресторан м’яса на вогні. Страви на мангалі, м’ясо, риба, затишна атмосфера, меню та бронювання столиків.',
  socialDescription: 'преміальний ресторан м’яса на вогні, мангал, м’ясні страви, затишна атмосфера та бронювання столиків',
  socialImageAlt: 'Страви Royals Resto, приготовані на живому вогні',
  phone: {
    display: '+38 (050) 123-45-67',
    e164: '+380501234567'
  },
  address: {
    streetAddress: 'вул. Спортивна, с. Кольчино',
    addressLocality: 'Кольчино',
    addressRegion: 'Закарпатська область',
    postalCode: '89636',
    addressCountry: 'UA'
  },
  openingHours: ['Mo-Fr 12:00-23:00', 'Sa-Su 11:00-00:00'],
  ogImage: '/og-image.webp',
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageType: 'image/webp',
  favicon: '/favicon.ico',
  appleTouchIcon: '/apple-touch-icon.png',
  manifest: '/site.webmanifest',
  priceRange: '$$',
  servesCuisine: ['Grill', 'Meat', 'Ukrainian', 'European'],
  socialLinks: {
    instagram: 'https://www.instagram.com/royals_resto_kolchyno/'
  },
  reservationUrl: 'https://royals-resto.com/#contact'
};

function withSiteUrl(pathOrUrl, baseUrl = siteConfig.siteUrl) {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  return new URL(pathOrUrl.replace(/^\/+/, ''), baseUrl).toString();
}

module.exports = {
  siteConfig,
  withSiteUrl
};
