'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { StaticCanvas } from 'fabric';
import { PRINT_AREA, STAGE } from '@/lib/design-config';

export interface ExportView { label: string; mockup: string | null; json: { objects: unknown[] } }

type Format = 'png' | 'svg' | 'pdf';
type Unit = 'cm' | 'in' | 'px';
type Rect = { x: number; y: number; w: number; h: number };

/** Paper sizes in millimetres (portrait). */
const PAPERS: Record<string, [number, number]> = {
  A0: [841, 1189], A1: [594, 841], A2: [420, 594], A3: [297, 420], A4: [210, 297], A5: [148, 210], A6: [105, 148],
  Letter: [215.9, 279.4], Legal: [215.9, 355.6], Tabloid: [279.4, 431.8],
};
const MAX_SIDE = 12000; // px - browsers refuse bigger canvases
const MAX_AREA = 140_000_000;

const PRINT: Rect = { x: PRINT_AREA.left * STAGE, y: PRINT_AREA.top * STAGE, w: PRINT_AREA.width * STAGE, h: PRINT_AREA.height * STAGE };
const STAGE_RECT: Rect = { x: 0, y: 0, w: STAGE, h: STAGE };

/** Where the mockup sits on the stage (object-fit: contain, centred). */
const fitRect = (iw: number, ih: number): Rect => {
  const s = Math.min(STAGE / iw, STAGE / ih);
  return { x: (STAGE - iw * s) / 2, y: (STAGE - ih * s) / 2, w: iw * s, h: ih * s };
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const im = new Image();
    im.crossOrigin = 'anonymous';
    im.onload = () => res(im);
    im.onerror = () => rej(new Error(`Could not load the product image (${src})`));
    im.src = src;
  });
}

async function toDataUrl(src: string): Promise<string> {
  const blob = await (await fetch(src)).blob();
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = rej; r.readAsDataURL(blob); });
}

