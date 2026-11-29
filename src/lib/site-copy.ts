import type { Locale } from './types';

/**
 * Copy and structure of the home page / header / footer, taken from the original homepage
 * (themerchlist.com). Arabic strings are translations written for this site.
 */
type L = Record<Locale, string>;
const l = (en: string, ar: string): L => ({ en, ar });

export const PHONE = { href: 'tel:+97180063724', label: '800 MERCH' };
export const WHATSAPP = 'https://wa.me/971582242212';
export const MEETING = 'https://calendly.com/merchlist/15min';
export const EMAIL = 'team@themerchlist.com';
/** Our own order tracking page (path; prefix with the locale via href()). */
export const TRACK_PATH = '/track-order';
export const SOCIALS = [
  { name: 'Instagram', href: 'https://www.instagram.com/themerchlist/' },
  { name: 'LinkedIn', href: 'https://www.linkedin.com/company/merchlist/' },
  { name: 'TikTok', href: 'https://www.tiktok.com/@themerchlistdotcom' },
  { name: 'Snapchat', href: 'https://snapchat.com/t/d4HQ63nY' },
  { name: 'YouTube', href: 'https://www.youtube.com/@themerchlist' },
] as const;

export const copy = {
  promo1: l('50% PRICE DROP', 'تخفيض 50%'),
  promo2: l('Extra 10% OFF', 'خصم إضافي 10%'),
  promoCode: 'MERCH10',
  track: l('Track Order', 'تتبع الطلب'),
  navCustomize: l('Customize', 'خصّص'),
  navCorporate: l('Corporate Gifting', 'هدايا الشركات'),
  searchPlaceholder: l('Search 1000+ Custom Products', 'ابحث في أكثر من 1000 منتج مخصص'),
  customizeNow: l('Customize now', 'خصّص الآن'),

  heroTitle: l('Custom T-shirts, Merch & Gifts', 'تيشرتات ومنتجات وهدايا مخصصة'),
  heroSub: l('1,000+ products. No minimums. Delivered fast.', 'أكثر من 1000 منتج. بدون حد أدنى. توصيل سريع.'),

  trust: [
    { icon: 'google', title: l('50,000+ Happy Customers', '+50,000 عميل سعيد'), sub: l('★★★★★', '★★★★★') },
    { icon: 'gift', title: l('1,000+ Custom Products', '+1,000 منتج مخصص'), sub: l('High quality. No minimums!', 'جودة عالية. بدون حد أدنى!') },
    { icon: 'percent', title: l('Affordable Prices', 'أسعار مناسبة'), sub: l('Up to 40% bulk discounts!', 'خصومات حتى 40% للكميات!') },
    { icon: 'truck', title: l('Fast & Free Shipping', 'شحن سريع ومجاني'), sub: l('Global delivery. On-time!', 'توصيل عالمي. في الموعد!') },
  ],

  createTitle: l('Create Custom Products, Super Fast 🚀', 'أنشئ منتجات مخصصة بسرعة 🚀'),
  customize: l('Customize', 'خصّص'),
  brandsTitle: l('Customize world-leading brands', 'خصّص أشهر العلامات التجارية العالمية'),
  elevateTitle: l('Elevate your company with custom promotional products', 'ارتقِ بشركتك مع منتجات ترويجية مخصصة'),
  trustedPre: l('Trusted by ', 'موثوق من '),
  trustedHi: l("1000's", 'الآلاف'),
  trustedPost: l(' of Companies', ' من الشركات'),

  ctaLine1: l('High Quality.', 'جودة عالية.'),
  ctaLine2: l('Fast Delivery.', 'توصيل سريع.'),
  ctaLine3: l('Great Prices.', 'أسعار رائعة.'),
  ctaSub: l("Work with a partner, not just a supplier. From custom t-shirts to gifts & giveaways, we've got you covered.", 'اعمل مع شريك وليس مجرد مورّد. من التيشرتات المخصصة إلى الهدايا والتوزيعات، نحن نغطي كل احتياجاتك.'),
  contact: [
    { icon: 'whatsapp', title: l('Chat with us', 'تحدث معنا'), sub: l('+971 58 224 2212', '+971 58 224 2212'), href: WHATSAPP },
    { icon: 'phone', title: l('Call us', 'اتصل بنا'), sub: l('800 MERCH · 800 63724', '800 MERCH · 800 63724'), href: PHONE.href },
    { icon: 'calendar', title: l('Book a meeting', 'احجز اجتماعاً'), sub: l('15-minute call', 'مكالمة 15 دقيقة'), href: MEETING },
    { icon: 'mail', title: l('Email us', 'راسلنا'), sub: l(EMAIL, EMAIL), href: `mailto:${EMAIL}` },
  ],
  about: l(
    'oryxo helps businesses craft unique promotional merchandise that elevates brand visibility. From custom-branded goods to a wide selection of corporate gifts, we offer products that are sure to be favorites.',
    'تساعد oryxo الشركات على ابتكار منتجات ترويجية فريدة ترفع حضور علامتها التجارية. من المنتجات المخصصة إلى مجموعة واسعة من هدايا الشركات، نقدم منتجات ستنال إعجاب الجميع.'
  ),
  office: l('oryxo FZ LLC, in5 Design, Dubai Design District, Dubai, UAE', 'oryxo FZ LLC، in5 Design، حي دبي للتصميم، دبي، الإمارات'),
  officeLabel: l('Office:', 'المكتب:'),
  officeMap: 'https://maps.app.goo.gl/QyvF7eM8k1R1Bi4m7',
  factory: l('oryxo, Ajman Industrial Area Ajman, UAE', 'oryxo، المنطقة الصناعية، عجمان، الإمارات'),
  factoryLabel: l('Factory:', 'المصنع:'),
  factoryMap: 'https://maps.app.goo.gl/wt5TZzXLtS2Ck4xi9',
  rights: l('© oryxo FZ LLC 2026', '© oryxo FZ LLC 2026'),
};

