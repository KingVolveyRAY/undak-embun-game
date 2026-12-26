import { CROPS } from "./catalog";
import { TargetPrompt } from "./engine";
import {
  AnimalEntity,
  FloatingText,
  GameState,
  GroundType,
  NpcEntity,
  Particle,
  PestEntity,
  SeasonId,
  WorldProp,
} from "./types";
import { DESA_MAP, MapData, RUMAH_MAP, TILE_SIZE, getMap } from "./worldGen";

interface AmbientFly {
  x: number;
  y: number;
  phase: number;
  speed: number;
}

const AMBIENT_FLIES: AmbientFly[] = Array.from({ length: 28 }, (_, i) => ({
  x: ((i * 197 + 73) % 1080) + 40,
  y: ((i * 131 + 59) % 760) + 40,
  phase: i * 0.9,
  speed: 0.7 + (i % 5) * 0.25,
}));

const RAIN_DROPS = Array.from({ length: 90 }, (_, i) => ({
  x: (i * 137) % 1400,
  y: (i * 89) % 900,
  speed: 370 + (i % 4) * 70,
  len: 10 + (i % 3) * 4,
}));

function hash2(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

const SEASON_PALETTES: Record<
  SeasonId,
  {
    grassBase: string;
    grassPatch: string;
    grassShadow: string;
    lushBase: string;
    lushPatch: string;
    bladeLight: string;
    bladeMid: string;
    dirtBase: string;
    dirtMid: string;
    dirtEdge: string;
    soil: string;
    soilDark: string;
    soilTilled: string;
    soilWet: string;
    leafDark: string;
    leafMid: string;
    leafLight: string;
    leafTip: string;
    petal: string;
    flowerA: string;
    flowerB: string;
  }
> = {
  rendeng: {
    grassBase: "#5E9643",
    grassPatch: "#558C3C",
    grassShadow: "#487B34",
    lushBase: "#477E39",
    lushPatch: "#3F7333",
    bladeLight: "#87C15D",
    bladeMid: "#6CA84D",
    dirtBase: "#CFA674",
    dirtMid: "#BD925F",
    dirtEdge: "#9E7546",
    soil: "#7E6440",
    soilDark: "#695131",
    soilTilled: "#5A3D23",
    soilWet: "#362516",
    leafDark: "#1F4F2D",
    leafMid: "#2F7240",
    leafLight: "#539F4E",
    leafTip: "#86C968",
    petal: "#FEFCE8",
    flowerA: "#FDE047",
    flowerB: "#F8FAFC",
  },
  gadu: {
    grassBase: "#829A41",
    grassPatch: "#778F3A",
    grassShadow: "#637A30",
    lushBase: "#638034",
    lushPatch: "#57732D",
    bladeLight: "#B6C95E",
    bladeMid: "#94AB49",
    dirtBase: "#D8B07B",
    dirtMid: "#C59A64",
    dirtEdge: "#A67C4B",
    soil: "#8F7047",
    soilDark: "#795C37",
    soilTilled: "#654527",
    soilWet: "#3C2917",
    leafDark: "#2A5826",
    leafMid: "#478234",
    leafLight: "#76B045",
    leafTip: "#A6D45E",
    petal: "#FDE68A",
    flowerA: "#FB923C",
    flowerB: "#FEF08A",
  },
  pancaroba: {
    grassBase: "#8A8245",
    grassPatch: "#7E763E",
    grassShadow: "#696233",
    lushBase: "#676938",
    lushPatch: "#5C5F31",
    bladeLight: "#B7AA5A",
    bladeMid: "#9A8F4A",
    dirtBase: "#CFA06D",
    dirtMid: "#BC8A57",
    dirtEdge: "#9A6D40",
    soil: "#84623F",
    soilDark: "#6D4F31",
    soilTilled: "#5D3E23",
    soilWet: "#382415",
    leafDark: "#454C24",
    leafMid: "#726B2F",
    leafLight: "#AA8F3E",
    leafTip: "#D7B454",
    petal: "#FDBA74",
    flowerA: "#F97316",
    flowerB: "#FDE68A",
  },
  labuh: {
    grassBase: "#4C864A",
    grassPatch: "#447C42",
    grassShadow: "#376B37",
    lushBase: "#376E3F",
    lushPatch: "#306238",
    bladeLight: "#6DB163",
    bladeMid: "#579652",
    dirtBase: "#B69267",
    dirtMid: "#A27E54",
    dirtEdge: "#83633E",
    soil: "#6B5437",
    soilDark: "#57432B",
    soilTilled: "#4A331E",
    soilWet: "#2A1C10",
    leafDark: "#184229",
    leafMid: "#25603C",
    leafLight: "#428D50",
    leafTip: "#6BB46B",
    petal: "#BAE6FD",
    flowerA: "#93C5FD",
    flowerB: "#F8FAFC",
  },
};

export interface RenderContextData {
  state: GameState;
  prompt: TargetPrompt | null;
  particles: Particle[];
  floatingTexts: FloatingText[];
  timeSec: number;
  zoom: number;
  camX: number;
  camY: number;
}

export function computeCamera(
  state: GameState,
  viewW: number,
  viewH: number,
): { camX: number; camY: number; zoom: number } {
  const minSide = Math.min(viewW, viewH);
  // Prefer crisp pixel multiples / clean scaling to keep sprites razor-sharp
  let zoom = 2;
  if (viewW >= 1280) zoom = 2;
  else if (viewW >= 900) zoom = 2;
  else if (minSide < 430) zoom = 1.5;
  else zoom = 1.75;

  if (state.scene === "rumah") {
    zoom = Math.min(
      2.25,
      Math.min(viewW / (RUMAH_MAP.width * TILE_SIZE + 36), viewH / (RUMAH_MAP.height * TILE_SIZE + 90)),
    );
    zoom = Math.max(1.25, Math.round(zoom * 4) / 4);
    const worldW = RUMAH_MAP.width * TILE_SIZE;
    const worldH = RUMAH_MAP.height * TILE_SIZE;
    return {
      camX: worldW / 2 - viewW / (2 * zoom),
      camY: worldH / 2 - viewH / (2 * zoom),
      zoom,
    };
  }

  const worldW = DESA_MAP.width * TILE_SIZE;
  const worldH = DESA_MAP.height * TILE_SIZE;
  const halfW = viewW / (2 * zoom);
  const halfH = viewH / (2 * zoom);
  const camX = Math.max(0, Math.min(worldW - halfW * 2, state.player.x - halfW));
  const camY = Math.max(0, Math.min(worldH - halfH * 2, state.player.y - halfH));
  return { camX, camY, zoom };
}

export function renderGame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  data: RenderContextData,
): void {
  const { state, prompt, particles, floatingTexts, timeSec, zoom, camX, camY } = data;
  const map = getMap(state.scene);
  const pal = SEASON_PALETTES[state.season];

  ctx.save();
  ctx.imageSmoothingEnabled = false;

  ctx.fillStyle = state.scene === "rumah" ? "#1A110C" : "#1F331E";
  ctx.fillRect(0, 0, width, height);

  ctx.scale(zoom, zoom);
  ctx.translate(-Math.round(camX), -Math.round(camY));

  const startTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const endTx = Math.min(map.width - 1, Math.ceil((camX + width / zoom) / TILE_SIZE) + 1);
  const startTy = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
  const endTy = Math.min(map.height - 1, Math.ceil((camY + height / zoom) / TILE_SIZE) + 1);

  // 1. Ground Tiles + Seamless Organic Auto-Tiling Borders
  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      drawGroundTile(ctx, map, tx, ty, pal, timeSec);
    }
  }

  // 1b. Unified Interior Batik Kawung Centerpiece Carpet inside Rumah Limasan
  if (state.scene === "rumah") {
    drawRumahBatikRug(ctx);
  }

  // 2. Sawah Plots (tilled furrowed beds, water sky reflection, animated crops)
  if (state.scene === "desa") {
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const plot = state.plots[`${tx},${ty}`];
        if (!plot) continue;
        drawPlot(ctx, tx, ty, plot, pal, timeSec);
      }
    }
  }

  // 3. Target Tile Selection Outline (crisp corner brackets!)
  if (prompt && !state.fishing.active) {
    const px = prompt.tx * TILE_SIZE;
    const py = prompt.ty * TILE_SIZE;
    ctx.save();
    ctx.strokeStyle = "rgba(254, 240, 138, 0.9)";
    ctx.lineWidth = 2;
    const c = 7;
    ctx.beginPath();
    ctx.moveTo(px + 2, py + c); ctx.lineTo(px + 2, py + 2); ctx.lineTo(px + c, py + 2);
    ctx.moveTo(px + TILE_SIZE - c, py + 2); ctx.lineTo(px + TILE_SIZE - 2, py + 2); ctx.lineTo(px + TILE_SIZE - 2, py + c);
    ctx.moveTo(px + 2, py + TILE_SIZE - c); ctx.lineTo(px + 2, py + TILE_SIZE - 2); ctx.lineTo(px + c, py + TILE_SIZE - 2);
    ctx.moveTo(px + TILE_SIZE - c, py + TILE_SIZE - 2); ctx.lineTo(px + TILE_SIZE - 2, py + TILE_SIZE - 2); ctx.lineTo(px + TILE_SIZE - 2, py + TILE_SIZE - c);
    ctx.stroke();
    ctx.restore();
  }

  // 4. Tap-to-move destination marker
  if (state.moveTarget) {
    const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8);
    ctx.strokeStyle = `rgba(253, 224, 71, ${0.45 + pulse * 0.45})`;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(state.moveTarget.x, state.moveTarget.y, 4 + pulse * 3, 0, Math.PI * 2);
    ctx.stroke();
  }

  // 5. Y-Sorted Renderables
  interface Drawable {
    sortY: number;
    draw: () => void;
  }
  const drawables: Drawable[] = [];

  for (const prop of state.props) {
    if (prop.scene !== state.scene) continue;
    const baseY = (prop.ty + prop.h) * TILE_SIZE;
    const isFlat =
      prop.kind === "house_exit" ||
      prop.kind === "weed" ||
      prop.kind === "wild_flower" ||
      prop.kind === "egg_ayam" ||
      prop.kind === "egg_bebek";
    drawables.push({
      sortY: isFlat ? baseY - 24 : baseY,
      draw: () => drawProp(ctx, prop, pal, timeSec, state),
    });
  }

  if (state.scene === "desa") {
    for (const animal of state.animals) {
      drawables.push({ sortY: animal.y + 4, draw: () => drawAnimal(ctx, animal, timeSec) });
    }
    for (const pest of state.pests) {
      drawables.push({ sortY: pest.y + 4, draw: () => drawPest(ctx, pest, timeSec) });
    }
    for (const npc of state.npcs) {
      drawables.push({ sortY: npc.y + 6, draw: () => drawNpc(ctx, npc, timeSec, state) });
    }
  }

  drawables.push({
    sortY: state.player.y + 6,
    draw: () => drawPlayer(ctx, state, timeSec),
  });

  drawables.sort((a, b) => a.sortY - b.sortY);
  for (const d of drawables) d.draw();

  // 6. Active fishing line & bobber
  if (state.fishing.active) {
    const bx = state.fishing.waterTx * TILE_SIZE + 16;
    const by = state.fishing.waterTy * TILE_SIZE + 16 + Math.sin(timeSec * 6) * 2;
    ctx.strokeStyle = "#F4E7CF";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(state.player.x + (state.player.dir === "left" ? -10 : 10), state.player.y - 10);
    ctx.quadraticCurveTo((state.player.x + bx) * 0.5, Math.min(state.player.y, by) - 20, bx, by);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.ellipse(bx, by + 2, 5 + Math.sin(timeSec * 5) * 2, 2.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#DC2626";
    ctx.fillRect(bx - 2, by - 3, 4, 3);
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(bx - 2, by, 4, 2);

    if (state.fishing.phase === "bite") {
      ctx.fillStyle = "#231811";
      ctx.fillRect(bx - 6, by - 22, 12, 13);
      ctx.fillStyle = "#FDE047";
      ctx.font = "bold 11px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("!", bx, by - 12);
    }
  }

  // 7. Particles
  for (const pt of particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // 8. Ambient Life: Dragonflies & Petals (Day), Kunang-kunang Fireflies (Night)
  if (state.scene === "desa") {
    const isNight = state.timeMinutes >= 1110;
    for (const fly of AMBIENT_FLIES) {
      const fx = fly.x + Math.sin(timeSec * fly.speed + fly.phase) * 24;
      const fy = fly.y + Math.cos(timeSec * fly.speed * 0.8 + fly.phase) * 14;
      if (isNight) {
        const glow = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 2.6 + fly.phase));
        ctx.fillStyle = `rgba(253, 224, 71, ${glow * 0.3})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(254, 249, 195, ${glow})`;
        ctx.fillRect(fx - 1, fy - 1, 2, 2);
      } else if (state.weather !== "hujan") {
        const dx = (fly.x + timeSec * 14 * fly.speed) % (DESA_MAP.width * TILE_SIZE);
        const dy = (fly.y + Math.sin(timeSec * 1.4 + fly.phase) * 12) % (DESA_MAP.height * TILE_SIZE);
        ctx.fillStyle = pal.petal;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(dx, dy, 3, 2);
        ctx.globalAlpha = 1;
      }
    }
  }

  // 9. Day-Night Lighting & Warm Lantern Pools
  drawLightingOverlay(ctx, state, camX, camY, width / zoom, height / zoom, timeSec);

  // 10. Floating feedback text
  ctx.font = "bold 9px sans-serif";
  ctx.textAlign = "center";
  for (const ft of floatingTexts) {
    const alpha = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.4));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(24, 15, 9, 0.88)";
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore();

  // 11. Screen-space Tropical Rain Overlay
  if (state.scene === "desa" && (state.weather === "hujan" || state.weather === "gerimis")) {
    const count = state.weather === "hujan" ? RAIN_DROPS.length : Math.floor(RAIN_DROPS.length * 0.45);
    ctx.save();
    ctx.strokeStyle = state.weather === "hujan" ? "rgba(191, 219, 254, 0.55)" : "rgba(219, 234, 254, 0.35)";
    ctx.lineWidth = state.weather === "hujan" ? 1.5 : 1;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const r = RAIN_DROPS[i];
      const rx = (((r.x - timeSec * 90) % width) + width) % width;
      const ry = (r.y + timeSec * r.speed) % height;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 3, ry + r.len);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function getNeighbor(map: MapData, tx: number, ty: number): GroundType | null {
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return null;
  return map.ground[ty][tx];
}

