import type { Locale } from './types';

/** Text and settings of the home page (src/app/(site)/[locale]/page.tsx). Arabic strings are translations for this site. */
type L = Record<Locale, string>;
const l = (en: string, ar: string): L => ({ en, ar });

/** Hero pictures: product slugs (big card, then the two small ones). */
export const HERO_PRODUCTS = ['oversize-hoodie', '6-panel-baseball-cap', 'aluminium-sports-gym-bottle'];

/** "Start designing" opens the designer with this product. */
export const DESIGN_PRODUCT = 'short-sleeve-tshirt';

/** Bestsellers grid: product slug + which tab it belongs to. Missing slugs are skipped. */
export const BESTSELLERS: { slug: string; group: 'apparel' | 'bags' | 'more' }[] = [
  { slug: 'short-sleeve-tshirt', group: 'apparel' },
  { slug: 'oversize-hoodie', group: 'apparel' },
  { slug: 'bomber-jacket', group: 'apparel' },
  { slug: '6-panel-baseball-cap', group: 'apparel' },
  { slug: 'canvas-tote-bag', group: 'bags' },
  { slug: 'nomad-backpack', group: 'bags' },
  { slug: 'aluminium-sports-gym-bottle', group: 'more' },
  { slug: 'eco-friendly-notebook', group: 'more' },
];

/** Category bento: the first tile is the large one, `wide` spans two columns. */
export const HOME_CATEGORIES: { slug: string; label: L; sub: L; bg: string; size?: 'big' | 'wide' }[] = [
  { slug: 'tshirts-polos', label: l('T-shirts & Polos', 'القمصان والبولو'), sub: l('120+ styles · No minimums', '+120 تصميم · بدون حد أدنى'), bg: '#ffe9a8', size: 'big' },
  { slug: 'hoodies-jackets', label: l('Hoodies & Jackets', 'هوديات وجاكيتات'), sub: l('Cosy, branded', 'دافئة وبعلامتك'), bg: '#ffd6e4' },
  { slug: 'caps-hats', label: l('Caps & Hats', 'قبعات وأغطية'), sub: l('Embroidered', 'مطرّزة'), bg: '#d6ebff' },
  { slug: 'drinkware', label: l('Bottles & Mugs', 'زجاجات وأكواب'), sub: l('Desk to gym', 'من المكتب إلى النادي'), bg: '#d4f5e7' },
  { slug: 'bags-backpacks', label: l('Bags & Backpacks', 'حقائب وحقائب ظهر'), sub: l('Totes to travel', 'من الحقائب اليومية إلى السفر'), bg: '#ebe4ff' },
  { slug: 'uniforms-workwear', label: l('Uniforms & Workwear', 'ملابس موحدة وملابس عمل'), sub: l('Outfit the whole team', 'جهّز فريقك بالكامل'), bg: '#ffe1cc', size: 'wide' },
  { slug: 'travel-tech', label: l('Tech & Travel', 'سفر وتقنية'), sub: l('Gadgets they keep', 'أدوات يحتفظون بها'), bg: '#e6e8ec' },
  { slug: 'office-stationery', label: l('Office & Stationery', 'مكتبية وقرطاسية'), sub: l('Notebooks, pens', 'دفاتر وأقلام'), bg: '#fff0c2' },
];

