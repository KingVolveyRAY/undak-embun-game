import type { Direction, HairStyle, HatStyle, PlayerAppearance } from "./types";

export const DEFAULT_APPEARANCE: PlayerAppearance = {
  skinColor: "#E8B88F",
  hairStyle: "pendek",
  hairColor: "#261B15",
  hatStyle: "caping",
  shirtColor: "#245A40",
  pantsColor: "#3D3129",
};

export const SKIN_PALETTES = [
  { id: "cerah", label: "Kuning Langsat", hex: "#F5D0B1" },
  { id: "hangat", label: "Sawo Cerah", hex: "#E8B88F" },
  { id: "matang", label: "Sawo Matang", hex: "#D1996C" },
  { id: "gelap", label: "Cokelat Hangat", hex: "#B0774D" },
  { id: "pekat", label: "Eksotis Nusantara", hex: "#855233" },
];

export const HAIR_COLORS = [
  { label: "Hitam Legam", hex: "#261B15" },
  { label: "Cokelat Kopi", hex: "#5A3825" },
  { label: "Kastanye", hex: "#8A4A28" },
  { label: "Emas Padi", hex: "#C99432" },
  { label: "Merah Bata", hex: "#9E3626" },
  { label: "Perak Senja", hex: "#94A3B8" },
];

export const SHIRT_COLORS = [
  { label: "Hijau Pandan", hex: "#245A40" },
  { label: "Merah Batik", hex: "#9C3A2B" },
  { label: "Biru Nila", hex: "#2E5A88" },
  { label: "Kuning Kunyit", hex: "#C98A1A" },
  { label: "Cokelat Soga", hex: "#7A4C2C" },
  { label: "Ungu Terong", hex: "#6D3B82" },
  { label: "Putih Gading", hex: "#E6DBC8" },
];

export const PANTS_COLORS = [
  { label: "Cokelat Gelap", hex: "#3D3129" },
  { label: "Hitam Kain", hex: "#242428" },
  { label: "Biru Denim", hex: "#354F6B" },
  { label: "Hijau Lumut", hex: "#3B4F36" },
  { label: "Krem Katun", hex: "#8C7558" },
];

export const HAT_OPTIONS: Array<{ id: HatStyle; label: string }> = [
  { id: "caping", label: "Caping Bambu" },
  { id: "iket", label: "Iket Sunda" },
  { id: "peci", label: "Peci Nusantara" },
  { id: "kerudung", label: "Kerudung" },
  { id: "none", label: "Tanpa Topi" },
];

export const HAIR_STYLE_OPTIONS: Array<{ id: HairStyle; label: string }> = [
  { id: "pendek", label: "Pendek Rapi" },
  { id: "belah", label: "Belah Tengah" },
  { id: "panjang", label: "Panjang Terurai" },
  { id: "cepol", label: "Sanggul / Cepol" },
  { id: "ikal", label: "Ikal Tebal" },
];

function shadeHex(hex: string, factor: number): string {
  const clean = hex.replace("#", "");
  const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((num & 255) * factor)));
  return `rgb(${r},${g},${b})`;
}

export const FARMER_FRAME_W = 32;
export const FARMER_FRAME_H = 42;

/**
 * Renders the player's customized Nusantara 16-bit pixel-art character matching
 * the exact 16x21 -> 32x42 proportions, soft rounded shading, and warm espresso
 * outlines of `player_down.png` and `npc_*.png` (zero mixels!).
 * Anchored at feet center (x, y).
 */
