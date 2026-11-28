'use client';
import { useState } from 'react';

/** Vertical thumbnails + large stage. Pictures that fail to load are dropped from the list. */
export default function ProductGallery({ images, alt, label }: { images: string[]; alt: string; label: string }) {
  const [bad, setBad] = useState<Set<string>>(new Set());
  const [active, setActive] = useState(0);
  const ok = images.filter((s) => !bad.has(s));
  const main = ok[Math.min(active, Math.max(0, ok.length - 1))];
  const drop = (src: string) => setBad((b) => new Set(b).add(src));
  return (
    <div className="pp-gallery">
      {ok.length > 1 && (
        <ul className="pp-thumbs" aria-label={label}>
          {ok.map((src, i) => (
            <li key={src}>
              <button type="button" className={i === active ? 'on' : ''} onClick={() => setActive(i)} aria-label={`${alt} ${i + 1}`} aria-pressed={i === active}>
                <img src={src} alt="" loading="lazy" onError={() => drop(src)} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="pp-stage">
        {main ? <img src={main} alt={alt} onError={() => drop(main)} /> : <span className="pp-noimg">…</span>}
        {/* load every picture once so broken ones are detected and removed from the thumbnails */}
        <span hidden>{images.filter((s) => s !== main).map((s) => <img key={s} src={s} alt="" onError={() => drop(s)} />)}</span>
      </div>
    </div>
  );
}
