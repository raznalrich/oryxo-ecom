import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFImage, type PDFPage } from 'pdf-lib';
import type { OrderRow } from './orders';
import { getDesignViews } from './designs';
import { getProductByKey } from './catalog';
import { sniffImage } from './product-store';
import { VIEW_LABELS } from './design-config';

const A4: [number, number] = [595.28, 841.89];
const M = 40;

/** Standard PDF fonts only cover Latin-1: anything else (e.g. Arabic) is replaced with "?" rather than crashing. */
const safe = (s: unknown) => String(s ?? '').replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');

async function loadImageBytes(src: string): Promise<Buffer | null> {
  try {
    if (src.startsWith('/')) {
      const root = path.resolve(process.cwd(), 'public');
      const file = path.resolve(root, '.' + decodeURIComponent(src.split('?')[0]));
      if (!file.startsWith(root + path.sep)) return null; // never read outside ./public
      return fs.existsSync(file) ? fs.readFileSync(file) : null;
    }
    if (/^https:\/\//.test(src)) {
      const r = await fetch(src, { signal: AbortSignal.timeout(8000) });
      if (!r.ok) return null;
      const b = Buffer.from(await r.arrayBuffer());
      return b.length < 8 * 1024 * 1024 ? b : null;
    }
  } catch { /* unreadable: the PDF simply omits the mockup */ }
  return null;
}

async function embed(doc: PDFDocument, buf: Buffer | null): Promise<PDFImage | null> {
  if (!buf) return null;
  try {
    const kind = sniffImage(buf);
    if (kind === 'png') return await doc.embedPng(buf);
    if (kind === 'jpg') return await doc.embedJpg(buf); // WebP is not supported by PDF libraries: skipped
  } catch { /* corrupt image */ }
  return null;
}

function contain(img: PDFImage, x: number, y: number, size: number, page: PDFPage) {
  const s = Math.min(size / img.width, size / img.height);
  const w = img.width * s, h = img.height * s;
  page.drawImage(img, { x: x + (size - w) / 2, y: y + (size - h) / 2, width: w, height: h });
}

function lines(page: PDFPage, font: PDFFont, text: string, x: number, y: number, size: number, maxW: number, lh = size * 1.35): number {
  const words = safe(text).split(/\s+/);
  let line = '';
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (font.widthOfTextAtSize(t, size) > maxW && line) { page.drawText(line, { x, y, size, font }); y -= lh; line = w; } else line = t;
  }
  if (line) { page.drawText(line, { x, y, size, font }); y -= lh; }
  return y;
}

