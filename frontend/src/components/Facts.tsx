import type { Release } from "../api";
import Downloads from "./Downloads";

/** Real facts about the current release: downloads (counted up), version, size, platform. */
export default function Facts({ release, platform = true }: { release: Release; platform?: boolean }) {
  return (
    <dl className="facts">
      {release.downloads ? (
        <div className="facts__item facts__item--lead"><dt>Downloads</dt><dd><Downloads count={release.downloads} bare /></dd></div>
      ) : null}
      <div className="facts__item"><dt>Version</dt><dd className="num">{release.version}</dd></div>
      {release.size_mb ? <div className="facts__item"><dt>Size</dt><dd className="num">{release.size_mb} MB</dd></div> : null}
      {platform ? <div className="facts__item"><dt>For</dt><dd>Android</dd></div> : null}
    </dl>
  );
}
