import '../../globals.css';

export const metadata = { title: 'Admin', robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="site-header"><div className="container bar"><span className="brand">Merchlist admin</span></div></header>
        <main className="container" style={{ paddingTop: 24 }}>{children}</main>
      </body>
    </html>
  );
}