/** Builds the downloadable PDF of an order: summary page + one page per design view (design on the product photo, and the design alone). */
export async function buildOrderPdf(order: OrderRow): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(`Order ${order.id.slice(0, 8)} - designs`);
  doc.setCreator('Merchlist');
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ink = rgb(0.08, 0.08, 0.08), grey = rgb(0.4, 0.4, 0.4);

  /* ---- summary page ---- */
  let page = doc.addPage(A4);
  let y = A4[1] - M;
  page.drawText(`Order #${order.id.slice(0, 8).toUpperCase()}`, { x: M, y: y - 8, size: 22, font: bold, color: ink });
  y -= 36;
  const meta: [string, string][] = [
    ['Date', new Date(order.created_at).toISOString().replace('T', ' ').slice(0, 16) + ' UTC'],
    ['Status', order.status], ['Customer', order.email ?? '-'], ['Phone', order.phone ?? '-'],
    ['Total', `${order.currency} ${order.total.toFixed(2)}`],
  ];
  for (const [k, v] of meta) { page.drawText(`${k}:`, { x: M, y, size: 10, font: bold, color: grey }); page.drawText(safe(v), { x: M + 80, y, size: 10, font }); y -= 15; }
  const a = order.shipping?.address;
  if (order.shipping || a) {
    y -= 6;
    page.drawText('Ship to:', { x: M, y, size: 10, font: bold, color: grey });
    const addr = [order.shipping?.name, a?.line1, a?.line2, [a?.postal_code, a?.city].filter(Boolean).join(' '), a?.state, a?.country].filter(Boolean).join(', ');
    y = lines(page, font, addr || '-', M + 80, y, 10, A4[0] - 2 * M - 80);
  }
  y -= 14;
  page.drawText('Items', { x: M, y, size: 13, font: bold, color: ink });
  y -= 18;
  order.order_items.forEach((it, i) => {
    if (y < 90) { page = doc.addPage(A4); y = A4[1] - M; }
    page.drawText(safe(`${i + 1}. ${it.name}  x ${it.quantity}`), { x: M, y, size: 11, font: bold, color: ink });
    page.drawText(`${order.currency} ${it.line_total.toFixed(2)}`, { x: A4[0] - M - 90, y, size: 11, font });
    y -= 14;
    const o = it.options;
    const detail = [it.sku ? `SKU ${it.sku}` : '', o?.s ? `Style: ${o.s}` : '', o?.c ? `Colour: ${o.c}` : '', o?.m ? `Material: ${o.m}` : '', o?.printing_fee ? `Printing: ${order.currency} ${o.printing_fee}` : '', it.design_id ? `Design ${it.design_id.slice(0, 8)}` : 'No custom design'].filter(Boolean).join('   |   ');
    y = lines(page, font, detail, M + 14, y, 9, A4[0] - 2 * M - 14);
    if (o?.n) y = lines(page, font, `Delivery notes: ${o.n}`, M + 14, y, 9, A4[0] - 2 * M - 14);
    y -= 8;
  });

  /* ---- design pages ---- */
  for (const [idx, it] of order.order_items.entries()) {
    if (!it.design_id) continue;
    const views = await getDesignViews(it.design_id);
    const product = await getProductByKey(it.product_key);
    const lang = it.product_key.startsWith('ar/') ? 'ar' : 'en';
    for (const v of views) {
      const pg = doc.addPage(A4);
      let yy = A4[1] - M;
      pg.drawText(safe(`Item ${idx + 1}: ${it.name}`), { x: M, y: yy - 6, size: 16, font: bold, color: ink });
      yy -= 26;
      const label = VIEW_LABELS.en[v.index] ?? v.label ?? `View ${v.index + 1}`;
      const o = it.options;
      pg.drawText(safe(`View: ${label}   |   Qty ${it.quantity}${o?.s ? `   |   ${o.s}` : ''}${o?.c ? `   |   ${o.c}` : ''}${o?.m ? `   |   ${o.m}` : ''}`), { x: M, y: yy, size: 10, font, color: grey });
      yy -= 14;
      pg.drawText(`Order #${order.id.slice(0, 8).toUpperCase()}   |   Design ${it.design_id.slice(0, 8)}`, { x: M, y: yy, size: 9, font, color: grey });
      yy -= 22;

      const design = await embed(doc, v.png);
      const mockup = await embed(doc, product?.images[v.index] ? await loadImageBytes(product.images[v.index]) : null);
      const BOX = 290;

      pg.drawText('Design on product', { x: M, y: yy, size: 10, font: bold, color: ink });
      yy -= BOX + 8;
      pg.drawRectangle({ x: M, y: yy, width: BOX, height: BOX, color: rgb(1, 1, 1), borderColor: rgb(0.85, 0.85, 0.85), borderWidth: 0.7 });
      if (mockup) contain(mockup, M, yy, BOX, pg);
      if (design) contain(design, M, yy, BOX, pg);
      if (!design) pg.drawText('Design preview unavailable', { x: M + 70, y: yy + BOX / 2, size: 10, font, color: grey });

      yy -= 26;
      pg.drawText('Print file (design only)', { x: M, y: yy, size: 10, font: bold, color: ink });
      yy -= BOX + 8;
      pg.drawRectangle({ x: M, y: yy, width: BOX, height: BOX, color: rgb(0.94, 0.94, 0.94), borderColor: rgb(0.85, 0.85, 0.85), borderWidth: 0.7 });
      if (design) contain(design, M, yy, BOX, pg);

      // Right-hand column: production notes
      let ry = A4[1] - 140;
      const rx = M + BOX + 24;
      pg.drawText('Production notes', { x: rx, y: ry, size: 11, font: bold, color: ink });
      ry -= 18;
      ry = lines(pg, font, o?.n ? `Delivery notes: ${o.n}` : 'No delivery notes.', rx, ry, 9.5, A4[0] - rx - M);
      ry -= 6;
      ry = lines(pg, font, lang === 'ar' ? 'Arabic order: any Arabic text in the notes cannot be shown in this PDF.' : '', rx, ry, 8.5, A4[0] - rx - M);
    }
    if (views.length === 0) {
      const pg = doc.addPage(A4);
      pg.drawText(safe(`Item ${idx + 1}: ${it.name}`), { x: M, y: A4[1] - M - 6, size: 16, font: bold, color: ink });
      pg.drawText('The saved design for this item could not be found.', { x: M, y: A4[1] - M - 30, size: 11, font, color: grey });
    }
  }
  return doc.save();
}