export function drawCustomFarmer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: Direction,
  moving: boolean,
  animTime: number,
  appearance: PlayerAppearance,
  scale = 1,
): void {
  const app = appearance || DEFAULT_APPEARANCE;
  const phase = moving ? Math.sin(animTime * 1.15) : 0;
  const stride = phase > 0.3 ? 1 : phase < -0.3 ? -1 : 0;
  const bob = stride !== 0 ? -1 : 0;

  const OUT = "#2F1B10";
  const skin = app.skinColor;
  const skinHi = shadeHex(skin, 1.09);
  const skinMid = shadeHex(skin, 0.92);
  const skinDk = shadeHex(skin, 0.8);
  const hair = app.hairColor;
  const hairHi = shadeHex(hair, 1.32);
  const hairDk = shadeHex(hair, 0.76);
  const shirt = app.shirtColor;
  const shirtHi = shadeHex(shirt, 1.18);
  const shirtDk = shadeHex(shirt, 0.76);
  const pants = app.pantsColor;
  const pantsHi = shadeHex(pants, 1.16);
  const pantsDk = shadeHex(pants, 0.74);

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (scale !== 1) ctx.scale(scale, scale);

  // Exact 2px logical pixel grid matching 32x42 native villager sprites (origin at feet center: gx=-8..+7, gy=-21..0)
  const P = 2;
  const p = (gx: number, gy: number, gw: number, gh: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(gx * P, gy * P, gw * P, gh * P);
  };

  // === 1. LEGS & SANDALS (rounded hem & stepping stride) ===
  if (dir === "left" || dir === "right") {
    const flip = dir === "left" ? -1 : 1;
    ctx.save();
    ctx.scale(flip, 1);
    const backOff = -stride;
    const frontOff = stride;
    // Back leg
    p(-2 + backOff, -4, 3, 3, OUT);
    p(-1 + backOff, -4, 1, 2, pantsDk);
    // Front leg
    p(-1 + frontOff, -5, 4, 4, OUT);
    p(0 + frontOff, -4, 2, 2, pants);
    p(0 + frontOff, -4, 1, 2, pantsHi);
    p(0 + frontOff, -2, 2, 1, "#5A3820"); // leather sandal
    ctx.restore();
  } else {
    const lShort = stride > 0 ? 1 : 0;
    const rShort = stride < 0 ? 1 : 0;
    // Left leg (anchored cleanly at waist so stride never leaves a gap!)
    p(-4, -5, 4, 4 - lShort, OUT);
    p(-3, -4, 2, 2 - lShort, pants);
    p(-3, -4, 1, 2 - lShort, pantsHi);
    p(-3, -2 - lShort, 2, 1, "#5A3820");
    // Right leg
    p(0, -5, 4, 4 - rShort, OUT);
    p(1, -4, 2, 2 - rShort, pants);
    p(1, -4, 1, 2 - rShort, pantsHi);
    p(1, -2 - rShort, 2, 1, "#5A3820");
    // Waist bridge
    p(-3, -5, 6, 1, pantsDk);
  }

  // === 2. TORSO / ROUNDED NUSANTARA TUNIC + GOLDEN SASH ===
  const ty = bob;
  if (dir === "left" || dir === "right") {
    const flip = dir === "left" ? -1 : 1;
    ctx.save();
    ctx.scale(flip, 1);
    // Tunic silhouette (soft rounded shoulders)
    p(-3, -11 + ty, 7, 6, OUT);
    p(-4, -10 + ty, 9, 4, OUT);
    p(-3, -10 + ty, 7, 4, shirt);
    p(-2, -10 + ty, 5, 1, shirtHi);
    p(-3, -7 + ty, 7, 1, shirtDk);
    // Woven golden waist sash
    p(-3, -8 + ty, 7, 1, "#E8B44C");
    p(-2, -8 + ty, 4, 1, "#F6D47A");
    // Swinging side arm
    const ax = stride;
    p(-1 + ax, -10 + ty, 3, 4, OUT);
    p(0 + ax, -9 + ty, 1, 2, shirtHi);
    p(0 + ax, -7 + ty, 1, 1, skin);
    ctx.restore();
  } else {
    // Rounded torso outline matching `player_down.png`
    p(-4, -11 + ty, 8, 6, OUT);
    p(-5, -10 + ty, 10, 4, OUT);
    p(-4, -10 + ty, 8, 4, shirt);
    p(-3, -10 + ty, 6, 1, shirtHi);
    p(-4, -7 + ty, 8, 1, shirtDk);
    // Golden batik sash
    p(-4, -8 + ty, 8, 1, "#E8B44C");
    p(-2, -8 + ty, 4, 1, "#F6D47A");
    // Subtle collar V-neck (front view)
    if (dir === "down") {
      p(-1, -10 + ty, 2, 1, skinMid);
    }
    // Left & right arms with soft hands
    const lArm = stride > 0 ? -1 : 0;
    const rArm = stride < 0 ? -1 : 0;
    p(-6, -10 + ty + lArm, 3, 4, OUT);
    p(-5, -9 + ty + lArm, 1, 1, shirtHi);
    p(-5, -8 + ty + lArm, 1, 1, skin);

    p(3, -10 + ty + rArm, 3, 4, OUT);
    p(4, -9 + ty + rArm, 1, 1, shirt);
    p(4, -8 + ty + rArm, 1, 1, skin);
  }

  // === 3. BACK HAIR (LONG / CURLY STYLES) ===
  if (app.hatStyle !== "kerudung" && (app.hairStyle === "panjang" || app.hairStyle === "ikal")) {
    p(-5, -15 + ty, 10, 6, OUT);
    p(-4, -14 + ty, 8, 5, hair);
    p(-4, -10 + ty, 8, 1, hairDk);
  }

  // === 4. SOFTLY ROUNDED HEAD & WARM EXPRESSIVE FACE ===
  p(-4, -17 + ty, 8, 7, OUT);
  p(-5, -16 + ty, 10, 5, OUT);
  p(-4, -16 + ty, 8, 5, skin);
  p(-3, -16 + ty, 6, 1, skinHi);
  p(-4, -12 + ty, 8, 1, skinMid);

  if (dir === "down") {
    // Expressive dark eyes with warm pixel highlight + rosy cheeks
    p(-3, -15 + ty, 2, 2, "#24140C");
    p(-3, -15 + ty, 1, 1, "#FFFFFF");
    p(1, -15 + ty, 2, 2, "#24140C");
    p(1, -15 + ty, 1, 1, "#FFFFFF");
    p(-4, -13 + ty, 1, 1, "#DF7A66");
    p(3, -13 + ty, 1, 1, "#DF7A66");
  } else if (dir === "left") {
    p(-3, -15 + ty, 2, 2, "#24140C");
    p(-3, -15 + ty, 1, 1, "#FFFFFF");
    p(-4, -13 + ty, 1, 1, "#DF7A66");
  } else if (dir === "right") {
    p(1, -15 + ty, 2, 2, "#24140C");
    p(2, -15 + ty, 1, 1, "#FFFFFF");
    p(3, -13 + ty, 1, 1, "#DF7A66");
  }

  // === 5. HAIR & NUSANTARA HEADGEAR ===
  if (app.hatStyle === "kerudung") {
    // Soft flowing Nusantara Kerudung matching `npc_bu_sari.png` warmth!
    const kMain = shirtHi;
    const kLt = shadeHex(shirt, 1.32);
    const kDk = shirtDk;
    p(-5, -18 + ty, 10, 8, OUT);
    p(-6, -16 + ty, 12, 5, OUT);
    p(-4, -17 + ty, 8, 6, kMain);
    p(-5, -16 + ty, 10, 5, kMain);
    p(-3, -17 + ty, 6, 1, kLt);
    p(-4, -11 + ty, 8, 1, kDk);
    if (dir === "down") {
      p(-3, -15 + ty, 6, 4, skin);
      p(-2, -15 + ty, 1, 2, "#24140C");
      p(1, -15 + ty, 1, 2, "#24140C");
      p(-3, -13 + ty, 1, 1, "#DF7A66");
      p(2, -13 + ty, 1, 1, "#DF7A66");
    } else if (dir === "left") {
      p(-4, -15 + ty, 4, 4, skin);
      p(-3, -15 + ty, 1, 2, "#24140C");
    } else if (dir === "right") {
      p(0, -15 + ty, 4, 4, skin);
      p(2, -15 + ty, 1, 2, "#24140C");
    }
  } else {
    if (dir === "up") {
      p(-4, -18 + ty, 8, 7, OUT);
      p(-5, -17 + ty, 10, 5, OUT);
      p(-4, -17 + ty, 8, 5, hair);
      p(-3, -17 + ty, 6, 2, hairHi);
      p(-4, -12 + ty, 8, 1, hairDk);
    } else {
      // Rounded bangs & side hair
      p(-4, -18 + ty, 8, 3, OUT);
      p(-5, -17 + ty, 10, 2, OUT);
      p(-4, -17 + ty, 8, 2, hair);
      p(-3, -17 + ty, 5, 1, hairHi);
      if (app.hairStyle === "belah") {
        p(-4, -15 + ty, 2, 2, hair);
        p(2, -15 + ty, 2, 2, hair);
      } else if (app.hairStyle === "panjang") {
        p(-5, -15 + ty, 2, 5, hair);
        p(3, -15 + ty, 2, 5, hair);
      } else if (app.hairStyle === "cepol") {
        p(-2, -20 + ty, 4, 3, OUT);
        p(-1, -19 + ty, 2, 2, hair);
        p(-1, -19 + ty, 1, 1, hairHi);
      } else if (app.hairStyle === "ikal") {
        p(-6, -16 + ty, 2, 4, hair);
        p(4, -16 + ty, 2, 4, hair);
        p(-4, -18 + ty, 8, 1, hair);
      }
    }

    // Authentic Nusantara Headgear (curved shading matching `player_down.png`!)
    if (app.hatStyle === "caping") {
      p(-7, -16 + ty, 14, 2, OUT);
      p(-6, -17 + ty, 12, 2, OUT);
      p(-4, -18 + ty, 8, 2, OUT);
      p(-2, -19 + ty, 4, 2, OUT);
      p(-1, -20 + ty, 2, 1, OUT);
      // Woven bamboo brim & crown shading
      p(-6, -16 + ty, 12, 1, "#8D5E24");
      p(-5, -17 + ty, 10, 1, "#C99230");
      p(-3, -18 + ty, 6, 1, "#E8BA56");
      p(-1, -19 + ty, 2, 1, "#F6DC8C");
      // Subtle woven stripe details
      p(-3, -17 + ty, 1, 1, "#A67326");
      p(2, -17 + ty, 1, 1, "#A67326");
    } else if (app.hatStyle === "peci") {
      p(-4, -19 + ty, 8, 4, OUT);
      p(-5, -18 + ty, 10, 2, OUT);
      p(-4, -18 + ty, 8, 2, "#24242C");
      p(-3, -18 + ty, 5, 1, "#3E3E4C");
      p(-4, -16 + ty, 8, 1, "#E8B44C");
    } else if (app.hatStyle === "iket") {
      // Traditional Sundanese Batik Iket with golden motif & cloth knot!
      p(-5, -18 + ty, 10, 3, OUT);
      p(-4, -18 + ty, 8, 2, "#873E22");
      p(-3, -18 + ty, 2, 1, "#E8B44C");
      p(1, -18 + ty, 2, 1, "#E8B44C");
      p(-4, -17 + ty, 8, 1, "#6A2E17");
      // Cloth knot tail on right side
      p(4, -19 + ty, 2, 2, OUT);
      p(4, -18 + ty, 2, 1, "#A84A28");
    }
  }

  ctx.restore();
}

/**
 * Bakes the customized farmer into a Phaser-ready 4x4 sprite sheet HTMLCanvasElement
 * (4 columns: idle, stepA, idle, stepB; 4 rows: down, up, left, right; 32x42 px per frame).
 */
export function buildFarmerSpriteSheetCanvas(appearance: PlayerAppearance): HTMLCanvasElement {
  const cols = 4;
  const rows = 4;
  const canvas = document.createElement("canvas");
  canvas.width = FARMER_FRAME_W * cols;
  canvas.height = FARMER_FRAME_H * rows;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.imageSmoothingEnabled = false;

  const dirs: Direction[] = ["down", "up", "left", "right"];
  // animTime values that trigger stride = 0, +1, 0, -1
  const animSamples = [
    { moving: false, t: 0 },
    { moving: true, t: 1.35 },
    { moving: false, t: 0 },
    { moving: true, t: 4.1 },
  ];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const fx = c * FARMER_FRAME_W + FARMER_FRAME_W / 2;
      const fy = (r + 1) * FARMER_FRAME_H - 1;
      const sample = animSamples[c];
      drawCustomFarmer(ctx, fx, fy, dirs[r], sample.moving, sample.t, appearance, 1);
    }
  }
  return canvas;
}
