import Link from 'next/link';

export default function Pager({ page, pages, url }: { page: number; pages: number; url: (n: number) => string }) {
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2);
  return (
    <nav className="pager" aria-label="Pagination">
      {nums.map((n) => (n === page ? <span key={n} className="cur">{n}</span> : <Link key={n} href={url(n)}>{n}</Link>))}
    </nav>
  );
}
