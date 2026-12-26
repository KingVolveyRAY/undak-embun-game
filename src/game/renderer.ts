import { CROPS } from "./catalog";
import { TargetPrompt } from "./engine";
import { SpriteKey, getSprite, preloadSprites } from "./spriteLoader";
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

const SEASON_EDGE: Record<
  SeasonId,
  { grassEdge: string; grassBlade: string; petal: string; grassKey: SpriteKey }
> = {
  rendeng: { grassEdge: "#56853C", grassBlade: "#80B556", petal: "#FEFCE8", grassKey: "tile_grass_rendeng" },
  gadu: { grassEdge: "#A88D34", grassBlade: "#CFAF46", petal: "#FDE68A", grassKey: "tile_grass_gadu" },
  pancaroba: { grassEdge: "#B56A2C", grassBlade: "#D98A42", petal: "#FDBA74", grassKey: "tile_grass_pancaroba" },
  labuh: { grassEdge: "#447A46", grassBlade: "#6CA864", petal: "#BAE6FD", grassKey: "tile_grass_labuh" },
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
  preloadSprites();
  const { state, prompt, particles, floatingTexts, timeSec, zoom, camX, camY } = data;
  const map = getMap(state.scene);
  const seasonInfo = SEASON_EDGE[state.season];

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

  // 1. Rich Textured Ground Tiles (4x4 non-repeating 128px painterly pixel atlases!)
  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      drawGroundTile(ctx, map, tx, ty, seasonInfo, timeSec);
    }
  }

  // 1b. Unified Interior Woven Batik Kawung Carpet inside Rumah Limasan
  if (state.scene === "rumah") {
    const rug = getSprite("interior_rug");
    const rx = 4 * TILE_SIZE;
    const ry = 4 * TILE_SIZE;
    const rw = 5 * TILE_SIZE;
    const rh = 3 * TILE_SIZE;
    ctx.fillStyle = "rgba(25, 14, 8, 0.24)";
    ctx.fillRect(rx + 4, ry + 5, rw - 6, rh - 6);
    if (rug) {
      ctx.drawImage(rug, rx, ry, rw, rh);
    }
  }

  // 2. Sawah Plots (tilled soil, wet rice-paddy shine, animated crops)
  if (state.scene === "desa") {
    for (let ty = startTy; ty <= endTy; ty++) {
      for (let tx = startTx; tx <= endTx; tx++) {
        const plot = state.plots[`${tx},${ty}`];
        if (!plot) continue;
        drawPlot(ctx, tx, ty, plot, timeSec);
      }
    }
  }

  // 3. Target Tile Selection Brackets
  if (prompt && !state.fishing.active) {
    const px = prompt.tx * TILE_SIZE;
    const py = prompt.ty * TILE_SIZE;
    ctx.save();
    ctx.strokeStyle = "rgba(254, 240, 138, 0.92)";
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

  // 5. Y-Sorted Renderables (Buildings, Trees, Props, Animals, Pests, NPCs, Player)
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
      draw: () => drawProp(ctx, prop, timeSec, state),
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

  // 8. Ambient Dragonflies / Petals (Day) & Fireflies (Night)
  if (state.scene === "desa") {
    const isNight = state.timeMinutes >= 1110;
    for (const fly of AMBIENT_FLIES) {
      const fx = fly.x + Math.sin(timeSec * fly.speed + fly.phase) * 24;
      const fy = fly.y + Math.cos(timeSec * fly.speed * 0.8 + fly.phase) * 14;
      if (isNight) {
        const glow = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 2.6 + fly.phase));
        ctx.fillStyle = `rgba(253, 224, 71, ${glow * 0.32})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(254, 249, 195, ${glow})`;
        ctx.fillRect(fx - 1, fy - 1, 2, 2);
      } else if (state.weather !== "hujan") {
        const dx = (fly.x + timeSec * 14 * fly.speed) % (DESA_MAP.width * TILE_SIZE);
        const dy = (fly.y + Math.sin(timeSec * 1.4 + fly.phase) * 12) % (DESA_MAP.height * TILE_SIZE);
        ctx.fillStyle = seasonInfo.petal;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(dx, dy, 3, 2);
        ctx.globalAlpha = 1;
      }
    }
  }

  // 9. Day-Night Lighting & Warm Lantern Glow Pools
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

  // 11. Screen-space Tropical Rain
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

function drawAtlasSlice(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  tx: number,
  ty: number,
  x: number,
  y: number,
): void {
  const sx = (tx % 4) * 32;
  const sy = (ty % 4) * 32;
  ctx.drawImage(img, sx, sy, 32, 32, x, y, TILE_SIZE + 0.6, TILE_SIZE + 0.6);
}

