"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { BigButton } from "@/components/BigButton";

export default function CheckSessionPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    async function run() {
      try {
        const { data, error: sessionErr } = await supabase.auth.getSession();
        if (sessionErr) throw sessionErr;
        if (!data.session) {
          router.replace("/daftar");
          return;
        }
        const { data: profile, error: profErr } = await supabase
          .from("profiles")
          .select("id")
          .eq("id", data.session.user.id)
          .maybeSingle();
        if (profErr) throw profErr;
        if (profile) {
          router.replace("/beranda");
        } else {
          router.replace("/daftar");
        }
      } catch {
        if (active) setError("Tidak dapat memeriksa sesi");
      }
    }
    run();
    return () => {
      active = false;
    };
  }, [router, attempt]);

  return (
    <main className="flex min-h-[60dvh] flex-col items-center justify-center gap-4 text-center">
      <h1 className="sr-only">AksesKu</h1>
      <p role="status" className="text-lg font-bold text-text">
        {error ? error : "Memeriksa sesi..."}
      </p>
      {error && (
        <BigButton
          onClick={() => {
            setError(null);
            setAttempt((a) => a + 1);
          }}
          size="normal"
        >
          Coba lagi
        </BigButton>
      )}
    </main>
  );
}
