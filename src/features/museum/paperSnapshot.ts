// One detached snapshot per face. Strips share the same image while the live
// record stays mounted underneath, so folding does not duplicate its layout.
const properties = [
  "display", "box-sizing", "position", "inset", "width", "height",
  "min-width", "min-height", "max-width", "max-height", "margin", "padding",
  "border", "border-top", "border-right", "border-bottom", "border-left",
  "border-radius", "box-shadow", "background", "color", "font-family",
  "font-style", "font-size", "font-weight", "line-height", "letter-spacing",
  "text-align", "text-decoration", "text-transform", "white-space", "overflow-wrap",
  "flex", "flex-direction", "align-items", "align-self", "justify-content",
  "place-items", "gap", "grid-template-columns", "grid-template-rows", "aspect-ratio",
] as const;

export function snapshotPaper(page: HTMLElement, width: number, height: number, poster: string) {
  function copy(source: Element): Element | undefined {
    if (source instanceof HTMLDialogElement || (source instanceof HTMLElement && source.hidden)) return;
    const style = getComputedStyle(source);
    if (style.display === "none") return;

    if (source instanceof HTMLCanvasElement) {
      const image = document.createElement("img");
      image.src = poster;
      image.alt = "";
      image.style.cssText = "display:block;width:100%;height:100%;object-fit:contain";
      return poster ? image : undefined;
    }

    const node = source.cloneNode(false) as HTMLElement;
    node.removeAttribute("id");
    node.removeAttribute("class");
    for (const property of properties) node.style.setProperty(property, style.getPropertyValue(property));
    for (const child of source.childNodes) {
      const childCopy = child instanceof Element ? copy(child) : child.cloneNode();
      if (childCopy) node.append(childCopy);
    }
    return node;
  }

  const record = copy(page) as HTMLElement;
  const holder = document.createElement("div");
  Object.assign(holder.style, {
    position: "relative", width: `${width}px`, height: `${height}px`,
    overflow: "hidden", background: getComputedStyle(page).background,
  });
  Object.assign(record.style, {
    position: "absolute", top: `${-page.scrollTop}px`, left: "0",
    width: `${page.clientWidth}px`, height: `${height}px`, margin: "0",
    overflow: "visible",
  });
  holder.append(record);
  const content = new XMLSerializer().serializeToString(holder);
  return URL.createObjectURL(new Blob([
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><foreignObject width="100%" height="100%">${content}</foreignObject></svg>`,
  ], {type: "image/svg+xml"}));
}
