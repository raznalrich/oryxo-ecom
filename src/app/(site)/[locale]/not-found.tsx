import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container" style={{ textAlign: 'center', padding: '80px 20px' }}>
      <h1>404</h1>
      <p>This page could not be found.</p>
      <Link className="btn" href="/">Home</Link>
    </div>
  );
}
