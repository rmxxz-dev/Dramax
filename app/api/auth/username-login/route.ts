import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const noStore = { "Cache-Control": "no-store, private" };

export async function POST(request: Request) {
  try {
    if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
      return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 415, headers: noStore });
    }

    const declaredLength = Number(request.headers.get("content-length") || 0);
    if (declaredLength > 4096) {
      return NextResponse.json({ error: "Permintaan terlalu besar." }, { status: 413, headers: noStore });
    }

    const body = await request.json();
    const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!/^[a-z0-9_]{3,24}$/.test(username) || password.length < 8 || password.length > 128) {
      return NextResponse.json({ error: "Username atau password salah." }, { status: 400, headers: noStore });
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !anonKey || !serviceRoleKey) {
      return NextResponse.json({ error: "Login username belum dikonfigurasi oleh pengelola." }, { status: 503, headers: noStore });
    }

    const admin = createClient(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: profile, error: lookupError } = await admin
      .from("profiles")
      .select("email")
      .eq("username", username)
      .maybeSingle();

    if (lookupError || !profile?.email) {
      return NextResponse.json({ error: "Username atau password salah." }, { status: 401, headers: noStore });
    }

    const auth = createClient(url, anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data, error } = await auth.auth.signInWithPassword({
      email: profile.email,
      password,
    });

    if (error || !data.session) {
      return NextResponse.json({ error: "Username atau password salah." }, { status: 401, headers: noStore });
    }

    return NextResponse.json({ session: data.session }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "Permintaan login tidak valid." }, { status: 400, headers: noStore });
  }
}
