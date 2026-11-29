'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { Canvas, FabricObject } from 'fabric';
import { addDesignToCart } from '@/app/actions';
import { COLOUR_HEX, DESIGN_STYLES, PRINTING_FEES, STAGE, VIEW_LABELS, copy, type DesignStyle } from '@/lib/design-config';
import type { Locale } from '@/lib/types';

type Fabric = typeof import('fabric');
type Tab = 'product' | 'images' | 'text';

export interface DesignerProps {
  locale: Locale;
  productKey: string;
  productName: string;
  sku: string;
  basePrice: number;
  currency: string;
  viewImages: string[]; // candidate mockup photos, in view order (only those that load are used)
  colours: string[];
  materials: string[];
  homeHref: string;
  productsHref: string;
  cartHref: string;
}

const FONTS = ['Arial', 'Helvetica', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana', 'Tahoma', 'Impact', 'Trebuchet MS', 'Lato', 'Poppins'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']; // SVG is deliberately not accepted
const SIZE = STAGE;
const EMPTY = '{"version":"6","objects":[]}';

const fmt = (n: number, cur: string, l: Locale) => `${cur} ${new Intl.NumberFormat(l === 'ar' ? 'ar-AE' : 'en-US', { maximumFractionDigits: 2 }).format(n)}`;

/* ---------- small inline icons ---------- */
const I = {
  cube: <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><path d="M12 2l9 5v10l-9 5-9-5V7l9-5zm0 2.3L5.6 7.9 12 11.5l6.4-3.6L12 4.3zM5 9.6v6.2l6 3.4v-6.2L5 9.6zm14 0l-6 3.4v6.2l6-3.4V9.6z" /></svg>,
  image: <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.8" fill="currentColor" /><path d="M4 18l5-5 4 4 3-3 4 4" /></svg>,
  text: <svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor" aria-hidden="true"><text x="12" y="19" textAnchor="middle" fontFamily="Georgia, serif" fontWeight="700" fontSize="24">a</text></svg>,
  swap: <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4" /></svg>,
  info: <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.2" /><path d="M12 11v5.5" /><circle cx="12" cy="7.6" r=".6" fill="currentColor" /></svg>,
  check: <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>,
  yes: <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#1f8f4e" /><path d="M7.6 12.4l3 3 5.8-6.2" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>,
  no: <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#d63a2f" /><path d="M8.6 8.6l6.8 6.8M15.4 8.6l-6.8 6.8" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" /></svg>,
  close: <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>,
  printed: (
    <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
      <path d="M12 6c4 6 7 10 7 15a7 7 0 11-14 0c0-5 3-9 7-15z" fill="#19b5e6" />
      <path d="M24 4c4 6 7 10 7 15a7 7 0 11-14 0c0-5 3-9 7-15z" fill="#e6339b" />
      <path d="M36 6c4 6 7 10 7 15a7 7 0 11-14 0c0-5 3-9 7-15z" fill="#f4c60b" />
      <path d="M24 22c4 6 7 10 7 15a7 7 0 11-14 0c0-5 3-9 7-15z" fill="#1a1a1a" />
    </svg>
  ),
  embroidered: (
    <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
      <rect x="9" y="6" width="30" height="5" rx="2" fill="#c98a2b" />
      <rect x="12" y="11" width="24" height="26" fill="#e9a23b" />
      <path d="M12 16l24 4M12 22l24 4M12 28l24 4" stroke="#7a4a12" strokeWidth="2" />
      <path d="M12 14l24 4M12 20l24 4M12 26l24 4" stroke="#3a7bd5" strokeWidth="2" />
      <rect x="9" y="37" width="30" height="5" rx="2" fill="#c98a2b" />
    </svg>
  ),
  cart: <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 4h2.5l2.2 11h10.6l2-8H7" /><circle cx="9" cy="19.5" r="1.4" /><circle cx="17" cy="19.5" r="1.4" /></svg>,
};