function drawGroundTile(
  ctx: CanvasRenderingContext2D,
  map: MapData,
  tx: number,
  ty: number,
  seasonInfo: (typeof SEASON_EDGE)[SeasonId],
  timeSec: number,
): void {
  const g = map.ground[ty][tx];
  const x = tx * TILE_SIZE;
  const y = ty * TILE_SIZE;
  const S = TILE_SIZE + 0.6;

  switch (g) {
    case "grass":
    case "grass_lush": {
      const img = getSprite(seasonInfo.grassKey);
      if (img) {
        drawAtlasSlice(ctx, img, tx, ty, x, y);
        if (g === "grass_lush") {
          ctx.fillStyle = "rgba(18, 44, 18, 0.14)";
          ctx.fillRect(x, y, S, S);
        }
      } else {
        ctx.fillStyle = seasonInfo.grassEdge;
        ctx.fillRect(x, y, S, S);
      }
      break;
    }

    case "dirt_path": {
      const img = getSprite("tile_dirt");
      if (img) {
        drawAtlasSlice(ctx, img, tx, ty, x, y);
      } else {
        ctx.fillStyle = "#CFA674";
        ctx.fillRect(x, y, S, S);
      }
      // Organic painterly grass edge fringe where dirt meets grass (eliminates boxy straight paths!)
      const nTop = getNeighbor(map, tx, ty - 1);
      const nBot = getNeighbor(map, tx, ty + 1);
      const nLeft = getNeighbor(map, tx - 1, ty);
      const nRight = getNeighbor(map, tx + 1, ty);
      const grassImg = getSprite(seasonInfo.grassKey);
      const drawEdgeTuft = (ex: number, ey: number, ew: number, eh: number) => {
        if (grassImg) {
          ctx.drawImage(grassImg, (tx % 4) * 32, (ty % 4) * 32, ew, eh, ex, ey, ew, eh);
        } else {
          ctx.fillStyle = seasonInfo.grassEdge;
          ctx.fillRect(ex, ey, ew, eh);
        }
      };
      if (isGrassLike(nTop)) {
        drawEdgeTuft(x, y, 32, 3);
        drawEdgeTuft(x + 3, y + 3, 9, 3);
        drawEdgeTuft(x + 17, y + 3, 11, 2);
      }
      if (isGrassLike(nBot)) {
        drawEdgeTuft(x, y + 29, 32, 4);
        drawEdgeTuft(x + 5, y + 26, 10, 3);
        drawEdgeTuft(x + 19, y + 27, 9, 3);
      }
      if (isGrassLike(nLeft)) {
        drawEdgeTuft(x, y, 3, 32);
        drawEdgeTuft(x + 3, y + 5, 3, 9);
        drawEdgeTuft(x + 3, y + 18, 2, 9);
      }
      if (isGrassLike(nRight)) {
        drawEdgeTuft(x + 29, y, 4, 32);
        drawEdgeTuft(x + 26, y + 4, 3, 10);
        drawEdgeTuft(x + 27, y + 18, 3, 9);
      }
      break;
    }

    case "stone_path": {
      const img = getSprite("tile_stone_path");
      if (img) {
        ctx.drawImage(img, 0, 0, img.width, img.height, x, y, S, S);
      } else {
        ctx.fillStyle = "#8C8377";
        ctx.fillRect(x, y, S, S);
      }
      break;
    }

    case "terrace_soil": {
      const img = getSprite("tile_sawah");
      if (img) {
        drawAtlasSlice(ctx, img, tx, ty, x, y);
      } else {
        ctx.fillStyle = "#7E6440";
        ctx.fillRect(x, y, S, S);
      }
      // Subtle raised bund rim around sawah edges
      const top = getNeighbor(map, tx, ty - 1);
      const left = getNeighbor(map, tx - 1, ty);
      const right = getNeighbor(map, tx + 1, ty);
      if (top !== "terrace_soil") {
        ctx.fillStyle = "rgba(42, 26, 14, 0.35)";
        ctx.fillRect(x, y, S, 3);
      }
      if (left !== "terrace_soil") {
        ctx.fillStyle = "rgba(42, 26, 14, 0.28)";
        ctx.fillRect(x, y, 2, S);
      }
      if (right !== "terrace_soil") {
        ctx.fillStyle = "rgba(42, 26, 14, 0.28)";
        ctx.fillRect(x + TILE_SIZE - 2, y, 2, S);
      }
      break;
    }

    case "terrace_wall": {
      const img = getSprite("tile_terrace_wall");
      if (img) {
        ctx.drawImage(img, 0, 0, img.width, img.height, x, y, S, S);
      } else {
        ctx.fillStyle = "#6B6359";
        ctx.fillRect(x, y, S, S);
      }
      break;
    }

    case "water_pond":
    case "irrigation": {
      const isPond = g === "water_pond";
      ctx.fillStyle = isPond ? "#257885" : "#2D8897";
      ctx.fillRect(x, y, S, S);

      // Textured river-bank rim where water meets land
      const nTop = getNeighbor(map, tx, ty - 1);
      const nBot = getNeighbor(map, tx, ty + 1);
      const nLeft = getNeighbor(map, tx - 1, ty);
      const nRight = getNeighbor(map, tx + 1, ty);
      if (!isWaterLike(nTop)) {
        ctx.fillStyle = "#4A3A28";
        ctx.fillRect(x, y, S, 3);
        ctx.fillStyle = "#195863";
        ctx.fillRect(x, y + 3, S, 4);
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

      // Animated water shimmer & ripples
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
        ctx.fillStyle = "#257885";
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
        ctx.fillStyle = i % 2 === 0 ? "#B88E50" : "#A27A40";
        ctx.fillRect(x + 1, y + i * 5 + 1, TILE_SIZE - 2, 4);
        ctx.fillStyle = "#D1AA6A";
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
      const img = getSprite("tile_wood_interior");
      if (img) {
        drawAtlasSlice(ctx, img, tx, ty, x, y);
      } else {
        ctx.fillStyle = "#8C5B34";
        ctx.fillRect(x, y, S, S);
      }
      break;
    }

    case "house_wall": {
      const isBackWall = ty <= 1;
      ctx.fillStyle = isBackWall ? "#4A301D" : "#261810";
      ctx.fillRect(x, y, S, S);
      if (isBackWall && ty === 1 && tx > 0 && tx < RUMAH_MAP.width - 1) {
        ctx.fillStyle = "#D6B27E";
        ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 6);
        ctx.fillStyle = "#BC945E";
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

function drawPlot(
  ctx: CanvasRenderingContext2D,
  tx: number,
  ty: number,
  plot: GameState["plots"][string],
  timeSec: number,
): void {
  const x = tx * TILE_SIZE;
  const y = ty * TILE_SIZE;

  if (plot.tilled) {
    const soilImg = getSprite(plot.watered ? "tile_sawah_wet" : "tile_sawah");
    if (soilImg) {
      ctx.drawImage(soilImg, (tx % 4) * 32, (ty % 4) * 32, 32, 32, x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    } else {
      ctx.fillStyle = plot.watered ? "#362516" : "#5A3D23";
      ctx.fillRect(x + 2, y + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    }
    ctx.strokeStyle = plot.watered ? "rgba(28, 18, 10, 0.7)" : "rgba(42, 26, 14, 0.55)";
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 2.5, y + 2.5, TILE_SIZE - 5, TILE_SIZE - 5);
    ctx.fillStyle = plot.watered ? "rgba(125, 211, 252, 0.25)" : "rgba(0, 0, 0, 0.18)";
    ctx.fillRect(x + 4, y + 8, TILE_SIZE - 8, 2);
    ctx.fillRect(x + 4, y + 16, TILE_SIZE - 8, 2);
    ctx.fillRect(x + 4, y + 24, TILE_SIZE - 8, 2);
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
  timeSec: number,
  state: GameState,
): void {
  const x = prop.tx * TILE_SIZE;
  const y = prop.ty * TILE_SIZE;
  const w = prop.w * TILE_SIZE;
  const h = prop.h * TILE_SIZE;

  const drawGroundedSprite = (key: SpriteKey, dw: number, dh: number, offsetY = 0, swayX = 0) => {
    const img = getSprite(key);
    if (!img) return false;
    const dx = x + (w - dw) / 2 + swayX;
    const dy = y + h - dh + offsetY;
    ctx.drawImage(img, Math.round(dx), Math.round(dy), dw, dh);
    return true;
  };

  switch (prop.kind) {
    case "house_door":
      ctx.fillStyle = "rgba(18, 12, 8, 0.28)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 4, w * 0.48, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("rumah_limasan", 174, 146, 2);
      return;

    case "warung":
      ctx.fillStyle = "rgba(18, 12, 8, 0.28)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 4, w * 0.48, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("warung", 142, 134, 4);
      return;

    case "forge":
      ctx.fillStyle = "rgba(18, 12, 8, 0.28)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 4, w * 0.48, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("forge", 142, 134, 4);
      return;

    case "pos_ronda":
      ctx.fillStyle = "rgba(18, 12, 8, 0.26)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 5, w * 0.46, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("pos_ronda", 104, 100, 3);
      return;

    case "saung":
      ctx.fillStyle = "rgba(18, 12, 8, 0.26)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 5, w * 0.46, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("saung", 104, 100, 3);
      return;

    case "leuit":
      ctx.fillStyle = "rgba(18, 12, 8, 0.26)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 4, w * 0.42, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("leuit", 76, 88, 2);
      return;

    case "well":
      ctx.fillStyle = "rgba(18, 12, 8, 0.26)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 4, w * 0.42, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("well", 68, 76, 2);
      return;

    case "notice_board":
      ctx.fillStyle = "rgba(18, 12, 8, 0.22)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 4, 24, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("notice_board", 64, 64, 2);
      return;

    case "shipping_basket":
      ctx.fillStyle = "rgba(18, 12, 8, 0.24)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 28, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("shipping_basket", 36, 36, 1);
      return;

    case "lantern":
      ctx.fillStyle = "rgba(18, 12, 8, 0.22)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 29, 7, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite(prop.lit !== false ? "lantern_lit" : "lantern_off", 26, 38, 1);
      return;

    case "tree_kelapa": {
      const sway = Math.sin(timeSec * 1.9 + prop.tx) * 1.5;
      ctx.fillStyle = "rgba(18, 12, 8, 0.24)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 28, 16, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite(prop.hasFruit ? "tree_kelapa_fruit" : "tree_kelapa", 64, 80, 2, sway);
      return;
    }

    case "tree_pisang": {
      const sway = Math.sin(timeSec * 2.2 + prop.tx) * 1.2;
      ctx.fillStyle = "rgba(18, 12, 8, 0.22)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 28, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite(prop.hasFruit ? "tree_pisang_fruit" : "tree_pisang", 52, 60, 2, sway);
      return;
    }

    case "tree_mangga": {
      const sway = Math.sin(timeSec * 1.6 + prop.tx) * 1.0;
      ctx.fillStyle = "rgba(18, 12, 8, 0.26)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 28, 17, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite(prop.hasFruit ? "tree_mangga_fruit" : "tree_mangga", 62, 74, 2, sway);
      return;
    }

    case "tree_bambu": {
      const sway = Math.sin(timeSec * 2.6 + prop.ty) * 1.2;
      ctx.fillStyle = "rgba(18, 12, 8, 0.22)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 28, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("tree_bambu", 50, 72, 2, sway);
      return;
    }

    case "tree_beringin":
      ctx.fillStyle = "rgba(18, 12, 8, 0.3)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 5, 32, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("tree_beringin", 98, 98, 2);
      return;

    case "rock":
      ctx.fillStyle = "rgba(18, 12, 8, 0.2)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 27, 13, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("rock", 32, 32, 0);
      return;

    case "stump":
      ctx.fillStyle = "rgba(18, 12, 8, 0.22)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 27, 13, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("stump", 34, 32, 0);
      return;

    case "weed":
      drawGroundedSprite("weed", 30, 30, 0);
      return;

    case "wild_flower":
      drawGroundedSprite("wild_flower", 28, 28, 0);
      return;

    case "egg_ayam":
    case "egg_bebek":
      ctx.fillStyle = "rgba(0,0,0,0.22)";
      ctx.fillRect(x + 11, y + 21, 10, 4);
      ctx.fillStyle = prop.kind === "egg_ayam" ? "#F7E5C8" : "#BAE6FD";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 18, 5, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(x + 14, y + 15, 2, 3);
      return;

    // === RUMAH LIMASAN INTERIOR PROPS ===
    case "bed":
      ctx.fillStyle = "rgba(18, 12, 8, 0.28)";
      ctx.fillRect(x + 5, y + h - 5, w - 8, 7);
      drawGroundedSprite("interior_bed", 64, 94, 0);
      return;

    case "storage_chest":
      ctx.fillStyle = "rgba(18, 12, 8, 0.24)";
      ctx.fillRect(x + 3, y + h - 5, w - 4, 6);
      drawGroundedSprite("interior_chest", 34, 58, 0);
      return;

    case "tungku":
      ctx.fillStyle = "rgba(18, 12, 8, 0.24)";
      ctx.fillRect(x + 4, y + h - 5, w - 6, 6);
      drawGroundedSprite("interior_tungku", 96, 64, 0);
      return;

    case "tea_table":
      ctx.fillStyle = "rgba(18, 12, 8, 0.24)";
      ctx.fillRect(x + 5, y + h - 6, w - 8, 7);
      drawGroundedSprite("interior_tea_table", 64, 60, 0);
      return;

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
      return;
    }

    case "house_exit":
      ctx.fillStyle = "#C99A58";
      ctx.fillRect(x + 4, y + 6, TILE_SIZE - 8, 16);
      ctx.fillStyle = "#8C5A32";
      ctx.fillRect(x + 7, y + 9, TILE_SIZE - 14, 10);
      return;
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState, timeSec: number): void {
  const { x, y, dir, moving, animTime, actionTimer, actionTool } = state.player;
  const bob = moving ? Math.abs(Math.sin(animTime)) * 2.5 : Math.sin(timeSec * 2.5) * 0.5;
  const tilt = moving ? Math.sin(animTime) * 0.05 : 0;

  ctx.fillStyle = "rgba(18, 12, 8, 0.34)";
  ctx.beginPath();
  ctx.ellipse(x, y + 6, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  const img = getSprite(`player_${dir}` as SpriteKey);
  if (img) {
    ctx.save();
    ctx.translate(x, y + 4 - bob);
    ctx.rotate(tilt);
    ctx.drawImage(img, -15, -36, 30, 39);
    ctx.restore();
  }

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
  ctx.fillStyle = "rgba(18, 12, 8, 0.3)";
  ctx.beginPath();
  ctx.ellipse(npc.x, npc.y + 6, 9, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  const img = getSprite(`npc_${npc.id}` as SpriteKey);
  if (img) {
    ctx.drawImage(img, Math.round(npc.x - 14), Math.round(npc.y - 31 - bob), 28, 37);
  }

  if (Math.hypot(npc.x - state.player.x, npc.y - state.player.y) < 92) {
    ctx.font = "bold 7px sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(35, 24, 17, 0.88)";
    ctx.fillRect(npc.x - 30, npc.y - 42, 60, 11);
    ctx.fillStyle = "#F4E7CF";
    ctx.fillText(npc.name.split(" ").slice(0, 2).join(" "), npc.x, npc.y - 34);
  }
}

function drawAnimal(ctx: CanvasRenderingContext2D, animal: AnimalEntity, timeSec: number): void {
  const hop = Math.abs(Math.sin(animal.animFrame + timeSec * 2)) * 1.6;
  ctx.fillStyle = "rgba(18, 12, 8, 0.24)";
  ctx.beginPath();
  ctx.ellipse(animal.x, animal.y + 5, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  const img = getSprite(animal.kind === "ayam" ? "animal_ayam" : "animal_bebek");
  if (img) {
    ctx.save();
    ctx.translate(Math.round(animal.x), Math.round(animal.y - hop));
    if (animal.dir === "left") ctx.scale(-1, 1);
    ctx.drawImage(img, -12, -16, 24, 22);
    ctx.restore();
  }
}

function drawPest(ctx: CanvasRenderingContext2D, pest: PestEntity, timeSec: number): void {
  const bounce = Math.abs(Math.sin(timeSec * 4.5 + pest.x)) * 2.2;
  ctx.fillStyle = "rgba(18, 12, 8, 0.24)";
  ctx.beginPath();
  ctx.ellipse(pest.x, pest.y + 4, 8, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  if (pest.hitFlash > 0) {
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(pest.x, pest.y - 4 - bounce, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const img = getSprite(pest.kind === "keong_mas" ? "pest_keong" : "pest_wereng");
    if (img) {
      ctx.drawImage(img, Math.round(pest.x - 11), Math.round(pest.y - 14 - bounce), 22, 20);
    }
  }

  if (pest.hp < pest.maxHp) {
    ctx.fillStyle = "#1C1917";
    ctx.fillRect(pest.x - 8, pest.y - 18, 16, 3);
    ctx.fillStyle = "#EF4444";
    ctx.fillRect(pest.x - 8, pest.y - 18, (pest.hp / pest.maxHp) * 16, 3);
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
        addLight(prop.tx * TILE_SIZE + 16, prop.ty * TILE_SIZE + 10, 76, 0.44);
      } else if (prop.kind === "forge" && darkness > 0.08) {
        addLight((prop.tx + 1) * TILE_SIZE + 16, (prop.ty + 2.4) * TILE_SIZE, 66, 0.36);
      } else if (prop.kind === "house_door" && darkness > 0.08) {
        addLight((prop.tx + 2.5) * TILE_SIZE, (prop.ty + 2.5) * TILE_SIZE, 88, 0.28);
      } else if (prop.kind === "tungku") {
        addLight((prop.tx + 0.8) * TILE_SIZE, (prop.ty + 1.2) * TILE_SIZE, 78, 0.28);
      }
    }
    ctx.restore();
  }
}
