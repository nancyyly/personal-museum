import { useEffect, useState } from "react";
import { curatedCollection, emptyCollection } from "./demo";
import { initial, storage } from "./store";

function Door({open = false}: {open?: boolean}) {
  return <span aria-hidden="true" className={`space-door${open ? " space-door-open" : ""}`}><i/></span>;
}

const initialCounts = {
  curated: curatedCollection.placements.length,
  empty: emptyCollection.placements.length,
};

export function SpacePicker() {
  const [counts, setCounts] = useState(initialCounts);
  const [previous, setPrevious] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.allSettled([
      storage("space:curated", undefined, curatedCollection),
      storage("space:empty", undefined, emptyCollection),
      storage("museum"),
    ]).then(([curated, empty, legacy]) => {
      if (!active) return;
      setCounts({
        curated: curated.status === "fulfilled" ? curated.value.placements.length : initialCounts.curated,
        empty: empty.status === "fulfilled" ? empty.value.placements.length : initialCounts.empty,
      });
      if (legacy.status === "fulfilled") {
        setPrevious(legacy.value.items.length > 0 || legacy.value.title !== initial.title);
      }
    });
    return () => {active = false;};
  }, []);

  return <section className="space-picker" aria-labelledby="museum-title">
    <div className="space-picker-inner">
      <div className="space-picker-mark"><Door open/></div>
      <h1 id="museum-title">My Museum</h1>
      <section className="space-directory" aria-labelledby="spaces-title">
        <h2 id="spaces-title">Spaces</h2>
        {([["curated", curatedCollection.title], ["empty", emptyCollection.title]] as const).map(([id, title]) =>
          <a key={id} className={`space-link space-link-${id}`} href={`#${id}`}>
            <span className="space-tile"><Door open={id === "curated"}/></span>
            <span className="space-link-label">
              <strong>{title}</strong>
              <small>{counts[id]} {counts[id] === 1 ? "object" : "objects"} on display</small>
            </span>
            <span className="space-arrow" aria-hidden="true">→</span>
          </a>
        )}
      </section>
      <div className="space-picker-actions">
        <div className="space-friends"><span>Connect to friends</span><small>Coming soon</small></div>
        <a href="#empty" className="space-add"><span aria-hidden="true">+</span> Add a space</a>
        {previous && <a href="#previous" className="space-previous">Open previous collection →</a>}
      </div>
    </div>
  </section>;
}
