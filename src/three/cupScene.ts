// The 3D cup. Browser only (WebGL). Ported from the standalone viewer page.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

import {
  attachment,
  ATTACHMENTS,
  baseMount,
  baseStack,
  colorOf,
  CUP,
  holeBlocked,
  holeTaken,
  pitch,
  settle,
  socketAngle,
  socketZ,
  endCols,
  wallMount,
  type BaseMount,
  type Build,
  type Placement,
  type PropNode,
  type WallMount,
} from '@/lib/build';

import { attachmentImage, charmCanvas, charmDef, charmImage, CHARMS, CHARM_SPAN } from './charms';

const DEG = Math.PI / 180;

// ---- Part shapes, loaded once and shared by every preview on the site ----
// The model files live in file storage; the server says where (see src/lib/shop.ts).
export type Parts = { cup: THREE.BufferGeometry; plug: THREE.BufferGeometry; mounts: Record<string, THREE.BufferGeometry> };
let partsPromise: Promise<Parts> | null = null;

async function fetchPart(url: string, creaseDeg: number): Promise<THREE.BufferGeometry> {
  // always check with the server, so a changed model is never shown from the browser's old copy
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error('Could not load a 3D model');
  return partGeometry(new Float32Array(await res.arrayBuffer()), creaseDeg);
}

export function loadParts(): Promise<Parts> {
  if (!partsPromise) {
    const mounts = ATTACHMENTS.flatMap((a) => a.mounts);
    partsPromise = Promise.all([fetchPart(CUP.model, 40), fetchPart(CUP.plugModel, 30), ...mounts.map((m) => fetchPart(m.model, m.crease))]).then(
      ([cup, plug, ...rest]) => ({ cup, plug, mounts: Object.fromEntries(mounts.map((m, i) => [m.model, rest[i]])) }),
    );
    partsPromise.catch(() => {
      partsPromise = null; // let the next visit try again
    });
  }
  return partsPromise;
}

// The exported parts are flat triangles. Curved walls look faceted unless
// neighbouring faces share shading, but real corners (hex edges) must stay
// sharp. So faces only blend when they meet at less than `creaseDeg`.
function partGeometry(pos: Float32Array, creaseDeg: number): THREE.BufferGeometry {
  const faces = pos.length / 9;
  const cosT = Math.cos(creaseDeg * DEG);
  const fn = new Float32Array(faces * 3);
  const fu = new Float32Array(faces * 3);
  const byVertex = new Map<string, number[]>();
  const keys = new Array<string>(faces * 3);
  for (let f = 0; f < faces; f++) {
    const o = f * 9;
    const ax = pos[o + 3] - pos[o], ay = pos[o + 4] - pos[o + 1], az = pos[o + 5] - pos[o + 2];
    const bx = pos[o + 6] - pos[o], by = pos[o + 7] - pos[o + 1], bz = pos[o + 8] - pos[o + 2];
    const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    fn[f * 3] = nx; fn[f * 3 + 1] = ny; fn[f * 3 + 2] = nz;
    fu[f * 3] = nx / len; fu[f * 3 + 1] = ny / len; fu[f * 3 + 2] = nz / len;
    for (let c = 0; c < 3; c++) {
      const k =
        Math.round(pos[o + c * 3] * 500) + '_' + Math.round(pos[o + c * 3 + 1] * 500) + '_' + Math.round(pos[o + c * 3 + 2] * 500);
      keys[f * 3 + c] = k;
      let list = byVertex.get(k);
      if (!list) byVertex.set(k, (list = []));
      list.push(f);
    }
  }
  const normals = new Float32Array(pos.length);
  for (let f = 0; f < faces; f++) {
    for (let c = 0; c < 3; c++) {
      const near = byVertex.get(keys[f * 3 + c])!;
      let sx = 0, sy = 0, sz = 0;
      for (let i = 0; i < near.length; i++) {
        const g = near[i];
        if (fu[f * 3] * fu[g * 3] + fu[f * 3 + 1] * fu[g * 3 + 1] + fu[f * 3 + 2] * fu[g * 3 + 2] >= cosT) {
          sx += fn[g * 3]; sy += fn[g * 3 + 1]; sz += fn[g * 3 + 2];
        }
      }
      const l = Math.sqrt(sx * sx + sy * sy + sz * sz) || 1;
      normals[f * 9 + c * 3] = sx / l; normals[f * 9 + c * 3 + 1] = sy / l; normals[f * 9 + c * 3 + 2] = sz / l;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return geo;
}

function srgb(hex: string): THREE.Color {
  return new THREE.Color(hex).convertSRGBToLinear();
}

// turns a flat shape so its face points out of the cup wall and its top points up
const OUTWARD = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0)),
);