function isGrassLike(g: GroundType | null): boolean {
  return g === "grass" || g === "grass_lush";
}

function isWaterLike(g: GroundType | null): boolean {
  return g === "water_pond" || g === "irrigation" || g === "bamboo_bridge";
}

function drawGroundTile(
  ctx: CanvasRenderingContext2D,
  map: MapData,
  tx: number,
  ty: number,
  pal: (typeof SEASON_PALETTES)[SeasonId],
  timeSec: number,
): void {
  const g = map.ground[ty][tx];
  const x = tx * TILE_SIZE;
  const y = ty * TILE_SIZE;
  const S = TILE_SIZE + 0.6; // Eliminate subpixel seams completely!
  const h = hash2(tx, ty);
  const h2 = hash2(tx * 3 + 5, ty * 7 + 2);

  switch (g) {
    case "grass":
    case "grass_lush": {
      const isLush = g === "grass_lush";
      ctx.fillStyle = isLush ? pal.lushBase : pal.grassBase;
      ctx.fillRect(x, y, S, S);

      // Organic dappled lawn patches (no rigid checkerboard!)
      if (h > 0.32) {
        ctx.fillStyle = isLush ? pal.lushPatch : pal.grassPatch;
        const px = x + Math.floor(h * 14);
        const py = y + Math.floor(h2 * 14);
        ctx.fillRect(px, py, 14, 10);
        ctx.fillRect(px + 2, py - 2, 10, 14);
      }

      // Layered grass blades & clover specks
      if (h > 0.25) {
        const bx = x + Math.floor(h * 20) + 4;
        const by = y + Math.floor(h2 * 18) + 6;
        ctx.fillStyle = pal.grassShadow;
        ctx.fillRect(bx, by + 3, 6, 2);
        ctx.fillStyle = pal.bladeMid;
        ctx.fillRect(bx, by, 2, 4);
        ctx.fillRect(bx + 3, by + 1, 2, 3);
        ctx.fillStyle = pal.bladeLight;
        ctx.fillRect(bx + 1, by - 1, 2, 3);
        ctx.fillRect(bx + 4, by, 2, 2);
      }
      if (h2 < 0.14) {
        ctx.fillStyle = h < 0.5 ? pal.flowerA : pal.flowerB;
        ctx.fillRect(x + Math.floor(h * 22) + 4, y + Math.floor(h2 * 120) + 6, 3, 3);
      }
      break;
    }

    case "terrace_soil": {
      ctx.fillStyle = pal.soil;
      ctx.fillRect(x, y, S, S);
      // Organic soil mottling & subtle sunken paddy terrace frame
      if (h > 0.35) {
        ctx.fillStyle = pal.soilDark;
        ctx.fillRect(x + Math.floor(h * 14) + 2, y + Math.floor(h2 * 14) + 3, 10, 6);
      }
      // Subtle top/left ridge border where terrace meets non-soil
      const top = getNeighbor(map, tx, ty - 1);
      const left = getNeighbor(map, tx - 1, ty);
      const right = getNeighbor(map, tx + 1, ty);
      if (top !== "terrace_soil") {
        ctx.fillStyle = pal.grassShadow;
        ctx.fillRect(x, y, S, 3);
      }
      if (left !== "terrace_soil") {
        ctx.fillStyle = "#5B452A";
        ctx.fillRect(x, y, 2, S);
      }
      if (right !== "terrace_soil") {
        ctx.fillStyle = "#5B452A";
        ctx.fillRect(x + TILE_SIZE - 2, y, 2, S);
      }
      break;
    }

    case "terrace_wall": {
      // Galengan / Pematang sawah berundak (lush green top embankment + mossy river-stone retaining wall)
      ctx.fillStyle = pal.grassBase;
      ctx.fillRect(x, y, S, 10);
      ctx.fillStyle = pal.bladeLight;
      ctx.fillRect(x + 2, y + 6, TILE_SIZE - 4, 3);
      ctx.fillStyle = "#4A433B";
      ctx.fillRect(x, y + 10, S, TILE_SIZE - 9.4);
      // Hand-fitted river stones with mortar shadow
      ctx.fillStyle = "#7D7468";
      ctx.fillRect(x + 2, y + 12, 13, 8);
      ctx.fillRect(x + 17, y + 12, 13, 8);
      ctx.fillRect(x + 1, y + 22, 10, 8);
      ctx.fillRect(x + 13, y + 22, 17, 8);
      ctx.fillStyle = "#9A9184";
      ctx.fillRect(x + 3, y + 13, 10, 3);
      ctx.fillRect(x + 18, y + 13, 10, 3);
      ctx.fillRect(x + 15, y + 23, 12, 3);
      // Hanging moss tufts
      ctx.fillStyle = pal.leafMid;
      ctx.fillRect(x + 5, y + 10, 6, 4);
      ctx.fillRect(x + 21, y + 10, 5, 3);
      break;
    }

    case "dirt_path": {
      ctx.fillStyle = pal.dirtBase;
      ctx.fillRect(x, y, S, S);
      // Warm organic soil patches & scattered pebbles (no grid seams!)
      if (h > 0.28) {
        ctx.fillStyle = pal.dirtMid;
        ctx.fillRect(x + Math.floor(h * 14) + 2, y + Math.floor(h2 * 14) + 4, 12, 7);
      }
      if (h2 > 0.55) {
        ctx.fillStyle = pal.dirtEdge;
        ctx.fillRect(x + Math.floor(h2 * 22) + 4, y + Math.floor(h * 20) + 6, 3, 2);
        ctx.fillRect(x + Math.floor(h * 18) + 6, y + Math.floor(h2 * 20) + 8, 2, 2);
      }

      // Organic grass edge fringe where dirt meets grass!
      const nTop = getNeighbor(map, tx, ty - 1);
      const nBot = getNeighbor(map, tx, ty + 1);
      const nLeft = getNeighbor(map, tx - 1, ty);
      const nRight = getNeighbor(map, tx + 1, ty);
      ctx.fillStyle = pal.grassBase;
      if (isGrassLike(nTop)) {
        ctx.fillRect(x, y, S, 4);
        ctx.fillRect(x + 4, y + 4, 8, 3);
        ctx.fillRect(x + 18, y + 4, 10, 2);
      }
      if (isGrassLike(nBot)) {
        ctx.fillRect(x, y + TILE_SIZE - 4, S, 5);
        ctx.fillRect(x + 6, y + TILE_SIZE - 6, 9, 3);
        ctx.fillRect(x + 20, y + TILE_SIZE - 6, 7, 3);
      }
      if (isGrassLike(nLeft)) {
        ctx.fillRect(x, y, 4, S);
        ctx.fillRect(x + 4, y + 6, 3, 9);
        ctx.fillRect(x + 4, y + 19, 2, 8);
      }
      if (isGrassLike(nRight)) {
        ctx.fillRect(x + TILE_SIZE - 4, y, 5, S);
        ctx.fillRect(x + TILE_SIZE - 6, y + 5, 3, 8);
        ctx.fillRect(x + TILE_SIZE - 6, y + 18, 3, 9);
      }
      break;
    }

    case "stone_path": {
      ctx.fillStyle = pal.dirtMid;
      ctx.fillRect(x, y, S, S);
      // Warm hand-laid Javanese river cobblestones
      const drawStone = (sx: number, sy: number, sw: number, sh: number) => {
        ctx.fillStyle = "#5F584F";
        ctx.fillRect(sx, sy + 1, sw, sh);
        ctx.fillStyle = "#8C8377";
        ctx.fillRect(sx, sy, sw, sh - 1);
        ctx.fillStyle = "#ACA396";
        ctx.fillRect(sx + 1, sy + 1, sw - 3, 3);
      };
      drawStone(x + 2, y + 2, 13, 12);
      drawStone(x + 17, y + 3, 13, 11);
      drawStone(x + 3, y + 16, 12, 13);
      drawStone(x + 17, y + 16, 13, 13);
      break;
    }

    case "water_pond":
    case "irrigation": {
      const isPond = g === "water_pond";
      ctx.fillStyle = isPond ? "#257582" : "#2D8593";
      ctx.fillRect(x, y, S, S);

      // Bank edging where water meets land!
      const nTop = getNeighbor(map, tx, ty - 1);
      const nBot = getNeighbor(map, tx, ty + 1);
      const nLeft = getNeighbor(map, tx - 1, ty);
      const nRight = getNeighbor(map, tx + 1, ty);
      if (!isWaterLike(nTop)) {
        ctx.fillStyle = "#5B4A35";
        ctx.fillRect(x, y, S, 4);
        ctx.fillStyle = "#1D5E69";
        ctx.fillRect(x, y + 4, S, 3);
      }
      if (!isWaterLike(nBot)) {
        ctx.fillStyle = "#5B4A35";
        ctx.fillRect(x, y + TILE_SIZE - 3, S, 4);
      }
      if (!isWaterLike(nLeft)) {
        ctx.fillStyle = "#5B4A35";
        ctx.fillRect(x, y, 3, S);
      }
      if (!isWaterLike(nRight)) {
        ctx.fillStyle = "#5B4A35";
        ctx.fillRect(x + TILE_SIZE - 3, y, 4, S);
      }

      // Animated shimmering ripples
      const shift = Math.floor((timeSec * (isPond ? 7 : 22) + tx * 9 + ty * 13) % 24);
      ctx.fillStyle = "rgba(186, 230, 253, 0.45)";
      ctx.fillRect(x + 4 + (shift % 18), y + 10, 8, 2);
      ctx.fillRect(x + 3 + ((shift + 11) % 18), y + 21, 7, 2);

      // Floating Teratai (Lotus) in Empang
      if (isPond && ((tx === 5 && ty === 14) || (tx === 7 && ty === 16) || (tx === 6 && ty === 15))) {
        ctx.fillStyle = "#1E5E36";
        ctx.fillRect(x + 7, y + 13, 14, 10);
        ctx.fillStyle = "#3E9654";
        ctx.fillRect(x + 8, y + 12, 12, 9);
        ctx.fillStyle = "#257582";
        ctx.fillRect(x + 17, y + 15, 4, 2);
        if (tx === 5 || tx === 7) {
          ctx.fillStyle = "#F472B6";
          ctx.fillRect(x + 11, y + 11, 6, 5);
          ctx.fillStyle = "#FBCFE8";
          ctx.fillRect(x + 12, y + 10, 4, 4);
          ctx.fillStyle = "#FDE047";
          ctx.fillRect(x + 13, y + 12, 2, 2);
        }
      }
      // Swimming fish silhouette in pond
      if (isPond && tx === 6 && ty === 14) {
        const fx = x + 11 + Math.sin(timeSec * 1.5) * 7;
        ctx.fillStyle = "rgba(14, 42, 52, 0.55)";
        ctx.fillRect(fx, y + 16, 8, 3);
        ctx.fillRect(fx - 2, y + 15, 2, 5);
      }
      break;
    }

    case "bamboo_bridge": {
      ctx.fillStyle = "#297D8A";
      ctx.fillRect(x, y, S, S);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#B38A4E" : "#9E763E";
        ctx.fillRect(x + 1, y + i * 5 + 1, TILE_SIZE - 2, 4);
        ctx.fillStyle = "#C9A163";
        ctx.fillRect(x + 2, y + i * 5 + 1, TILE_SIZE - 4, 1);
      }
      ctx.fillStyle = "#6B4C23";
      ctx.fillRect(x, y, 3, S);
      ctx.fillRect(x + TILE_SIZE - 3, y, 3, S);
      ctx.fillStyle = "#231811";
      ctx.fillRect(x, y + 6, 3, 2);
      ctx.fillRect(x, y + 24, 3, 2);
      ctx.fillRect(x + TILE_SIZE - 3, y + 6, 3, 2);
      ctx.fillRect(x + TILE_SIZE - 3, y + 24, 3, 2);
      break;
    }

    case "wood_floor":
    case "woven_mat": {
      // Rich continuous Javanese teak planks (rug drawn cleanly on top as one unified piece!)
      ctx.fillStyle = "#8C5B34";
      ctx.fillRect(x, y, S, S);
      ctx.fillStyle = "#99663D";
      ctx.fillRect(x, y + 1, S, 6);
      ctx.fillRect(x, y + 17, S, 6);
      ctx.fillStyle = "#694122";
      ctx.fillRect(x, y + 15, S, 1);
      ctx.fillRect(x, y + 31, S, 1);
      ctx.fillRect(x + (ty % 2 === 0 ? 12 : 22), y, 1, 15);
      ctx.fillRect(x + (ty % 2 === 0 ? 25 : 8), y + 16, 1, 15);
      break;
    }

    case "house_wall": {
      const isBackWall = ty <= 1;
      ctx.fillStyle = isBackWall ? "#4A301D" : "#281910";
      ctx.fillRect(x, y, S, S);
      if (isBackWall && ty === 1 && tx > 0 && tx < RUMAH_MAP.width - 1) {
        // Woven Gedek bamboo wall panels with timber pillar framing
        ctx.fillStyle = "#D2AE7B";
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 6);
        ctx.fillStyle = "#B8905A";
        for (let wy = 4; wy < TILE_SIZE - 6; wy += 4) {
          ctx.fillRect(x + 2, y + wy, TILE_SIZE - 4, 1);
        }
        ctx.fillStyle = "#5C3A21";
        ctx.fillRect(x, y, 2, TILE_SIZE);
        ctx.fillRect(x + TILE_SIZE - 2, y, 2, TILE_SIZE);
        ctx.fillStyle = "#3A2314";
        ctx.fillRect(x, y + TILE_SIZE - 4, S, 4);
      }
      break;
    }
  }
}