function Modal({ title, onClose, children, closeLabel }: { title?: string; onClose: () => void; children: React.ReactNode; closeLabel: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="dz-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dz-modal" role="dialog" aria-modal="true" aria-label={title}>
        <button ref={ref} className="dz-modal-x" onClick={onClose} aria-label={closeLabel}>{I.close}</button>
        {children}
      </div>
    </div>
  );
}

export default function Designer(p: DesignerProps) {
  const l = p.locale;
  const c = copy[l];
  const router = useRouter();

  const canvasEl = useRef<HTMLCanvasElement>(null);
  const canvas = useRef<Canvas | null>(null);
  const fab = useRef<Fabric | null>(null);
  const busy = useRef(false);
  const viewRef = useRef(0);
  const viewJson = useRef<(string | null)[]>([null, null, null, null]);
  const viewPreview = useRef<(string | null)[]>([null, null, null, null]);
  const hist = useRef<{ s: string[]; p: number }[]>([0, 1, 2, 3].map(() => ({ s: [], p: -1 })));
  const designId = useRef<string | null>(null);

  const [tab, setTab] = useState<Tab>('product');
  const [style, setStyle] = useState<DesignStyle>('printed');
  const [colour, setColour] = useState(p.colours[0] ?? '');
  const [material, setMaterial] = useState('');
  const [qty, setQty] = useState(1);
  const [notes, setNotes] = useState('');
  const [view, setView] = useState(0);
  const [views, setViews] = useState<string[]>([]);
  const [zoom, setZoom] = useState(89);
  const [text, setText] = useState('');
  const [font, setFont] = useState(FONTS[0]);
  const [fill, setFill] = useState('#111111');
  const [size, setSize] = useState(48);
  const [lib, setLib] = useState<string[]>([]);
  const [toast, setToast] = useState('');
  const [busyBtn, setBusyBtn] = useState(false);
  const [modal, setModal] = useState<'help' | 'formula' | null>(null);
  const [cartCount, setCartCount] = useState(0);

  const unit = p.basePrice + PRINTING_FEES[style];
  const total = Math.round(unit * qty * 100) / 100;

  const say = useCallback((m: string) => {
    setToast(m);
    window.setTimeout(() => setToast((t) => (t === m ? '' : t)), 2600);
  }, []);

  /* which mockup photos actually load -> the available views */
  useEffect(() => {
    let alive = true;
    Promise.all(
      p.viewImages.slice(0, 4).map((src) => new Promise<string | null>((res) => { const im = new Image(); im.onload = () => res(src); im.onerror = () => res(null); im.src = src; })),
    ).then((r) => alive && setViews(r.filter((x): x is string => !!x)));
    return () => { alive = false; };
  }, [p.viewImages]);

  useEffect(() => {
    fetch('/api/cart/count', { cache: 'no-store' }).then((r) => r.json()).then((d) => setCartCount(Number(d.count) || 0)).catch(() => {});
  }, []);

  /* ---------- Fabric canvas ---------- */
  const snap = useCallback(() => {
    const cv = canvas.current;
    if (busy.current || !cv) return;
    designId.current = null; // design changed: a new save is needed
    const h = hist.current[viewRef.current];
    h.s = h.s.slice(0, h.p + 1);
    h.s.push(JSON.stringify(cv.toJSON()));
    h.p = h.s.length - 1;
  }, []);

  useEffect(() => {
    let disposed = false;
    let cv: Canvas | undefined;
    (async () => {
      const f = await import('fabric');
      if (disposed || !canvasEl.current) return;
      fab.current = f;
      cv = new f.Canvas(canvasEl.current, { width: SIZE, height: SIZE, preserveObjectStacking: true });
      cv.setDimensions({ width: '100%', height: '100%' }, { cssOnly: true });
      canvas.current = cv;
      hist.current.forEach((h) => { h.s = [EMPTY]; h.p = 0; });
      cv.on('object:added', snap);
      cv.on('object:modified', snap);
      cv.on('object:removed', snap);
    })();
    return () => { disposed = true; cv?.dispose(); canvas.current = null; };
  }, [snap]);

  const active = (): FabricObject | undefined => canvas.current?.getActiveObject() ?? undefined;

  function addText() {
    const cv = canvas.current, f = fab.current;
    if (!cv || !f) return;
    const t = new f.IText(text.trim() || c.textPlaceholder, { fontFamily: font, fill, fontSize: size, originX: 'center', originY: 'center', fontWeight: '700' });
    cv.add(t); cv.centerObject(t); cv.setActiveObject(t); cv.requestRenderAll();
    setText('');
  }

  function styleActive(props: Record<string, unknown>) {
    const o = active(), f = fab.current;
    if (o && f && o instanceof f.IText) { o.set(props); canvas.current?.fire('object:modified', { target: o }); canvas.current?.requestRenderAll(); }
  }

  async function placeImage(src: string) {
    const cv = canvas.current, f = fab.current;
    if (!cv || !f) return;
    const img = await f.FabricImage.fromURL(src);
    img.scale(Math.min(1, (SIZE * 0.5) / Math.max(img.width ?? SIZE, img.height ?? SIZE)));
    cv.add(img); cv.centerObject(img); cv.setActiveObject(img); cv.requestRenderAll();
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type) || file.size > MAX_IMAGE_BYTES) return say(c.imageRules);
    const r = new FileReader();
    r.onload = () => { if (typeof r.result === 'string') { setLib((x) => [r.result as string, ...x].slice(0, 12)); void placeImage(r.result); } };
    r.readAsDataURL(file);
  }

  function removeSelected() {
    const cv = canvas.current;
    if (!cv) return;
    cv.getActiveObjects().forEach((o) => cv.remove(o));
    cv.discardActiveObject(); cv.requestRenderAll();
  }

  async function restore(i: number) {
    const cv = canvas.current;
    const h = hist.current[viewRef.current];
    if (!cv || i < 0 || i >= h.s.length) return;
    busy.current = true;
    await cv.loadFromJSON(h.s[i]);
    h.p = i; designId.current = null;
    cv.requestRenderAll();
    busy.current = false;
  }

  function clearView() {
    const cv = canvas.current;
    if (!cv) return;
    cv.getObjects().forEach((o) => cv.remove(o));
    cv.requestRenderAll();
  }

  /** Remember the current view's JSON + preview, then show another view. */
  async function switchView(n: number) {
    const cv = canvas.current;
    if (!cv || n === viewRef.current) return;
    cv.discardActiveObject();
    viewJson.current[viewRef.current] = JSON.stringify(cv.toJSON());
    viewPreview.current[viewRef.current] = cv.toDataURL({ format: 'png', multiplier: 1 });
    busy.current = true;
    await cv.loadFromJSON(viewJson.current[n] ?? EMPTY);
    cv.requestRenderAll();
    busy.current = false;
    viewRef.current = n;
    setView(n);
  }

  /* ---------- saving / cart ---------- */
  async function persist(): Promise<string | null> {
    const cv = canvas.current;
    if (!cv) return null;
    if (designId.current) return designId.current;
    cv.discardActiveObject();
    viewJson.current[viewRef.current] = JSON.stringify(cv.toJSON());
    viewPreview.current[viewRef.current] = cv.toDataURL({ format: 'png', multiplier: 1 });
    const labels = VIEW_LABELS[l];
    const payload = [0, 1, 2, 3]
      .map((i) => ({ i, json: viewJson.current[i] ? JSON.parse(viewJson.current[i] as string) : null, preview: viewPreview.current[i] }))
      .filter((v) => v.json && Array.isArray(v.json.objects) && v.json.objects.length > 0 && v.preview)
      .map((v) => ({ index: v.i, label: labels[v.i], json: v.json, preview: v.preview }));
    if (payload.length === 0) { say(c.emptyDesign); return null; }
    const res = await fetch('/api/designs', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ productKey: p.productKey, views: payload }) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.id) { say(c.failed); return null; }
    designId.current = data.id as string;
    return designId.current;
  }

  async function onSave() {
    setBusyBtn(true); say(c.saving);
    const id = await persist();
    setBusyBtn(false);
    if (id) say(c.saved);
  }

  async function onAdd(goCheckout: boolean) {
    setBusyBtn(true); say(c.saving);
    try {
      const id = await persist();
      if (!id) return;
      const r = await addDesignToCart(p.productKey, id, qty, l, { s: style, c: colour, m: material, n: notes });
      if (!r.ok) { say(c.failed); return; }
      setCartCount(r.count);
      designId.current = null; // the next add stores a fresh design record
      say(c.added);
      if (goCheckout) router.push(r.next);
    } catch {
      say(c.failed);
    } finally {
      setBusyBtn(false);
    }
  }

  const mock = views[view] ?? views[0] ?? '';
  const scale = zoom / 100;
  const labels = VIEW_LABELS[l];
  const styleCard = (s: DesignStyle) => (
    <button key={s} type="button" className={`dz-style ${style === s ? 'on' : ''}`} onClick={() => setStyle(s)} aria-pressed={style === s}>
      {s === 'printed' ? <span className="dz-tag">{c.popular}</span> : null}
      {I[s]}<span>{s === 'printed' ? c.printed : c.embroidered}</span>
    </button>
  );

  return (
    <div className="dz" dir={l === 'ar' ? 'rtl' : 'ltr'}>
      {/* ------------ top bar ------------ */}
      <header className="dz-top">
        <Link href={p.homeHref} className="dz-logo" aria-label="Merchlist"><img src="/brand/merchlist-wordmark.png" alt="Merchlist" height={30} /></Link>
        <span className="dz-sep" aria-hidden="true" />
        <button type="button" className="dz-save" onClick={onSave} disabled={busyBtn}>{c.save}</button>
        <span className="dz-sep" aria-hidden="true" />
        <p className="dz-promo">{c.promo}</p>
        <span className="dz-price" aria-live="polite">{fmt(total, p.currency, l)}</span>
        <button type="button" className="dz-btn white" onClick={() => onAdd(false)} disabled={busyBtn}>{c.addToCart}</button>
        <button type="button" className="dz-btn green" onClick={() => onAdd(true)} disabled={busyBtn}>
          {I.cart}<span>{c.checkout}</span><b className="dz-count">{cartCount}</b>
        </button>
      </header>

      <div className="dz-body">
        {/* ------------ icon rail ------------ */}
        <nav className="dz-rail" aria-label="Designer">
          {([['product', I.cube, c.product], ['images', I.image, c.images], ['text', I.text, c.text]] as const).map(([k, icon, label]) => (
            <button key={k} type="button" className={tab === k ? 'on' : ''} onClick={() => setTab(k)} aria-pressed={tab === k}>{icon}<span>{label}</span></button>
          ))}
        </nav>

        {/* ------------ options panel ------------ */}
        <aside className="dz-panel">
          {tab === 'product' && (
            <div>
              <div className="dz-title"><h1>{p.productName}</h1><span className="dz-badge">{fmt(unit, p.currency, l)}</span></div>
              <Link className="dz-change" href={p.productsHref}>{c.changeProduct} {I.swap}</Link>

              <div className="dz-label"><span>{c.designStyle}</span><button type="button" className="dz-help" onClick={() => setModal('help')}>{I.info}<u>{c.helpMe}</u></button></div>
              <div className="dz-styles">{DESIGN_STYLES.map(styleCard)}</div>

              {p.colours.length > 0 && (
                <div className="dz-box">
                  <p className="dz-box-t">{c.productColor}</p>
                  <div className="dz-swatches" role="radiogroup" aria-label={c.productColor}>
                    {p.colours.map((name) => {
                      const hex = COLOUR_HEX[name.toLowerCase()];
                      return hex ? (
                        <button key={name} type="button" role="radio" aria-checked={colour === name} aria-label={name} title={name} className={`dz-sw ${colour === name ? 'on' : ''}`} style={{ background: hex, color: hex === '#ffffff' || hex === '#f3efe6' || hex === '#dcdcd8' ? '#111' : '#fff' }} onClick={() => setColour(name)}>{colour === name ? I.check : null}</button>
                      ) : (
                        <button key={name} type="button" role="radio" aria-checked={colour === name} className={`dz-chip ${colour === name ? 'on' : ''}`} onClick={() => setColour(name)}>{name}</button>
                      );
                    })}
                  </div>
                </div>
              )}

              {p.materials.length > 0 && (
                <div className="dz-box">
                  <label className="dz-box-t" htmlFor="dz-material">{c.material}</label>
                  <select id="dz-material" value={material} onChange={(e) => setMaterial(e.target.value)}>
                    <option value="">{c.choose}</option>
                    {p.materials.map((m) => <option key={m}>{m}</option>)}
                  </select>
                </div>
              )}

              <div className="dz-box">
                <label className="dz-box-t" htmlFor="dz-qty">{c.quantity}</label>
                <div className="dz-qty">
                  <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−">−</button>
                  <input id="dz-qty" type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Math.floor(Number(e.target.value)) || 1))} />
                  <button type="button" onClick={() => setQty((q) => q + 1)} aria-label="+">+</button>
                </div>
              </div>

              <label className="dz-notes-l" htmlFor="dz-notes">{c.notes}</label>
              <textarea id="dz-notes" rows={4} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} />

              <button type="button" className="dz-formula" onClick={() => setModal('formula')}>{c.formula} <span aria-hidden="true">{l === 'ar' ? '‹' : '›'}</span></button>
            </div>
          )}

          {tab === 'images' && (
            <div>
              <h2 className="dz-h">{c.uploadTitle}</h2>
              <label className="dz-upload">
                <input type="file" accept={IMAGE_TYPES.join(',')} onChange={onFile} />
                <span className="dz-btn dark">{c.uploadBtn}</span>
              </label>
              <p className="dz-hint">{c.uploadHint}</p>
              {lib.length > 0 && <p className="dz-box-t">{c.yourImages}</p>}
              <div className="dz-lib">{lib.map((src, i) => <button key={i} type="button" onClick={() => void placeImage(src)}><img src={src} alt="" /></button>)}</div>
            </div>
          )}

          {tab === 'text' && (
            <div>
              <h2 className="dz-h">{c.addText}</h2>
              <input className="dz-input" type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder={c.textPlaceholder} maxLength={120} onKeyDown={(e) => e.key === 'Enter' && addText()} />
              <label className="dz-box-t" htmlFor="dz-font">{c.font}</label>
              <select id="dz-font" value={font} onChange={(e) => { setFont(e.target.value); styleActive({ fontFamily: e.target.value }); }}>{FONTS.map((f) => <option key={f}>{f}</option>)}</select>
              <div className="dz-row">
                <label>{c.colour} <input type="color" value={fill} onChange={(e) => { setFill(e.target.value); styleActive({ fill: e.target.value }); }} /></label>
                <label>{c.size} <input type="number" min={8} max={300} value={size} onChange={(e) => { const n = Number(e.target.value) || 48; setSize(n); styleActive({ fontSize: n }); }} style={{ width: 76 }} /></label>
              </div>
              <button type="button" className="dz-btn dark full" onClick={addText}>{c.addText}</button>
            </div>
          )}

          {tab !== 'product' && (
            <div className="dz-actions">
              <button type="button" onClick={() => void restore(hist.current[viewRef.current].p - 1)}>{c.undo}</button>
              <button type="button" onClick={() => void restore(hist.current[viewRef.current].p + 1)}>{c.redo}</button>
              <button type="button" onClick={removeSelected}>{c.delete}</button>
              <button type="button" onClick={clearView}>{c.clear}</button>
            </div>
          )}
        </aside>

        {/* ------------ stage ------------ */}
        <main className="dz-main">
          <div className="dz-stage-wrap">
            <div className="dz-stage" style={{ transform: `scale(${scale})` }}>
              {mock ? <img className="dz-mock" src={mock} alt={p.productName} draggable={false} /> : null}
              <div className="dz-area" aria-hidden="true" />
              <div className="dz-canvas"><canvas ref={canvasEl} /></div>
            </div>
          </div>

          {views.length > 0 && (
            <ul className="dz-views" aria-label={c.views}>
              {views.map((src, i) => (
                <li key={src}>
                  <button type="button" className={view === i ? 'on' : ''} onClick={() => void switchView(i)} aria-pressed={view === i}>
                    <img src={src} alt="" /><span>{labels[i]}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="dz-zoom" role="group" aria-label={c.zoom}>
            <button type="button" onClick={() => setZoom((z) => Math.max(40, z - 10))} aria-label="−">−</button>
            <input type="range" min={40} max={200} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label={c.zoom} />
            <output>{zoom}%</output>
            <button type="button" onClick={() => setZoom((z) => Math.min(200, z + 10))} aria-label="+">+</button>
          </div>
        </main>
      </div>

      {toast ? <div className="dz-toast" role="status">{toast}</div> : null}

      {modal === 'help' && (
        <Modal title={c.styleHelpTitle} onClose={() => setModal(null)} closeLabel={c.close}>
          <h2 className="dz-h">{c.styleHelpTitle}</h2>
          <div className="dz-cmp">
            {([['printed', c.printed, c.printedCap, c.printedLine, c.printedYes, c.printedNo], ['embroidered', c.embroidered, c.embCap, c.embLine, c.embYes, c.embNo]] as const).map(([k, name, cap, line, yes, no]) => (
              <section key={k}>
                <div className="dz-cmp-h">{I[k]}<div><strong>{name}</strong><small>{cap}</small></div></div>
                <p>{line}</p>
                {yes.length > 0 && <><b>{c.yes}</b><ul>{yes.map((t) => <li key={t}>{I.yes}{t}</li>)}</ul></>}
                {no.length > 0 && <><b>{c.no}</b><ul>{no.map((t) => <li key={t}>{I.no}{t}</li>)}</ul></>}
                <button type="button" className="dz-btn dark full" onClick={() => { setStyle(k); setModal(null); }}>{name}</button>
              </section>
            ))}
          </div>
          <p className="dz-note">{c.note}</p>
        </Modal>
      )}

      {modal === 'formula' && (
        <Modal title={c.formula} onClose={() => setModal(null)} closeLabel={c.close}>
          <div className="dz-yellow">{c.formulaNote} <b>#{p.sku || p.productKey.split('/').filter(Boolean).pop()}</b>, {c.basePriceWord}: <b>{p.basePrice}</b></div>
          <table className="dz-table">
            <tbody>
              <tr><th>{c.baseCaption}</th><td>{fmt(p.basePrice, p.currency, l)}</td></tr>
              <tr><th>{c.attributes}</th><td>{fmt(0, p.currency, l)}</td></tr>
              <tr><th>{c.background}</th><td>{fmt(0, p.currency, l)}</td></tr>
              <tr><th>{c.templates}</th><td>{fmt(0, p.currency, l)}</td></tr>
              <tr><th>{c.printing}</th><td>{fmt(PRINTING_FEES[style], p.currency, l)}</td></tr>
              <tr><th>{c.external}</th><td>{fmt(0, p.currency, l)}</td></tr>
              <tr><th>{c.total}</th><td>{fmt(unit, p.currency, l)} x {qty}qty = <b>{fmt(total, p.currency, l)}</b></td></tr>
            </tbody>
          </table>
        </Modal>
      )}
    </div>
  );
}