/** Category chips under the header. slug -> product category. */
export const CHIPS = [
  { slug: 'best-sellers', label: l('Best Sellers', 'الأكثر مبيعاً'), tone: 'pink' },
  { slug: 'new-arrivals', label: l('New Arrivals', 'وصل حديثاً'), tone: 'mint' },
  { slug: 'tshirts-polos', label: l('T-shirts', 'تيشرتات'), tone: '' },
  { slug: 'hoodies-jackets', label: l('Hoodies', 'هوديات'), tone: '' },
  { slug: 'uniforms-workwear', label: l('Uniforms', 'ملابس موحدة'), tone: '' },
  { slug: 'jerseys-sportswear', label: l('Jerseys', 'قمصان رياضية'), tone: '' },
  { slug: 'drinkware', label: l('Bottles & Mugs', 'زجاجات وأكواب'), tone: '' },
  { slug: 'caps-hats', label: l('Caps', 'قبعات'), tone: '' },
  { slug: 'bags-backpacks', label: l('Bags', 'حقائب'), tone: '' },
  { slug: 'office-stationery', label: l('Office', 'مكتبية'), tone: '' },
  { slug: 'corporate-gifting', label: l('Gifting', 'هدايا'), tone: '' },
] as const;

/** The 15 category tiles (colours and images from the original homepage). */
export const TILES = [
  { slug: 'tshirts-polos', label: l('T-shirts & Polos', 'القمصان والبولو'), bg: '#ebdad1', img: '/media/wp-content/uploads/2026/02/T-shirts-Polos-300x300.png' },
  { slug: 'hoodies-jackets', label: l('Hoodies & Jackets', 'هوديات وجاكيتات'), bg: '#e8e8e8', img: '/media/wp-content/uploads/2026/02/Hoodie-Jackets-300x300.png' },
  { slug: 'jerseys-sportswear', label: l('Jerseys & Sportswear', 'قمصان وملابس رياضية'), bg: '#e8d6b5', img: '/media/wp-content/uploads/2026/02/Sportswear-300x300.png' },
  { slug: 'uniforms-workwear', label: l('Uniforms & Workwear', 'ملابس موحدة وملابس عمل'), bg: '#cbe4ee', img: '/media/wp-content/uploads/2026/02/Uniforms-Workwear-300x300.png' },
  { slug: 'caps-hats', label: l('Caps & Hats', 'قبعات وأغطية'), bg: '#9cd0c9', img: '/media/wp-content/uploads/2026/02/Caps-Hats-300x300.png' },
  { slug: 'drinkware', label: l('Bottles & Mugs', 'زجاجات وأكواب'), bg: '#f3f0e6', img: '/media/wp-content/uploads/2026/02/Bottles-Mugs-300x300.png' },
  { slug: 'bags-backpacks', label: l('Bags & Backpacks', 'حقائب وحقائب ظهر'), bg: '#d9cfd2', img: '/media/wp-content/uploads/2026/02/Bags-Backpacks-300x300.png' },
  { slug: 'boxes-and-packaging', label: l('Boxes & Packaging', 'صناديق وتغليف'), bg: '#c3e7cf', img: '/media/wp-content/uploads/2026/02/Boxes-Packaging-300x300.png' },
  { slug: 'office-stationery', label: l('Office & Stationery', 'مكتبية وقرطاسية'), bg: '#e8d6b5', img: '/media/wp-content/uploads/2024/01/New-Office-Stationery-300x223.png' },
  { slug: 'travel-tech', label: l('Travel & Tech', 'سفر وتقنية'), bg: '#bfe0d6', img: '/media/wp-content/uploads/2026/02/Travel-Tech-300x300.png' },
  { slug: 'paper-print-advertising', label: l('Printing Materials', 'مواد الطباعة'), bg: '#cbe4ef', img: '/media/wp-content/uploads/2026/02/Printing-Materials-300x300.png' },
  { slug: 'home-wellness', label: l('Home & Wellness', 'المنزل والصحة'), bg: '#e9d6d8', img: '/media/wp-content/uploads/2026/02/Home-Wellness-300x300.png' },
  { slug: 'corporate-gifting', label: l('Corporate Gifting', 'هدايا الشركات'), bg: '#efcdb2', img: '/media/wp-content/uploads/2026/02/Corporate-gifting-2-300x300.png' },
  { slug: 'promotional-giveaways', label: l('Promotional Giveaways', 'هدايا ترويجية'), bg: '#eae9f0', img: '/media/wp-content/uploads/2026/02/Promotional-Giveaways-300x300.png' },
  { slug: 'eco-friendly', label: l('Eco Friendly', 'صديق للبيئة'), bg: '#d5dad2', img: '/media/wp-content/uploads/2026/02/Eco-friendly-300x300.png' },
] as const;

