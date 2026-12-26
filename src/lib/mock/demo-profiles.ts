import { MOCK_USERS } from "@/lib/mock/seed";
import type { Profile } from "@/types/database";

const DEMO_TIMESTAMP = "2026-01-01T00:00:00.000Z";

/** Profili demo per Server Components (senza localStorage / client store). */
export function getDemoProfiles(): Profile[] {
  return MOCK_USERS.map((u) => ({
    id: u.id,
    email: u.email,
    full_name: `${u.nome} ${u.cognome}`.trim(),
    first_name: u.nome,
    last_name: u.cognome,
    class_name: null,
    role: u.role,
    status: "active",
    rejection_reason: null,
    created_at: DEMO_TIMESTAMP,
    updated_at: DEMO_TIMESTAMP,
  }));
}