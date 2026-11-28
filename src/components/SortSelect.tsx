'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

export default function SortSelect({ value, options, label }: { value: string; options: { value: string; label: string }[]; label: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  return (
    <label className="sort">
      <span className="sr">{label}</span>
      <select
        value={value}
        onChange={(e) => {
          const p = new URLSearchParams(sp.toString());
          p.set('sort', e.target.value);
          p.delete('page');
          router.push(`${pathname}?${p.toString()}`);
        }}
      >
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
