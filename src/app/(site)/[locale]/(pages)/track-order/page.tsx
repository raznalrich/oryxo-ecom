import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { isLocale } from '@/lib/i18n';
import { trackCopy } from '@/lib/tracking-copy';
import TrackOrder from '@/components/TrackOrder';
import '@/app/track.css';

export const metadata: Metadata = { title: 'Track your order', robots: { index: false } };

export default function TrackOrderPage({ params, searchParams }: { params: { locale: string }; searchParams: { order?: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const order = /^[0-9a-f]{8}$/i.test(searchParams.order ?? '') ? searchParams.order!.toUpperCase() : '';
  return (
    <>
      <h1 className="page-title">{trackCopy[l].title}</h1>
      <p className="trk-intro">{trackCopy[l].intro}</p>
      <TrackOrder l={l} initialOrder={order} />
    </>
  );
}
