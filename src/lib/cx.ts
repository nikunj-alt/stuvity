/**
 * Minimal class-name joiner usable from both server and client components.
 * Lives outside any client-only module so server-rendered pages can use it.
 */
export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}
