"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BigButton } from "@/components/BigButton";
import { PageShell } from "@/components/PageShell";
import { ensureSession, supabase } from "@/lib/supabase";
import { speak } from "@/lib/tts";

const PRIVACY_TEXT =
  "Pernyataan privasi AksesKu. AksesKu adalah alat bantu, bukan pengganti tongkat atau pendamping. Rekaman suara Anda tidak disimpan. Yang disimpan hanya teks percakapan, kalimat hasil pengenalan objek, dan, bila Anda atau seorang pembicara menyetujui, ciri suara berupa angka (bukan rekaman) untuk mengenali nama. Gambar kamera tidak disimpan. Anda dapat menghapus satu pembicara, satu sesi, atau seluruh data kapan saja dari halaman Riwayat dan Pengaturan. Perintah suara mulai dan berhenti diproses oleh layanan pengenalan suara pada peramban Anda. Dengan mencentang kotak di bawah, Anda menyetujui pernyataan ini.";

export default function DaftarPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [mode, setMode] = useState<"tunanetra" | "tunarungu" | "">("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function redirectIfRegistered() {
      const { data } = await supabase.auth.getSession();
      if (!data.session) return;
      const { data: prof } = await supabase
        .from("profiles")
        .select("id")
        .eq("id", data.session.user.id)
        .maybeSingle();
      if (active && prof) {
        router.replace("/beranda");
      }
    }
    redirectIfRegistered();
    speak(`Daftar AksesKu. ${PRIVACY_TEXT}`);
    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 50) {
      const msg = "Nama wajib diisi, 1 sampai 50 karakter.";
      setErrorMsg(msg);
      speak(msg);
      return;
    }
    if (!mode) {
      const msg = "Pilih mode utama: Tunanetra atau Tunarungu.";
      setErrorMsg(msg);
      speak(msg);
      return;
    }
    if (!agreed) {
      const msg = "Anda harus menyetujui pernyataan privasi sebelum mendaftar.";
      setErrorMsg(msg);
      speak(msg);
      return;
    }

    setSubmitting(true);
    try {
      const session = await ensureSession();
      const { error } = await supabase.from("profiles").upsert({
        id: session.user.id,
        display_name: trimmed,
        default_mode: mode,
        last_mode: mode,
        consent_at: new Date().toISOString(),
      });
      if (error) throw error;
      speak("Pendaftaran berhasil. Membuka Beranda.");
      router.replace("/beranda");
    } catch {
      const msg = "Gagal menyimpan pendaftaran. Periksa koneksi lalu tekan Coba lagi.";
      setErrorMsg(msg);
      speak(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PageShell title="Daftar AksesKu" showBackHome={false} liveMessage={errorMsg ?? undefined}>
      <BigButton
        variant="secondary"
        onClick={() => speak(`Daftar AksesKu. ${PRIVACY_TEXT}`)}
      >
        Bacakan lagi
      </BigButton>

      <section className="rounded-xl border border-text-muted/40 bg-surface p-4 text-sm text-text-muted">
        <p>{PRIVACY_TEXT}</p>
      </section>

      <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
        <div className="flex flex-col gap-2">
          <label htmlFor="display-name" className="text-base font-bold text-text">
            Nama (1 sampai 50 karakter)
          </label>
          <input
            id="display-name"
            type="text"
            maxLength={50}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Masukkan nama Anda"
            className="min-h-[48px] rounded-xl border-2 border-text-muted bg-surface px-4 py-2 text-lg text-text"
            required
          />
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="text-base font-bold text-text">Mode utama</legend>
          <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border-2 border-text-muted bg-surface px-4 py-2">
            <input
              type="radio"
              name="default_mode"
              value="tunanetra"
              checked={mode === "tunanetra"}
              onChange={() => setMode("tunanetra")}
              className="h-5 w-5"
            />
            <span className="text-lg font-bold text-text">Tunanetra</span>
          </label>
          <label className="flex min-h-[48px] cursor-pointer items-center gap-3 rounded-xl border-2 border-text-muted bg-surface px-4 py-2">
            <input
              type="radio"
              name="default_mode"
              value="tunarungu"
              checked={mode === "tunarungu"}
              onChange={() => setMode("tunarungu")}
              className="h-5 w-5"
            />
            <span className="text-lg font-bold text-text">Tunarungu</span>
          </label>
        </fieldset>

        <label className="flex min-h-[48px] cursor-pointer items-start gap-3 rounded-xl border-2 border-text-muted bg-surface p-4">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="mt-1 h-5 w-5 shrink-0"
          />
          <span className="text-base font-semibold text-text">
            Saya menyetujui pernyataan privasi di atas
          </span>
        </label>

        {errorMsg && (
          <p role="alert" className="rounded-xl border-2 border-danger bg-surface p-3 font-bold text-danger">
            {errorMsg}
          </p>
        )}

        <BigButton
          type="submit"
          size="large"
          disabled={submitting}
          disabledReason="Sedang memproses pendaftaran"
        >
          {submitting ? "Mendaftar..." : errorMsg ? "Coba lagi" : "Daftar"}
        </BigButton>
      </form>
    </PageShell>
  );
}
