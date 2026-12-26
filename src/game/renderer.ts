import { CROPS, ITEMS } from "./catalog";
import { drawCustomFarmer } from "./characterArt";
import { TargetPrompt, getActiveProps } from "./engine";
import { SpriteKey, getSprite, preloadSprites } from "./spriteLoader";
import {
  AnimalEntity,
  FloatingText,
  GameState,
  GroundType,
  MonsterEntity,
  NpcEntity,
  Particle,
  SeasonId,
  WorldProp,
} from "./types";
import { MapData, RUMAH_MAP, TILE_SIZE, getMap } from "./worldGen";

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

  const map = getMap(state.scene);
  const worldW = map.width * TILE_SIZE;
  const worldH = map.height * TILE_SIZE;

  if (state.scene === "rumah") {
    zoom = Math.min(
      2.25,
      Math.min(viewW / (RUMAH_MAP.width * TILE_SIZE + 36), viewH / (RUMAH_MAP.height * TILE_SIZE + 90)),
    );
    zoom = Math.max(1.25, Math.round(zoom * 4) / 4);
    return {
      camX: worldW / 2 - viewW / (2 * zoom),
      camY: worldH / 2 - viewH / (2 * zoom),
      zoom,
    };
  }

  const halfW = viewW / (2 * zoom);
  const halfH = viewH / (2 * zoom);
  const camX =
    worldW <= halfW * 2
      ? worldW / 2 - halfW
      : Math.max(0, Math.min(worldW - halfW * 2, state.player.x - halfW));
  const camY =
    worldH <= halfH * 2
      ? worldH / 2 - halfH
      : Math.max(0, Math.min(worldH - halfH * 2, state.player.y - halfH));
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

  ctx.fillStyle =
    state.scene === "gua"
      ? "#0B0D14"
      : state.scene === "rumah"
        ? "#1A110C"
        : state.scene === "pesisir"
          ? "#164E63"
          : "#1F331E";
  ctx.fillRect(0, 0, width, height);

  ctx.scale(zoom, zoom);
  ctx.translate(-Math.round(camX), -Math.round(camY));

  const startTx = Math.max(0, Math.floor(camX / TILE_SIZE) - 1);
  const endTx = Math.min(map.width - 1, Math.ceil((camX + width / zoom) / TILE_SIZE) + 1);
  const startTy = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
  const endTy = Math.min(map.height - 1, Math.ceil((camY + height / zoom) / TILE_SIZE) + 1);

  // 1. Ground Tiles
  for (let ty = startTy; ty <= endTy; ty++) {
    for (let tx = startTx; tx <= endTx; tx++) {
      drawGroundTile(ctx, map, tx, ty, seasonInfo, timeSec);
    }
  }

  // 1b. Interior Woven Batik Carpet inside Rumah Limasan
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

  // 1c. Subtle animated exit guide markers on border roads
  drawExitHints(ctx, state, timeSec);

  // 2. Sawah Plots on Ladang
  if (state.scene === "ladang") {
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
    ctx.strokeStyle = prompt.monster ? "rgba(248, 113, 113, 0.95)" : "rgba(254, 240, 138, 0.92)";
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

  // 4. Tap-to-move marker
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
  const activeProps = getActiveProps(state);

  for (const prop of activeProps) {
    if (prop.scene !== state.scene) continue;
    const baseY = (prop.ty + prop.h) * TILE_SIZE;
    const isFlat =
      prop.kind === "house_exit" ||
      prop.kind === "cave_ladder_down" ||
      prop.kind === "weed" ||
      prop.kind === "wild_flower" ||
      prop.kind === "seashell" ||
      prop.kind === "mushroom" ||
      prop.kind === "egg_ayam" ||
      prop.kind === "egg_bebek";
    drawables.push({
      sortY: isFlat ? baseY - 24 : baseY,
      draw: () => drawProp(ctx, prop, timeSec, state),
    });
  }

  for (const animal of state.animals) {
    if (animal.scene !== state.scene) continue;
    drawables.push({ sortY: animal.y + 4, draw: () => drawAnimal(ctx, animal, timeSec) });
  }
  for (const m of state.monsters) {
    if (m.scene !== state.scene) continue;
    drawables.push({ sortY: m.y + 5, draw: () => drawMonster(ctx, m, timeSec) });
  }
  for (const npc of state.npcs) {
    if (npc.scene !== state.scene) continue;
    drawables.push({ sortY: npc.y + 6, draw: () => drawNpc(ctx, npc, timeSec, state) });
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

  // 8. Ambient Dragonflies / Petals / Highland Mist / Night Fireflies
  if (state.scene !== "rumah" && state.scene !== "gua") {
    const isNight = state.timeMinutes >= 1110;
    const worldW = map.width * TILE_SIZE;
    const worldH = map.height * TILE_SIZE;
    for (const fly of AMBIENT_FLIES) {
      const fx = (fly.x + Math.sin(timeSec * fly.speed + fly.phase) * 24) % worldW;
      const fy = (fly.y + Math.cos(timeSec * fly.speed * 0.8 + fly.phase) * 14) % worldH;
      if (isNight) {
        const glow = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 2.6 + fly.phase));
        ctx.fillStyle = `rgba(253, 224, 71, ${glow * 0.34})`;
        ctx.beginPath();
        ctx.arc(fx, fy, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(254, 249, 195, ${glow})`;
        ctx.fillRect(fx - 1, fy - 1, 2, 2);
      } else if (state.scene === "lembah") {
        // Gentle highland mist wisps
        const mx = (fly.x + timeSec * 10 * fly.speed) % worldW;
        ctx.fillStyle = "rgba(226, 232, 240, 0.16)";
        ctx.beginPath();
        ctx.ellipse(mx, fy, 26, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (state.weather !== "hujan") {
        const dx = (fly.x + timeSec * 14 * fly.speed) % worldW;
        const dy = (fly.y + Math.sin(timeSec * 1.4 + fly.phase) * 12) % worldH;
        ctx.fillStyle = seasonInfo.petal;
        ctx.globalAlpha = 0.72;
        ctx.fillRect(dx, dy, 3, 2);
        ctx.globalAlpha = 1;
      }
    }
  }

  // 9. Lighting & Cave Torch / Lantern Glow Pools
  drawLightingOverlay(ctx, state, camX, camY, width / zoom, height / zoom, timeSec);

  // 10. Floating feedback text
  ctx.font = "bold 9px sans-serif";
  ctx.textAlign = "center";
  for (const ft of floatingTexts) {
    const alpha = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.4));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = "rgba(24, 15, 9, 0.9)";
    ctx.fillText(ft.text, ft.x + 1, ft.y + 1);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
  }
  ctx.globalAlpha = 1;

  ctx.restore();

  // 11. Screen-space Tropical Rain (outdoors only!)
  if (
    state.scene !== "rumah" &&
    state.scene !== "gua" &&
    (state.weather === "hujan" || state.weather === "gerimis")
  ) {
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

  // 12. Smooth Fade-Out / Fade-In Zone Transition Overlay!
  if (state.sceneTransition?.active && state.sceneTransition.alpha > 0.01) {
    ctx.save();
    ctx.fillStyle = `rgba(12, 9, 7, ${state.sceneTransition.alpha.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    if (state.sceneTransition.alpha > 0.55 && state.sceneTransition.bannerText) {
      ctx.globalAlpha = Math.min(1, (state.sceneTransition.alpha - 0.55) / 0.35);
      ctx.font = "800 18px sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#F4E7CF";
      ctx.fillText(
        state.sceneTransition.isBusRide
          ? `Bus Desa -> ${state.sceneTransition.bannerText}`
          : state.sceneTransition.bannerText,
        width / 2,
        height / 2,
      );
    }
    ctx.restore();
  }
}

function drawExitHints(ctx: CanvasRenderingContext2D, state: GameState, timeSec: number): void {
  const pulse = 0.55 + 0.45 * Math.sin(timeSec * 4);
  const drawPill = (x: number, y: number, label: string) => {
    ctx.save();
    ctx.globalAlpha = 0.65 + pulse * 0.25;
    ctx.font = "bold 7.5px sans-serif";
    const w = ctx.measureText(label).width + 12;
    ctx.fillStyle = "rgba(35, 24, 17, 0.85)";
    ctx.fillRect(x - w / 2, y - 9, w, 13);
    ctx.strokeStyle = "#E8B44C";
    ctx.lineWidth = 1;
    ctx.strokeRect(x - w / 2, y - 9, w, 13);
    ctx.fillStyle = "#FDE68A";
    ctx.textAlign = "center";
    ctx.fillText(label, x, y);
    ctx.restore();
  };

  if (state.scene === "ladang") {
    drawPill(34.2 * TILE_SIZE, 10.5 * TILE_SIZE, "Halte Bus ->");
    drawPill(19.5 * TILE_SIZE, 1.3 * TILE_SIZE, "^ Hutan & Gua");
  } else if (state.scene === "halte") {
    drawPill(2.0 * TILE_SIZE, 16.5 * TILE_SIZE, "<- Sawahku");
    drawPill(32.0 * TILE_SIZE, 16.5 * TILE_SIZE, "Kampung ->");
  } else if (state.scene === "kampung") {
    drawPill(2.1 * TILE_SIZE, 10.5 * TILE_SIZE, "<- Halte Bus");
    drawPill(18.5 * TILE_SIZE, 1.3 * TILE_SIZE, "^ Hutan & Gua");
  } else if (state.scene === "hutan") {
    drawPill(9.5 * TILE_SIZE, 20.9 * TILE_SIZE, "v Sawahku");
    drawPill(24.5 * TILE_SIZE, 20.9 * TILE_SIZE, "v Kampung");
  }
}

function getNeighbor(map: MapData, tx: number, ty: number): GroundType | null {
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return null;
  return map.ground[ty][tx];
}

function isGrassLike(g: GroundType | null): boolean {
  return g === "grass" || g === "grass_lush" || g === "tea_grass";
}

function isWaterLike(g: GroundType | null): boolean {
  return g === "water_pond" || g === "irrigation" || g === "bamboo_bridge" || g === "ocean" || g === "wood_pier";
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
  const hash = (tx * 37 + ty * 17) % 13;

  switch (g) {
    case "grass":
    case "grass_lush":
    case "tea_grass": {
      const img = getSprite(seasonInfo.grassKey);
      if (img) {
        drawAtlasSlice(ctx, img, tx, ty, x, y);
        if (g === "grass_lush") {
          ctx.fillStyle = "rgba(18, 44, 18, 0.14)";
          ctx.fillRect(x, y, S, S);
        } else if (g === "tea_grass") {
          ctx.fillStyle = "rgba(22, 101, 52, 0.22)";
          ctx.fillRect(x, y, S, S);
        }
      } else {
        ctx.fillStyle = g === "tea_grass" ? "#3F7D48" : seasonInfo.grassEdge;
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
      }
      if (isGrassLike(nBot)) {
        drawEdgeTuft(x, y + 29, 32, 4);
        drawEdgeTuft(x + 5, y + 26, 10, 3);
      }
      if (isGrassLike(nLeft)) {
        drawEdgeTuft(x, y, 3, 32);
        drawEdgeTuft(x + 3, y + 5, 3, 9);
      }
      if (isGrassLike(nRight)) {
        drawEdgeTuft(x + 29, y, 4, 32);
        drawEdgeTuft(x + 26, y + 4, 3, 10);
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

    case "bus_asphalt": {
      // Warm Stardew-style asphalt road (harmonizes naturally with tropical grass & concrete curb)
      ctx.fillStyle = "#524D45";
      ctx.fillRect(x, y, S, S);
      ctx.fillStyle = hash % 2 === 0 ? "#5B564D" : "#49443D";
      ctx.fillRect(x + 4, y + 6, 4, 2);
      ctx.fillRect(x + 19, y + 21, 5, 2);
      const nTop = getNeighbor(map, tx, ty - 1);
      const nBot = getNeighbor(map, tx, ty + 1);
      if (nTop !== "bus_asphalt") {
        // Upper concrete road curb
        ctx.fillStyle = "#3A3630";
        ctx.fillRect(x, y, S, 2);
        ctx.fillStyle = "#C6BAA4";
        ctx.fillRect(x, y + 2, S, 2);
      }
      if (nBot !== "bus_asphalt") {
        // Lower concrete road curb
        ctx.fillStyle = "#C6BAA4";
        ctx.fillRect(x, y + TILE_SIZE - 4, S, 2);
        ctx.fillStyle = "#3A3630";
        ctx.fillRect(x, y + TILE_SIZE - 2, S, 2);
      }
      // Subtle white dashed center lane
      if (nTop === "bus_asphalt" && nBot === "bus_asphalt" && tx % 2 === 0) {
        ctx.fillStyle = "rgba(236, 232, 222, 0.72)";
        ctx.fillRect(x + 6, y + 15, 16, 2);
      }
      // Vertical white bus stop marking line right ahead of boarding bay (x=10 on Halte, x=5 on Pesisir/Lembah)
      if ((tx === 10 && ty >= 4 && ty <= 6) || (tx === 5 && ((ty >= 2 && ty <= 4) || (ty >= 18 && ty <= 20)))) {
        ctx.fillStyle = "rgba(232, 226, 214, 0.78)";
        ctx.fillRect(x + 10, y + (nTop !== "bus_asphalt" ? 4 : 0), 2, TILE_SIZE - (nTop !== "bus_asphalt" ? 4 : 0) - (nBot !== "bus_asphalt" ? 4 : 0));
        ctx.fillRect(x + 18, y + (nTop !== "bus_asphalt" ? 4 : 0), 2, TILE_SIZE - (nTop !== "bus_asphalt" ? 4 : 0) - (nBot !== "bus_asphalt" ? 4 : 0));
      }
      break;
    }

    case "bus_sidewalk": {
      // Crisp paved concrete sidewalk slabs (trotoar) separating asphalt highway from grass!
      ctx.fillStyle = "#D4C0A0";
      ctx.fillRect(x, y, S, S);
      // Top bevel highlight
      ctx.fillStyle = "#E6D6BC";
      ctx.fillRect(x, y + 1, S, 3);
      // Stone slab vertical joints every half tile
      ctx.fillStyle = "#AD9778";
      ctx.fillRect(x, y, 2, S);
      ctx.fillRect(x + 16, y, 1, S);
      // Warm surface speck
      ctx.fillStyle = hash % 2 === 0 ? "#C8B392" : "#DFCEB2";
      ctx.fillRect(x + 6, y + 14, 4, 2);
      ctx.fillRect(x + 21, y + 20, 4, 2);
      // Grounded bottom curb shadow
      ctx.fillStyle = "#7D6B54";
      ctx.fillRect(x, y + TILE_SIZE - 3, S, 3);
      ctx.fillStyle = "#4E4133";
      ctx.fillRect(x, y + TILE_SIZE - 1, S, 1);
      break;
    }

    case "sand": {
      ctx.fillStyle = "#E9CE93";
      ctx.fillRect(x, y, S, S);
      ctx.fillStyle = hash % 2 === 0 ? "#DFC07D" : "#F3DCB0";
      ctx.fillRect(x + (hash * 2) % 24, y + (hash * 5) % 24, 5, 3);
      ctx.fillRect(x + (hash * 7) % 22, y + (hash * 3) % 22, 3, 2);
      break;
    }

    case "ocean": {
      ctx.fillStyle = "#166E8C";
      ctx.fillRect(x, y, S, S);
      const nTop = getNeighbor(map, tx, ty - 1);
      if (nTop === "sand") {
        // Animated foaming tropical shoreline!
        const foamY = Math.sin(timeSec * 2.4 + tx * 0.6) * 2.5;
        ctx.fillStyle = "#2A93B2";
        ctx.fillRect(x, y, S, 10 + foamY);
        ctx.fillStyle = "rgba(240, 249, 255, 0.85)";
        ctx.fillRect(x, y + 2 + foamY, S, 4);
      }
      const waveX = Math.floor((timeSec * 14 + tx * 11 + ty * 7) % 22);
      ctx.fillStyle = "rgba(186, 230, 253, 0.42)";
      ctx.fillRect(x + waveX, y + 12, 9, 2);
      ctx.fillRect(x + ((waveX + 12) % 22), y + 24, 7, 2);
      break;
    }

    case "wood_pier": {
      ctx.fillStyle = "#166E8C";
      ctx.fillRect(x, y, S, S);
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#9C6B3B" : "#87592E";
        ctx.fillRect(x + 1, y + i * 5 + 1, TILE_SIZE - 2, 4);
        ctx.fillStyle = "#B88652";
        ctx.fillRect(x + 2, y + i * 5 + 1, TILE_SIZE - 4, 1);
      }
      ctx.fillStyle = "#5C3A1E";
      ctx.fillRect(x, y, 2, S);
      ctx.fillRect(x + TILE_SIZE - 2, y, 2, S);
      break;
    }

    case "hot_spring": {
      ctx.fillStyle = "#2EB6C9";
      ctx.fillRect(x, y, S, S);
      const ripple = Math.sin(timeSec * 2.5 + tx + ty) * 2;
      ctx.fillStyle = "rgba(224, 242, 254, 0.45)";
      ctx.fillRect(x + 5 + ripple, y + 9, 10, 2);
      ctx.fillRect(x + 12 - ripple, y + 21, 11, 2);
      if ((tx + ty) % 3 === 0) {
        const steamAlpha = 0.2 + 0.2 * Math.sin(timeSec * 3 + tx * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${steamAlpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x + 16, y + 14 - ((timeSec * 12 + tx * 5) % 10), 6, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case "cave_floor": {
      ctx.fillStyle = hash % 3 === 0 ? "#2E2B36" : "#27242E";
      ctx.fillRect(x, y, S, S);
      ctx.fillStyle = "#3A3645";
      ctx.fillRect(x + (hash * 3) % 24, y + (hash * 5) % 22, 4, 3);
      ctx.fillStyle = "#1E1B24";
      ctx.fillRect(x + (hash * 7) % 25, y + (hash * 2) % 24, 3, 2);
      break;
    }

    case "cave_wall": {
      ctx.fillStyle = "#14121A";
      ctx.fillRect(x, y, S, S);
      const nBot = getNeighbor(map, tx, ty + 1);
      if (nBot === "cave_floor") {
        // Dramatic cavern cliff rock face!
        ctx.fillStyle = "#3B3745";
        ctx.fillRect(x, y + 4, S, TILE_SIZE - 4);
        ctx.fillStyle = "#4D4859";
        ctx.fillRect(x + 2, y + 6, 12, 10);
        ctx.fillRect(x + 16, y + 9, 13, 12);
        ctx.fillStyle = "#26232E";
        ctx.fillRect(x, y + TILE_SIZE - 5, S, 5);
      } else {
        ctx.fillStyle = "#1E1B26";
        ctx.fillRect(x + 3, y + 3, TILE_SIZE - 6, TILE_SIZE - 6);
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

      const shift = Math.floor((timeSec * (isPond ? 7 : 22) + tx * 9 + ty * 13) % 24);
      ctx.fillStyle = "rgba(186, 230, 253, 0.45)";
      ctx.fillRect(x + 4 + (shift % 18), y + 10, 8, 2);
      ctx.fillRect(x + 3 + ((shift + 11) % 18), y + 21, 7, 2);

      if (isPond && ((tx === 4 && ty === 14) || (tx === 6 && ty === 16) || (tx === 5 && ty === 15))) {
        ctx.fillStyle = "#1E5E36";
        ctx.fillRect(x + 7, y + 13, 14, 10);
        ctx.fillStyle = "#3E9654";
        ctx.fillRect(x + 8, y + 12, 12, 9);
        if (tx === 4 || tx === 6) {
          ctx.fillStyle = "#F472B6";
          ctx.fillRect(x + 11, y + 11, 6, 5);
          ctx.fillStyle = "#FDE047";
          ctx.fillRect(x + 13, y + 12, 2, 2);
        }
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
    }
    if (Math.sin(timeSec * 5 + tx + ty) > 0.35) {
      ctx.fillStyle = "#FEF08A";
      ctx.fillRect(x + 24, y + 3, 3, 3);
    }
  }
}

function drawOreNode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  baseColor: string,
  veinColor: string,
  glintColor: string,
  timeSec: number,
  phase: number,
): void {
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(x + 16, y + 27, 13, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Jagged rock silhouette
  ctx.fillStyle = "#1F242D";
  ctx.fillRect(x + 5, y + 11, 22, 16);
  ctx.fillRect(x + 8, y + 7, 16, 20);
  ctx.fillStyle = baseColor;
  ctx.fillRect(x + 6, y + 12, 20, 14);
  ctx.fillRect(x + 9, y + 8, 14, 17);

  // Embedded mineral ore chunks
  ctx.fillStyle = veinColor;
  ctx.fillRect(x + 9, y + 11, 5, 4);
  ctx.fillRect(x + 18, y + 14, 5, 5);
  ctx.fillRect(x + 11, y + 19, 6, 4);

  // Shimmer highlight
  const sparkle = Math.sin(timeSec * 4.2 + phase) > 0.25;
  ctx.fillStyle = sparkle ? glintColor : veinColor;
  ctx.fillRect(x + 10, y + 11, 2, 2);
  ctx.fillRect(x + 19, y + 15, 2, 2);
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

    case "village_house":
      ctx.fillStyle = "rgba(18, 12, 8, 0.26)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 4, w * 0.46, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("rumah_limasan", w + 12, h + 16, 2);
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

    // === STARDEW-STYLE KOTAK PENJUALAN (PAINTERLY TEAK SHIPPING BOX SPRITE!) ===
    case "shipping_box": {
      const hasItems = state.shippingBin.length > 0;
      ctx.fillStyle = "rgba(18, 12, 8, 0.28)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 2, w * 0.45, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!drawGroundedSprite("shipping_box", 62, 48, 3)) {
        ctx.fillStyle = "#8C5A32";
        ctx.fillRect(x + 5, y + 2, w - 10, h - 6);
      }
      if (hasItems) {
        const glow = 0.55 + 0.45 * Math.sin(timeSec * 5);
        ctx.fillStyle = `rgba(253, 224, 71, ${glow.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(x + w - 10, y - 6, 4, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    case "shipping_basket":
      ctx.fillStyle = "rgba(18, 12, 8, 0.24)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 28, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("shipping_basket", 36, 36, 1);
      return;

    // === KANDANG KUDA SUMBAWA (PAINTERLY PIXEL-ART STABLE SPRITE!) ===
    case "stable": {
      ctx.fillStyle = "rgba(18, 12, 8, 0.28)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 4, w * 0.52, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("stable", 164, 102, 4);
      return;
    }

    // === SEPARATED STARDEW-STYLE BUS STOP COMPONENTS ===
    case "bus_vehicle":
    case "bus_stop": {
      drawGroundedSprite("bus_vehicle", 168, 78, 12);
      return;
    }

    case "bus_ticket_machine": {
      drawGroundedSprite("bus_ticket_machine", 26, 40, 2);
      return;
    }

    case "bus_sign": {
      drawGroundedSprite("bus_sign", 32, 56, 3);
      return;
    }

    case "bus_bench": {
      drawGroundedSprite("bus_bench", 54, 27, 2);
      return;
    }

    // === WARM WOODEN ROADSIDE FENCE (STARDEW BUS STOP SIGNATURE!) ===
    case "wood_fence": {
      // Soft ground shadow under fence line
      ctx.fillStyle = "rgba(22, 16, 10, 0.25)";
      ctx.fillRect(x + 2, y + TILE_SIZE - 5, w - 4, 5);
      // Horizontal rails running smoothly across entire fence segment
      ctx.fillStyle = "#3E2616";
      ctx.fillRect(x + 3, y + 11, w - 6, 5);
      ctx.fillRect(x + 3, y + 20, w - 6, 5);
      ctx.fillStyle = "#A46B39";
      ctx.fillRect(x + 4, y + 12, w - 8, 3);
      ctx.fillRect(x + 4, y + 21, w - 8, 3);
      ctx.fillStyle = "#C68B53";
      ctx.fillRect(x + 4, y + 12, w - 8, 1);
      ctx.fillRect(x + 4, y + 21, w - 8, 1);
      // Vertical wooden fence posts spaced every half tile (16px)
      const postCount = prop.w * 2;
      for (let i = 0; i <= postCount; i++) {
        const px = x + i * 16 - 3;
        if (px < x || px + 7 > x + w + 2) continue;
        ctx.fillStyle = "#3B2414";
        ctx.fillRect(px, y + 5, 7, 24);
        ctx.fillStyle = "#915B2E";
        ctx.fillRect(px + 1, y + 6, 5, 22);
        ctx.fillStyle = "#BE834D";
        ctx.fillRect(px + 1, y + 6, 2, 20);
        ctx.fillStyle = "#D69E66";
        ctx.fillRect(px + 1, y + 6, 5, 2); // sunlit post cap
        // Occasional lush little green vine/tuft at post base
        if ((prop.tx + i) % 3 === 0) {
          ctx.fillStyle = "#2E6A34";
          ctx.fillRect(px - 1, y + 24, 5, 4);
          ctx.fillStyle = "#4D9A48";
          ctx.fillRect(px, y + 23, 3, 3);
        }
      }
      return;
    }

    // === PEDAGANG PESISIR (PAINTERLY COASTAL WARUNG SPRITE!) ===
    case "coastal_merchant": {
      ctx.fillStyle = "rgba(18, 12, 8, 0.28)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 4, w * 0.48, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("coastal_merchant", 138, 130, 4);
      return;
    }

    // === MULUT GUA TAMBANG (PAINTERLY MOSSY MINE ENTRANCE SPRITE!) ===
    case "cave_entrance": {
      ctx.fillStyle = "rgba(12, 10, 14, 0.34)";
      ctx.beginPath();
      ctx.ellipse(x + w / 2, y + h - 4, w * 0.52, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("cave_entrance", 160, 122, 4);
      return;
    }

    case "cave_ladder_up": {
      ctx.fillStyle = "#7D4E24";
      ctx.fillRect(x + 7, y + 2, 4, 28);
      ctx.fillRect(x + 21, y + 2, 4, 28);
      ctx.fillStyle = "#B07A46";
      for (let ry = 6; ry <= 24; ry += 6) {
        ctx.fillRect(x + 9, y + ry, 14, 3);
      }
      return;
    }

    case "cave_ladder_down": {
      // Dark rocky opening + glowing ladder leading deeper
      ctx.fillStyle = "#090A0F";
      ctx.fillRect(x + 4, y + 4, 24, 24);
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x + 4, y + 4, 24, 24);
      ctx.fillStyle = "#B07A46";
      ctx.fillRect(x + 9, y + 6, 3, 20);
      ctx.fillRect(x + 20, y + 6, 3, 20);
      ctx.fillRect(x + 10, y + 10, 12, 2);
      ctx.fillRect(x + 10, y + 16, 12, 2);
      ctx.fillRect(x + 10, y + 22, 12, 2);
      return;
    }

    case "cave_elevator": {
      ctx.fillStyle = "#334155";
      ctx.fillRect(x + 3, y + 2, 26, 28);
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(x + 6, y + 6, 20, 22);
      // Iron bars
      ctx.fillStyle = "#94A3B8";
      ctx.fillRect(x + 10, y + 6, 2, 22);
      ctx.fillRect(x + 15, y + 6, 2, 22);
      ctx.fillRect(x + 20, y + 6, 2, 22);
      // Glowing indicator lamp
      ctx.fillStyle = "#4ADE80";
      ctx.fillRect(x + 13, y + 2, 6, 3);
      return;
    }

    case "cave_chest": {
      ctx.fillStyle = "rgba(0,0,0,0.35)";
      ctx.fillRect(x + 4, y + 24, 24, 6);
      ctx.fillStyle = prop.opened ? "#5C3A21" : "#8C5226";
      ctx.fillRect(x + 5, y + 9, 22, 17);
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(x + 5, y + 9, 22, 3);
      ctx.fillRect(x + 14, y + 14, 4, 5);
      if (!prop.opened && Math.sin(timeSec * 5) > 0) {
        ctx.fillStyle = "#FEF08A";
        ctx.fillRect(x + 24, y + 5, 4, 4);
      }
      return;
    }

    case "cave_torch": {
      ctx.fillStyle = "#475569";
      ctx.fillRect(x + 13, y + 12, 6, 16);
      if (prop.lit !== false) {
        const flick = Math.sin(timeSec * 14 + prop.tx) * 1.5;
        ctx.fillStyle = "#F97316";
        ctx.fillRect(x + 11, y + 5 + flick, 10, 9);
        ctx.fillStyle = "#FEF08A";
        ctx.fillRect(x + 13, y + 7 + flick, 6, 5);
      }
      return;
    }

    case "signpost": {
      ctx.fillStyle = "rgba(18, 12, 8, 0.22)";
      ctx.fillRect(x + 10, y + 26, 12, 4);
      ctx.fillStyle = "#6B4223";
      ctx.fillRect(x + 14, y + 14, 4, 14);
      ctx.fillStyle = "#B07A46";
      ctx.fillRect(x + 5, y + 6, 22, 11);
      ctx.fillStyle = "#4A2E1A";
      ctx.fillRect(x + 8, y + 9, 16, 2);
      ctx.fillRect(x + 8, y + 13, 12, 2);
      return;
    }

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

    case "tree_cemara": {
      const sway = Math.sin(timeSec * 1.8 + prop.tx) * 1.1;
      ctx.fillStyle = "rgba(18, 12, 8, 0.26)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 28, 15, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#5C3A21";
      ctx.fillRect(x + 13, y + 12, 6, 16);
      ctx.fillStyle = "#1B4D3E";
      ctx.beginPath();
      ctx.moveTo(x + 16 + sway, y - 34);
      ctx.lineTo(x + 34, y + 14);
      ctx.lineTo(x - 2, y + 14);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#2E6F56";
      ctx.beginPath();
      ctx.moveTo(x + 16 + sway, y - 34);
      ctx.lineTo(x + 28, y - 4);
      ctx.lineTo(x + 4, y - 4);
      ctx.closePath();
      ctx.fill();
      return;
    }

    case "tea_bush": {
      ctx.fillStyle = "rgba(18, 12, 8, 0.22)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 26, 14, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#166534";
      ctx.fillRect(x + 4, y + 10, 24, 16);
      ctx.fillStyle = "#22C55E";
      ctx.fillRect(x + 6, y + 7, 20, 12);
      if (prop.hasFruit) {
        ctx.fillStyle = "#BEF264";
        ctx.fillRect(x + 9, y + 8, 4, 4);
        ctx.fillRect(x + 18, y + 10, 4, 4);
        ctx.fillRect(x + 13, y + 14, 4, 3);
      }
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
      ctx.fillStyle = "rgba(18, 12, 8, 0.22)";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 27, 13, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      drawGroundedSprite("rock", 32, 32, 0);
      return;

    // === PROGRESSIVE CAVE ORE VEINS ===
    case "ore_coal":
      drawOreNode(ctx, x, y, "#4B5563", "#111827", "#374151", timeSec, prop.tx);
      return;
    case "ore_copper":
      drawOreNode(ctx, x, y, "#57534E", "#D97706", "#FDBA74", timeSec, prop.tx + prop.ty);
      return;
    case "ore_iron":
      drawOreNode(ctx, x, y, "#475569", "#CBD5E1", "#F8FAFC", timeSec, prop.tx * 2);
      return;
    case "ore_gold":
      drawOreNode(ctx, x, y, "#52525B", "#EAB308", "#FEF08A", timeSec, prop.ty * 3);
      return;
    case "ore_pamor":
      drawOreNode(ctx, x, y, "#312E81", "#A855F7", "#67E8F9", timeSec, prop.tx + prop.ty * 2);
      return;
    case "ore_gem":
      drawOreNode(ctx, x, y, "#334155", "#10B981", "#A7F3D0", timeSec, prop.tx * 3);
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

    case "seashell":
      ctx.fillStyle = "#F9A8D4";
      ctx.beginPath();
      ctx.ellipse(x + 16, y + 18, 7, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FDF2F8";
      ctx.fillRect(x + 13, y + 15, 5, 3);
      return;

    case "mushroom":
      ctx.fillStyle = "#F4E7CF";
      ctx.fillRect(x + 13, y + 18, 6, 7);
      ctx.fillStyle = "#B45309";
      ctx.fillRect(x + 9, y + 12, 14, 7);
      ctx.fillStyle = "#FEF3C7";
      ctx.fillRect(x + 12, y + 14, 3, 2);
      ctx.fillRect(x + 18, y + 15, 2, 2);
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

function drawHorseMount(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: GameState["player"]["dir"],
  moving: boolean,
  animTime: number,
): void {
  const gallop = moving ? Math.abs(Math.sin(animTime * 1.1)) * 3.2 : Math.sin(animTime * 0.2) * 0.5;
  const tilt = moving ? Math.sin(animTime * 1.1) * 0.06 : 0;
  const horseImg = getSprite("horse_side");

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y + 6 - gallop));
  ctx.rotate(tilt);

  if (horseImg) {
    // Flip horizontally when facing left (or slightly angle/compress when heading up/down while staying crisp painterly pixel-art!)
    if (dir === "left") {
      ctx.scale(-1, 1);
      ctx.drawImage(horseImg, -29, -40, 58, 43);
    } else if (dir === "right") {
      ctx.drawImage(horseImg, -29, -40, 58, 43);
    } else if (dir === "up") {
      ctx.drawImage(horseImg, -24, -40, 48, 42);
    } else {
      ctx.scale(-1, 1);
      ctx.drawImage(horseImg, -24, -40, 48, 42);
    }
  }
  ctx.restore();
}

function drawPlayer(ctx: CanvasRenderingContext2D, state: GameState, timeSec: number): void {
  const { x, y, dir, moving, animTime, actionTimer, actionTool, activeWeaponId, mounted, invulnTimer, appearance } =
    state.player;
  const bob = moving ? Math.abs(Math.sin(animTime)) * (mounted ? 3.2 : 1.6) : Math.sin(timeSec * 2.5) * 0.4;
  const tilt = moving && !mounted ? Math.sin(animTime) * 0.035 : 0;

  if (invulnTimer > 0 && Math.floor(timeSec * 16) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  ctx.fillStyle = "rgba(18, 12, 8, 0.34)";
  ctx.beginPath();
  ctx.ellipse(x, y + 6, mounted ? 21 : 10, mounted ? 6 : 4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (mounted) {
    drawHorseMount(ctx, x, y, dir, moving, animTime);
  }

  ctx.save();
  const riderOffsetX = mounted ? (dir === "left" ? 3 : dir === "right" ? -3 : 0) : 0;
  const riderOffsetY = mounted ? -13 : 5;
  ctx.translate(x + riderOffsetX, y + riderOffsetY - bob);
  ctx.rotate(tilt);
  drawCustomFarmer(ctx, 0, 0, dir, mounted ? false : moving, animTime, appearance, 1);
  ctx.restore();
  ctx.globalAlpha = 1;

  // Sword Slash Arc Animation (colored dynamically by sword material!)
  if (actionTimer > 0 && actionTool === "pedang") {
    const weaponDef = activeWeaponId ? ITEMS[activeWeaponId] : null;
    const bladeColor = weaponDef?.weaponStats?.bladeColor ?? "#E2E8F0";
    const glowColor = weaponDef?.weaponStats?.glowColor ?? "#FEF08A";
    const prog = 1 - actionTimer / 0.24; // 0..1
    const baseAngle =
      dir === "right" ? 0 : dir === "down" ? Math.PI / 2 : dir === "left" ? Math.PI : -Math.PI / 2;
    const startA = baseAngle - 1.05;
    const curA = startA + prog * 2.1;

    ctx.save();
    ctx.translate(x, y - 10);
    // Glowing crescent trail
    ctx.strokeStyle = glowColor;
    ctx.lineWidth = 7;
    ctx.globalAlpha = Math.max(0, 0.72 - prog * 0.65);
    ctx.beginPath();
    ctx.arc(0, 0, 22, startA, curA);
    ctx.stroke();

    // Crisp sword blade sweeping through arc
    ctx.globalAlpha = 1;
    ctx.rotate(curA);
    ctx.fillStyle = "#5C3A21";
    ctx.fillRect(6, -2, 6, 4);
    ctx.fillStyle = "#D99B26";
    ctx.fillRect(11, -5, 3, 10);
    ctx.fillStyle = bladeColor;
    ctx.fillRect(14, -2.5, 19, 5);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(16, -1, 14, 1.5);
    ctx.restore();
  } else if (actionTimer > 0 && actionTool) {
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

function drawMonster(ctx: CanvasRenderingContext2D, m: MonsterEntity, timeSec: number): void {
  const bounce = Math.abs(Math.sin(timeSec * 4.5 + m.x * 0.1)) * 3;
  ctx.fillStyle = "rgba(10, 8, 12, 0.34)";
  ctx.beginPath();
  ctx.ellipse(m.x, m.y + 5, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  if (m.hitFlash > 0) {
    ctx.fillStyle = "#FFFFFF";
    ctx.beginPath();
    ctx.arc(m.x, m.y - 5 - bounce, 10, 0, Math.PI * 2);
    ctx.fill();
  } else {
    const mx = Math.round(m.x);
    const my = Math.round(m.y - bounce);
    switch (m.kind) {
      case "slime_hijau":
      case "slime_gua": {
        const body = m.kind === "slime_hijau" ? "#22C55E" : "#3B82F6";
        const hi = m.kind === "slime_hijau" ? "#86EFAC" : "#93C5FD";
        const dark = m.kind === "slime_hijau" ? "#15803D" : "#1D4ED8";
        ctx.fillStyle = dark;
        ctx.fillRect(mx - 9, my - 9, 18, 13);
        ctx.fillStyle = body;
        ctx.fillRect(mx - 8, my - 11, 16, 13);
        ctx.fillStyle = hi;
        ctx.fillRect(mx - 5, my - 9, 5, 3);
        // Cute/fierce slime eyes
        ctx.fillStyle = "#0F172A";
        ctx.fillRect(mx - 4, my - 5, 2, 3);
        ctx.fillRect(mx + 2, my - 5, 2, 3);
        break;
      }
      case "kelelawar": {
        const wing = Math.sin(timeSec * 16 + m.x) * 4;
        ctx.fillStyle = "#4C1D95";
        ctx.fillRect(mx - 14, my - 14 + wing, 9, 5);
        ctx.fillRect(mx + 5, my - 14 + wing, 9, 5);
        ctx.fillStyle = "#1E1B4B";
        ctx.fillRect(mx - 6, my - 16, 12, 11);
        ctx.fillStyle = "#F43F5E";
        ctx.fillRect(mx - 3, my - 13, 2, 2);
        ctx.fillRect(mx + 2, my - 13, 2, 2);
        break;
      }
      case "laba_batu": {
        ctx.fillStyle = "#334155";
        // Legs
        ctx.fillRect(mx - 13, my - 5, 26, 2);
        ctx.fillRect(mx - 12, my - 1, 24, 2);
        // Armored shell
        ctx.fillStyle = "#475569";
        ctx.fillRect(mx - 8, my - 10, 16, 11);
        ctx.fillStyle = "#94A3B8";
        ctx.fillRect(mx - 5, my - 9, 10, 4);
        ctx.fillStyle = "#EF4444";
        ctx.fillRect(mx - 4, my - 4, 2, 2);
        ctx.fillRect(mx + 2, my - 4, 2, 2);
        break;
      }
      case "golem_batu": {
        ctx.fillStyle = "#44403C";
        ctx.fillRect(mx - 11, my - 22, 22, 22);
        ctx.fillStyle = "#78716C";
        ctx.fillRect(mx - 9, my - 20, 18, 12);
        ctx.fillStyle = "#F59E0B";
        ctx.fillRect(mx - 4, my - 14, 8, 4); // glowing core eyes
        break;
      }
      case "roh_gua": {
        const hover = Math.sin(timeSec * 4 + m.x) * 3;
        ctx.fillStyle = "rgba(168, 85, 247, 0.35)";
        ctx.beginPath();
        ctx.arc(mx, my - 12 + hover, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#7E22CE";
        ctx.fillRect(mx - 7, my - 20 + hover, 14, 16);
        ctx.fillStyle = "#67E8F9";
        ctx.fillRect(mx - 4, my - 15 + hover, 3, 3);
        ctx.fillRect(mx + 2, my - 15 + hover, 3, 3);
        break;
      }
    }
  }

  if (m.hp < m.maxHp) {
    ctx.fillStyle = "#1C1917";
    ctx.fillRect(m.x - 10, m.y - 24, 20, 3.5);
    ctx.fillStyle = "#EF4444";
    ctx.fillRect(m.x - 10, m.y - 24, Math.max(0, m.hp / m.maxHp) * 20, 3.5);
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

  if (state.scene === "gua") {
    // Deep dramatic cavern shadow (gets slightly moodier on deeper floors!)
    darkness = Math.min(0.68, 0.52 + state.cave.currentFloor * 0.01);
    tint = `rgba(9, 10, 20, ${darkness.toFixed(3)})`;
  } else if (state.scene === "rumah") {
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

  if (darkness > 0.08 || state.scene === "rumah" || state.scene === "gua") {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const pulse = 1 + Math.sin(timeSec * 5) * 0.04;

    const addLight = (lx: number, ly: number, radius: number, strength: number, rgb = "255, 200, 95") => {
      const grad = ctx.createRadialGradient(lx, ly, 4, lx, ly, radius * pulse);
      grad.addColorStop(0, `rgba(${rgb}, ${strength})`);
      grad.addColorStop(0.55, `rgba(${rgb}, ${(strength * 0.36).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, radius * pulse, 0, Math.PI * 2);
      ctx.fill();
    };

    // Player personal lantern glow inside Cave!
    if (state.scene === "gua") {
      addLight(state.player.x, state.player.y - 6, 108, 0.56);
    }

    const activeProps = getActiveProps(state);
    for (const prop of activeProps) {
      if (prop.scene !== state.scene) continue;
      if ((prop.kind === "lantern" || prop.kind === "cave_torch") && prop.lit !== false && darkness > 0.08) {
        addLight(prop.tx * TILE_SIZE + 16, prop.ty * TILE_SIZE + 10, 84, 0.48);
      } else if (prop.kind === "forge" && darkness > 0.08) {
        addLight((prop.tx + 1) * TILE_SIZE + 16, (prop.ty + 2.4) * TILE_SIZE, 66, 0.36);
      } else if (prop.kind === "house_door" && darkness > 0.08) {
        addLight((prop.tx + 2.5) * TILE_SIZE, (prop.ty + 2.5) * TILE_SIZE, 88, 0.28);
      } else if (prop.kind === "tungku") {
        addLight((prop.tx + 0.8) * TILE_SIZE, (prop.ty + 1.2) * TILE_SIZE, 78, 0.28);
      } else if (prop.kind === "ore_pamor") {
        addLight(prop.tx * TILE_SIZE + 16, prop.ty * TILE_SIZE + 16, 40, 0.32, "168, 85, 247");
      } else if (prop.kind === "cave_chest" && !prop.opened) {
        addLight(prop.tx * TILE_SIZE + 16, prop.ty * TILE_SIZE + 16, 54, 0.42, "250, 204, 21");
      }
    }
    ctx.restore();
  }
}
