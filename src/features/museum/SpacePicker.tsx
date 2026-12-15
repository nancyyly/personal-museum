import { useEffect, useState } from "react";
import { expandCurated, curatedCollection } from "./demo";
import { storage } from "./store";

function Door({open = false}: {open?: boolean}) {
  return <span aria-hidden="true" className={`space-door${open ? " space-door-open" : ""}`}><i/></span>;
}

export function SpacePicker() {
  const [count, setCount] = useState(curatedCollection.placements.length);
  useEffect(() => {
    let active = true;
    storage("space:curated", undefined, curatedCollection).then(collection => {
      if (active) setCount(expandCurated(collection).placements.length);
    }).catch(() => { /* Keep the bundled count when storage is unavailable. */ });
    return () => {active = false;};
  }, []);

  return <section className="space-picker" aria-labelledby="museum-title">
    <div className="space-picker-inner">
      <div className="space-picker-mark"><Door open/></div>
      <h1 id="museum-title">My Museum</h1>
      <section className="space-directory" aria-labelledby="spaces-title">
        <h2 id="spaces-title">Spaces</h2>
        <a className="space-link space-link-curated" href="#curated">
          <span className="space-tile"><Door open/></span>
          <span className="space-link-label">
            <strong>{curatedCollection.title}</strong>
            <small>{count} {count === 1 ? "object" : "objects"} on display</small>
          </span>
          <span className="space-arrow" aria-hidden="true">→</span>
        </a>
      </section>
      <div className="space-picker-actions">
        <div className="space-friends"><span>Connect to friends</span><small>Coming soon</small></div>
      </div>
    </div>
  </section>;
}
