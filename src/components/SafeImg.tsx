'use client';
import { useState } from 'react';

/** Image that disappears if the file is unavailable (e.g. gallery images not uploaded yet). */
export default function SafeImg({ src, alt = '', ...rest }: React.ImgHTMLAttributes<HTMLImageElement> & { src: string }) {
  const [ok, setOk] = useState(true);
  if (!ok) return null;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} onError={() => setOk(false)} {...rest} />;
}