const charmGeos: Record<string, THREE.ExtrudeGeometry> = {};
function charmGeometry(id: string): THREE.ExtrudeGeometry {
  if (!charmGeos[id]) {
    const def = charmDef(id)!;
    const shape = new THREE.Shape(def.pts.map((q) => new THREE.Vector2(q[0], q[1])));
    charmGeos[id] = new THREE.ExtrudeGeometry(shape, {
      depth: 2.2, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.45, bevelSegments: 2, curveSegments: 4,
    });
  }
  return charmGeos[id];
}

export type SceneOptions = {
  /** false = a display piece that turns slowly by itself and ignores the pointer */
  interactive: boolean;
  /** called when the visitor adds, moves or removes a charm or an attachment on the cup */
  onChange?: (change: Partial<Build>) => void;
};

export type CupScene = {
  setBuild: (build: Build, showProps: boolean) => void;
  /** the charm picked by tapping, waiting for a tap on a hole (or null) */
  setArmed: (id: string | null) => void;
  /** start dragging a charm or an attachment (by id) from the panel; x and y are the pointer position on the page */
  beginTrayDrag: (id: string, x: number, y: number) => void;
  /** a small square picture of the cup as it looks right now */
  snapshot: () => string | null;
  dispose: () => void;
};

type Socket = { c: number; r: number; key: string };

