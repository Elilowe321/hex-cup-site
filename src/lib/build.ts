// What a customer's cup is made of, and the rules for what fits where.
//
// Nothing here knows about any particular attachment. The cup's measurements,
// the colors, the attachments (with how each one mounts) and the charms all
// come from the server when the site opens (see shop.ts).
import { PRICES } from './prices';

export const BRAND = 'HEXER'; // used in the header and footer

// ---- The cup. Filled from the server. Millimetres. ----
export const CUP = {
  name: 'Hexer cup',
  model: '', // address of the 3D model file
  plugModel: '', // address of the smooth plug's model
  outerR: 41.75,
  wall: 8.5,
  cols: 11, // holes round the cup in each row
  rows: 4,
  bandZ0: 18, // height of the bottom row
  rowDz: 19, // height between rows
  closed: [] as string[], // 'col_row' spots with no hole: the logo is pressed in there
  defaultParts: {} as Record<string, Placement>,
};
/** Degrees between neighbouring holes in a row. */
export function pitch(): number {
  return 360 / CUP.cols;
}
/** Every other row is shifted half a step round the cup. */
export function socketAngle(col: number, row: number): number {
  return col * pitch() + ((((row % 2) + 2) % 2) * pitch()) / 2;
}
export function socketZ(row: number): number {
  return CUP.bandZ0 + row * CUP.rowDz;
}
function wrapCol(col: number): number {
  return (((Math.round(col) || 0) % CUP.cols) + CUP.cols) % CUP.cols;
}
/** How far apart two directions are, in degrees (0 to 180). */
function apart(a: number, b: number): number {
  return Math.abs(((((a - b) % 360) + 540) % 360) - 180);
}

// ---- Colors and charms. Filled from the server. ----
export const PALETTE: { id: string; name: string; hex: string }[] = [];
export function colorOf(id: string) {
  return PALETTE.find((c) => c.id === id) ?? PALETTE[0] ?? { id, name: id, hex: '#CCCCCC' };
}
export const CHARM_NAMES: Record<string, string> = {};

// ---- Attachments. Filled from the server. ----
/** Something shown inside an attachment for scale: a box or cylinder, or a group of them. */
export type PropNode = {
  shape?: 'box' | 'cylinder';
  size?: [number, number, number]; // box
  r?: number; // cylinder
  h?: number;
  pos?: [number, number, number];
  rot?: [number, number, number]; // degrees
  color?: string;
  rough?: number;
  metal?: number;
  children?: PropNode[];
};
export type WallMount = {
  type: 'wall';
  model: string;
  crease: number;
  rows: number[]; // rows its lower peg may go in
  pegs: number[]; // rows its pegs plug into, counted up from that row
  coverRows: [number, number]; // rows it sits over, counted from that row
  coverDeg: number; // how wide it is round the cup, in degrees
  clearDeg: number; // room it needs round the cup
  seatDz: number; // height of the model's zero point above its lower peg
  across: number; // 0, or it has a second end this many holes round the cup (the strap)
  props: PropNode[];
};
export type BaseMount = {
  type: 'base';
  model: string;
  crease: number;
  drop: number; // how much taller it makes the cup
  stack: boolean; // it has the cup's socket on its own underside, so one more part can go under it
  turn: number; // degrees
  props: PropNode[];
};
export type Mount = WallMount | BaseMount;
export type Attachment = { id: string; name: string; about: string; words: string; cents: number; image: string; mounts: Mount[] };
export const ATTACHMENTS: Attachment[] = [];

export function attachment(id: string): Attachment | undefined {
  return ATTACHMENTS.find((a) => a.id === id);
}
export function wallMount(a: Attachment | undefined): WallMount | undefined {
  return a?.mounts.find((m): m is WallMount => m.type === 'wall');
}
export function baseMount(a: Attachment | undefined): BaseMount | undefined {
  return a?.mounts.find((m): m is BaseMount => m.type === 'base');
}