export const BRAND_LOGOS = [
  '/media/wp-content/uploads/2023/04/ocean-bottle-logo-300x150.png',
  '/media/wp-content/uploads/2023/04/rocketbook-300x150.png',
  '/media/wp-content/uploads/2023/04/moleskine-3-300x150.png',
  '/media/wp-content/uploads/2023/04/new-era-300x150.png',
  '/media/wp-content/uploads/2023/04/swisspeak-300x150.png',
  '/media/wp-content/uploads/2023/04/7-3-300x150.png',
  '/media/wp-content/uploads/2026/03/2-2-300x150.png',
  '/media/wp-content/uploads/2026/03/1-2-300x150.png',
];

export const TRUSTED_LOGOS = Array.from({ length: 17 }, (_, i) => `/media/wp-content/uploads/2026/08/trusted-company-logo-${String(i + 1).padStart(2, '0')}.webp`);

/** Footer columns: [label, internal route]. Routes keep the original URL structure. */
export const FOOTER_COLUMNS: { title: L; links: [L, string][] }[] = [
  {
    title: l('Company', 'الشركة'),
    links: [
      [l('About Us', 'من نحن'), '/about-us'],
      [l('Contact Us', 'تواصل معنا'), '/contact'],
      [l('Track Your Order', 'تتبع طلبك'), '/track-order'],
      [l('Size Chart', 'جدول المقاسات'), '/size-chart'],
      [l('Printing Methods', 'طرق الطباعة'), '/printing-methods'],
      [l('Privacy Policy', 'سياسة الخصوصية'), '/privacy-policy'],
      [l('Return Policy', 'سياسة الإرجاع'), '/return-policy'],
      [l('Shipping Policy', 'سياسة الشحن'), '/shipping-policy'],
      [l('Terms & Conditions', 'الشروط والأحكام'), '/terms-conditions'],
    ],
  },
  {
    title: l('Create', 'ابتكر'),
    links: [
      [l('Tshirts & Polos', 'تيشرتات وبولو'), '/product-category/tshirts-polos'],
      [l('Hoodies & Jackets', 'هوديات وجاكيتات'), '/product-category/hoodies-jackets'],
      [l('Bags & Backpacks', 'حقائب وحقائب ظهر'), '/product-category/bags-backpacks'],
      [l('Bottles & Mugs', 'زجاجات وأكواب'), '/product-category/drinkware'],
      [l('Travel & Tech', 'سفر وتقنية'), '/product-category/travel-tech'],
      [l('Boxes & Packaging', 'صناديق وتغليف'), '/product-category/boxes-and-packaging'],
      [l('Caps & Hats', 'قبعات وأغطية'), '/product-category/caps-hats'],
      [l('Uniforms & Workwear', 'ملابس موحدة'), '/product-category/uniforms-workwear'],
      [l('Jerseys & Sportswear', 'ملابس رياضية'), '/product-category/jerseys-sportswear'],
      [l('Office & Stationery', 'مكتبية وقرطاسية'), '/product-category/office-stationery'],
      [l('Featured Brands', 'علامات مميزة'), '/custom-featured-brands'],
    ],
  },
  {
    title: l('Services', 'الخدمات'),
    links: [
      [l('Create Custom Products', 'أنشئ منتجات مخصصة'), '/products'],
      [l('Print On Demand', 'طباعة عند الطلب'), '/print-on-demand'],
      [l('Private Label', 'علامة خاصة'), '/private-label'],
      [l('Corporate Merchandise', 'منتجات الشركات'), '/corporate-merchandise'],
      [l('Bulk Orders', 'طلبات بالجملة'), '/bulk-orders'],
      [l('Gifts', 'هدايا'), '/gifts'],
      [l('Cash back', 'استرداد نقدي'), '/cash-back'],
      [l('All Over Printing', 'طباعة شاملة'), '/printing-methods/all-over-printing'],
      [l('DTF Printing', 'طباعة DTF'), '/printing-methods/dtf-printing'],
      [l('DTG Printing', 'طباعة DTG'), '/printing-methods/dtg-printing'],
      [l('UV Printing', 'طباعة UV'), '/printing-methods/uv-printing'],
    ],
  },
  {
    title: l('Gifting', 'الهدايا'),
    links: [
      [l('Corporate Gifting', 'هدايا الشركات'), '/product-category/corporate-gifting'],
      [l('Employee Gift Ideas', 'أفكار هدايا الموظفين'), '/employee-gift-ideas'],
      [l('Eid gifts', 'هدايا العيد'), '/eid-gifts'],
      [l('Budget Gifts', 'هدايا اقتصادية'), '/product-category/budget-gifts'],
      [l('Luxury Gifts', 'هدايا فاخرة'), '/product-category/luxury-gifts'],
      [l('Premium Gifts', 'هدايا مميزة'), '/product-category/premium-gifts'],
      [l('Eco-friendly', 'صديقة للبيئة'), '/product-category/eco-friendly'],
      [l('Home & Wellness', 'المنزل والصحة'), '/product-category/home-wellness'],
      [l('Promotional Giveaways', 'هدايا ترويجية'), '/product-category/promotional-giveaways'],
      [l('oryxo Calendar', 'تقويم oryxo'), '/merchlist-calendar'],
    ],
  },
];

