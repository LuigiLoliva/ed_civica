"use client";

import type { ReactNode } from "react";

import { SectionProgress } from "@/components/motion/section-progress";

/**
 * Monta primitive motion globali del sito pubblico (progress bar).
 * Non va montato nell'admin.
 */
export function PublicMotionRoot({ children }: { children?: ReactNode }) {
  return (
    <>
      <SectionProgress />
      {children}
    </>
  );
}
