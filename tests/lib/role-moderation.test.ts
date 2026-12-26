import { describe, expect, it } from "vitest";

import { validateProfileRoleChange } from "@/lib/auth/role-moderation";
import type { Profile } from "@/types/database";

function target(
  overrides: Partial<Pick<Profile, "id" | "role" | "status">> = {},
) {
  return {
    id: "u2",
    role: "studente" as const,
    status: "active" as const,
    ...overrides,
  };
}

describe("validateProfileRoleChange", () => {
  it("consente promozione di uno studente attivo", () => {
    expect(
      validateProfileRoleChange({
        target: target(),
        nextRole: "admin",
        activeAdminCount: 1,
      }),
    ).toEqual({ ok: true });
  });

  it("rifiuta promozione se non attivo", () => {
    const result = validateProfileRoleChange({
      target: target({ status: "pending" }),
      nextRole: "admin",
      activeAdminCount: 1,
    });
    expect(result.ok).toBe(false);
  });

  it("impedisce di rimuovere l'ultimo admin", () => {
    const result = validateProfileRoleChange({
      target: target({ role: "admin" }),
      nextRole: "studente",
      activeAdminCount: 1,
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/almeno un amministratore/i);
    }
  });

  it("consente downgrade admin se ne restano altri", () => {
    expect(
      validateProfileRoleChange({
        target: target({ role: "admin" }),
        nextRole: "studente",
        activeAdminCount: 2,
      }),
    ).toEqual({ ok: true });
  });
});