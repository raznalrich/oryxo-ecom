import type { Locale } from './types';

/** What the public tracking page may show about an order (no address, phone or prices). */
export interface PublicTracking {
  number: string;
  status: string;
  placedAt: string;
  items: { name: string; quantity: number }[];
  destination: string;
  carrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  location: string | null;
  eta: string | null;
  events: { at: string; status: string; location: string | null; note: string | null }[];
}

export type TrackResult = { ok: true; order: PublicTracking } | { ok: false; error: 'notFound' | 'invalid' | 'busy' | 'unavailable' } | null;

/** The steps of the progress bar, in order. Cancelled / refunded orders are shown with a banner instead. */
export const TRACK_STEPS = ['paid', 'in_production', 'shipped', 'out_for_delivery', 'delivered'] as const;

const L = (en: string, ar: string) => ({ en, ar });

export const STATUS_LABEL: Record<string, Record<Locale, string>> = {
  pending: L('Awaiting payment', 'بانتظار الدفع'),
  paid: L('Order confirmed', 'تم تأكيد الطلب'),
  in_production: L('In production', 'قيد التنفيذ'),
  shipped: L('Shipped', 'تم الشحن'),
  out_for_delivery: L('Out for delivery', 'خرج للتوصيل'),
  delivered: L('Delivered', 'تم التوصيل'),
  cancelled: L('Cancelled', 'ملغي'),
  refunded: L('Refunded', 'تم استرداد المبلغ'),
};

export const trackCopy = {
  en: {
    title: 'Track your order',
    intro: 'Enter the order number from your confirmation and the email address you used at checkout.',
    order: 'Order number', orderPh: 'e.g. 3F2A9C1B', email: 'Email address', submit: 'Track order', searching: 'Searching…',
    notFound: 'We could not find an order with that number and email address. Check both and try again.',
    invalid: 'Enter your order number (at least 8 characters) and a valid email address.',
    busy: 'Too many attempts. Please wait a few minutes and try again.',
    unavailable: 'Order tracking is temporarily unavailable. Please try again later.',
    orderLabel: 'Order', placed: 'Placed', status: 'Current status', location: 'Current location', eta: 'Estimated delivery',
    carrier: 'Carrier', trackingNo: 'Tracking number', carrierLink: 'Track with the carrier', items: 'Items', shipTo: 'Delivering to',
    history: 'Delivery updates', noUpdates: 'No updates yet. We will add them here as your order moves along.',
    stopped: 'This order is', another: 'Track another order', help: 'Questions about your order? Contact us and quote your order number.',
  },
  ar: {
    title: 'تتبع طلبك',
    intro: 'أدخل رقم الطلب الموجود في رسالة التأكيد والبريد الإلكتروني الذي استخدمته عند الدفع.',
    order: 'رقم الطلب', orderPh: 'مثال: 3F2A9C1B', email: 'البريد الإلكتروني', submit: 'تتبع الطلب', searching: 'جارٍ البحث…',
    notFound: 'لم نجد طلباً بهذا الرقم وهذا البريد الإلكتروني. تحقق منهما وحاول مرة أخرى.',
    invalid: 'أدخل رقم الطلب (8 أحرف على الأقل) وبريداً إلكترونياً صحيحاً.',
    busy: 'محاولات كثيرة. انتظر بضع دقائق ثم حاول مرة أخرى.',
    unavailable: 'تتبع الطلبات غير متاح مؤقتاً. حاول لاحقاً.',
    orderLabel: 'الطلب', placed: 'تاريخ الطلب', status: 'الحالة الحالية', location: 'الموقع الحالي', eta: 'موعد التوصيل المتوقع',
    carrier: 'شركة الشحن', trackingNo: 'رقم التتبع', carrierLink: 'التتبع لدى شركة الشحن', items: 'المنتجات', shipTo: 'التوصيل إلى',
    history: 'تحديثات التوصيل', noUpdates: 'لا توجد تحديثات بعد. سنضيفها هنا مع تقدّم طلبك.',
    stopped: 'حالة هذا الطلب:', another: 'تتبع طلب آخر', help: 'لديك سؤال عن طلبك؟ تواصل معنا واذكر رقم الطلب.',
  },
} as const;
export type TrackCopy = (typeof trackCopy)['en'];