/**
 * Under the cup there is room for two parts at most: one that has a socket of
 * its own underneath (the puck holder) and one that does not (the sand spike),
 * which then plugs in below the first.
 */
function stacks(id: string): boolean {
  return !!baseMount(attachment(id))?.stack;
}
/** The parts under the cup, the one touching the cup first. */
export function baseStack(b: Build): string[] {
  const under = Object.keys(b.parts).filter((id) => b.parts[id].spot === 'base' && baseMount(attachment(id)));
  return [...under.filter(stacks), ...under.filter((id) => !stacks(id))];
}

// ---- A build ----
export type Placement = { spot: 'base' } | { spot: 'wall'; col: number; row: number };
export type Build = {
  color: string;
  plugs: boolean;
  charms: Record<string, string>; // 'col_row' -> charm id
  parts: Record<string, Placement>; // attachment id -> where it sits
};

export function defaultBuild(): Build {
  return tidy({ color: PALETTE[0]?.id ?? '', plugs: false, charms: {}, parts: CUP.defaultParts });
}

/** Every wall-mounted attachment on the cup, with its mount. */
function onWall(b: Build): { id: string; col: number; row: number; mount: WallMount }[] {
  const out = [];
  for (const id of Object.keys(b.parts)) {
    const p = b.parts[id];
    const mount = wallMount(attachment(id));
    if (p.spot === 'wall' && mount) out.push({ id, col: p.col, row: p.row, mount });
  }
  return out;
}
/** The columns an attachment touches the wall at: one, or two for something that reaches across. */
export function endCols(col: number, mount: WallMount): number[] {
  return mount.across ? [col, wrapCol(col + mount.across)] : [col];
}
/** How close (degrees) a direction is to the nearest end of a wall attachment. */
function nearestEnd(p: { col: number; row: number; mount: WallMount }, angle: number): number {
  return Math.min(...endCols(p.col, p.mount).map((c) => apart(angle, socketAngle(c, p.row))));
}
/** True if there is no hole here at all (the logo takes its place). */
export function holeClosed(col: number, row: number): boolean {
  return CUP.closed.includes(col + '_' + row);
}
/** True if a peg is in this hole (or there is no hole), so it cannot take a plug. */
export function holeTaken(b: Build, col: number, row: number): boolean {
  if (holeClosed(col, row)) return true;
  return onWall(b).some((p) => p.mount.pegs.includes(row - p.row) && nearestEnd(p, socketAngle(col, row)) < 1);
}
/** True if an attachment sits over this hole, so it cannot take a charm. */
export function holeBlocked(b: Build, col: number, row: number): boolean {
  if (holeClosed(col, row)) return true;
  return onWall(b).some(
    (p) =>
      row >= p.row + p.mount.coverRows[0] &&
      row <= p.row + p.mount.coverRows[1] &&
      nearestEnd(p, socketAngle(col, row)) <= p.mount.coverDeg / 2 + 0.5,
  );
}
/** True if attachment `id` bumps into another one on the wall. */
function clashes(b: Build, id: string): boolean {
  const wall = onWall(b);
  const me = wall.find((p) => p.id === id);
  if (!me) return false;
  // one of its pegs would land where there is no hole
  for (const key of CUP.closed) {
    const [c, r] = key.split('_').map(Number);
    if (me.mount.pegs.includes(r - me.row) && nearestEnd(me, socketAngle(c, r)) < 1) return true;
  }
  return wall.some(
    (p) => p.id !== id && endCols(me.col, me.mount).some((c) => nearestEnd(p, socketAngle(c, me.row)) < (me.mount.clearDeg + p.mount.clearDeg) / 2),
  );
}
/**
 * Makes room for the attachment that was just added or moved: on the wall it
 * slides round to the nearest free spot; under the base it replaces the part of
 * its own kind (see baseStack) and leaves the other.
 */
