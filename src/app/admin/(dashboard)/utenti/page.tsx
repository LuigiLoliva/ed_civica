import type { Metadata } from "next";

import { listProfiles } from "@/lib/auth/profiles-store";
import { getCurrentProfile, serverAdminAccess } from "@/lib/auth/roles";
import { getDemoProfiles } from "@/lib/mock/demo-profiles";
import { siteConfig } from "@/lib/site-config";

import { UtentiClient } from "./utenti-client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Utenti | ${siteConfig.name}`,
};

export default async function UtentiPage() {
  const profile = await getCurrentProfile();
  const canManage = serverAdminAccess(profile);
  const fromDb = await listProfiles();
  const profiles = fromDb.length > 0 ? fromDb : getDemoProfiles();

  return (
    <UtentiClient
      serverCanManage={canManage}
      currentUserId={profile?.id ?? null}
      profiles={profiles}
      usingLiveData={fromDb.length > 0}
    />
  );
}
