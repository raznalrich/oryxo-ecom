import type { Locale } from './types';

/**
 * Designer configuration.
 *
 * Pricing rule (from the original designer's price breakdown): unit price = product base price + printing fee;
 * total = unit price x quantity. Attributes / background / design templates / external are 0 on the original
 * breakdown and are shown as 0 here.
 *
 * !! The only printing fee visible in the source material is AED 10 for "Printed" (Baseball Cap, AED 18 -> AED 28).
 * !! The fee for "Embroidered" (and any per-product variation) is NOT in the mirror - it lives in Lumise's database.
 * !! Both are set to 10 as a placeholder: replace with the real values before taking orders.
 */
export type DesignStyle = 'printed' | 'embroidered';
export const DESIGN_STYLES: DesignStyle[] = ['printed', 'embroidered'];
export const PRINTING_FEES: Record<DesignStyle, number> = { printed: 10, embroidered: 10 };
export const printingFee = (s: string | undefined): number => (s === 'embroidered' ? PRINTING_FEES.embroidered : PRINTING_FEES.printed);

/** The design stage is a square canvas of STAGE x STAGE px; the mockup is fitted inside it (object-fit: contain). */
export const STAGE = 640;
/** Printable area as fractions of the stage (keep in sync with `.dz-area { inset: 22% 26% }` in designer.css). */
export const PRINT_AREA = { left: 0.26, top: 0.22, width: 0.48, height: 0.56 } as const;

/** Names of the views shown in the right-hand rail (same order as the original designer). */
export const VIEW_LABELS: Record<Locale, string[]> = {
  en: ['Front Side', 'Back Side', 'Right', 'Left'],
  ar: ['الأمام', 'الخلف', 'اليمين', 'اليسار'],
};

/** Colour names -> swatch. Unknown names are shown as text chips. */
export const COLOUR_HEX: Record<string, string> = {
  white: '#ffffff', black: '#000000', 'dark blue': '#14185f', navy: '#14185f', 'navy blue': '#14185f', blue: '#1e5bd8',
  'royal blue': '#2a4fd6', 'light blue': '#8ec5ee', red: '#ff0000', pink: '#f9a8b8', 'light pink': '#f9c9d4', grey: '#9aa0a6',
  gray: '#9aa0a6', 'light grey': '#dcdcd8', 'light gray': '#dcdcd8', 'dark grey': '#4b5056', green: '#1f9d55', 'dark green': '#14532d',
  'light green': '#a7e3b7', yellow: '#f6d21a', orange: '#f28c1b', purple: '#7c3aed', brown: '#6b4423', beige: '#e8dcc4',
  cyan: '#22c3e6', maroon: '#7a1f2b', burgundy: '#7a1f2b', gold: '#d4af37', silver: '#c0c0c0', khaki: '#c3b091', cream: '#f5efe0',
  'sky blue': '#7ec8f0', turquoise: '#2ec4b6', teal: '#127c7c', lime: '#a3e635', olive: '#6b7a2c', 'off white': '#f3efe6',
};

