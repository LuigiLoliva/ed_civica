import { normalizeRole } from "@/lib/auth/role-utils";
import type { Profile, UserRole } from "@/types/database";

export function validateProfileRoleChange(input: {
  target: Pick<Profile, "id" | "role" | "status">;
  nextRole: UserRole;
  activeAdminCount: number;
}): { ok: true } | { ok: false; error: string } {
  const current = normalizeRole(input.target.role);
  const next = normalizeRole(input.nextRole);
  if (!current || !next) {
    return { ok: false, error: "Ruolo non valido." };
  }
  if (current === next) {
    return { ok: false, error: "Il ruolo è già impostato così." };
  }

  if (next === "admin") {
    if (input.target.status !== "active") {
      return {
        ok: false,
        error: "Puoi promuovere solo utenti con stato attivo.",
      };
    }
  }

  if (current === "admin" && next === "studente") {
    if (input.activeAdminCount <= 1) {
      return {
        ok: false,
        error: "Deve restare almeno un amministratore attivo.",
      };
    }
  }

  return { ok: true };
}