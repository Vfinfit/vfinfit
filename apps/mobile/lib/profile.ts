import { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export type Role = "ADMIN" | "AGENT" | "CUSTOMER";

export type Profile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
};

// Role must come from app_metadata — it's server-write-only, unlike
// user_metadata which the client SDK can edit. Mirrors js/supabase-auth.js
// on the web dashboard; RLS policies check the same claim.
export function profileFromSession(session: Session): Profile {
  const user = session.user;
  const meta = user.user_metadata ?? {};
  const appMeta = (user.app_metadata ?? {}) as { role?: Role };
  return {
    id: user.id,
    name: meta.name || meta.full_name || (user.email ? user.email.split("@")[0] : "User"),
    email: user.email ?? "",
    phone: user.phone || meta.phone || "",
    role: appMeta.role || "CUSTOMER",
  };
}

// Links this login to any pre-registered `customer` row matching the same
// email (created via the website's "Apply Now" form), then pulls that
// record's name/phone into the profile. Mirrors linkCustomerRecord() in the
// web dashboard's js/app.js. Best-effort — failures don't block login.
export async function linkCustomerRecord(profile: Profile): Promise<Profile> {
  try {
    await supabase.from("user").upsert(
      {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        phone: profile.phone || null,
        role: profile.role,
        updatedAt: new Date().toISOString(),
      },
      { onConflict: "id" }
    );

    await supabase
      .from("customer")
      .update({ userId: profile.id, updatedAt: new Date().toISOString() })
      .eq("email", profile.email)
      .is("userId", null);

    const { data: cust } = await supabase
      .from("customer")
      .select("name, phone")
      .eq("userId", profile.id)
      .order("createdAt", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (cust) {
      return { ...profile, name: cust.name || profile.name, phone: cust.phone || profile.phone };
    }
  } catch (err) {
    console.warn("linkCustomerRecord failed (non-fatal):", err);
  }
  return profile;
}
