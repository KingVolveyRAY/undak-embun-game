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

/**
 * Renders the player's customized Nusantara 16-bit pixel-art character with dark espresso pixel outlines,
 * shading, animated walk stride, hair, hat, shirt & woven golden sash.
 * Anchored at feet center (0, 0), ~28px wide x 38px tall at scale=1.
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
  const step = moving ? Math.sin(animTime * 1.15) : 0;
  const leftLegY = step > 0.25 ? -2 : 0;
  const rightLegY = step < -0.25 ? -2 : 0;
  const armSwing = moving ? Math.sin(animTime * 1.15) * 1.8 : 0;

  const OUT = "#2B1910";
  const skin = app.skinColor;
  const skinDark = shadeHex(skin, 0.84);
  const hair = app.hairColor;
  const hairHi = shadeHex(hair, 1.28);
  const shirt = app.shirtColor;
  const shirtDark = shadeHex(shirt, 0.76);
  const shirtHi = shadeHex(shirt, 1.18);
  const pants = app.pantsColor;
  const pantsDark = shadeHex(pants, 0.75);

  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  if (scale !== 1) ctx.scale(scale, scale);

  // Pixel grid helper on 1.5px chunky pixel units so proportions match `player_down.png` (30x39)
  const P = 1.5;
  const px = (gx: number, gy: number, gw: number, gh: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(Math.round(gx * P), Math.round(gy * P), Math.round(gw * P), Math.round(gh * P));
  };

  // === 1. LEGS & SANDALS / BOOTS ===
  if (dir === "left" || dir === "right") {
    const flip = dir === "left" ? -1 : 1;
    ctx.save();
    ctx.scale(flip, 1);
    const lOff = Math.round(step * 2);
    // Back leg
    px(-3 - lOff, -6, 4, 6, OUT);
    px(-2 - lOff, -5, 2, 4, pantsDark);
    // Front leg
    px(-1 + lOff, -6, 5, 6, OUT);
    px(0 + lOff, -5, 3, 4, pants);
    px(0 + lOff, -2, 3, 1, "#4A2E1A");
    ctx.restore();
  } else {
    // Left leg
    px(-5, -6 + leftLegY * 0.5, 5, 6, OUT);
    px(-4, -5 + leftLegY * 0.5, 3, 4, pants);
    px(-4, -2 + leftLegY * 0.5, 3, 1, "#4A2E1A");
    // Right leg
    px(0, -6 + rightLegY * 0.5, 5, 6, OUT);
    px(1, -5 + rightLegY * 0.5, 3, 4, pants);
    px(1, -2 + rightLegY * 0.5, 3, 1, "#4A2E1A");
    // Pants belt join
    px(-4, -7, 8, 2, pantsDark);
  }

  // === 2. TORSO / NUSANTARA TUNIC + GOLDEN SASH ===
  if (dir === "left" || dir === "right") {
    px(-5, -15, 10, 9, OUT);
    px(-4, -14, 8, 7, shirt);
    px(-4, -14, 8, 2, shirtHi);
    px(-4, -8, 8, 1, shirtDark);
    // Woven golden sash
    px(-4, -10, 8, 2, "#E8B44C");
    px(-4, -9, 8, 1, "#C98A1A");
    // Side arm swinging
    const ay = Math.round(armSwing * 0.5);
    px(-2 + ay, -13, 4, 6, OUT);
    px(-1 + ay, -12, 2, 3, shirtHi);
    px(-1 + ay, -9, 2, 2, skin);
  } else {
    px(-6, -15, 12, 9, OUT);
    px(-5, -14, 10, 7, shirt);
    px(-5, -14, 10, 2, shirtHi);
    px(-5, -8, 10, 1, shirtDark);
    // Woven Nusantara golden waist sash
    px(-5, -10, 10, 2, "#E8B44C");
    px(-5, -9, 10, 1, "#C98A1A");
    // Collar detail (front only)
    if (dir === "down") {
      px(-2, -14, 4, 2, skinDark);
    }
    // Left & right arms
    px(-8, -14 - Math.round(armSwing * 0.4), 3, 6, OUT);
    px(-7, -13 - Math.round(armSwing * 0.4), 2, 2, shirt);
    px(-7, -11 - Math.round(armSwing * 0.4), 2, 2, skin);

    px(5, -14 + Math.round(armSwing * 0.4), 3, 6, OUT);
    px(5, -13 + Math.round(armSwing * 0.4), 2, 2, shirt);
    px(5, -11 + Math.round(armSwing * 0.4), 2, 2, skin);
  }

  // === 3. BACK HAIR (FOR LONG HAIR STYLES BEHIND HEAD) ===
  if (app.hatStyle !== "kerudung" && (app.hairStyle === "panjang" || app.hairStyle === "ikal")) {
    px(-6, -21, 12, 10, OUT);
    px(-5, -20, 10, 8, hair);
  }

  // === 4. HEAD & EXPRESSIVE FACE ===
  px(-6, -23, 12, 9, OUT);
  px(-5, -22, 10, 7, skin);
  px(-5, -16, 10, 1, skinDark);

  if (dir === "down") {
    // Sparkling dark eyes + white glint + warm rosy cheeks
    px(-3, -20, 2, 3, "#1D120C");
    px(-3, -20, 1, 1, "#FFFFFF");
    px(1, -20, 2, 3, "#1D120C");
    px(1, -20, 1, 1, "#FFFFFF");
    px(-4, -17, 2, 1, "#E07A68");
    px(2, -17, 2, 1, "#E07A68");
  } else if (dir === "left") {
    px(-4, -20, 2, 3, "#1D120C");
    px(-4, -20, 1, 1, "#FFFFFF");
    px(-4, -17, 1, 1, "#E07A68");
  } else if (dir === "right") {
    px(2, -20, 2, 3, "#1D120C");
    px(3, -20, 1, 1, "#FFFFFF");
    px(3, -17, 1, 1, "#E07A68");
  }

  // === 5. HAIR & HEADGEAR (NUSANTARA STYLES!) ===
  if (app.hatStyle === "kerudung") {
    // Graceful Nusantara Kerudung framing face and shoulders
    const kMain = shirtHi;
    const kDark = shirtDark;
    px(-7, -24, 14, 11, OUT);
    px(-6, -23, 12, 9, kMain);
    px(-6, -15, 12, 2, kDark);
    if (dir === "down") {
      // Re-expose warm face oval cleanly
      px(-4, -21, 8, 6, skin);
      px(-3, -20, 2, 3, "#1D120C");
      px(-3, -20, 1, 1, "#FFFFFF");
      px(1, -20, 2, 3, "#1D120C");
      px(1, -20, 1, 1, "#FFFFFF");
      px(-4, -17, 1, 1, "#E07A68");
      px(3, -17, 1, 1, "#E07A68");
    } else if (dir === "left") {
      px(-5, -21, 5, 6, skin);
      px(-4, -20, 2, 3, "#1D120C");
      px(-4, -20, 1, 1, "#FFFFFF");
    } else if (dir === "right") {
      px(0, -21, 5, 6, skin);
      px(2, -20, 2, 3, "#1D120C");
      px(3, -20, 1, 1, "#FFFFFF");
    }
  } else {
    // Hair layer
    if (dir === "up") {
      px(-6, -24, 12, 10, OUT);
      px(-5, -23, 10, 8, hair);
      px(-4, -22, 8, 2, hairHi);
    } else {
      // Top bangs & side locks
      px(-6, -24, 12, 4, OUT);
      px(-5, -23, 10, 2, hair);
      px(-4, -23, 6, 1, hairHi);
      if (app.hairStyle === "belah") {
        px(-5, -21, 3, 2, hair);
        px(2, -21, 3, 2, hair);
      } else if (app.hairStyle === "panjang") {
        px(-6, -21, 2, 8, hair);
        px(4, -21, 2, 8, hair);
      } else if (app.hairStyle === "cepol") {
        px(-3, -27, 6, 4, OUT);
        px(-2, -26, 4, 3, hair);
        px(-1, -26, 2, 1, hairHi);
      } else if (app.hairStyle === "ikal") {
        px(-7, -23, 2, 5, hair);
        px(5, -23, 2, 5, hair);
        px(-5, -25, 10, 2, hair);
      }
    }

    // Headgear overlay!
    if (app.hatStyle === "caping") {
      // Iconic golden woven conical Caping Bambu!
      px(-10, -22, 20, 2, OUT);
      px(-9, -23, 18, 2, "#8C5E26");
      px(-7, -24, 14, 2, "#C9922E");
      px(-5, -26, 10, 2, "#E8B954");
      px(-3, -27, 6, 2, "#F5D98B");
      px(-1, -28, 2, 2, OUT);
      px(-9, -22, 18, 1, "#A8742D");
    } else if (app.hatStyle === "peci") {
      // Classic velvet black Nusantara Peci with gold trim
      px(-6, -26, 12, 5, OUT);
      px(-5, -25, 10, 3, "#1E1E24");
      px(-4, -25, 8, 1, "#3A3A46");
      px(-5, -22, 10, 1, "#E8B44C");
    } else if (app.hatStyle === "iket") {
      // Traditional Sundanese Batik Iket headband with side knot!
      px(-6, -25, 12, 4, OUT);
      px(-5, -24, 10, 2, "#7C3A1E");
      px(-4, -24, 2, 1, "#E8B44C");
      px(0, -24, 2, 1, "#E8B44C");
      px(3, -24, 2, 1, "#E8B44C");
      px(5, -25, 3, 3, "#9C4327");
    }
  }

  ctx.restore();
}
