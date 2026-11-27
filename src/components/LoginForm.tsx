'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/browser';

export default function LoginForm({ next, labels }: { next: string; labels: { email: string; password: string; login: string; register: string; unavailable: string } }) {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const db = supabaseBrowser();

  async function submit(mode: 'in' | 'up') {
    if (!db) return setMsg(labels.unavailable);
    setBusy(true);
    setMsg('');
    const res = mode === 'in' ? await db.auth.signInWithPassword({ email, password }) : await db.auth.signUp({ email, password });
    setBusy(false);
    if (res.error) return setMsg(res.error.message);
    if (mode === 'up' && !res.data.session) return setMsg('Check your email to confirm your account.');
    router.push(next);
    router.refresh();
  }

  return (
    <form className="tools" style={{ maxWidth: 380 }} onSubmit={(e) => { e.preventDefault(); void submit('in'); }}>
      <label>{labels.email}<input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%' }} /></label>
      <label>{labels.password}<input type="password" required minLength={8} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%' }} /></label>
      <div className="row">
        <button className="btn" type="submit" disabled={busy}>{labels.login}</button>
        <button className="btn ghost" type="button" disabled={busy} onClick={() => void submit('up')}>{labels.register}</button>
      </div>
      {msg ? <p className="notice" role="alert">{msg}</p> : null}
    </form>
  );
}