export const copy = {
  en: {
    save: 'Save', saved: 'Design saved', promo: 'Get EXTRA 20% OFF on Checkout', addToCart: 'ADD TO CART', checkout: 'CHECKOUT',
    product: 'PRODUCT', images: 'IMAGES', text: 'TEXT', changeProduct: 'Change Product', designStyle: 'Design Style', helpMe: 'Help me choose',
    howItLooks: 'How it looks', popular: 'Popular', printed: 'Printed', embroidered: 'Embroidered', productColor: 'Product Color:', material: 'Material:',
    choose: 'Choose', quantity: 'Quantity:', notes: 'Special Notes For Delivery:', formula: 'Price calculation formula',
    baseCaption: 'Base price', attributes: 'Attributes', background: 'Background Price', templates: 'Design templates', printing: 'Printing',
    external: 'External', total: 'Total', formulaNote: 'Price, quantity and printing are affected by the variation', basePriceWord: 'Base price',
    uploadTitle: 'Upload an image', uploadHint: 'PNG, JPG, WebP or GIF, up to 5 MB.', uploadBtn: 'Choose a file', yourImages: 'Your images (click to add)',
    addText: 'Add text', textPlaceholder: 'Type your text', font: 'Font', colour: 'Colour', size: 'Size', delete: 'Delete selected', undo: 'Undo', redo: 'Redo', clear: 'Clear view',
    emptyDesign: 'Add some text or an image first.', saving: 'Saving…', failed: 'Could not save. Please try again.', added: 'Added to cart', close: 'Close',
    note: 'Our designers check every design for free before it’s made.', views: 'Views', zoom: 'Zoom', imageRules: 'PNG, JPG, WebP or GIF, up to 5 MB.',
    styleHelpTitle: 'Which design style?', yes: 'Great for', no: 'Not suitable for',
    printedLine: 'Printed in full colour, straight onto your product.', printedCap: 'Flat, full-colour ink',
    printedYes: ['Any colours, photos and gradients', 'Small text and fine detail'], printedNo: [] as string[],
    embLine: 'Your design is stitched with thread for a raised, premium look.', embCap: 'Raised, stitched thread',
    embYes: ['Bold logos and simple text'], embNo: ['Photos, gradients or tiny text'],
  },
  ar: {
    save: 'حفظ', saved: 'تم حفظ التصميم', promo: 'احصل على خصم إضافي 20% عند الدفع', addToCart: 'أضف إلى السلة', checkout: 'إتمام الطلب',
    product: 'المنتج', images: 'الصور', text: 'النص', changeProduct: 'تغيير المنتج', designStyle: 'نمط التصميم', helpMe: 'ساعدني في الاختيار',
    howItLooks: 'كيف يبدو', popular: 'الأكثر طلباً', printed: 'مطبوع', embroidered: 'مطرّز', productColor: 'لون المنتج:', material: 'الخامة:',
    choose: 'اختر', quantity: 'الكمية:', notes: 'ملاحظات خاصة للتوصيل:', formula: 'طريقة حساب السعر',
    baseCaption: 'السعر الأساسي', attributes: 'الخصائص', background: 'سعر الخلفية', templates: 'قوالب التصميم', printing: 'الطباعة',
    external: 'خارجي', total: 'الإجمالي', formulaNote: 'يتأثر السعر والكمية والطباعة بالنوع', basePriceWord: 'السعر الأساسي',
    uploadTitle: 'ارفع صورة', uploadHint: 'PNG أو JPG أو WebP أو GIF حتى 5 ميغابايت.', uploadBtn: 'اختر ملفاً', yourImages: 'صورك (اضغط للإضافة)',
    addText: 'أضف نصاً', textPlaceholder: 'اكتب نصك', font: 'الخط', colour: 'اللون', size: 'الحجم', delete: 'حذف المحدد', undo: 'تراجع', redo: 'إعادة', clear: 'مسح الواجهة',
    emptyDesign: 'أضف نصاً أو صورة أولاً.', saving: 'جارٍ الحفظ…', failed: 'تعذر الحفظ. حاول مرة أخرى.', added: 'تمت الإضافة إلى السلة', close: 'إغلاق',
    note: 'يراجع مصمموننا كل تصميم مجاناً قبل التنفيذ.', views: 'الواجهات', zoom: 'تكبير', imageRules: 'PNG أو JPG أو WebP أو GIF حتى 5 ميغابايت.',
    styleHelpTitle: 'أي نمط تصميم؟', yes: 'مناسب لـ', no: 'غير مناسب لـ',
    printedLine: 'طباعة بألوان كاملة مباشرة على المنتج.', printedCap: 'حبر مسطح بألوان كاملة',
    printedYes: ['أي ألوان وصور وتدرجات', 'نصوص صغيرة وتفاصيل دقيقة'], printedNo: [] as string[],
    embLine: 'يُطرَّز تصميمك بالخيوط لمظهر بارز وفاخر.', embCap: 'خيوط مطرّزة بارزة',
    embYes: ['شعارات جريئة ونصوص بسيطة'], embNo: ['الصور والتدرجات والنصوص الصغيرة جداً'],
  },
} as const;
export type DesignCopy = (typeof copy)['en'];