export function settle(b: Build, moved: string): Build {
  const p = b.parts[moved];
  if (!p) return b;
  if (p.spot === 'base') {
    const parts: Record<string, Placement> = {};
    for (const id of Object.keys(b.parts)) {
      if (id === moved || b.parts[id].spot !== 'base' || stacks(id) !== stacks(moved)) parts[id] = b.parts[id];
    }
    return { ...b, parts };
  }
  if (!clashes(b, moved)) return b;
  for (let k = 1; k < CUP.cols; k++) {
    for (const step of [k, -k]) {
      const next = { ...b, parts: { ...b.parts, [moved]: { ...p, col: wrapCol(p.col + step) } } };
      if (!clashes(next, moved)) return next;
    }
  }
  return b;
}
/** Where an attachment goes when it is added from the shop, or moved to its other kind of mount. */
export function placeFor(b: Build, id: string, spot?: 'base' | 'wall'): Placement | null {
  const a = attachment(id);
  const mount = spot ? a?.mounts.find((m) => m.type === spot) : a?.mounts[0];
  if (!mount) return null;
  if (mount.type === 'base') return { spot: 'base' };
  return { spot: 'wall', col: Math.floor(CUP.cols / 2), row: mount.rows[mount.rows.length - 1] };
}

type OldBuild = { pocket?: boolean; pocketCol?: number; pocketRow?: number; puck?: boolean; puckSide?: boolean; puckCol?: number };
/** Fills in anything missing and removes whatever is unknown or no longer fits. */
export function tidy(input: Build): Build {
  const old = input as Build & OldBuild;
  let given: Record<string, Placement> = old.parts;
  if (!given) {
    // a cart saved before attachments came from the server
    given = {};
    if (old.pocket) given.pocket = { spot: 'wall', col: old.pocketCol ?? 0, row: old.pocketRow ?? 0 };
    if (old.puck) given.puck = old.puckSide ? { spot: 'wall', col: old.puckCol ?? 0, row: 1 } : { spot: 'base' };
  }
  const parts: Record<string, Placement> = {};
  const baseUsed = { stacking: false, plain: false };
  for (const id of Object.keys(given)) {
    const p = given[id];
    const a = attachment(id);
    if (!a || !p) continue;
    if (p.spot === 'base') {
      const kind = stacks(id) ? 'stacking' : 'plain';
      if (!baseMount(a) || baseUsed[kind]) continue;
      baseUsed[kind] = true;
      parts[id] = { spot: 'base' };
    } else if (p.spot === 'wall') {
      const m = wallMount(a);
      if (!m) continue;
      parts[id] = { spot: 'wall', col: wrapCol(p.col), row: m.rows.includes(p.row) ? p.row : m.rows[0] };
    }
  }
  const b: Build = { color: colorOf(input.color).id, plugs: !!input.plugs, charms: {}, parts };
  for (const key of Object.keys(input.charms ?? {})) {
    const [c, r] = key.split('_').map(Number);
    if (!CHARM_NAMES[input.charms[key]]) continue;
    if (!(c >= 0 && c < CUP.cols && r >= 0 && r < CUP.rows)) continue;
    if (holeBlocked(b, c, r)) continue;
    b.charms[key] = input.charms[key];
  }
  return b;
}
/** Applies a change from the page or the 3D cup, then makes everything fit. */
export function applyChange(b: Build, patch: Partial<Build>): Build {
  let next = { ...b, ...patch };
  if (patch.parts) {
    const moved = Object.keys(patch.parts).find((id) => JSON.stringify(b.parts[id]) !== JSON.stringify(patch.parts![id]));
    if (moved) next = settle(next, moved);
  }
  return tidy(next);
}

/** A good empty hole for a charm added from the shop (middle rows first), or null if the cup is full. */
export function freeHole(b: Build): string | null {
  const mid = (CUP.rows - 1) / 2;
  const rows = Array.from({ length: CUP.rows }, (_, r) => r).sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid) || y - x);
  for (const r of rows) {
    for (let c = 0; c < CUP.cols; c++) {
      const key = c + '_' + r;
      if (!b.charms[key] && !holeBlocked(b, c, r)) return key;
    }
  }
  return null;
}

