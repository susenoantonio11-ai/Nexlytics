/**
 * SVG Builder helpers - lightweight DOM-less builders that produce
 * SVG strings. Used by all visualizations to render consistent output.
 */

export type SvgAttrs = Record<string, string | number | undefined>;

function attrsToString(attrs: SvgAttrs): string {
  return Object.entries(attrs)
    .filter(([_, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${k}="${v}"`)
    .join(" ");
}

export function el(tag: string, attrs: SvgAttrs = {}, content: string = ""): string {
  const attr = attrsToString(attrs);
  return content
    ? `<${tag}${attr ? " " + attr : ""}>${content}</${tag}>`
    : `<${tag}${attr ? " " + attr : ""}/>`;
}

export function svgRoot(
  width: number,
  height: number,
  children: string,
  viewBox?: string
): string {
  return el(
    "svg",
    {
      width,
      height,
      viewBox: viewBox || `0 0 ${width} ${height}`,
      xmlns: "http://www.w3.org/2000/svg",
      role: "img",
    },
    children
  );
}

export function rect(x: number, y: number, w: number, h: number, attrs: SvgAttrs = {}): string {
  return el("rect", { x, y, width: w, height: h, ...attrs });
}

export function text(x: number, y: number, content: string, attrs: SvgAttrs = {}): string {
  return el("text", { x, y, ...attrs }, escapeXml(content));
}

export function circle(cx: number, cy: number, r: number, attrs: SvgAttrs = {}): string {
  return el("circle", { cx, cy, r, ...attrs });
}

export function path(d: string, attrs: SvgAttrs = {}): string {
  return el("path", { d, ...attrs });
}

export function group(content: string, attrs: SvgAttrs = {}): string {
  return el("g", attrs, content);
}

export function escapeXml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

/**
 * Linear scale: maps domain [d0, d1] to range [r0, r1].
 */
export function linearScale(d0: number, d1: number, r0: number, r1: number) {
  return (value: number) => {
    if (d1 === d0) return (r0 + r1) / 2;
    const t = (value - d0) / (d1 - d0);
    return r0 + t * (r1 - r0);
  };
}
