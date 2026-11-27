'use client';
import { useRouter } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/browser';

export default function LogoutButton({ label, to }: { label: string; to: string }) {
  const router = useRouter();
  return (
    <button
      className="btn ghost"
      type="button"
      onClick={async () => {
        await supabaseBrowser()?.auth.signOut();
        router.push(to);
        router.refresh();
      }}
    >
      {label}
    </button>
  );
}
