import registry from "@/data/outlets.json";

/**
 * Newsroom names we never print. A story whose own wording carries one stays
 * off the site until it is rewritten in our words, so no reader ever sees
 * another outlet credited as the source of a Metro Masr story.
 */
export const OUTLET_NAMES: string[] = registry.names;

export function namesOutlet(text: string): string | null {
  if (!text) return null;
  const hit = OUTLET_NAMES.find((name) => name.length > 2 && text.includes(name));
  return hit ?? null;
}
