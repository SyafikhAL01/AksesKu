"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export interface Profile {
  id: string;
  display_name: string;
  default_mode: "tunanetra" | "tunarungu";
  last_mode: "tunanetra" | "tunarungu" | null;
  consent_at: string;
  created_at: string;
  emergency_contact?: string | null;
}

export interface UserSettings {
  user_id: string;
  tts_rate: number;
  tts_volume: number;
  vibration_enabled: boolean;
  font_scale: number;
}

export function useRequireSession() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [settings, setSettings] = useState<UserSettings | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
        if (sessionErr) throw sessionErr;
        if (!sessionData.session) {
          router.replace("/daftar");
          return;
        }
        const userId = sessionData.session.user.id;
        const { data: prof, error: profErr } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", userId)
          .maybeSingle();
        if (profErr) throw profErr;
        if (!prof) {
          router.replace("/daftar");
          return;
        }
        const { data: sett } = await supabase
          .from("settings")
          .select("*")
          .eq("user_id", userId)
          .maybeSingle();

        if (!active) return;
        setProfile(prof as Profile);
        if (sett) setSettings(sett as UserSettings);
        setLoading(false);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Tidak dapat memeriksa sesi");
        setLoading(false);
      }
    }
    check();
    return () => {
      active = false;
    };
  }, [router]);

  return { loading, profile, setProfile, settings, setSettings, error };
}
