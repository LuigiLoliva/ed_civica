const GRADIENTS = [
  "from-primary to-goal-16",
  "from-goal-16 to-goal-17",
  "from-goal-17 to-primary",
  "from-primary/80 to-goal-16",
  "from-goal-16/90 to-primary",
  "from-primary to-goal-17",
] as const;

/** Gradiente decorativo stabile per card/dettaglio (come mock-data). */
export function coverGradientForSlug(slug: string): string {
  let hash = 0;
  for (let i = 0; i < slug.length; i++) {
    hash = (hash + slug.charCodeAt(i)) % 9973;
  }
  return GRADIENTS[hash % GRADIENTS.length] ?? GRADIENTS[0];
}