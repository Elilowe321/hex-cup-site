// Charm artwork. Each charm is an outline (millimetres, y up, about 19mm
// across), a colour, and a list of painted details. The same data makes the
// 3D shape, its printed face, and the picture in the shop. The charms
// themselves come from the server's database (see src/lib/shop.ts).
// Browser only: it draws on a <canvas>.

type Ctx = CanvasRenderingContext2D;
/** A painted detail. Angles for an arc are in half-turns: 1 = pi. */
export type CharmDetail =
  | { type: 'dot'; x: number; y: number; r: number; fill: string }
  | { type: 'arc'; x: number; y: number; r: number; from: number; to: number; width: number; stroke: string };
export type CharmDef = {
  id: string;
  color: string;
  pts: [number, number][];
  details: CharmDetail[];
};

/** Filled from the server when the site opens. */
export const CHARMS: CharmDef[] = [];

function paintDetail(g: Ctx, d: CharmDetail) {
  g.beginPath();
  if (d.type === 'dot') {
    g.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    g.fillStyle = d.fill;
    g.fill();
  } else if (d.type === 'arc') {
    g.arc(d.x, d.y, d.r, Math.PI * d.from, Math.PI * d.to);
    g.lineWidth = d.width;
    g.lineCap = 'round';
    g.strokeStyle = d.stroke;
    g.stroke();
  }
}

export const CHARM_SPAN = 24; // millimetres covered by a charm's picture

export function charmDef(id: string): CharmDef | undefined {
  return CHARMS.find((d) => d.id === id);
}

export function charmCanvas(def: CharmDef, px: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const g = c.getContext('2d')!;
  const k = px / CHARM_SPAN;
  g.translate(px / 2, px / 2);
  g.scale(k, -k); // millimetres, y up
  const outline = (scale: number) => {
    g.beginPath();
    def.pts.forEach((q, i) => (i ? g.lineTo(q[0] * scale, q[1] * scale) : g.moveTo(q[0] * scale, q[1] * scale)));
    g.closePath();
  };
  g.lineJoin = 'round';
  outline(1);
  g.fillStyle = '#1C1C1C';
  g.fill();
  g.lineWidth = 1.2;
  g.strokeStyle = '#1C1C1C';
  g.stroke();
  outline(0.8);
  g.fillStyle = def.color;
  g.fill();
  def.details.forEach((d) => paintDetail(g, d));
  return c;
}

const images: Record<string, string> = {};
/** A small picture of the charm, as a data URL. Empty string outside a browser. */
export function charmImage(id: string): string {
  if (typeof document === 'undefined') return '';
  const def = charmDef(id);
  if (!def) return '';
  if (!images[id]) images[id] = charmCanvas(def, 128).toDataURL();
  return images[id];
}

// ---- Attachment pictures: files in storage, named by the database ----
const art: Record<string, { url: string; svg: string | null }> = {};
/** The colour in an attachment's SVG picture that stands for "the cup's colour". */
const CUP_COLOR_IN_ART = /#F2C417/gi;

export function setAttachmentArt(id: string, url: string, svg: string | null): void {
  art[id] = { url, svg };
}
const tinted: Record<string, string> = {};
/** A picture of an attachment. An SVG picture is shown in the given cup colour. */
export function attachmentImage(id: string, hex: string): string {
  const a = art[id];
  if (!a) return '';
  if (!a.svg) return a.url;
  const key = id + hex;
  if (!tinted[key]) {
    const svg = a.svg.replace(CUP_COLOR_IN_ART, hex);
    // base64, because React Native's web Image mangles plain-text SVG addresses
    const bytes = new TextEncoder().encode(svg);
    let binary = '';
    bytes.forEach((b) => (binary += String.fromCharCode(b)));
    tinted[key] = 'data:image/svg+xml;base64,' + btoa(binary);
  }
  return tinted[key];
}