function drawRumahBatikRug(ctx: CanvasRenderingContext2D): void {
  const rx = 4 * TILE_SIZE + 4;
  const ry = 4 * TILE_SIZE + 4;
  const rw = 5 * TILE_SIZE - 8;
  const rh = 3 * TILE_SIZE - 8;

  // Soft floor drop shadow
  ctx.fillStyle = "rgba(25, 14, 8, 0.25)";
  ctx.fillRect(rx + 2, ry + 3, rw, rh);
  // Outer woven pandan fringe
  ctx.fillStyle = "#D8B478";
  ctx.fillRect(rx - 3, ry + 4, 3, rh - 8);
  ctx.fillRect(rx + rw, ry + 4, 3, rh - 8);
  // Main terracotta batik carpet body
  ctx.fillStyle = "#8C3323";
  ctx.fillRect(rx, ry, rw, rh);
  // Gold ornamental border
  ctx.strokeStyle = "#E3B254";
  ctx.lineWidth = 3;
  ctx.strokeRect(rx + 5, ry + 5, rw - 10, rh - 10);
  // Inner emerald batik panel
  ctx.fillStyle = "#24543E";
  ctx.fillRect(rx + 12, ry + 12, rw - 24, rh - 24);
  // Repeating Kawung diamond motif inside
  ctx.fillStyle = "#E3B254";
  for (let kx = rx + 26; kx < rx + rw - 22; kx += 24) {
    for (let ky = ry + 26; ky < ry + rh - 18; ky += 24) {
      ctx.fillRect(kx - 4, ky - 4, 8, 8);
      ctx.fillStyle = "#8C3323";
      ctx.fillRect(kx - 2, ky - 2, 4, 4);
      ctx.fillStyle = "#E3B254";
    }
  }
}