export const homeCopy = {
  eyebrowTag: l('NEW', 'جديد'),
  eyebrow: l('Design it live: see your logo on the product', 'صمّم مباشرة وشاهد شعارك على المنتج'),
  h1a: l('Your brand,', 'علامتك التجارية'),
  h1b: l('on', 'على'),
  h1hl: l('everything', 'كل شيء'),
  h1c: l('you love.', 'تحبه.'),
  lead: l(
    'Custom T-shirts, hoodies, bags, bottles and gifts: printed or embroidered in our UAE factory. No minimums, fast delivery.',
    'تيشرتات وهوديات وحقائب وزجاجات وهدايا مخصصة، مطبوعة أو مطرّزة في مصنعنا في الإمارات. بدون حد أدنى وتوصيل سريع.'
  ),
  startDesigning: l('Start designing', 'ابدأ التصميم'),
  browse: l('Browse 1,000+ products', 'تصفّح أكثر من 1,000 منتج'),
  proof: l('50,000+ happy customers', 'أكثر من 50,000 عميل سعيد'),
  chip1: l('No minimums', 'بدون حد أدنى'), chip1s: l('Order just one', 'اطلب قطعة واحدة'),
  chip2: l('Fast & free shipping', 'شحن سريع ومجاني'), chip2s: l('Delivered on time', 'في الموعد'),
  chip3: l('Free design check', 'مراجعة مجانية للتصميم'), chip3s: l('By our designers', 'من مصممينا'),
  brands: l('Customize world-leading brands', 'خصّص أشهر العلامات التجارية العالمية'),

  catKicker: l('Shop by category', 'تسوّق حسب الفئة'),
  catTitle: l('Merch for every moment', 'منتجات لكل مناسبة'),
  catSub: l('From team uniforms to client gifts: pick a category and make it yours in minutes.', 'من ملابس الفريق إلى هدايا العملاء: اختر فئة واجعلها لك في دقائق.'),
  allCats: l('View all products', 'عرض كل المنتجات'),

  howKicker: l('How it works', 'كيف يعمل'),
  howTitle: l('From idea to doorstep in three steps', 'من الفكرة إلى بابك في ثلاث خطوات'),
  tryDesigner: l('Try the designer', 'جرّب أداة التصميم'),
  steps: [
    { t: l('Pick a product', 'اختر منتجاً'), d: l('Choose from 1,000+ products: apparel, drinkware, bags, tech and gifts. Any colour, any size.', 'اختر من أكثر من 1,000 منتج: ملابس وأكواب وحقائب وتقنية وهدايا. بأي لون وأي مقاس.') },
    { t: l('Design it live', 'صمّمه مباشرة'), d: l('Upload your logo or add text in our online designer. See it on the front, back and sides instantly.', 'ارفع شعارك أو أضف نصاً في أداة التصميم، وشاهده على الأمام والخلف والجوانب فوراً.') },
    { t: l('We print & deliver', 'نطبع ونوصّل'), d: l('Our designers check every design for free, then we print or embroider and ship. Track it every step.', 'يراجع مصممونا كل تصميم مجاناً، ثم نطبع أو نطرّز ونشحن. وتابع طلبك خطوة بخطوة.') },
  ],

  bestKicker: l('Bestsellers', 'الأكثر مبيعاً'),
  bestTitle: l('Customer favourites', 'المفضّلة لدى عملائنا'),
  tabAll: l('All', 'الكل'), tabApparel: l('Apparel', 'ملابس'), tabBags: l('Bags', 'حقائب'), tabMore: l('Drinkware & more', 'أكواب والمزيد'),
  customizeNow: l('Customize now', 'خصّص الآن'),
  bestseller: l('Bestseller', 'الأكثر مبيعاً'),

  corpTag: l('For teams & companies', 'للفرق والشركات'),
  corpTitle: l('Corporate gifts people actually keep', 'هدايا شركات يحتفظ بها الجميع'),
  corpText: l('Welcome kits, event giveaways and client gifts, branded and packed in one place.', 'حقائب ترحيب وهدايا فعاليات وهدايا عملاء، بعلامتك ومغلفة في مكان واحد.'),
  corpPerks: [l('Up to 40% bulk discounts', 'خصومات حتى 40% للكميات'), l('No minimums', 'بدون حد أدنى'), l('Free design check', 'مراجعة مجانية للتصميم')],
  corpCta: l('Explore gifting', 'استكشف الهدايا'),
  ecoTag: l('Sustainable', 'مستدام'),
  ecoTitle: l('Eco-friendly merch', 'منتجات صديقة للبيئة'),
  ecoText: l('Recycled, organic and reusable products that look good and do good.', 'منتجات معاد تدويرها وعضوية وقابلة لإعادة الاستخدام، جميلة ومفيدة.'),
  ecoCta: l('Shop eco', 'تسوّق المنتجات البيئية'),

};
