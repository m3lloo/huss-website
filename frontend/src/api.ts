export interface Release {
  version: string;
  apk_url: string;
  size_mb: number | null;
  published: string | null;
  notes_url: string;
  /** APK downloads across all releases, from GitHub. null when unknown. */
  downloads: number | null;
  source: "github" | "fallback";
}

// Shown until the server answers, and if it never does.
const RELEASES_PAGE = "https://github.com/m3lloo/huss/releases/latest";
export const FALLBACK_RELEASE: Release = {
  version: "1.0.3",
  apk_url: RELEASES_PAGE,
  size_mb: null,
  published: null,
  notes_url: RELEASES_PAGE,
  downloads: null,
  source: "fallback",
};

export async function fetchRelease(signal?: AbortSignal): Promise<Release> {
  const res = await fetch("/api/release", { signal, cache: "no-store" });
  if (!res.ok) throw new Error(`release request failed: ${res.status}`);
  return (await res.json()) as Release;
}
