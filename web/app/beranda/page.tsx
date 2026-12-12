"use client";

import { useRouter } from "next/navigation";
import { BigButton } from "@/components/BigButton";
import { PageShell } from "@/components/PageShell";
import { ServerStatus } from "@/components/ServerStatus";
import { useRequireSession } from "@/hooks/useRequireSession";
import { useWarmup } from "@/hooks/useWarmup";
import { speak } from "@/lib/tts";

export default function BerandaPage() {
  const router = useRouter();
  const { loading, profile, error } = useRequireSession();
  const { status, retry } = useWarmup(true);

  if (loading) {
    return (
      <PageShell title="AksesKu" showBackHome={false}>
        <p role="status" className="text-lg text-text-muted">
          Memuat beranda...
        </p>
      </PageShell>
    );
  }

  if (error || !profile) {
    return (
      <PageShell title="AksesKu" showBackHome={false}>
        <p role="alert" className="text-lg font-bold text-danger">
          {error || "Profil tidak ditemukan."}
        </p>
      </PageShell>
    );
  }

  function openMode(target: "tunanetra" | "tunarungu") {
    if (status !== "ready") {
      speak(
        status === "loading"
          ? "Server masih menyiapkan, halaman mode akan memeriksa ulang."
          : "Server belum siap, halaman mode akan memeriksa ulang."
      );
    }
    router.push(`/${target}`);
  }

  return (
    <PageShell title="AksesKu" showBackHome={false}>
      <p className="text-base text-text-muted">
        Halo, <strong className="text-text">{profile.display_name}</strong>
      </p>

      <ServerStatus status={status} onRetry={retry} />

      <nav aria-label="Menu utama" className="flex flex-col gap-4">
        {profile.last_mode && (
          <BigButton
            size="large"
            variant="secondary"
            onClick={() => openMode(profile.last_mode!)}
            voiceFeedback={`Lanjut ke mode terakhir: ${profile.last_mode}`}
          >
            Lanjut ke mode terakhir ({profile.last_mode === "tunanetra" ? "Tunanetra" : "Tunarungu"})
          </BigButton>
        )}

        <BigButton
          size="large"
          onClick={() => openMode("tunanetra")}
          voiceFeedback="Membuka Mode Tunanetra"
        >
          Mode Tunanetra
        </BigButton>

        <BigButton
          size="large"
          onClick={() => openMode("tunarungu")}
          voiceFeedback="Membuka Mode Tunarungu"
        >
          Mode Tunarungu
        </BigButton>

        <BigButton
          size="large"
          variant="secondary"
          onClick={() => router.push("/profil")}
          voiceFeedback="Membuka Riwayat dan profil"
        >
          Riwayat dan profil
        </BigButton>
      </nav>
    </PageShell>
  );
}
