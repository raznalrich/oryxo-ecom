import type { Locale } from './types';

export const LOCALES: Locale[] = ['en', 'ar'];
export const isLocale = (v: string): v is Locale => v === 'en' || v === 'ar';
export const dirOf = (l: Locale) => (l === 'ar' ? 'rtl' : 'ltr');

/** Locale-aware path: English at the root, Arabic under /ar. */
export function href(l: Locale, path: string): string {
  const p = path.startsWith('/') ? path : '/' + path;
  if (l === 'ar') return p === '/' ? '/ar' : '/ar' + p;
  return p;
}

const dict = {
  en: {
    siteName: 'Merchlist',
    tagline: 'Custom T-shirts, Merch & Gifts',
    shop: 'Shop',
    blog: 'Blog',
    about: 'About us',
    contact: 'Contact',
    cart: 'Cart',
    account: 'Account',
    login: 'Log in',
    customize: 'Customize',
    addToCart: 'Add to cart',
    quantity: 'Quantity',
    price: 'Price',
    from: 'From',
    sku: 'SKU',
    categories: 'Categories',
    allProducts: 'All products',
    all: 'All',
    noResults: 'No products found.',
    readMore: 'Read more',
    emptyCart: 'Your cart is empty.',
    continueShopping: 'Continue shopping',
    subtotal: 'Subtotal',
    checkout: 'Checkout',
    remove: 'Remove',
    update: 'Update',
    design: 'Your design',
    designTitle: 'Design your product',
    addText: 'Add text',
    uploadImage: 'Upload image',
    deleteSel: 'Delete selected',
    undo: 'Undo',
    redo: 'Redo',
    saveAndAdd: 'Save design & add to cart',
    orderThanks: 'Thank you for your order',
    orderThanksBody: 'We have received your payment and will start on your order shortly.',
    checkoutOff: 'Online payment is not configured on this site yet.',
    email: 'Email',
    password: 'Password',
    register: 'Create account',
    logout: 'Log out',
    orders: 'Your orders',
    noOrders: 'You have no orders yet.',
    relatedProducts: 'Related products',
    description: 'Description',
    details: 'Details',
    search: 'Search',
    language: 'العربية',
    filterTag: 'Filtered by tag',
    footerNote: 'Custom printed merchandise for businesses and individuals.',
    unavailable: 'Price on request',
  },
  ar: {
    siteName: 'ميرشليست',
    tagline: 'تيشرتات ومنتجات وهدايا مخصصة',
    shop: 'المتجر',
    blog: 'المدونة',
    about: 'من نحن',
    contact: 'تواصل معنا',
    cart: 'السلة',
    account: 'حسابي',
    login: 'تسجيل الدخول',
    customize: 'خصّص',
    addToCart: 'أضف إلى السلة',
    quantity: 'الكمية',
    price: 'السعر',
    from: 'ابتداءً من',
    sku: 'رمز المنتج',
    categories: 'التصنيفات',
    allProducts: 'كل المنتجات',
    all: 'الكل',
    noResults: 'لم يتم العثور على منتجات.',
    readMore: 'اقرأ المزيد',
    emptyCart: 'سلتك فارغة.',
    continueShopping: 'متابعة التسوق',
    subtotal: 'المجموع الفرعي',
    checkout: 'إتمام الطلب',
    remove: 'إزالة',
    update: 'تحديث',
    design: 'تصميمك',
    designTitle: 'صمّم منتجك',
    addText: 'أضف نصاً',
    uploadImage: 'ارفع صورة',
    deleteSel: 'حذف المحدد',
    undo: 'تراجع',
    redo: 'إعادة',
    saveAndAdd: 'احفظ التصميم وأضفه إلى السلة',
    orderThanks: 'شكراً لطلبك',
    orderThanksBody: 'استلمنا دفعتك وسنبدأ بتجهيز طلبك قريباً.',
    checkoutOff: 'الدفع الإلكتروني غير مفعّل على هذا الموقع بعد.',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    register: 'إنشاء حساب',
    logout: 'تسجيل الخروج',
    orders: 'طلباتك',
    noOrders: 'ليس لديك طلبات بعد.',
    relatedProducts: 'منتجات ذات صلة',
    description: 'الوصف',
    details: 'التفاصيل',
    search: 'بحث',
    language: 'English',
    filterTag: 'تمت التصفية حسب الوسم',
    footerNote: 'منتجات مطبوعة حسب الطلب للشركات والأفراد.',
    unavailable: 'السعر عند الطلب',
  },
} as const;

export type Dict = (typeof dict)['en'];
export const t = (l: Locale): Dict => dict[l] as Dict;

export function money(amount: number | null, currency: string, l: Locale): string {
  if (amount === null) return t(l).unavailable;
  return new Intl.NumberFormat(l === 'ar' ? 'ar-AE' : 'en-AE', { style: 'currency', currency }).format(amount);
}
