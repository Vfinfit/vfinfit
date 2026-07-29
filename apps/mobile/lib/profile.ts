import { Session } from "@supabase/supabase-js";
import { supabase } from "./supabase";

export type Role = "ADMIN" | "AGENT" | "CUSTOMER";

export type Profile = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  image?: string | null;
};

// This is only a placeholder guess (defaults to CUSTOMER) used for the first
// paint before linkCustomerRecord() below resolves the real role. Never treat
// this return value as authoritative — app_metadata is never actually set by
// anything in this codebase, so it would always read back CUSTOMER.
export function profileFromSession(session: Session): Profile {
  const user = session.user;
  const meta = user.user_metadata ?? {};
  return {
    id: user.id,
    name: meta.name || meta.full_name || (user.email ? user.email.split("@")[0] : "User"),
    email: user.email ?? "",
    phone: user.phone || meta.phone || "",
    role: "CUSTOMER",
  };
}

// Links this login to any pre-registered `customer` row matching the same
// email (created via the website's "Apply Now" form), then pulls that
// record's name/phone into the profile. Mirrors linkCustomerRecord() in the
// web dashboard's js/app.js. Best-effort — failures don't block login.
//
// Also resolves the *real* role here, from the Prisma `user` row (admin
// actions write there, via the backend). `role` is deliberately never
// included in the upsert below — an admin-promoted account would otherwise
// get silently reset back to CUSTOMER on every login.
export async function linkCustomerRecord(profile: Profile): Promise<Profile> {
  try {
    // Read the real row FIRST. Real name/phone/image live here (settable
    // from the web dashboard's profile editor) — reading before writing
    // means the upsert below never clobbers a real value with the
    // email-prefix guess profileFromSession() falls back to. Doing this the
    // other way around (upsert, then read back what was just written) was
    // the actual bug: it stamped the guess over any real name on every login.
    const { data: own } = await supabase
      .from("user")
      .select("role, name, phone, image")
      .eq("id", profile.id)
      .maybeSingle();
    if (own) {
      profile = {
        ...profile,
        role: (own.role as Role) || profile.role,
        name: own.name || profile.name,
        phone: own.phone || profile.phone,
        image: own.image ?? profile.image,
      };
    }

    await supabase.from("user").upsert(
      {
        id: profile.id,
        name: profile.name,
        email: profile.email,
        phone: profile.phone || null,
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