/** Category (shop) page copy. */
export const catCopy = {
  merchandise: l('Merchandise', 'المنتجات'),
  showAll: l('Show All +', 'عرض الكل +'),
  showLess: l('Show less −', 'عرض أقل −'),
  color: l('Color', 'اللون'),
  products: l('products', 'منتج'),
  sort: l('Sort by', 'ترتيب حسب'),
  sortBest: l('Bestsellers', 'الأكثر مبيعاً'),
  sortNew: l('Newest', 'الأحدث'),
  sortPriceAsc: l('Price: low to high', 'السعر: من الأقل إلى الأعلى'),
  sortPriceDesc: l('Price: high to low', 'السعر: من الأعلى إلى الأقل'),
  sortName: l('Name: A to Z', 'الاسم: أ إلى ي'),
  bestSeller: l('BEST SELLER', 'الأكثر مبيعاً'),
  clear: l('Clear filters', 'مسح التصفية'),
  empty: l('No products match these filters.', 'لا توجد منتجات تطابق هذه التصفية.'),
};

/** Five-item trust bar used on category pages. */
export const categoryTrust = [
  ...copy.trust,
  { icon: 'smile', title: l('Worry Free', 'بدون قلق'), sub: l('Instant 24/7 support', 'دعم فوري على مدار الساعة') },
];

/** Product page copy. */
export const prodCopy = {
  allMerch: l('All Merchandise', 'كل المنتجات'),
  reviews: l('2k+ reviews', 'أكثر من 2000 تقييم'),
  promoPill: l('10% OFF | MERCH10', 'خصم 10% | MERCH10'),
  highlights: l('Highlights', 'أبرز المزايا'),
  description: l('Description', 'الوصف'),
  specs: l('Specifications', 'المواصفات'),
  customizeNow: l('CUSTOMIZE NOW', 'خصّص الآن'),
  whatsappText: l('Hi, I need to inquire about:', 'مرحباً، أود الاستفسار عن:'),
  buyPlain: l('Or add it to the cart without customization', 'أو أضفه إلى السلة بدون تخصيص'),
  gallery: l('Product pictures', 'صور المنتج'),
};
