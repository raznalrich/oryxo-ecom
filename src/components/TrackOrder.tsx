'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { trackOrderAction } from '@/app/track-actions';
import { STATUS_LABEL, TRACK_STEPS, trackCopy, type PublicTracking, type TrackResult } from '@/lib/tracking-copy';
import type { Locale } from '@/lib/types';

function Submit({ l }: { l: Locale }) {
  const { pending } = useFormStatus();
  return <button className="btn" type="submit" disabled={pending}>{pending ? trackCopy[l].searching : trackCopy[l].submit}</button>;
}

const when = (iso: string, l: Locale, time = true) => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  // A plain date (the estimated delivery, "2026-12-02") is a calendar day: show it as-is in every time zone.
  const dayOnly = /^\d{4}-\d{2}-\d{2}$/.test(iso) ? { timeZone: 'UTC' } : {};
  return d.toLocaleString(l === 'ar' ? 'ar-AE' : 'en-GB', time ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium', ...dayOnly });
};

/** Customer tracking page: order number + email in, current status / location / history out. */
export default function TrackOrder({ l, initialOrder = '' }: { l: Locale; initialOrder?: string }) {
  const c = trackCopy[l];
  const [state, action] = useFormState<TrackResult, FormData>(trackOrderAction, null);
  return (
    <div className="trk">
      <form action={action} className="trk-form">
        <label>{c.order}<input type="text" name="order" required defaultValue={initialOrder} placeholder={c.orderPh} autoComplete="off" dir="ltr" maxLength={40} /></label>
        <label>{c.email}<input type="email" name="email" required autoComplete="email" dir="ltr" maxLength={200} /></label>
        <Submit l={l} />
      </form>
      {state && !state.ok ? <div className="notice" role="alert">{c[state.error]}</div> : null}
      {state?.ok ? <Result o={state.order} l={l} /> : null}
    </div>
  );
}

function Result({ o, l }: { o: PublicTracking; l: Locale }) {
  const c = trackCopy[l];
  const label = (s: string) => STATUS_LABEL[s]?.[l] ?? s;
  const step = TRACK_STEPS.indexOf(o.status as (typeof TRACK_STEPS)[number]);
  const stopped = step === -1;
  // The order confirmation is always the first entry, even before the admin adds updates.
  const events = o.events.some((e) => e.status === 'paid') ? o.events : [...o.events, { at: o.placedAt, status: 'paid', location: null, note: null }];
  return (
    <section className="trk-card" aria-live="polite">
      <header className="trk-head">
        <div><span className="trk-k">{c.orderLabel}</span><strong dir="ltr">#{o.number}</strong></div>
        <div><span className="trk-k">{c.placed}</span>{when(o.placedAt, l, false)}</div>
        <div><span className="trk-k">{c.status}</span><strong className={`trk-status s-${o.status}`}>{label(o.status)}</strong></div>
      </header>

      {stopped ? (
        <div className="notice">{c.stopped} <strong>{label(o.status)}</strong>.</div>
      ) : (
        <ol className="trk-steps">
          {TRACK_STEPS.map((s, i) => (
            <li key={s} className={i < step ? 'done' : i === step ? 'now' : ''} aria-current={i === step ? 'step' : undefined}>
              <span className="dot" aria-hidden="true">{i < step ? '✓' : i + 1}</span>
              <span>{label(s)}</span>
            </li>
          ))}
        </ol>
      )}

      <dl className="trk-facts">
        {o.location ? <div className="hl"><dt>{c.location}</dt><dd>📍 {o.location}</dd></div> : null}
        {o.eta && !['delivered', 'cancelled', 'refunded'].includes(o.status) ? <div><dt>{c.eta}</dt><dd>{when(o.eta, l, false)}</dd></div> : null}
        {o.destination ? <div><dt>{c.shipTo}</dt><dd>{o.destination}</dd></div> : null}
        {o.carrier ? <div><dt>{c.carrier}</dt><dd>{o.carrier}</dd></div> : null}
        {o.trackingNumber ? (
          <div>
            <dt>{c.trackingNo}</dt>
            <dd dir="ltr">{o.trackingNumber}{o.trackingUrl ? <> · <a href={o.trackingUrl} target="_blank" rel="noopener noreferrer nofollow">{c.carrierLink} ↗</a></> : null}</dd>
          </div>
        ) : o.trackingUrl ? <div><dt>{c.carrier}</dt><dd><a href={o.trackingUrl} target="_blank" rel="noopener noreferrer nofollow">{c.carrierLink} ↗</a></dd></div> : null}
        <div><dt>{c.items}</dt><dd>{o.items.map((i, k) => <div key={k}>{i.name} × {i.quantity}</div>)}</dd></div>
      </dl>

      <h2 className="trk-h2">{c.history}</h2>
      {events.length === 0 ? <p className="trk-muted">{c.noUpdates}</p> : (
        <ol className="trk-history">
          {events.map((e, k) => (
            <li key={k} className={k === 0 ? 'latest' : ''}>
              <time dateTime={e.at}>{when(e.at, l)}</time>
              <strong>{label(e.status)}</strong>
              {e.location ? <span className="trk-loc">📍 {e.location}</span> : null}
              {e.note ? <p>{e.note}</p> : null}
            </li>
          ))}
        </ol>
      )}
      <p className="trk-muted">{c.help}</p>
    </section>
  );
}
