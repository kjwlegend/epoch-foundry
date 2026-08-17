const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.matchMedia(REDUCED_MOTION_QUERY).matches;
  } catch {
    return false;
  }
}

export function observeReducedMotion(
  onChange: (reducedMotion: boolean) => void
): () => void {
  if (typeof window === "undefined") return () => undefined;

  let mediaQuery: MediaQueryList;
  try {
    mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  } catch {
    return () => undefined;
  }

  const handleChange = (event: MediaQueryListEvent) =>
    onChange(event.matches);
  mediaQuery.addEventListener?.("change", handleChange);
  return () =>
    mediaQuery.removeEventListener?.("change", handleChange);
}
