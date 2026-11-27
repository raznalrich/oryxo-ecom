import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { href, isLocale, t } from '@/lib/i18n';
import LoginForm from '@/components/LoginForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Log in', robots: { index: false } };

export default function Login({ params }: { params: { locale: string } }) {
  if (!isLocale(params.locale)) notFound();
  const l = params.locale;
  const d = t(l);
  return (
    <>
      <h1 className="page-title">{d.login}</h1>
      <LoginForm
        next={href(l, '/account')}
        labels={{ email: d.email, password: d.password, login: d.login, register: d.register, unavailable: 'Accounts are not configured on this site yet.' }}
      />
    </>
  );
}