function drawPlot(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  plot: GameState["plots"][string],
  pal: (typeof SEASON_PALETTES)[SeasonId],
  timeSec: number,
): void {
  const x = tx * TILE_SIZE;
  const y = ty * TILE_SIZE;

  if (plot.tilled) {
    ctx.fillStyle = plot.watered ? pal.soilWet : pal.soilTilled;
    ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.fillStyle = plot.watered ? "rgba(125, 211, 252, 0.24)" : "rgba(0, 0, 0, 0.2)";
    ctx.fillRect(x + 4, y + 7, TILE_SIZE - 8, 2);
    ctx.fillRect(x + 4, y + 15, TILE_SIZE - 8, 2);
    ctx.fillRect(x + 4, y + 23, TILE_SIZE - 8, 2);
  }

  if (!plot.cropId) return;
  const crop = CROPS[plot.cropId];
  const sway = Math.sin(timeSec * 3.1 + tx * 0.7 + ty * 0.5) * (plot.stage >= 2 ? 1.5 : 0.6);

  if (plot.stage === 0) {
    ctx.fillStyle = "#E7D29B";
    ctx.fillRect(x + 8, y + 10, 3, 2);
    ctx.fillRect(x + 19, y + 13, 3, 2);
    ctx.fillRect(x + 12, y + 21, 3, 2);
    ctx.fillRect(x + 21, y + 22, 2, 2);
  } else if (plot.stage === 1) {
    ctx.fillStyle = "#2E7D32";
    ctx.fillRect(x + 9 + sway * 0.4, y + 14, 3, 9);
    ctx.fillRect(x + 18 + sway * 0.4, y + 12, 3, 10);
    ctx.fillRect(x + 14 + sway * 0.4, y + 17, 3, 8);
    ctx.fillStyle = "#7CE063";
    ctx.fillRect(x + 8, y + 12, 5, 3);
    ctx.fillRect(x + 17, y + 10, 5, 3);
  } else if (plot.stage === 2) {
    ctx.fillStyle = crop.colorAccent;
    for (let i = 0; i < 4; i++) {
      const sx = x + 6 + i * 6 + sway * 0.7;
      ctx.fillRect(sx, y + 8, 3, 17);
      ctx.fillRect(sx - 2, y + 10, 6, 4);
    }
  } else {
    // Stage 3: Lush Ready-to-Harvest!
    ctx.fillStyle = "#1E4D24";
    ctx.fillRect(x + 5 + sway, y + 9, 22, 18);
    ctx.fillStyle = crop.colorAccent;
    ctx.fillRect(x + 6 + sway, y + 8, 20, 17);
    if (plot.cropId === "padi") {
      for (let i = 0; i < 4; i++) {
        const rx = x + 6 + i * 6 + sway;
        ctx.fillStyle = "#5C9135";
        ctx.fillRect(rx + 1, y + 12, 2, 14);
        ctx.fillStyle = "#EAB308";
        ctx.fillRect(rx - 1, y + 4, 5, 9);
        ctx.fillStyle = "#FEF08A";
        ctx.fillRect(rx, y + 5, 3, 4);
      }
    } else {
      ctx.fillStyle = crop.colorPrimary;
      ctx.fillRect(x + 8 + sway, y + 9, 6, 6);
      ctx.fillRect(x + 18 + sway, y + 8, 6, 6);
      ctx.fillRect(x + 13 + sway, y + 16, 6, 6);
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      ctx.fillRect(x + 9 + sway, y + 10, 2, 2);
      ctx.fillRect(x + 19 + sway, y + 9, 2, 2);
    }
    if (Math.sin(timeSec * 5 + tx + ty) > 0.35) {
      ctx.fillStyle = "#FEF08A";
      ctx.fillRect(x + 24, y + 3, 3, 3);
    }
  }
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  prop: WorldProp,
  pal: (typeof SEASON_PALETTES)[SeasonId],
  timeSec: number,
  state: GameState,
): void {
  const x = prop.tx * TILE_SIZE;
  const y = prop.ty * TILE_SIZE;
  const w = prop.w * TILE_SIZE;
  const h = prop.h * TILE_SIZE;
  const isEvening = state.timeMinutes >= 1050;

  switch (prop.kind) {
    case "house_door": {
      // Rich Handcrafted Rumah Limasan / Joglo Nusantara!
      ctx.fillStyle = "rgba(18, 12, 8, 0.34)";
      ctx.fillRect(x + 6, y + h - 8, w - 4, 12);

      // Stone foundation plinth (Umpak batu kali)
      ctx.fillStyle = "#6B6359";
      ctx.fillRect(x + 8, y + h - 14, w - 16, 10);
      ctx.fillStyle = "#8C8377";
      ctx.fillRect(x + 10, y + h - 13, w - 20, 4);

      // Teak lower wainscot + woven gedek upper panels
      ctx.fillStyle = "#663D22";
      ctx.fillRect(x + 10, y + 54, w - 20, h - 66);
      ctx.fillStyle = "#DFC191";
      ctx.fillRect(x + 16, y + 56, w - 32, 34);
      ctx.fillStyle = "#C7A470";
      for (let gy = 60; gy < 88; gy += 4) {
        ctx.fillRect(x + 16, y + gy, w - 32, 1);
      }

      // Carved Soko Teak Pillars
      ctx.fillStyle = "#3E2312";
      ctx.fillRect(x + 10, y + 52, 8, h - 62);
      ctx.fillRect(x + w - 18, y + 52, 8, h - 62);
      ctx.fillRect(x + 54, y + 52, 6, h - 62);
      ctx.fillRect(x + w - 60, y + 52, 6, h - 62);

      // Carved Javanese Gebyok Front Door
      ctx.fillStyle = "#2E190C";
      ctx.fillRect(x + w / 2 - 15, y + h - 46, 30, 38);
      ctx.fillStyle = "#734426";
      ctx.fillRect(x + w / 2 - 12, y + h - 43, 24, 34);
      ctx.fillStyle = "#542F18";
      ctx.fillRect(x + w / 2 - 1, y + h - 43, 2, 34);
      ctx.fillStyle = "#E8B44C";
      ctx.fillRect(x + w / 2 + 5, y + h - 25, 3, 3);
      ctx.fillRect(x + w / 2 - 8, y + h - 25, 3, 3);

      // Lattice Windows (warm amber glow at dusk/night)
      const winColor = isEvening ? "#FBBF24" : "#4E7487";
      for (const wx of [x + 24, x + w - 46]) {
        ctx.fillStyle = "#3B2111";
        ctx.fillRect(wx, y + 66, 22, 20);
        ctx.fillStyle = winColor;
        ctx.fillRect(wx + 3, y + 69, 16, 14);
        ctx.fillStyle = "#8ED0EC";
        if (!isEvening) ctx.fillRect(wx + 5, y + 71, 4, 4);
        ctx.fillStyle = "#3B2111";
        ctx.fillRect(wx + 10, y + 69, 2, 14);
        ctx.fillRect(wx + 3, y + 75, 16, 2);
      }

      // Stepped Limasan / Joglo Genteng Tanah Liat Roof
      ctx.fillStyle = "#3E2312";
      ctx.fillRect(x, y + 56, w, 4); // deep eave shadow
      ctx.fillStyle = "#963E23";
      ctx.fillRect(x + 1, y + 34, w - 2, 24);
      for (let ry = 36; ry < 56; ry += 5) {
        ctx.fillStyle = "#B85636";
        ctx.fillRect(x + 3, y + ry, w - 6, 3);
        ctx.fillStyle = "#7D3019";
        for (let rx = 6; rx < w - 8; rx += 8) {
          ctx.fillRect(x + rx, y + ry, 1, 4);
        }
      }
      // Upper pitched Joglo crown
      ctx.fillStyle = "#87351C";
      ctx.fillRect(x + 18, y + 14, w - 36, 22);
      ctx.fillStyle = "#AD4F30";
      ctx.fillRect(x + 24, y + 16, w - 48, 16);
      // Terracotta ridge & golden Mustaka crest
      ctx.fillStyle = "#E8B44C";
      ctx.fillRect(x + 32, y + 10, w - 64, 5);
      ctx.fillRect(x + w / 2 - 4, y + 4, 8, 8);
      break;
    }

    case "warung": {
      ctx.fillStyle = "rgba(18, 12, 8, 0.3)";
      ctx.fillRect(x + 6, y + h - 8, w - 6, 11);
      ctx.fillStyle = "#7A4E2B";
      ctx.fillRect(x + 8, y + 48, w - 16, h - 52);
      ctx.fillStyle = "#3A2314";
      ctx.fillRect(x + 14, y + 60, w - 28, 34);
      // Seed sacks & snack jars
      ctx.fillStyle = "#EAB308";
      ctx.fillRect(x + 20, y + 73, 13, 14);
      ctx.fillStyle = "#4ADE80";
      ctx.fillRect(x + 37, y + 73, 13, 14);
      ctx.fillStyle = "#EF4444";
      ctx.fillRect(x + 54, y + 73, 13, 14);
      ctx.fillStyle = "#FDE68A";
      ctx.fillRect(x + 73, y + 70, 17, 17);
      // Teak display counter
      ctx.fillStyle = "#A67340";
      ctx.fillRect(x + 10, y + 87, w - 20, 13);
      ctx.fillStyle = "#C7965D";
      ctx.fillRect(x + 10, y + 87, w - 20, 3);
      // Terracotta roof
      ctx.fillStyle = "#963E23";
      ctx.fillRect(x + 2, y + 20, w - 4, 30);
      ctx.fillStyle = "#B85636";
      ctx.fillRect(x + 6, y + 24, w - 12, 7);
      ctx.fillRect(x + 6, y + 36, w - 12, 7);
      // Striped Merah-Krem kain awning
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#B93829" : "#F4E7CF";
        ctx.fillRect(x + 8 + i * 14, y + 48, 14, 13);
      }
      ctx.fillStyle = "#231811";
      ctx.fillRect(x + 34, y + 9, 60, 14);
      ctx.fillStyle = "#F4E7CF";
      ctx.font = "bold 8px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("WARUNG", x + 64, y + 19);
      break;
    }

    case "forge": {
      ctx.fillStyle = "rgba(18, 12, 8, 0.32)";
      ctx.fillRect(x + 6, y + h - 8, w - 6, 11);
      ctx.fillStyle = "#524840";
      ctx.fillRect(x + 10, y + 46, w - 20, h - 50);
      ctx.fillStyle = "#302823";
      ctx.fillRect(x + 16, y + 54, w - 32, 46);
      const flicker = Math.sin(timeSec * 12) * 2;
      ctx.fillStyle = "#EA580C";
      ctx.fillRect(x + 22, y + 66, 26, 22);
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(x + 26, y + 70 + flicker * 0.4, 18, 14);
      ctx.fillStyle = "#334155";
      ctx.fillRect(x + 70, y + 80, 22, 12);
      ctx.fillStyle = "#94A3B8";
      ctx.fillRect(x + 67, y + 76, 28, 5);
      ctx.fillStyle = "#3A2C23";
      ctx.fillRect(x + 4, y + 18, w - 8, 32);
      ctx.fillStyle = "#544034";
      ctx.fillRect(x + 8, y + 22, w - 16, 8);
      ctx.fillStyle = "#231811";
      ctx.fillRect(x + 32, y + 9, 64, 14);
      ctx.fillStyle = "#FDBA74";
      ctx.font = "bold 8px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("BENGKEL", x + 64, y + 19);
      break;
    }

    case "leuit": {
      ctx.fillStyle = "rgba(18, 12, 8, 0.28)";
      ctx.fillRect(x + 6, y + h - 8, w - 10, 10);
      ctx.fillStyle = "#4A2E1B";
      ctx.fillRect(x + 12, y + h - 18, 6, 16);
      ctx.fillRect(x + w - 18, y + h - 18, 6, 16);
      ctx.fillStyle = "#C79E63";
      ctx.fillRect(x + 10, y + 26, w - 20, 24);
      ctx.fillStyle = "#8C6239";
      ctx.fillRect(x + 24, y + 32, 16, 14);
      ctx.fillStyle = "#2E2520";
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + 2);
      ctx.lineTo(x + w - 2, y + 32);
      ctx.lineTo(x + 2, y + 32);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#4A3C34";
      ctx.fillRect(x + 16, y + 20, w - 32, 3);
      break;
    }

    case "shipping_basket": {
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.fillRect(x + 3, y + 22, 26, 8);
      ctx.fillStyle = "#5E3A19";
      ctx.fillRect(x + 3, y + 9, 26, 20);
      ctx.fillStyle = "#A86E36";
      ctx.fillRect(x + 5, y + 11, 22, 16);
      ctx.fillStyle = "#D49B54";
      ctx.fillRect(x + 6, y + 13, 20, 3);
      ctx.fillRect(x + 6, y + 20, 20, 3);
      ctx.fillStyle = "#EAB308";
      ctx.fillRect(x + 7, y + 5, 18, 7);
      ctx.fillStyle = "#FEF08A";
      ctx.fillRect(x + 10, y + 6, 12, 3);
      break;
    }

    case "well": {
      ctx.fillStyle = "rgba(0,0,0,0.26)";
      ctx.fillRect(x + 8, y + h - 10, w - 14, 10);
      ctx.fillStyle = "#524C44";
      ctx.fillRect(x + 9, y + 29, w - 18, 28);
      ctx.fillStyle = "#7D766B";
      ctx.fillRect(x + 11, y + 31, w - 22, 24);
      ctx.fillStyle = "#9C9488";
      ctx.fillRect(x + 13, y + 33, 14, 7);
      ctx.fillRect(x + 33, y + 33, 14, 7);
      ctx.fillRect(x + 22, y + 43, 16, 7);
      ctx.fillStyle = "#2A7B88";
      ctx.fillRect(x + 15, y + 25, w - 30, 8);
      ctx.fillStyle = "#8C6239";
      ctx.fillRect(x + 12, y + 10, 5, 24);
      ctx.fillRect(x + w - 17, y + 10, 5, 24);
      ctx.fillStyle = "#963E23";
      ctx.fillRect(x + 5, y + 4, w - 10, 12);
      ctx.fillStyle = "#B85636";
      ctx.fillRect(x + 7, y + 6, w - 14, 4);
      ctx.fillStyle = "#E2C38F";
      ctx.fillRect(x + w / 2 - 1, y + 15, 2, 13);
      break;
    }

    case "notice_board": {
      ctx.fillStyle = "rgba(0,0,0,0.24)";
      ctx.fillRect(x + 10, y + h - 8, w - 20, 8);
      ctx.fillStyle = "#4A2E19";
      ctx.fillRect(x + 14, y + 32, 6, 26);
      ctx.fillRect(x + w - 20, y + 32, 6, 26);
      ctx.fillStyle = "#3E2312";
      ctx.fillRect(x + 7, y + 13, w - 14, 28);
      ctx.fillStyle = "#8C5A34";
      ctx.fillRect(x + 9, y + 15, w - 18, 24);
      ctx.fillStyle = "#F4E7CF";
      ctx.fillRect(x + 13, y + 18, 12, 15);
      ctx.fillRect(x + 29, y + 19, 11, 14);
      ctx.fillRect(x + 43, y + 18, 10, 13);
      ctx.fillStyle = "#DC2626";
      ctx.fillRect(x + 18, y + 17, 2, 2);
      ctx.fillRect(x + 34, y + 18, 2, 2);
      ctx.fillStyle = "#963E23";
      ctx.fillRect(x + 4, y + 7, w - 8, 8);
      break;
    }

    case "pos_ronda": {
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fillRect(x + 6, y + h - 8, w - 8, 10);
      ctx.fillStyle = "#6F4E25";
      ctx.fillRect(x + 10, y + 80, 8, 12);
      ctx.fillRect(x + w - 18, y + 80, 8, 12);
      ctx.fillStyle = "#8C6332";
      ctx.fillRect(x + 7, y + 59, w - 14, 24);
      ctx.fillStyle = "#B38A4E";
      ctx.fillRect(x + 9, y + 61, w - 18, 18);
      // Bamboo posts
      ctx.fillStyle = "#6B4A23";
      ctx.fillRect(x + 10, y + 32, 6, 32);
      ctx.fillRect(x + w - 16, y + 32, 6, 32);
      // Hanging Kentongan Bambu
      ctx.fillStyle = "#4A2E19";
      ctx.fillRect(x + 21, y + 37, 12, 22);
      ctx.fillStyle = "#D4A359";
      ctx.fillRect(x + 22, y + 38, 10, 20);
      ctx.fillStyle = "#231811";
      ctx.fillRect(x + 26, y + 41, 2, 14);
      // Roof
      ctx.fillStyle = "#963E23";
      ctx.fillRect(x + 2, y + 14, w - 4, 22);
      ctx.fillStyle = "#B85636";
      ctx.fillRect(x + 8, y + 16, w - 16, 6);
      ctx.fillRect(x + 8, y + 26, w - 16, 6);
      ctx.fillStyle = "#231811";
      ctx.fillRect(x + 20, y + 6, 56, 12);
      ctx.fillStyle = "#FDE68A";
      ctx.font = "bold 7px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("POS RONDA", x + 48, y + 15);
      break;
    }

    case "saung": {
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(x + 6, y + h - 8, w - 8, 10);
      ctx.fillStyle = "#8C6332";
      ctx.fillRect(x + 10, y + 58, w - 20, 26);
      ctx.fillStyle = "#D1A360";
      ctx.fillRect(x + 14, y + 62, w - 28, 16);
      ctx.fillStyle = "#7B5728";
      ctx.fillRect(x + 12, y + 32, 6, 30);
      ctx.fillRect(x + w - 18, y + 32, 6, 30);
      ctx.fillStyle = "#352922";
      ctx.beginPath();
      ctx.moveTo(x + w / 2, y + 4);
      ctx.lineTo(x + w - 2, y + 38);
      ctx.lineTo(x + 2, y + 38);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#524136";
      ctx.fillRect(x + 18, y + 26, w - 36, 4);
      break;
    }

    case "lantern": {
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 27, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5E421F";
      ctx.fillRect(x + 14, y + 8, 4, 20);
      ctx.fillStyle = "#2C1D13";
      ctx.fillRect(x + 9, y + 2, 14, 4);
      const isLit = prop.lit !== false;
      ctx.fillStyle = isLit ? "#FACC15" : "#64748B";
      ctx.fillRect(x + 11, y + 6, 10, 8);
      if (isLit) {
        ctx.fillStyle = "#FEF9C3";
        ctx.fillRect(x + 13, y + 8, 6, 4);
      }
      break;
    }

    case "tree_kelapa": {
      const sway = Math.sin(timeSec * 2 + prop.tx) * 2;
      ctx.fillStyle = "rgba(0,0,0,0.24)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 27, 13, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#6B4B30";
      ctx.fillRect(x + 13, y - 16, 6, 42);
      ctx.fillStyle = "#8C6746";
      ctx.fillRect(x + 14, y - 16, 2, 42);
      ctx.fillStyle = "#4A321F";
      for (let ty2 = -12; ty2 < 24; ty2 += 6) {
        ctx.fillRect(x + 13, y + ty2, 6, 2);
      }
      ctx.fillStyle = pal.leafDark;
      ctx.fillRect(x - 8 + sway, y - 22, 24, 7);
      ctx.fillRect(x + 16 + sway, y - 22, 24, 7);
      ctx.fillRect(x + 1 + sway, y - 31, 30, 9);
      ctx.fillStyle = pal.leafLight;
      ctx.fillRect(x - 4 + sway, y - 24, 18, 4);
      ctx.fillRect(x + 18 + sway, y - 24, 18, 4);
      ctx.fillRect(x + 7 + sway, y - 33, 18, 5);
      if (prop.hasFruit) {
        ctx.fillStyle = "#3F6212";
        ctx.fillRect(x + 10 + sway * 0.4, y - 15, 6, 6);
        ctx.fillRect(x + 17 + sway * 0.4, y - 14, 6, 6);
        ctx.fillStyle = "#84CC16";
        ctx.fillRect(x + 11 + sway * 0.4, y - 14, 3, 3);
        ctx.fillRect(x + 18 + sway * 0.4, y - 13, 3, 3);
      }
      break;
    }

    case "tree_pisang": {
      const sway = Math.sin(timeSec * 2.4 + prop.tx) * 1.6;
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 26, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#3F6E35";
      ctx.fillRect(x + 13, y + 2, 6, 24);
      ctx.fillStyle = "#2E7A38";
      ctx.fillRect(x - 3 + sway, y - 8, 19, 10);
      ctx.fillRect(x + 16 + sway, y - 8, 19, 10);
      ctx.fillStyle = "#59B34D";
      ctx.fillRect(x + 4 + sway, y - 17, 24, 11);
      ctx.fillStyle = "#84D96C";
      ctx.fillRect(x + 8 + sway, y - 15, 16, 4);
      if (prop.hasFruit) {
        ctx.fillStyle = "#CA8A04";
        ctx.fillRect(x + 18, y + 1, 8, 11);
        ctx.fillStyle = "#FEF08A";
        ctx.fillRect(x + 19, y + 2, 5, 7);
      }
      break;
    }

    case "tree_mangga": {
      const sway = Math.sin(timeSec * 1.8 + prop.tx) * 1.2;
      ctx.fillStyle = "rgba(0,0,0,0.26)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 27, 15, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5C3A20";
      ctx.fillRect(x + 12, y + 4, 8, 22);
      ctx.fillStyle = pal.leafDark;
      ctx.beginPath();
      ctx.arc(x + 16 + sway, y - 6, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.leafMid;
      ctx.beginPath();
      ctx.arc(x + 14 + sway, y - 10, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.leafLight;
      ctx.beginPath();
      ctx.arc(x + 12 + sway, y - 14, 10, 0, Math.PI * 2);
      ctx.fill();
      if (prop.hasFruit) {
        ctx.fillStyle = "#EA580C";
        ctx.fillRect(x + 7 + sway, y - 4, 5, 6);
        ctx.fillRect(x + 20 + sway, y - 8, 5, 6);
        ctx.fillRect(x + 14 + sway, y + 1, 5, 5);
        ctx.fillStyle = "#FDE047";
        ctx.fillRect(x + 8 + sway, y - 3, 2, 3);
        ctx.fillRect(x + 21 + sway, y - 7, 2, 3);
      }
      break;
    }

    case "tree_bambu": {
      const sway = Math.sin(timeSec * 2.8 + prop.ty) * 1.5;
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(x + 4, y + 24, 24, 6);
      for (const offset of [6, 14, 22]) {
        ctx.fillStyle = "#4D7C32";
        ctx.fillRect(x + offset, y - 18, 4, 44);
        ctx.fillStyle = "#94C25B";
        ctx.fillRect(x + offset + 1, y - 18, 1, 44);
        ctx.fillStyle = "#2E4F1E";
        for (let jy = -12; jy < 22; jy += 8) {
          ctx.fillRect(x + offset, y + jy, 4, 1);
        }
      }
      ctx.fillStyle = pal.leafLight;
      ctx.fillRect(x + 2 + sway, y - 22, 28, 9);
      ctx.fillStyle = pal.leafTip;
      ctx.fillRect(x + 6 + sway, y - 28, 20, 7);
      break;
    }

    case "tree_beringin": {
      ctx.fillStyle = "rgba(0,0,0,0.32)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 6, 30, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5C3D24";
      ctx.fillRect(x + 20, y + 14, 24, 42);
      ctx.fillStyle = "#4A311D";
      ctx.fillRect(x + 12, y + 18, 4, 34);
      ctx.fillRect(x + 48, y + 18, 4, 34);
      ctx.fillStyle = pal.leafDark;
      ctx.beginPath();
      ctx.arc(x + 32, y + 8, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.leafMid;
      ctx.beginPath();
      ctx.arc(x + 28, y + 2, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.leafLight;
      ctx.beginPath();
      ctx.arc(x + 24, y - 4, 15, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case "rock": {
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(x + 5, y + 22, 22, 6);
      ctx.fillStyle = "#4B4843";
      ctx.fillRect(x + 5, y + 9, 22, 16);
      ctx.fillStyle = "#7D7870";
      ctx.fillRect(x + 7, y + 10, 18, 13);
      ctx.fillStyle = "#A39D94";
      ctx.fillRect(x + 9, y + 11, 12, 5);
      ctx.fillStyle = "#4A7D41";
      ctx.fillRect(x + 9, y + 10, 6, 3);
      break;
    }

    case "stump": {
      ctx.fillStyle = "rgba(0,0,0,0.24)";
      ctx.fillRect(x + 5, y + 22, 22, 6);
      ctx.fillStyle = "#4A2E1A";
      ctx.fillRect(x + 6, y + 11, 20, 15);
      ctx.fillStyle = "#784B2A";
      ctx.fillRect(x + 8, y + 12, 16, 12);
      ctx.fillStyle = "#D4AA74";
      ctx.fillRect(x + 9, y + 10, 14, 6);
      ctx.fillStyle = "#A17647";
      ctx.fillRect(x + 12, y + 12, 8, 2);
      break;
    }

    case "weed": {
      ctx.fillStyle = "#2E692A";
      ctx.fillRect(x + 8, y + 14, 3, 12);
      ctx.fillRect(x + 14, y + 9, 3, 17);
      ctx.fillRect(x + 20, y + 13, 3, 13);
      ctx.fillStyle = "#65B049";
      ctx.fillRect(x + 11, y + 12, 3, 13);
      ctx.fillRect(x + 17, y + 11, 3, 14);
      break;
    }

    case "wild_flower": {
      ctx.fillStyle = "#2E6E2E";
      ctx.fillRect(x + 11, y + 16, 10, 8);
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(x + 9, y + 11, 6, 6);
      ctx.fillRect(x + 17, y + 13, 6, 6);
      ctx.fillStyle = "#FDE047";
      ctx.fillRect(x + 11, y + 13, 2, 2);
      ctx.fillRect(x + 19, y + 15, 2, 2);
      break;
    }

    case "egg_ayam":
    case "egg_bebek": {
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(x + 11, y + 21, 10, 4);
      ctx.fillStyle = prop.kind === "egg_ayam" ? "#F7E5C8" : "#BAE6FD";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 18, 5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(x + 14, y + 15, 2, 3);
      break;
    }

    // === RUMAH LIMASAN INTERIOR PROPS ===
    case "bed": {
      ctx.fillStyle = "rgba(0,0,0,0.28)";
      ctx.fillRect(x + 6, y + h - 4, w - 8, 6);
      ctx.fillStyle = "#3E2312";
      ctx.fillRect(x + 4, y + 4, w - 8, h - 6);
      ctx.fillStyle = "#F4E7CF";
      ctx.fillRect(x + 10, y + 12, w - 20, 22);
      ctx.fillStyle = "#9A3412";
      ctx.fillRect(x + 8, y + 34, w - 16, h - 44);
      ctx.fillStyle = "#E8B44C";
      ctx.fillRect(x + 12, y + 42, w - 24, 6);
      ctx.fillRect(x + 12, y + 58, w - 24, 6);
      ctx.fillStyle = "#2E1A0E";
      ctx.fillRect(x + 4, y + 2, 5, 16);
      ctx.fillRect(x + w - 9, y + 2, 5, 16);
      break;
    }

    case "storage_chest": {
      ctx.fillStyle = "#2E190C";
      ctx.fillRect(x + 3, y + 10, w - 6, h - 14);
      ctx.fillStyle = "#7D4C29";
      ctx.fillRect(x + 6, y + 13, w - 12, h - 20);
      ctx.fillStyle = "#E8B44C";
      ctx.fillRect(x + 4, y + 26, w - 8, 4);
      ctx.fillRect(x + w / 2 - 3, y + 24, 6, 8);
      break;
    }

    case "tungku": {
      ctx.fillStyle = "#59514A";
      ctx.fillRect(x + 4, y + 10, w - 8, h - 14);
      ctx.fillStyle = "#3E3833";
      ctx.fillRect(x + 8, y + 14, w - 16, h - 22);
      const fl = Math.sin(timeSec * 14) * 1.5;
      ctx.fillStyle = "#EA580C";
      ctx.fillRect(x + 16, y + 34, 20, 14);
      ctx.fillStyle = "#FDE047";
      ctx.fillRect(x + 20, y + 36 + fl * 0.4, 12, 9);
      ctx.fillStyle = "#B45309";
      ctx.fillRect(x + 14, y + 16, 24, 14);
      ctx.fillStyle = "#F59E0B";
      ctx.fillRect(x + 16, y + 14, 20, 4);
      ctx.fillStyle = "#8C5A32";
      ctx.fillRect(x + 48, y + 14, 38, 34);
      ctx.fillStyle = "#4ADE80";
      ctx.fillRect(x + 56, y + 22, 12, 8);
      ctx.fillStyle = "#EF4444";
      ctx.fillRect(x + 72, y + 24, 6, 6);
      break;
    }

    case "tea_table": {
      ctx.fillStyle = "rgba(0,0,0,0.24)";
      ctx.fillRect(x + 6, y + 14, w - 10, h - 14);
      ctx.fillStyle = "#5C341A";
      ctx.fillRect(x + 6, y + 10, w - 12, h - 20);
      ctx.fillStyle = "#8C5630";
      ctx.fillRect(x + 9, y + 13, w - 18, h - 26);
      ctx.fillStyle = "#B45309";
      ctx.fillRect(x + 16, y + 22, 12, 10);
      ctx.fillStyle = "#F4E7CF";
      ctx.fillRect(x + 36, y + 22, 14, 10);
      ctx.fillStyle = "#F59E0B";
      ctx.fillRect(x + 39, y + 24, 8, 5);
      break;
    }

    case "window": {
      const isNight = state.timeMinutes >= 1140;
      const isDusk = state.timeMinutes >= 1000 && !isNight;
      ctx.fillStyle = "#3E2312";
      ctx.fillRect(x + 8, y + 3, w - 16, TILE_SIZE - 8);
      ctx.fillStyle = isNight ? "#1E293B" : isDusk ? "#EA580C" : "#60A5FA";
      ctx.fillRect(x + 11, y + 6, w - 22, TILE_SIZE - 14);
      if (isNight) {
        ctx.fillStyle = "#FEF08A";
        ctx.fillRect(x + 16, y + 10, 2, 2);
        ctx.fillRect(x + 34, y + 14, 2, 2);
        ctx.fillRect(x + 42, y + 9, 3, 3);
      } else {
        ctx.fillStyle = "#FDE68A";
        ctx.fillRect(x + 38, y + 9, 6, 6);
      }
      ctx.fillStyle = "#3E2312";
      ctx.fillRect(x + w / 2 - 1, y + 6, 2, TILE_SIZE - 14);
      break;
    }

    case "house_exit": {
      ctx.fillStyle = "#C99A58";
      ctx.fillRect(x + 4, y + 6, TILE_SIZE - 8, 16);
      ctx.fillStyle = "#8C5A32";
      ctx.fillRect(x + 7, y + 9, TILE_SIZE - 14, 10);
      break;
    }
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState, timeSec: number): void {
  const { x, y, dir, moving, animTime, actionTimer, actionTool } = state.player;
  const bob = moving ? Math.abs(Math.sin(animTime)) * 2.5 : Math.sin(timeSec * 2.5) * 0.5;
  const stride = moving ? Math.sin(animTime) * 3 : 0;

  ctx.fillStyle = "rgba(18, 12, 8, 0.36)";
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp pixel dark silhouette border for readability!
  ctx.fillStyle = "#1E140E";
  ctx.fillRect(x - 6, y - 2 + stride * 0.5, 5, 9);
  ctx.fillRect(x + 1, y - 2 - stride * 0.5, 5, 9);
  ctx.fillStyle = "#38322E";
  ctx.fillRect(x - 5, y - 2 + stride * 0.5, 3, 7);
  ctx.fillRect(x + 2, y - 2 - stride * 0.5, 3, 7);

  // Tunic (Baju Lurik Pandan + Sabuk Emas)
  ctx.fillStyle = "#1B3B2B";
  ctx.fillRect(x - 8, y - 14 - bob, 16, 13);
  ctx.fillStyle = "#29694B";
  ctx.fillRect(x - 7, y - 13 - bob, 14, 11);
  ctx.fillStyle = "#E8B44C";
  ctx.fillRect(x - 7, y - 5 - bob, 14, 2);

  // Head
  ctx.fillStyle = "#5C3A21";
  ctx.fillRect(x - 6, y - 23 - bob, 12, 10);
  ctx.fillStyle = "#E0AD84";
  ctx.fillRect(x - 5, y - 22 - bob, 10, 8);
  if (dir !== "up") {
    ctx.fillStyle = "#231811";
    const eyeOff = dir === "left" ? -2 : dir === "right" ? 2 : 0;
    ctx.fillRect(x - 3 + eyeOff, y - 18 - bob, 2, 2);
    ctx.fillRect(x + 1 + eyeOff, y - 18 - bob, 2, 2);
  }

  // Handwoven Indonesian Caping Bambu
  ctx.fillStyle = "#7D5220";
  ctx.beginPath();
  ctx.moveTo(x, y - 32 - bob);
  ctx.lineTo(x + 12, y - 20 - bob);
  ctx.lineTo(x - 12, y - 20 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#CFA054";
  ctx.beginPath();
  ctx.moveTo(x, y - 31 - bob);
  ctx.lineTo(x + 10, y - 21 - bob);
  ctx.lineTo(x - 10, y - 21 - bob);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#F0CE86";
  ctx.fillRect(x - 6, y - 24 - bob, 12, 2);

  if (actionTimer > 0 && actionTool) {
    const swing = Math.sin((1 - actionTimer / 0.25) * Math.PI);
    const ox = dir === "left" ? -14 : dir === "right" ? 10 : 6;
    const oy = dir === "up" ? -22 : -10;
    ctx.fillStyle = "#6B421E";
    ctx.fillRect(x + ox, y + oy - swing * 6, 3, 12);
    ctx.fillStyle = actionTool === "gembor" ? "#38BDF8" : "#E2E8F0";
    ctx.fillRect(x + ox - 2, y + oy - swing * 6 - 2, 7, 5);
  }
}

function drawNpc(ctx: CanvasRenderingContext2D, npc: NpcEntity, timeSec: number, state: GameState): void {
  const bob = Math.sin(timeSec * 2.2 + npc.homeX) * 0.7;
  ctx.fillStyle = "rgba(18, 12, 8, 0.32)";
  ctx.beginPath();
  ctx.ellipse(npc.x, npc.y + 6, 8, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#2E241E";
  ctx.fillRect(npc.x - 4, npc.y - 1, 3, 7);
  ctx.fillRect(npc.x + 1, npc.y - 1, 3, 7);

  ctx.fillStyle = "#231811";
  ctx.fillRect(npc.x - 7, npc.y - 13 - bob, 14, 13);
  ctx.fillStyle = npc.shirtColor;
  ctx.fillRect(npc.x - 6, npc.y - 12 - bob, 12, 11);
  ctx.fillStyle = npc.accentColor;
  ctx.fillRect(npc.x - 6, npc.y - 4 - bob, 12, 2);

  ctx.fillStyle = "#5C3A21";
  ctx.fillRect(npc.x - 6, npc.y - 22 - bob, 12, 10);
  ctx.fillStyle = "#DCA67E";
  ctx.fillRect(npc.x - 5, npc.y - 21 - bob, 10, 8);
  ctx.fillStyle = "#231811";
  ctx.fillRect(npc.x - 3, npc.y - 17 - bob, 2, 2);
  ctx.fillRect(npc.x + 1, npc.y - 17 - bob, 2, 2);

  if (npc.hatKind === "peci") {
    ctx.fillStyle = "#1E1B18";
    ctx.fillRect(npc.x - 6, npc.y - 26 - bob, 12, 5);
  } else if (npc.hatKind === "kerudung") {
    ctx.fillStyle = "#F4E7CF";
    ctx.fillRect(npc.x - 6, npc.y - 24 - bob, 12, 4);
    ctx.fillRect(npc.x - 6, npc.y - 21 - bob, 2, 10);
    ctx.fillRect(npc.x + 4, npc.y - 21 - bob, 2, 10);
  } else if (npc.hatKind === "iket") {
    ctx.fillStyle = "#7C2D12";
    ctx.fillRect(npc.x - 6, npc.y - 25 - bob, 12, 4);
    ctx.fillStyle = "#F59E0B";
    ctx.fillRect(npc.x - 5, npc.y - 23 - bob, 10, 1);
  } else {
    ctx.fillStyle = "#C6954C";
    ctx.beginPath();
    ctx.moveTo(npc.x, npc.y - 30 - bob);
    ctx.lineTo(npc.x + 9, npc.y - 20 - bob);
    ctx.lineTo(npc.x - 9, npc.y - 20 - bob);
    ctx.closePath();
    ctx.fill();
  }

  if (Math.hypot(npc.x - state.player.x, npc.y - state.player.y) < 92) {
    ctx.font = "bold 7px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(35, 24, 17, 0.86)";
    ctx.fillRect(npc.x - 30, npc.y - 40, 60, 11);
    ctx.fillStyle = "#F4E7CF";
    ctx.fillText(npc.name.split(" ").slice(0, 2).join(" "), npc.x, npc.y - 32);
  }
}

function drawAnimal(ctx: CanvasRenderingContext2D, animal: AnimalEntity, timeSec: number): void {
  const hop = Math.abs(Math.sin(animal.animFrame + timeSec * 2)) * 1.6;
  ctx.fillStyle = "rgba(0,0,0,0.24)";
  ctx.beginPath();
  ctx.ellipse(animal.x, animal.y + 4, 6, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (animal.kind === "ayam") {
    ctx.fillStyle = "#5C4533";
    ctx.fillRect(animal.x - 6, animal.y - 6 - hop, 12, 10);
    ctx.fillStyle = "#F7EBD7";
    ctx.fillRect(animal.x - 5, animal.y - 5 - hop, 10, 8);
    ctx.fillStyle = "#D4A373";
    ctx.fillRect(animal.x - 4, animal.y - 2 - hop, 6, 3);
    ctx.fillStyle = "#DC2626";
    ctx.fillRect(animal.x + (animal.dir === "left" ? -5 : 2), animal.y - 8 - hop, 3, 3);
    ctx.fillStyle = "#F59E0B";
    ctx.fillRect(animal.x + (animal.dir === "left" ? -7 : 5), animal.y - 4 - hop, 2, 2);
  } else {
    ctx.fillStyle = "#4A321F";
    ctx.fillRect(animal.x - 7, animal.y - 6 - hop, 14, 10);
    ctx.fillStyle = "#91653A";
    ctx.fillRect(animal.x - 6, animal.y - 5 - hop, 12, 8);
    ctx.fillStyle = "#2E6F50";
    ctx.fillRect(animal.x + (animal.dir === "left" ? -6 : 2), animal.y - 9 - hop, 5, 5);
    ctx.fillStyle = "#F97316";
    ctx.fillRect(animal.x + (animal.dir === "left" ? -9 : 6), animal.y - 6 - hop, 3, 2);
  }
}

function drawPest(ctx: CanvasRenderingContext2D, pest: PestEntity, timeSec: number): void {
  const bounce = Math.abs(Math.sin(timeSec * 4.5 + pest.x)) * 2.2;
  ctx.fillStyle = "rgba(0,0,0,0.24)";
  ctx.beginPath();
  ctx.ellipse(pest.x, pest.y + 4, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  if (pest.hitFlash > 0) {
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(pest.x, pest.y - 4 - bounce, 7, 0, Math.PI * 2);
    ctx.fill();
  } else if (pest.kind === "keong_mas") {
    ctx.fillStyle = "#78350F";
    ctx.beginPath();
    ctx.arc(pest.x, pest.y - 4 - bounce, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#D97706";
    ctx.beginPath();
    ctx.arc(pest.x, pest.y - 4 - bounce, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#FDE047";
    ctx.fillRect(pest.x - 3, pest.y - 6 - bounce, 5, 4);
    ctx.fillStyle = "#231811";
    ctx.fillRect(pest.x + 3, pest.y - 5 - bounce, 2, 2);
  } else {
    ctx.fillStyle = "#14532D";
    ctx.beginPath();
    ctx.arc(pest.x, pest.y - 4 - bounce, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3F9B42";
    ctx.beginPath();
    ctx.arc(pest.x, pest.y - 4 - bounce, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#BBF7D0";
    ctx.fillRect(pest.x - 4, pest.y - 7 - bounce, 8, 3);
    ctx.fillStyle = "#14532D";
    ctx.fillRect(pest.x - 2, pest.y - 4 - bounce, 2, 2);
    ctx.fillRect(pest.x + 2, pest.y - 4 - bounce, 2, 2);
  }

  if (pest.hp < pest.maxHp) {
    ctx.fillStyle = "#1C1917";
    ctx.fillRect(pest.x - 8, pest.y - 16, 16, 3);
    ctx.fillStyle = "#EF4444";
    ctx.fillRect(pest.x - 8, pest.y - 16, (pest.hp / pest.maxHp) * 16, 3);
  }
}

function drawLightingOverlay(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  camX: number,
  camY: number,
  viewW: number,
  viewH: number,
  timeSec: number,
): void {
  const m = state.timeMinutes;
  let tint = "rgba(0,0,0,0)";
  let darkness = 0;

  if (state.scene === "rumah") {
    tint = m >= 1140 ? "rgba(18, 22, 42, 0.24)" : "rgba(255, 220, 160, 0.04)";
    darkness = m >= 1140 ? 0.24 : 0;
  } else {
    if (m < 440) {
      const t = 1 - (m - 360) / 80;
      tint = `rgba(255, 210, 150, ${(t * 0.14).toFixed(3)})`;
    } else if (m >= 980 && m < 1140) {
      const t = (m - 980) / 160;
      tint = `rgba(186, 85, 36, ${(t * 0.34).toFixed(3)})`;
      darkness = t * 0.25;
    } else if (m >= 1140) {
      const t = Math.min(1, (m - 1140) / 90);
      darkness = 0.25 + t * 0.32;
      tint = `rgba(14, 22, 48, ${darkness.toFixed(3)})`;
    } else if (state.weather === "hujan") {
      tint = "rgba(24, 48, 66, 0.18)";
    }
  }

  if (tint !== "rgba(0,0,0,0)") {
    ctx.fillStyle = tint;
    ctx.fillRect(camX - 10, camY - 10, viewW + 20, viewH + 20);
  }

  if (darkness > 0.08 || state.scene === "rumah") {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const pulse = 1 + Math.sin(timeSec * 5) * 0.04;

    const addLight = (lx: number, ly: number, radius: number, strength: number) => {
      const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, radius * pulse);
      grad.addColorStop(0, `rgba(255, 200, 95, ${strength})`);
      grad.addColorStop(0.55, `rgba(245, 145, 50, ${strength * 0.38})`);
      grad.addColorStop(1, "rgba(245, 145, 50, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, radius * pulse, 0, Math.PI * 2);
      ctx.fill();
    };

    for (const prop of state.props) {
      if (prop.scene !== state.scene) continue;
      if (prop.kind === "lantern" && prop.lit !== false && darkness > 0.08) {
        addLight(prop.tx * TILE_SIZE + 16, prop.ty * TILE_SIZE + 10, 74, 0.42);
      } else if (prop.kind === "forge" && darkness > 0.08) {
        addLight((prop.tx + 1) * TILE_SIZE + 16, (prop.ty + 2.4) * TILE_SIZE, 64, 0.35);
      } else if (prop.kind === "house_door" && darkness > 0.08) {
        addLight((prop.tx + 2.5) * TILE_SIZE, (prop.ty + 2.5) * TILE_SIZE, 86, 0.28);
      } else if (prop.kind === "tungku") {
        addLight((prop.tx + 0.8) * TILE_SIZE, (prop.ty + 1.2) * TILE_SIZE, 78, 0.25);
      }
    }
    ctx.restore();
  }
}
