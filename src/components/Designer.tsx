'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Canvas, FabricObject } from 'fabric';
import { addDesignToCart } from '@/app/actions';

type Fabric = typeof import('fabric');

export interface DesignerProps {
  productKey: string;
  productName: string;
  mockup: string;
  locale: 'en' | 'ar';
  labels: { addText: string; uploadImage: string; deleteSel: string; undo: string; redo: string; saveAndAdd: string; quantity: string; clear: string; fontLabel: string; colourLabel: string; sizeLabel: string; textPlaceholder: string; emptyDesign: string; saving: string; failed: string; imageRules: string };
}

const FONTS = ['Arial', 'Helvetica', 'Georgia', 'Times New Roman', 'Courier New', 'Verdana', 'Tahoma', 'Impact', 'Trebuchet MS'];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif']; // SVG is deliberately not accepted
const SIZE = 640;

export default function Designer({ productKey, productName, mockup, locale, labels }: DesignerProps) {
  const router = useRouter();
  const el = useRef<HTMLCanvasElement>(null);
  const canvas = useRef<Canvas | null>(null);
  const fab = useRef<Fabric | null>(null);
  const history = useRef<string[]>([]);
  const pos = useRef(-1);
  const busy = useRef(false);
  const [text, setText] = useState('');
  const [font, setFont] = useState(FONTS[0]);
  const [fill, setFill] = useState('#111111');
  const [size, setSize] = useState(48);
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let disposed = false;
    let c: Canvas | undefined;
    (async () => {
      const f = await import('fabric');
      if (disposed || !el.current) return;
      fab.current = f;
      c = new f.Canvas(el.current, { width: SIZE, height: SIZE, preserveObjectStacking: true });
      c.setDimensions({ width: '100%', height: '100%' }, { cssOnly: true });
      canvas.current = c;
      const snap = () => {
        if (busy.current || !canvas.current) return;
        history.current = history.current.slice(0, pos.current + 1);
        history.current.push(JSON.stringify(canvas.current.toJSON()));
        pos.current = history.current.length - 1;
      };
      snap();
      c.on('object:added', snap);
      c.on('object:modified', snap);
      c.on('object:removed', snap);
    })();
    return () => {
      disposed = true;
      c?.dispose();
      canvas.current = null;
    };
  }, []);

  const active = (): FabricObject | undefined => canvas.current?.getActiveObject() ?? undefined;

  function addText() {
    const c = canvas.current, f = fab.current;
    if (!c || !f) return;
    const t = new f.IText(text.trim() || labels.textPlaceholder, { fontFamily: font, fill, fontSize: size, originX: 'center', originY: 'center', fontWeight: '700' });
    c.add(t);
    c.centerObject(t);
    c.setActiveObject(t);
    c.requestRenderAll();
    setText('');
  }

  function style(props: Record<string, unknown>) {
    const o = active();
    const f = fab.current;
    if (o && f && o instanceof f.IText) {
      o.set(props);
      canvas.current?.fire('object:modified', { target: o });
      canvas.current?.requestRenderAll();
    }
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    setMsg('');
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return setMsg(labels.imageRules);
    if (file.size > MAX_IMAGE_BYTES) return setMsg(labels.imageRules);
    const reader = new FileReader();
    reader.onload = async () => {
      const c = canvas.current, f = fab.current;
      if (!c || !f || typeof reader.result !== 'string') return;
      const img = await f.FabricImage.fromURL(reader.result);
      const max = SIZE * 0.6;
      img.scale(Math.min(1, max / Math.max(img.width ?? max, img.height ?? max)));
      c.add(img);
      c.centerObject(img);
      c.setActiveObject(img);
      c.requestRenderAll();
    };
    reader.readAsDataURL(file);
  }

  function removeSelected() {
    const c = canvas.current;
    if (!c) return;
    c.getActiveObjects().forEach((o) => c.remove(o));
    c.discardActiveObject();
    c.requestRenderAll();
  }

  async function restore(i: number) {
    const c = canvas.current;
    if (!c || i < 0 || i >= history.current.length) return;
    busy.current = true;
    await c.loadFromJSON(history.current[i]);
    pos.current = i;
    c.requestRenderAll();
    busy.current = false;
  }

  function clearAll() {
    const c = canvas.current;
    if (!c) return;
    c.getObjects().forEach((o) => c.remove(o));
    c.requestRenderAll();
  }

  async function save() {
    const c = canvas.current;
    if (!c) return;
    if (c.getObjects().length === 0) return setMsg(labels.emptyDesign);
    setSaving(true);
    setMsg(labels.saving);
    try {
      c.discardActiveObject();
      c.requestRenderAll();
      const res = await fetch('/api/designs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productKey, json: c.toJSON(), preview: c.toDataURL({ format: 'png', multiplier: 1 }) }),
      });
      const data = await res.json();
      if (!res.ok || !data.id) throw new Error(data.error || 'save failed');
      const r = await addDesignToCart(productKey, data.id, qty, locale);
      if (!r.ok) throw new Error('cart failed');
      router.push(r.next);
    } catch {
      setMsg(labels.failed);
      setSaving(false);
    }
  }

  return (
    <div className="designer">
      <div className="tools">
        <fieldset>
          <legend>{labels.addText}</legend>
          <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder={labels.textPlaceholder} maxLength={120} />
          <label>{labels.fontLabel}
            <select value={font} onChange={(e) => { setFont(e.target.value); style({ fontFamily: e.target.value }); }}>
              {FONTS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </label>
          <div className="row">
            <label>{labels.colourLabel} <input type="color" value={fill} onChange={(e) => { setFill(e.target.value); style({ fill: e.target.value }); }} /></label>
            <label>{labels.sizeLabel} <input type="number" min={8} max={300} value={size} onChange={(e) => { const n = Number(e.target.value) || 48; setSize(n); style({ fontSize: n }); }} style={{ width: 80 }} /></label>
          </div>
          <button type="button" className="btn" onClick={addText}>{labels.addText}</button>
        </fieldset>
        <fieldset>
          <legend>{labels.uploadImage}</legend>
          <input type="file" accept={IMAGE_TYPES.join(',')} onChange={onFile} />
          <span className="meta">{labels.imageRules}</span>
        </fieldset>
        <fieldset>
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => restore(pos.current - 1)}>{labels.undo}</button>
            <button type="button" className="btn ghost" onClick={() => restore(pos.current + 1)}>{labels.redo}</button>
            <button type="button" className="btn ghost" onClick={removeSelected}>{labels.deleteSel}</button>
            <button type="button" className="btn ghost" onClick={clearAll}>{labels.clear}</button>
          </div>
        </fieldset>
        <fieldset>
          <label>{labels.quantity} <input type="number" min={1} value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} style={{ width: 90 }} /></label>
          <button type="button" className="btn accent" onClick={save} disabled={saving}>{labels.saveAndAdd}</button>
          {msg ? <span className="meta" role="status">{msg}</span> : null}
        </fieldset>
      </div>
      <div>
        <div className="stage" style={{ backgroundImage: mockup ? `url("${mockup}")` : undefined }} aria-label={productName}>
          <div className="area" aria-hidden="true" />
          <div className="canvas-wrap"><canvas ref={el} /></div>
        </div>
      </div>
    </div>
  );
}