export function createCupScene(canvas: HTMLCanvasElement, parts: Parts, opts: SceneOptions): CupScene {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.NoToneMapping; // keeps product colors true to the swatch
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envTarget.texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 10, 4000);
  camera.position.set(250, 215, 420);
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 72, 0);
  controls.enablePan = false;
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 260;
  controls.maxDistance = 900;
  controls.maxPolarAngle = 88 * DEG;
  controls.enabled = opts.interactive;
  if (!opts.interactive) {
    canvas.style.pointerEvents = 'none'; // let the page scroll past it
    canvas.style.touchAction = 'auto';
  }

  const key = new THREE.DirectionalLight(0xffffff, 0.95);
  key.position.set(260, 380, 200);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -220; key.shadow.camera.right = 220;
  key.shadow.camera.top = 260; key.shadow.camera.bottom = -160;
  key.shadow.camera.near = 50; key.shadow.camera.far = 1200;
  key.shadow.bias = -0.0006; key.shadow.normalBias = 0.6; key.shadow.radius = 6;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.2);
  fill.position.set(-260, 160, -120);
  scene.add(fill);

  const floor = new THREE.Mesh(new THREE.CircleGeometry(900, 64), new THREE.ShadowMaterial({ opacity: 0.28 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // OpenSCAD is Z-up; three.js is Y-up. `upright` converts, `spinner` turns
  // the whole build so a part you just moved swings round to face you.
  const upright = new THREE.Group();
  upright.rotation.x = -Math.PI / 2;
  scene.add(upright);
  const spinner = new THREE.Group();
  upright.add(spinner);

  const rubber = new THREE.MeshStandardMaterial({ color: srgb('#F2C417'), roughness: 0.8, metalness: 0, envMapIntensity: 0.42 });

  function solid(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[]): THREE.Mesh {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }

  const cup = solid(parts.cup, rubber);
  spinner.add(cup);

  const plugs = new THREE.Group();
  spinner.add(plugs);

  // ---- Charms: flat rubber shapes that push into any free socket ----
  const charmSide = new THREE.MeshStandardMaterial({ color: srgb('#1C1C1C'), roughness: 0.6 });
  const charmFaces: Record<string, THREE.MeshStandardMaterial> = {};
  CHARMS.forEach((def) => {
    const tex = new THREE.CanvasTexture(charmCanvas(def, 256));
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 8;
    tex.repeat.set(1 / CHARM_SPAN, 1 / CHARM_SPAN);
    tex.offset.set(0.5, 0.5);
    charmFaces[def.id] = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
  });
  const charmGroup = new THREE.Group();
  spinner.add(charmGroup);

  // blue hex outline shown on the hole a charm would drop into
  const marker = new THREE.Mesh(
    new THREE.RingGeometry(6.6, 9, 6, 1, Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x2f6fed, side: THREE.DoubleSide, depthTest: false, transparent: true, opacity: 0.9 }),
  );
  marker.quaternion.copy(OUTWARD);
  marker.renderOrder = 10;
  const markerTurn = new THREE.Group();
  markerTurn.add(marker);
  markerTurn.visible = false;
  spinner.add(markerTurn);
  // more outlines, for an attachment that hangs on several holes
  const pegMarkers = [0, 1, 2, 3].map(() => {
    const m = marker.clone();
    const turn = new THREE.Group();
    turn.add(m);
    turn.visible = false;
    spinner.add(turn);
    return { m, turn };
  });
  // blue ring round the base, shown while an attachment that goes under the cup is dragged over it
  const puckRing = new THREE.Mesh(new THREE.TorusGeometry(CUP.outerR + 1.5, 1.6, 8, 64), marker.material);
  puckRing.position.z = 1.5;
  puckRing.renderOrder = 10;
  puckRing.visible = false;
  spinner.add(puckRing);

  // ---- The drink (not for sale, just for scale) ----
  function canLabel(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const g = c.getContext('2d')!;
    g.fillStyle = '#EFE6CF';
    g.fillRect(0, 0, 1024, 512);
    g.fillStyle = '#E07B39';
    g.fillRect(0, 0, 1024, 34);
    g.fillStyle = '#1F3A5F';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '64px SpaceGrotesk_700Bold, Arial, sans-serif';
    // the cup hides everything below the top quarter of the can, so the name sits high
    g.fillText('SUNSET ALE', 256, 84);
    g.fillText('SUNSET ALE', 768, 84);
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }
  const alu = new THREE.MeshStandardMaterial({ color: srgb('#D5D9DD'), roughness: 0.28, metalness: 1 });
  const canSide = new THREE.MeshStandardMaterial({ map: canLabel(), roughness: 0.32, metalness: 0.55 });
  const can = new THREE.Group();
  const canBody = solid(new THREE.CylinderGeometry(33, 33, 112, 72), [canSide, alu, alu]);
  const canNeck = solid(new THREE.CylinderGeometry(27, 33, 9, 72, 1, true), alu);
  canNeck.position.y = 60.5;
  const canLid = solid(new THREE.CylinderGeometry(27, 27, 1.2, 72), alu);
  canLid.position.y = 64.4;
  const canRim = solid(new THREE.TorusGeometry(27, 1, 12, 72), alu);
  canRim.rotation.x = Math.PI / 2;
  canRim.position.y = 65.2;
  can.add(canBody, canNeck, canLid, canRim);
  can.rotation.x = Math.PI / 2; // stand it along the cup's Z axis
  can.position.z = CUP.wall + 56; // resting on the cup floor
  spinner.add(can);

  // ---- Attachments: built from the shop data, one hidden copy for each way of mounting ----
  const propStuff: { dispose: () => void }[] = [];
  // something shown inside an attachment for scale, like a snack bar or a tin
  function propNode(n: PropNode): THREE.Object3D {
    let o: THREE.Object3D;
    if (n.shape) {
      const mat = new THREE.MeshStandardMaterial({ color: srgb(n.color ?? '#DDDDDD'), roughness: n.rough ?? 0.5, metalness: n.metal ?? 0 });
      const size = n.size ?? [10, 10, 10];
      const geo = n.shape === 'box' ? new THREE.BoxGeometry(size[0], size[1], size[2]) : new THREE.CylinderGeometry(n.r ?? 10, n.r ?? 10, n.h ?? 10, 64);
      propStuff.push(mat, geo);
      o = solid(geo, mat);
    } else {
      o = new THREE.Group();
    }
    if (n.pos) o.position.set(n.pos[0], n.pos[1], n.pos[2]);
    if (n.rot) o.rotation.set(n.rot[0] * DEG, n.rot[1] * DEG, n.rot[2] * DEG);
    (n.children ?? []).forEach((c) => o.add(propNode(c)));
    return o;
  }
  type View = {
    id: string;
    base?: { group: THREE.Group; mount: BaseMount }; // under the cup
    wall?: { turn: THREE.Group; seat: THREE.Group; mount: WallMount }; // `turn` spins it to its column, `seat` puts it on the wall
    props: THREE.Object3D[];
  };
  const views: View[] = ATTACHMENTS.map((a) => {
    const v: View = { id: a.id, props: [] };
    const fill = (holder: THREE.Group, mount: BaseMount | WallMount) => {
      holder.add(solid(parts.mounts[mount.model], rubber));
      const extras = new THREE.Group();
      mount.props.forEach((n) => extras.add(propNode(n)));
      holder.add(extras);
      v.props.push(extras);
      holder.traverse((o) => {
        o.userData.part = a.id; // so a press on it picks the attachment up
      });
    };
    const base = baseMount(a);
    if (base) {
      const group = new THREE.Group();
      group.position.z = -base.drop;
      group.rotation.z = base.turn * DEG;
      fill(group, base);
      group.visible = false;
      spinner.add(group);
      v.base = { group, mount: base };
    }
    const wall = wallMount(a);
    if (wall) {
      const turn = new THREE.Group();
      const seat = new THREE.Group();
      fill(seat, wall);
      turn.add(seat);
      turn.visible = false;
      spinner.add(turn);
      v.wall = { turn, seat, mount: wall };
    }
    return v;
  });
  const partGroups = views.flatMap((v) => [v.base?.group, v.wall?.turn]).filter((g): g is THREE.Group => !!g);

  // ---- Apply the current choices to the scene ----
  let build: Build | null = null;
  let showProps = true;
  let spinGoal = 0;
  let armed: string | null = null;

  function faceFront(angleDeg: number) {
    // turn so `angleDeg` on the cup ends up front-right of the camera's home view
    let goal = (38 - angleDeg) * DEG;
    const cur = spinner.rotation.z;
    while (goal - cur > Math.PI) goal -= 2 * Math.PI;
    while (goal - cur < -Math.PI) goal += 2 * Math.PI;
    spinGoal = goal;
  }

  function apply(turnTo: string | null) {
    if (!build) return;
    const b = build;
    rubber.color.copy(srgb(colorOf(b.color).hex));

    // Parts under the cup hang one below the other; together they lift the cup by `drop`.
    let drop = 0;
    const under = baseStack(b);
    under.forEach((id) => {
      const base = views.find((v) => v.id === id)?.base;
      if (!base) return;
      drop += base.mount.drop;
      base.group.position.z = -drop;
    });
    views.forEach((v) => {
      const p = b.parts[v.id];
      if (v.base) v.base.group.visible = under.includes(v.id);
      if (v.wall) {
        v.wall.turn.visible = p?.spot === 'wall';
        if (p?.spot === 'wall') {
          v.wall.turn.rotation.z = socketAngle(p.col, p.row) * DEG;
          v.wall.seat.position.set(CUP.outerR, 0, socketZ(p.row) + v.wall.mount.seatDz);
          if (opts.interactive && turnTo === v.id) faceFront(socketAngle(p.col, p.row));
        }
      }
      v.props.forEach((g) => {
        g.visible = showProps;
      });
    });
    upright.position.y = drop; // keep the bottom on the floor
    controls.target.y = 62 + drop * 0.6;

    while (charmGroup.children.length) charmGroup.remove(charmGroup.children[0]);
    Object.keys(b.charms).forEach((k) => {
      const [cc, rr] = k.split('_').map(Number);
      const id = b.charms[k];
      if (!charmFaces[id] || holeBlocked(b, cc, rr)) return;
      const turn = new THREE.Group();
      const m = solid(charmGeometry(id), [charmFaces[id], charmSide]);
      turn.rotation.z = socketAngle(cc, rr) * DEG;
      m.quaternion.copy(OUTWARD);
      m.position.set(CUP.outerR + 0.4, 0, socketZ(rr));
      m.userData.socket = k;
      turn.add(m);
      charmGroup.add(turn);
    });

    while (plugs.children.length) plugs.remove(plugs.children[0]);
    if (b.plugs) {
      for (let r = 0; r < CUP.rows; r++) {
        for (let c = 0; c < CUP.cols; c++) {
          if (holeTaken(b, c, r) || b.charms[c + '_' + r]) continue;
          const turn = new THREE.Group();
          const p = solid(parts.plug, rubber);
          turn.rotation.z = socketAngle(c, r) * DEG;
          p.position.set(CUP.outerR, 0, socketZ(r));
          turn.add(p);
          plugs.add(turn);
        }
      }
    }

    can.visible = showProps;
  }

  // ---- Charms: drag and drop ----
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function aim(x: number, y: number): boolean {
    const box = canvas.getBoundingClientRect();
    if (x < box.left || x > box.right || y < box.top || y > box.bottom) return false;
    ndc.set(((x - box.left) / box.width) * 2 - 1, -((y - box.top) / box.height) * 2 + 1);
    scene.updateMatrixWorld(true); // parts added since the last frame need their positions worked out
    raycaster.setFromCamera(ndc, camera);
    return true;
  }
  // the free socket nearest to where the pointer touches the cup wall, or null
  function socketAt(x: number, y: number): Socket | null {
    if (!build || !aim(x, y)) return null;
    const hit = raycaster.intersectObjects([cup, plugs, charmGroup], true)[0];
    if (!hit) return null;
    const q = spinner.worldToLocal(hit.point.clone());
    if (Math.sqrt(q.x * q.x + q.y * q.y) < CUP.outerR - 9) return null; // inside the cup, not on the wall
    const ang = Math.atan2(q.y, q.x) / DEG;
    let best: Socket | null = null;
    let bestD = 13;
    for (let r = 0; r < CUP.rows; r++) {
      for (let c = 0; c < CUP.cols; c++) {
        if (holeBlocked(build, c, r)) continue;
        const da = ((((ang - socketAngle(c, r)) % 360) + 540) % 360) - 180;
        const d = Math.sqrt(Math.pow(da * DEG * CUP.outerR, 2) + Math.pow(q.z - socketZ(r), 2));
        if (d < bestD) {
          bestD = d;
          best = { c, r, key: c + '_' + r };
        }
      }
    }
    return best;
  }
  function shown(o: THREE.Object3D | null): boolean {
    for (; o; o = o.parent) if (!o.visible) return false;
    return true;
  }
  type Grab = { kind: 'charm'; key: string } | { kind: 'part'; id: string };
  // what the pointer is over that can be picked up: a charm or an attachment
  function grabAt(x: number, y: number): Grab | null {
    if (!aim(x, y)) return null;
    const hit = raycaster.intersectObjects([cup, charmGroup, ...partGroups], true).find((h) => shown(h.object));
    if (!hit) return null;
    const u = hit.object.userData;
    if (u.socket) return { kind: 'charm', key: u.socket as string };
    if (u.part) return { kind: 'part', id: u.part as string };
    return null;
  }
  // where the pointer touches the cup wall (in the cup's own millimetres), or null
  function wallPointAt(x: number, y: number): THREE.Vector3 | null {
    if (!build || !aim(x, y)) return null;
    const hit = raycaster.intersectObjects([cup, plugs, charmGroup], true)[0];
    if (!hit) return null;
    const q = spinner.worldToLocal(hit.point.clone());
    return Math.sqrt(q.x * q.x + q.y * q.y) < CUP.outerR - 9 ? null : q;
  }
  // where an attachment would go if dropped here: under the base (pointer near
  // the foot of the cup) or on the wall at the nearest spot it is allowed
  function partSpotAt(id: string, x: number, y: number): Placement | null {
    const q = wallPointAt(x, y);
    const a = attachment(id);
    if (!q || !build || !a) return null;
    const base = baseMount(a);
    const wall = wallMount(a);
    if (base && (!wall || q.z < CUP.bandZ0 + 4)) return { spot: 'base' };
    if (!wall) return null;
    let row = wall.rows[0];
    for (const r of wall.rows) if (Math.abs(q.z - socketZ(r) - wall.seatDz) < Math.abs(q.z - socketZ(row) - wall.seatDz)) row = r;
    const ang = Math.atan2(q.y, q.x) / DEG;
    const col = ((Math.round((ang - socketAngle(0, row)) / pitch()) % CUP.cols) + CUP.cols) % CUP.cols;
    // slide round if another attachment is in the way
    return settle({ ...build, parts: { ...build.parts, [id]: { spot: 'wall', col, row } } }, id).parts[id];
  }
  function hideMarkers() {
    markerTurn.visible = false;
    pegMarkers.forEach((k) => {
      k.turn.visible = false;
    });
    puckRing.visible = false;
  }
  function showMarker(sock: Socket | null) {
    hideMarkers();
    if (!sock) return;
    markerTurn.visible = true;
    markerTurn.rotation.z = socketAngle(sock.c, sock.r) * DEG;
    marker.position.set(CUP.outerR + 3.6, 0, socketZ(sock.r));
  }
  // outlines every hole the attachment would plug into, or rings the base
  function showPartMarker(id: string, spot: Placement | null) {
    hideMarkers();
    if (!spot) return;
    if (spot.spot === 'base') {
      puckRing.visible = true;
      return;
    }
    const mount = wallMount(attachment(id));
    const holes: [number, number][] = [];
    for (const col of mount ? endCols(spot.col, mount) : [spot.col]) for (const up of mount?.pegs ?? [0]) holes.push([col, spot.row + up]);
    holes.slice(0, pegMarkers.length).forEach(([col, row], i) => {
      const k = pegMarkers[i];
      k.turn.visible = true;
      k.turn.rotation.z = socketAngle(col, row) * DEG;
      k.m.position.set(CUP.outerR + 3.6, 0, socketZ(row));
    });
  }
  // Tell the page about a change made on the cup, and show it straight away.
  function commit(change: Partial<Build>) {
    if (!build) return;
    build = { ...build, ...change };
    apply(null);
    opts.onChange?.(change);
  }
  function partsWithout(id: string): Record<string, Placement> {
    const next = { ...build!.parts };
    delete next[id];
    return next;
  }

  type Drag = {
    id: string; // a charm id or an attachment id
    kind: 'charm' | 'part';
    from: string | null; // the hole a charm was lifted from
    partFrom: Placement | null; // where an attachment was, if it was on the cup
    x0: number;
    y0: number;
    moved: boolean;
    ghost: HTMLImageElement | null;
  };
  let drag: Drag | null = null;

  function startDrag(id: string, from: string | null, x: number, y: number) {
    if (!build) return;
    const kind = attachment(id) ? 'part' : 'charm';
    drag = { id, kind, from, partFrom: kind === 'part' ? (build.parts[id] ?? null) : null, x0: x, y0: y, moved: false, ghost: null };
    controls.enabled = false;
    document.body.style.userSelect = 'none';
  }
  function onWindowMove(e: PointerEvent) {
    if (!drag || !build) return;
    if (!drag.moved && Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      const ghost = document.createElement('img');
      ghost.alt = '';
      ghost.src = drag.kind === 'charm' ? charmImage(drag.id) : attachmentImage(drag.id, colorOf(build.color).hex);
      ghost.style.cssText =
        'position:fixed;z-index:50;width:64px;height:64px;margin:-32px 0 0 -32px;pointer-events:none;opacity:0.9;filter:drop-shadow(0 6px 8px rgba(0,0,0,0.3))';
      document.body.appendChild(ghost);
      drag.ghost = ghost;
      // lift it off the cup
      if (drag.kind === 'charm' && drag.from) {
        const next = { ...build.charms };
        delete next[drag.from];
        commit({ charms: next });
      } else if (drag.kind === 'part' && drag.partFrom) commit({ parts: partsWithout(drag.id) });
    }
    drag.ghost!.style.left = e.clientX + 'px';
    drag.ghost!.style.top = e.clientY + 'px';
    if (drag.kind === 'charm') showMarker(socketAt(e.clientX, e.clientY));
    else showPartMarker(drag.id, partSpotAt(drag.id, e.clientX, e.clientY));
  }
  function endDrag(e: PointerEvent, cancelled: boolean) {
    if (!drag || !build) return;
    const d = drag;
    drag = null;
    controls.enabled = opts.interactive;
    document.body.style.userSelect = '';
    if (d.ghost) d.ghost.remove();
    hideMarkers();
    if (!d.moved) return; // a plain tap: the button in the panel handles it
    if (d.kind === 'charm') {
      const sock = cancelled ? null : socketAt(e.clientX, e.clientY);
      if (sock) commit({ charms: { ...build.charms, [sock.key]: d.id } });
      else if (cancelled && d.from) commit({ charms: { ...build.charms, [d.from]: d.id } }); // put it back
    } else {
      const spot = cancelled ? d.partFrom : partSpotAt(d.id, e.clientX, e.clientY);
      if (spot) commit({ parts: { ...build.parts, [d.id]: spot } });
    }
  }
  const onWindowUp = (e: PointerEvent) => endDrag(e, false);
  const onWindowCancel = (e: PointerEvent) => endDrag(e, true);

  // On the cup: grab a charm or an attachment to move it, or tap a hole to place the picked charm.
  let press: { x: number; y: number } | null = null;
  function onCanvasDown(e: PointerEvent) {
    press = { x: e.clientX, y: e.clientY };
    const g = grabAt(e.clientX, e.clientY);
    if (!g || !build) return;
    // runs before the spin control sees the press
    if (g.kind === 'charm') startDrag(build.charms[g.key], g.key, e.clientX, e.clientY);
    else startDrag(g.id, null, e.clientX, e.clientY);
  }
  function onCanvasUp(e: PointerEvent) {
    if (!press || drag || !build) return;
    const still = Math.abs(e.clientX - press.x) + Math.abs(e.clientY - press.y) < 6;
    press = null;
    if (!still || !armed) return;
    const sock = socketAt(e.clientX, e.clientY);
    if (sock) commit({ charms: { ...build.charms, [sock.key]: armed } });
  }
  function onCanvasMove(e: PointerEvent) {
    if (drag) return;
    if (armed) showMarker(socketAt(e.clientX, e.clientY));
    canvas.style.cursor = grabAt(e.clientX, e.clientY) ? 'grab' : '';
  }
  if (opts.interactive) {
    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowCancel);
    canvas.addEventListener('pointerdown', onCanvasDown, true);
    canvas.addEventListener('pointerup', onCanvasUp);
    canvas.addEventListener('pointermove', onCanvasMove);
  }

  // ---- Sizing and drawing ----
  const holder = canvas.parentElement!;
  function resize() {
    const box = holder.getBoundingClientRect();
    const w = Math.max(1, Math.round(box.width));
    const h = Math.max(1, Math.round(box.height));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // pull back on tall, narrow screens so the whole cup stays in view
    camera.fov = w / h < 0.9 ? 42 : 30;
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(holder);
  resize();

  let raf = 0;
  let alive = true;
  function frame() {
    if (!alive) return;
    if (opts.interactive) spinner.rotation.z += (spinGoal - spinner.rotation.z) * 0.12;
    else spinner.rotation.z += 0.004; // slow turn for display
    controls.update();
    renderer.render(scene, camera);
    raf = requestAnimationFrame(frame);
  }
  frame();

  return {
    setBuild(next, props) {
      const prev = build;
      build = next;
      showProps = props;
      // an attachment on the wall that was just added or moved: turn the cup to show it
      const onWall = Object.keys(next.parts).filter((id) => next.parts[id].spot === 'wall');
      const moved = onWall.find((id) => !prev || JSON.stringify(prev.parts[id]) !== JSON.stringify(next.parts[id])) ?? null;
      apply(moved);
      // a charm added from the shop: turn the cup so it can be seen
      const added = prev && !moved ? Object.keys(next.charms).find((k) => !(k in prev.charms)) : undefined;
      if (added && opts.interactive) {
        const [c, r] = added.split('_').map(Number);
        faceFront(socketAngle(c, r) + 20);
      }
      if (!prev) {
        const first = onWall.length ? next.parts[onWall[0]] : null;
        const angle = first && first.spot === 'wall' ? socketAngle(first.col, first.row) : 0;
        spinner.rotation.z = opts.interactive ? spinGoal : (38 - angle) * DEG;
      }
    },
    setArmed(id) {
      armed = id;
      if (!id) hideMarkers();
    },
    beginTrayDrag(id, x, y) {
      if (opts.interactive && (attachment(id) || charmDef(id))) startDrag(id, null, x, y);
    },
    snapshot() {
      try {
        hideMarkers();
        renderer.render(scene, camera);
        const src = renderer.domElement;
        const s = Math.min(src.width, src.height);
        const out = document.createElement('canvas');
        out.width = out.height = 220;
        out.getContext('2d')!.drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, 220, 220);
        return out.toDataURL('image/png');
      } catch {
        return null;
      }
    },
    dispose() {
      alive = false;
      cancelAnimationFrame(raf);
      observer.disconnect();
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowCancel);
      canvas.removeEventListener('pointerdown', onCanvasDown, true);
      canvas.removeEventListener('pointerup', onCanvasUp);
      canvas.removeEventListener('pointermove', onCanvasMove);
      if (drag?.ghost) drag.ghost.remove();
      document.body.style.userSelect = '';
      controls.dispose();
      envTarget.dispose();
      pmrem.dispose();
      propStuff.forEach((x) => x.dispose());
      [rubber, charmSide, alu, canSide, ...Object.values(charmFaces)].forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