function download(data: Blob, name: string) {
  const url = URL.createObjectURL(data);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

/** Writes the resolution into a PNG (pHYs chunk) so print software opens it at the right physical size. */
async function pngWithDpi(blob: Blob, dpi: number): Promise<Blob> {
  const src = new Uint8Array(await blob.arrayBuffer());
  const IHDR_END = 8 + 25; // signature + IHDR chunk (4 length + 4 type + 13 data + 4 crc)
  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  dv.setUint32(8, ppm); dv.setUint32(12, ppm); chunk[16] = 1; // pixels per metre
  let c = 0xffffffff;
  for (let i = 4; i < 17; i++) { c ^= chunk[i]; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); }
  dv.setUint32(17, (c ^ 0xffffffff) >>> 0);
  return new Blob([src.slice(0, IHDR_END), chunk, src.slice(IHDR_END)], { type: 'image/png' });
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'view';
const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

export default function DesignExporter({ views, fileBase }: { views: ExportView[]; fileBase: string }) {
  const [view, setView] = useState(0);
  const [format, setFormat] = useState<Format>('png');
  const [scope, setScope] = useState<'current' | 'all'>('current');
  const [sizeMode, setSizeMode] = useState<'paper' | 'custom'>('paper');
  const [paper, setPaper] = useState('A4');
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [cw, setCw] = useState(30);
  const [ch, setCh] = useState(40);
  const [unit, setUnit] = useState<Unit>('cm');
  const [dpi, setDpi] = useState(300);
  const [includeBase, setIncludeBase] = useState(false);
  const [hideOverflow, setHideOverflow] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const previewEl = useRef<HTMLCanvasElement>(null);
  const preview = useRef<StaticCanvas | null>(null);
  const work = useRef<StaticCanvas | null>(null);
  const fabricMod = useRef<typeof import('fabric') | null>(null);

  /* ---------- Fabric setup: one canvas for the preview, one off-screen for exports ---------- */
  useEffect(() => {
    let disposed = false;
    (async () => {
      const f = await import('fabric');
      if (disposed || !previewEl.current) return;
      fabricMod.current = f;
      const p = new f.StaticCanvas(previewEl.current, { width: STAGE, height: STAGE, renderOnAddRemove: false });
      p.setDimensions({ width: '100%', height: '100%' }, { cssOnly: true });
      preview.current = p;
      work.current = new f.StaticCanvas(document.createElement('canvas'), { width: STAGE, height: STAGE, renderOnAddRemove: false, enableRetinaScaling: false });
      await showView(0);
    })();
    return () => { disposed = true; preview.current?.dispose(); work.current?.dispose(); preview.current = null; work.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function showView(i: number) {
    const p = preview.current;
    if (!p) return;
    await p.loadFromJSON(views[i].json);
    p.backgroundColor = '';
    p.requestRenderAll();
  }

  useEffect(() => { void showView(view); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [view]);

  /* ---------- output size ---------- */
  const size = useMemo(() => {
    let wIn: number, hIn: number, wPx: number, hPx: number, svgW: string, svgH: string;
    if (sizeMode === 'paper') {
      let [w, h] = PAPERS[paper];
      if (orientation === 'landscape') [w, h] = [h, w];
      wIn = w / 25.4; hIn = h / 25.4; svgW = `${w}mm`; svgH = `${h}mm`;
    } else {
      let w = Math.max(0.01, cw), h = Math.max(0.01, ch);
      if ((orientation === 'landscape') !== (w > h) && w !== h) [w, h] = [h, w];
      const toIn = unit === 'cm' ? 1 / 2.54 : unit === 'in' ? 1 : 1 / dpi;
      wIn = w * toIn; hIn = h * toIn;
      svgW = unit === 'px' ? `${w}` : `${w}${unit}`; svgH = unit === 'px' ? `${h}` : `${h}${unit}`;
    }
    wPx = Math.round(wIn * dpi); hPx = Math.round(hIn * dpi);
    if (sizeMode === 'custom' && unit === 'px') { wPx = Math.round(Math.max(1, cw)); hPx = Math.round(Math.max(1, ch)); if (orientation === 'landscape' ? wPx < hPx : wPx > hPx) [wPx, hPx] = [hPx, wPx]; }
    const tooBig = wPx > MAX_SIDE || hPx > MAX_SIDE || wPx * hPx > MAX_AREA;
    return { wIn, hIn, wPx, hPx, svgW, svgH, tooBig };
  }, [sizeMode, paper, orientation, cw, ch, unit, dpi]);

  /* ---------- export area for a loaded view ---------- */
  function regionFor(cv: StaticCanvas): Rect {
    if (includeBase) return STAGE_RECT; // the whole product picture
    if (hideOverflow) return PRINT; // exactly the printable area
    // design only, overflow kept: print area grown to everything that was placed (within the stage)
    let x1 = PRINT.x, y1 = PRINT.y, x2 = PRINT.x + PRINT.w, y2 = PRINT.y + PRINT.h;
    for (const o of cv.getObjects()) {
      const b = o.getBoundingRect();
      x1 = Math.min(x1, b.left); y1 = Math.min(y1, b.top); x2 = Math.max(x2, b.left + b.width); y2 = Math.max(y2, b.top + b.height);
    }
    x1 = Math.max(0, x1); y1 = Math.max(0, y1); x2 = Math.min(STAGE, x2); y2 = Math.min(STAGE, y2);
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }

  /** Raster render of one view at the chosen output size (artwork centred and scaled to fit). */
  async function renderRaster(v: ExportView, background: string | null): Promise<HTMLCanvasElement> {
    const cv = work.current!;
    await cv.loadFromJSON(v.json);
    cv.backgroundColor = '';
    const R = regionFor(cv);
    const out = document.createElement('canvas');
    out.width = size.wPx; out.height = size.hPx;
    const ctx = out.getContext('2d')!;
    if (background) { ctx.fillStyle = background; ctx.fillRect(0, 0, out.width, out.height); }
    const s = Math.min(out.width / R.w, out.height / R.h);
    const dx = (out.width - R.w * s) / 2, dy = (out.height - R.h * s) / 2;
    const map = (r: Rect) => [(r.x - R.x) * s + dx, (r.y - R.y) * s + dy, r.w * s, r.h * s] as const;
    if (includeBase && v.mockup) {
      const img = await loadImage(v.mockup);
      ctx.drawImage(img, ...map(fitRect(img.naturalWidth, img.naturalHeight)));
    }
    const D = hideOverflow ? PRINT : R; // design is cut to the print area when "Hide overflow" is on
    const art = cv.toCanvasElement(s, { left: D.x, top: D.y, width: D.w, height: D.h });
    ctx.drawImage(art, ...map(D));
    return out;
  }

  async function renderSvg(v: ExportView): Promise<string> {
    const cv = work.current!;
    await cv.loadFromJSON(v.json);
    cv.backgroundColor = '';
    const R = regionFor(cv);
    const inner = cv.toSVG({ suppressPreamble: true, width: String(STAGE), height: String(STAGE), viewBox: { x: 0, y: 0, width: STAGE, height: STAGE } });
    let base = '';
    if (includeBase && v.mockup) {
      const [img, data] = await Promise.all([loadImage(v.mockup), toDataUrl(v.mockup)]);
      const f = fitRect(img.naturalWidth, img.naturalHeight);
      base = `<image x="${round(f.x)}" y="${round(f.y)}" width="${round(f.w)}" height="${round(f.h)}" href="${data}" xlink:href="${data}"/>`;
    }
    const clip = hideOverflow ? `<clipPath id="print-area"><rect x="${PRINT.x}" y="${PRINT.y}" width="${PRINT.w}" height="${PRINT.h}"/></clipPath>` : '';
    const nested = inner.replace(/^<svg\b/, '<svg x="0" y="0" overflow="visible"');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${size.svgW}" height="${size.svgH}" viewBox="${round(R.x)} ${round(R.y)} ${round(R.w)} ${round(R.h)}" preserveAspectRatio="xMidYMid meet"><defs>${clip}</defs>${base}<g${hideOverflow ? ' clip-path="url(#print-area)"' : ''}>${nested}</g></svg>`;
  }

  async function run() {
    if (!work.current) return;
    if (format !== 'svg' && size.tooBig) { setMsg({ kind: 'err', text: `The output would be ${size.wPx} × ${size.hPx} px, too large for the browser. Lower the DPI or the size.` }); return; }
    setBusy(true); setMsg(null);
    try {
      await document.fonts?.ready;
      const list = scope === 'all' ? views.map((v, i) => [v, i] as const) : [[views[view], view] as const];
      const name = (v: ExportView) => `${fileBase}-${slug(v.label)}`;
      if (format === 'pdf') {
        const { PDFDocument } = await import('pdf-lib');
        const doc = await PDFDocument.create();
        for (const [v] of list) {
          const c = await renderRaster(v, '#ffffff');
          const png = await doc.embedPng(await new Promise<ArrayBuffer>((res, rej) => c.toBlob((b) => (b ? b.arrayBuffer().then(res, rej) : rej(new Error('render failed'))), 'image/png')));
          const page = doc.addPage([size.wIn * 72, size.hIn * 72]);
          page.drawImage(png, { x: 0, y: 0, width: page.getWidth(), height: page.getHeight() });
        }
        const bytes = await doc.save();
        download(new Blob([bytes as BlobPart], { type: 'application/pdf' }), `${list.length > 1 ? `${fileBase}-all-views` : name(list[0][0])}.pdf`);
      } else {
        for (const [v] of list) {
          if (format === 'png') {
            const c = await renderRaster(v, null);
            const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('render failed'))), 'image/png'));
            download(await pngWithDpi(blob, dpi), `${name(v)}.png`);
          } else {
            download(new Blob([await renderSvg(v)], { type: 'image/svg+xml' }), `${name(v)}.svg`);
          }
          await new Promise((r) => setTimeout(r, 350)); // browsers drop rapid back-to-back downloads
        }
      }
      setMsg({ kind: 'ok', text: `Downloaded ${list.length} ${list.length > 1 ? 'views' : 'view'} as ${format.toUpperCase()}.` });
    } catch (e) {
      const text = e instanceof Error ? e.message : String(e);
      setMsg({ kind: 'err', text: /tainted|SecurityError/i.test(text) ? 'The product image is on another server that blocks downloads (CORS). Untick "Include base" or serve the image from this site.' : text });
    } finally {
      setBusy(false);
    }
  }

  const v = views[view];
  return (
    <div className="dx">
      <div className="dx-stage-col">
        {views.length > 1 ? (
          <div className="dx-tabs" role="tablist">
            {views.map((x, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === view} className={i === view ? 'on' : ''} onClick={() => setView(i)}>
                {x.label}{x.json.objects.length === 0 ? ' (empty)' : ''}
              </button>
            ))}
          </div>
        ) : null}
        <div className="dx-stage">
          {v.mockup ? <img className="dx-mock" src={v.mockup} alt="" style={{ opacity: includeBase ? 1 : 0.35 }} /> : null}
          <div className="dx-art" style={hideOverflow ? { clipPath: `inset(${PRINT_AREA.top * 100}% ${PRINT_AREA.left * 100}%)` } : undefined}>
            <canvas ref={previewEl} />
          </div>
          <div className="dx-area" style={{ inset: `${PRINT_AREA.top * 100}% ${PRINT_AREA.left * 100}%` }} aria-hidden="true" />
        </div>
        <p className="adm-muted">Dashed box = print area. {includeBase ? 'The product picture is included in the download.' : 'The product picture is faded: it is not part of the download.'}</p>
      </div>

      <form className="dx-panel" onSubmit={(e) => { e.preventDefault(); void run(); }}>
        <h2>Download design</h2>

        <fieldset>
          <legend>Format</legend>
          <div className="dx-seg">
            {(['png', 'svg', 'pdf'] as Format[]).map((f) => (
              <label key={f} className={format === f ? 'on' : ''}><input type="radio" name="fmt" checked={format === f} onChange={() => setFormat(f)} />{f.toUpperCase()}</label>
            ))}
          </div>
        </fieldset>

        {views.length > 1 ? (
          <fieldset>
            <legend>Views</legend>
            <div className="dx-seg">
              <label className={scope === 'current' ? 'on' : ''}><input type="radio" name="scope" checked={scope === 'current'} onChange={() => setScope('current')} />This view</label>
              <label className={scope === 'all' ? 'on' : ''}><input type="radio" name="scope" checked={scope === 'all'} onChange={() => setScope('all')} />All {views.length} views</label>
            </div>
            {scope === 'all' && format !== 'pdf' ? <p className="adm-muted">One file per view. PDF puts every view in one file, one page each.</p> : null}
          </fieldset>
        ) : null}

        <fieldset>
          <legend>Size</legend>
          <div className="dx-seg">
            <label className={sizeMode === 'paper' ? 'on' : ''}><input type="radio" name="sm" checked={sizeMode === 'paper'} onChange={() => setSizeMode('paper')} />Paper size</label>
            <label className={sizeMode === 'custom' ? 'on' : ''}><input type="radio" name="sm" checked={sizeMode === 'custom'} onChange={() => setSizeMode('custom')} />Custom size</label>
          </div>
          {sizeMode === 'paper' ? (
            <select value={paper} onChange={(e) => setPaper(e.target.value)} aria-label="Paper size">
              {Object.entries(PAPERS).map(([k, [w, h]]) => <option key={k} value={k}>{k} ({w} × {h} mm)</option>)}
            </select>
          ) : (
            <div className="dx-row">
              <label>Width<input type="number" min={0.01} step="any" value={cw} onChange={(e) => setCw(Number(e.target.value))} /></label>
              <label>Height<input type="number" min={0.01} step="any" value={ch} onChange={(e) => setCh(Number(e.target.value))} /></label>
              <label>Unit
                <select value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
                  <option value="cm">Centimetre</option><option value="in">Inch</option><option value="px">Pixel</option>
                </select>
              </label>
            </div>
          )}
        </fieldset>

        <fieldset>
          <legend>Orientation</legend>
          <div className="dx-seg">
            <label className={orientation === 'portrait' ? 'on' : ''}><input type="radio" name="or" checked={orientation === 'portrait'} onChange={() => setOrientation('portrait')} />Portrait</label>
            <label className={orientation === 'landscape' ? 'on' : ''}><input type="radio" name="or" checked={orientation === 'landscape'} onChange={() => setOrientation('landscape')} />Landscape</label>
          </div>
        </fieldset>

        {format !== 'svg' || unit === 'px' ? (
          <fieldset>
            <legend>Resolution</legend>
            <label className="dx-inline">
              <input type="number" min={72} max={1200} step={1} value={dpi} onChange={(e) => setDpi(Math.min(1200, Math.max(72, Number(e.target.value) || 300)))} /> DPI
            </label>
          </fieldset>
        ) : null}

        <fieldset>
          <legend>Options</legend>
          <label className="dx-check"><input type="checkbox" checked={includeBase} onChange={(e) => setIncludeBase(e.target.checked)} /><span>Include base<small className="adm-muted">The product picture behind the design</small></span></label>
          <label className="dx-check"><input type="checkbox" checked={hideOverflow} onChange={(e) => setHideOverflow(e.target.checked)} /><span>Hide overflow<small className="adm-muted">Cut off anything outside the print area</small></span></label>
        </fieldset>

        <p className="dx-summary">
          {format === 'svg'
            ? <>Output: {size.svgW} × {size.svgH} (vector)</>
            : <>Output: {size.wPx.toLocaleString()} × {size.hPx.toLocaleString()} px{sizeMode === 'custom' && unit === 'px' ? '' : ` at ${dpi} DPI`} ({round(size.wIn * 2.54, 1)} × {round(size.hIn * 2.54, 1)} cm)</>}
          {format !== 'svg' && size.tooBig ? <strong className="dx-warn"> too large, lower the DPI</strong> : null}
        </p>

        <button className="adm-btn" type="submit" disabled={busy}>{busy ? 'Preparing…' : `Download ${format.toUpperCase()}`}</button>
        {msg ? <p className={msg.kind === 'err' ? 'adm-alert' : 'adm-ok'} role="status">{msg.text}</p> : null}
      </form>
    </div>
  );
}
