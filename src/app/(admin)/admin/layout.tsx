import Link from 'next/link';
import '../../globals.css';
import '../../admin.css';
import { devAdminEnabled, isAdminUser } from '@/lib/admin-auth';
import { devLoginAction, devLogoutAction } from './actions';

export const metadata = { title: 'Admin', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const ok = await isAdminUser();
  const dev = devAdminEnabled();
  return (
    <html lang="en">
      <body className="adm">
        <header className="adm-top">
          <div className="adm-wrap adm-top-row">
            <Link className="adm-brand" href="/admin"><img src="/brand/merchlist-wordmark.png" alt="Merchlist" height={26} /> <span>Admin</span></Link>
            {ok ? (
              <nav className="adm-nav" aria-label="Admin">
                <Link href="/admin">Dashboard</Link>
                <Link href="/admin/products">Products</Link>
                <Link href="/admin/orders">Orders</Link>
              </nav>
            ) : null}
            <div className="adm-right">
              <a href="/" target="_blank" rel="noopener">View website ↗</a>
              {ok && dev ? <form action={devLogoutAction}><button type="submit" className="adm-link">Log out</button></form> : null}
            </div>
          </div>
        </header>
        <main className="adm-wrap adm-main">
          {ok ? (
            children
          ) : dev ? (
            <form action={devLoginAction} className="adm-login">
              <h1>Admin login</h1>
              <p className="adm-muted">Development shortcut (disabled in production builds).</p>
              <label>Username<input name="user" autoComplete="username" required /></label>
              <label>Password<input name="pass" type="password" autoComplete="current-password" required /></label>
              <button className="adm-btn" type="submit">Log in</button>
            </form>
          ) : (
            <div className="adm-login">
              <h1>Admin access required</h1>
              <p>Sign in on the storefront with an account whose profile role is <code>admin</code>, then reload this page.</p>
              <p><Link className="adm-btn" href="/login">Go to login</Link></p>
            </div>
          )}
        </main>
      </body>
    </html>
  );
}
