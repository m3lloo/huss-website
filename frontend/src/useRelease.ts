import { useEffect, useState } from "react";
import { fetchRelease, FALLBACK_RELEASE, type Release } from "./api";

export function useRelease(): Release {
  const [release, setRelease] = useState<Release>(FALLBACK_RELEASE);
  useEffect(() => {
    const ctl = new AbortController();
    fetchRelease(ctl.signal).then(setRelease).catch(() => {});
    return () => ctl.abort();
  }, []);
  return release;
}
