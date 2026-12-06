// Loads the shop from the server: the cup, colors, attachments, charms and prices.
//
// Nothing about what is for sale lives in the website. The database says what
// exists and where its files are (3D models and pictures in file storage), and
// this fills the lists the rest of the code reads. It runs once when the site
// opens, before any page is shown.
import { CHARMS, setAttachmentArt, type CharmDetail } from '@/three/charms';

import { api } from './api';
import { ATTACHMENTS, CHARM_NAMES, CUP, PALETTE, type Mount, type Placement, type PropNode } from './build';
import { CATALOG } from './catalog';
import { PRICES, setSamplePrices } from './prices';

type MountData = {
  type: string;
  model: string;
  crease?: number;
  props?: PropNode[];
  rows?: number[];
  pegs?: number[];
  cover_rows?: [number, number];
  cover_deg?: number;
  clear_deg?: number;
  seat_dz?: number;
  across?: number;
  drop?: number;
  turn?: number;
};
type ShopData = {
  cup: {
    id: string;
    name: string;
    model: string;
    plug_model: string;
    geometry: { outer_r: number; wall: number; cols: number; rows: number; band_z0: number; row_dz: number; closed?: [number, number][] };
    default_parts: Record<string, Placement>;
  };
  colors: { id: string; name: string; hex: string }[];
  attachments: { id: string; name: string; about: string; words: string; cents: number; image: string; mounts: MountData[] }[];
  charms: { id: string; name: string; words: string; cents: number; color: string; outline: [number, number][]; details: CharmDetail[] }[];
  prices: Record<string, number>;
  sample_prices: boolean;
};

/** Reads one way of mounting. A kind this version of the site does not know is skipped. */
function readMount(m: MountData): Mount | null {
  const shared = { model: m.model, crease: m.crease ?? 40, props: m.props ?? [] };
  if (m.type === 'base') return { type: 'base', ...shared, drop: m.drop ?? 0, turn: m.turn ?? 0 };
  if (m.type === 'wall' && m.rows?.length) {
    const pegs = m.pegs ?? [0];
    return {
      type: 'wall',
      ...shared,
      rows: m.rows,
      pegs,
      coverRows: m.cover_rows ?? [Math.min(...pegs), Math.max(...pegs)],
      coverDeg: m.cover_deg ?? 10,
      clearDeg: m.clear_deg ?? 30,
      seatDz: m.seat_dz ?? 0,
      across: m.across ?? 0,
    };
  }
  return null;
}

export async function loadShop(): Promise<void> {
  const data = await api<ShopData>('/api/catalog');

  const g = data.cup.geometry;
  Object.assign(CUP, {
    name: data.cup.name,
    model: data.cup.model,
    plugModel: data.cup.plug_model,
    outerR: g.outer_r,
    wall: g.wall,
    cols: g.cols,
    rows: g.rows,
    bandZ0: g.band_z0,
    rowDz: g.row_dz,
    closed: (g.closed ?? []).map(([c, r]) => c + '_' + r),
    defaultParts: data.cup.default_parts ?? {},
  });

  PALETTE.length = 0;
  PALETTE.push(...data.colors);

  for (const key of Object.keys(CHARM_NAMES)) delete CHARM_NAMES[key];
  CHARMS.length = 0;
  for (const c of data.charms) {
    CHARM_NAMES[c.id] = c.name;
    CHARMS.push({ id: c.id, color: c.color, pts: c.outline, details: c.details ?? [] });
  }

  ATTACHMENTS.length = 0;
  for (const a of data.attachments) {
    const mounts = a.mounts.map(readMount).filter((m): m is Mount => m !== null);
    if (mounts.length) ATTACHMENTS.push({ id: a.id, name: a.name, about: a.about, words: a.words, cents: a.cents, image: a.image, mounts });
  }
  // Pictures: an SVG is fetched as text so it can be shown in the customer's cup color.
  await Promise.all(
    ATTACHMENTS.map(async (a) => {
      let svg: string | null = null;
      if (/\.svg(\?|$)/i.test(a.image)) {
        try {
          const res = await fetch(a.image);
          if (res.ok) svg = await res.text();
        } catch {
          // fall back to showing the file as it is
        }
      }
      setAttachmentArt(a.id, a.image, svg);
    }),
  );

  PRICES.cup = data.prices.cup ?? 0;
  PRICES.plugs = data.prices.plugs ?? 0;
  PRICES.shipping = data.prices.shipping ?? 0;
  for (const key of Object.keys(PRICES.charms)) delete PRICES.charms[key];
  for (const c of data.charms) PRICES.charms[c.id] = c.cents;
  setSamplePrices(data.sample_prices);

  CATALOG.length = 0;
  for (const a of ATTACHMENTS) CATALOG.push({ id: a.id, kind: 'attachment', name: a.name, about: a.about, words: a.words, cents: a.cents });
  for (const c of data.charms) CATALOG.push({ id: c.id, kind: 'charm', name: c.name, about: '', words: 'charm ' + c.words, cents: c.cents });
}
