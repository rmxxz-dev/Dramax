"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ProfileData = {
  display_name?: string | null;
  role?: string | null;
  premium_status?: string | null;
  premium_expires_at?: string | null;
};

export default function Profile() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      const supabase = createClient();

      try {
        const { data, error: authError } = await supabase.auth.getUser();
        const user = data.user;

        if (authError || !user) {
          window.location.replace("/login");
          return;
        }

        if (!active) return;
        setEmail(user.email ?? "");
        setLoading(false);

        void supabase.rpc("sync_my_premium_expiry");

        const { data: profileData, error: profileError } = await supabase
          .from("profiles")
          .select("display_name, role, premium_status, premium_expires_at")
          .eq("id", user.id)
          .maybeSingle();

        if (!active) return;

        if (profileError) {
          console.error("DRAMAX profile query failed:", profileError);
          setError(
            `Gagal memuat data profil (${profileError.code || "tanpa kode"}): ${profileError.message}`
          );
        } else {
          setProfile(profileData);
          if (!profileData) {
            setError("Data profil akun belum ditemukan di database.");
          }
        }
      } catch (cause) {
        if (active) {
          const message =
            cause instanceof Error ? cause.message : "Kesalahan tidak diketahui";
          console.error("DRAMAX profile loading failed:", cause);
          setError(`Terjadi kendala saat memuat akun: ${message}`);
          setLoading(false);
        }
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, []);

  async function logout() {
    await createClient().auth.signOut();
    window.location.href = "/";
  }

  const role = profile?.role ?? "member";
  const premiumStatus = profile?.premium_status ?? "free";

  return (
    <main className="library-page">
      <Link href="/">← DRAMAX</Link>
      <h1>Profil Saya</h1>

      {loading ? (
        <div className="simple-card">
          <p>Memuat informasi akun...</p>
        </div>
      ) : (
        <section className="simple-card">
          <div>
            <h2>{profile?.display_name || "Pengguna DRAMAX"}</h2>
            <p>{email || "Email akun tidak tersedia"}</p>
          </div>

          <p>Role: {role}</p>
          <p>Status: {premiumStatus}</p>

          {profile?.premium_expires_at && (
            <p>
              Premium berlaku sampai:{" "}
              {new Date(profile.premium_expires_at).toLocaleString("id-ID")}
            </p>
          )}

          {error && <p role="status">{error}</p>}

          {["owner", "admin", "developer"].includes(role) && (
            <Link className="primary" href="/admin">
              Dashboard
            </Link>
          )}

          <button className="outline-btn" onClick={logout}>
            Keluar
          </button>
        </section>
      )}
    </main>
  );
}