export function charmCount(b: Build): number {
  return Object.keys(b.charms).length;
}
export function plugCount(b: Build): number {
  let n = 0;
  for (let r = 0; r < CUP.rows; r++) for (let c = 0; c < CUP.cols; c++) if (!holeTaken(b, c, r) && !b.charms[c + '_' + r]) n++;
  return n;
}

/** In words, where an attachment sits: "under the base" or "on the side, spot 6, high". */
export function placeText(id: string, p: Placement, b?: Build): string {
  if (p.spot === 'base') {
    const above = b ? baseStack(b) : [];
    const holder = above.indexOf(id) > 0 ? attachment(above[0]) : undefined;
    return holder ? `under the ${holder.name.toLowerCase()}` : 'under the base';
  }
  const mount = wallMount(attachment(id));
  if (mount?.across) return `over the top, from spot ${p.col + 1} to spot ${wrapCol(p.col + mount.across) + 1}`;
  const rows = mount?.rows ?? [];
  const height = rows.length === 2 ? (p.row === rows[0] ? ', low' : ', high') : rows.length > 2 ? `, row ${p.row + 1}` : '';
  return `on the side, spot ${p.col + 1}${height}`;
}

export type Line = { label: string; cents: number };
export function buildLines(b: Build): Line[] {
  const lines: Line[] = [{ label: `${CUP.name}, ${colorOf(b.color).name}`, cents: PRICES.cup }];
  for (const id of Object.keys(b.parts)) {
    const a = attachment(id);
    if (a) lines.push({ label: `${a.name}, ${placeText(id, b.parts[id], b)}`, cents: a.cents });
  }
  if (b.plugs) lines.push({ label: `Smooth plugs, set of ${plugCount(b)}`, cents: PRICES.plugs });
  const n = charmCount(b);
  if (n) lines.push({ label: `Charms, ${n}`, cents: Object.values(b.charms).reduce((sum, id) => sum + (PRICES.charms[id] ?? 0), 0) });
  return lines;
}
export function buildTotal(b: Build): number {
  return buildLines(b).reduce((sum, l) => sum + l.cents, 0);
}

// A build fits in a link: /build?b=teal-0-pocket.w5.1~puck.b-3_0.star~4_1.heart
//   color - plugs (0 or 1) - attachments - charms
// An attachment is "<id>.b" under the base or "<id>.w<col>.<row>" on the wall; "0" means none.
export function encodeBuild(b: Build): string {
  const parts = Object.keys(b.parts)
    .map((id) => {
      const p = b.parts[id];
      return p.spot === 'base' ? `${id}.b` : `${id}.w${p.col}.${p.row}`;
    })
    .join('~');
  const charms = Object.keys(b.charms)
    .map((k) => `${k}.${b.charms[k]}`)
    .join('~');
  return [b.color, b.plugs ? 1 : 0, parts || '0'].join('-') + (charms ? '-' + charms : '');
}
export function decodeBuild(text: string | undefined): Build {
  if (!text) return defaultBuild();
  const p = text.split('-');
  const b: Build = { color: p[0], plugs: p[1] === '1', charms: {}, parts: {} };
  if (p[2] === undefined) b.parts = CUP.defaultParts;
  for (const item of (p[2] ?? '').split('~')) {
    const m = /^([a-z0-9_]+)\.(?:(b)|w(\d+)\.(\d+))$/.exec(item);
    if (m) b.parts[m[1]] = m[2] ? { spot: 'base' } : { spot: 'wall', col: Number(m[3]), row: Number(m[4]) };
  }
  for (const item of (p[3] ?? '').split('~')) {
    const m = /^(\d+_\d+)\.([a-z0-9_]+)$/.exec(item);
    if (m) b.charms[m[1]] = m[2];
  }
  let out = tidy(b);
  for (const id of Object.keys(out.parts)) out = settle(out, id);
  return tidy(out);
}
