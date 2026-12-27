import type Phaser from "phaser";
import type { CropId } from "../types";

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function addTex(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement): void {
  if (scene.textures.exists(key)) return;
  scene.textures.addCanvas(key, canvas);
}

/**
 * Registers crisp 16-bit procedural GPU textures (crops, ores, cave props, monsters,
 * shadows, radial lighting stamps, and wood fence segments) into Phaser's TextureManager once.
 */
export function registerProceduralTextures(scene: Phaser.Scene): void {
  // 1. Soft radial light cutout (for Phaser 4 RenderTexture.erase() in Cave & at Night!)
  {
    const [c, ctx] = makeCanvas(256, 256);
    const g = ctx.createRadialGradient(128, 128, 12, 128, 128, 126);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.55, "rgba(255,255,255,0.75)");
    g.addColorStop(0.85, "rgba(255,255,255,0.22)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    addTex(scene, "fx_light_cutout", c);
  }

  // 2. Warm golden torch / lantern additive halo
  {
    const [c, ctx] = makeCanvas(192, 192);
    const g = ctx.createRadialGradient(96, 96, 4, 96, 96, 94);
    g.addColorStop(0, "rgba(255, 224, 130, 0.55)");
    g.addColorStop(0.45, "rgba(251, 168, 56, 0.22)");
    g.addColorStop(1, "rgba(251, 146, 60, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 192, 192);
    addTex(scene, "fx_light_glow", c);
  }

  // 3. Soft ground contact shadow oval
  {
    const [c, ctx] = makeCanvas(64, 24);
    ctx.fillStyle = "rgba(18, 12, 8, 0.34)";
    ctx.beginPath();
    ctx.ellipse(32, 12, 30, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    addTex(scene, "fx_shadow", c);
  }

  // 4. Tilled Soil (dry & watered)
  for (const watered of [false, true]) {
    const [c, ctx] = makeCanvas(32, 32);
    ctx.fillStyle = watered ? "#3E2918" : "#6B492A";
    ctx.fillRect(2, 2, 28, 28);
    ctx.strokeStyle = watered ? "#291A0E" : "#4E331B";
    ctx.lineWidth = 2;
    ctx.strokeRect(2, 2, 28, 28);
    ctx.fillStyle = watered ? "#533822" : "#87603B";
    for (let fy = 6; fy <= 24; fy += 6) {
      ctx.fillRect(5, fy, 22, 3);
    }
    if (watered) {
      ctx.fillStyle = "rgba(147, 197, 253, 0.25)";
      ctx.fillRect(6, 7, 9, 1);
      ctx.fillRect(16, 19, 8, 1);
    }
    addTex(scene, watered ? "soil_tilled_wet" : "soil_tilled_dry", c);
  }

  // 5. All 7 Nusantara Crops x 4 Growth Stages (0=benih, 1=tunas, 2=rimbun, 3=panen)
  const cropPalettes: Record<CropId, { leaf: string; leafHi: string; fruit: string; fruitHi: string }> = {
    padi: { leaf: "#4D9A3F", leafHi: "#7BC950", fruit: "#EAB308", fruitHi: "#FEF08A" },
    cabai: { leaf: "#2D7A3A", leafHi: "#52B75E", fruit: "#DC2626", fruitHi: "#FCA5A5" },
    jagung: { leaf: "#3F8F3D", leafHi: "#6EC458", fruit: "#FACC15", fruitHi: "#FEF9C3" },
    kangkung: { leaf: "#1F7A4D", leafHi: "#3FB979", fruit: "#34D399", fruitHi: "#A7F3D0" },
    singkong: { leaf: "#4A7C38", leafHi: "#78B257", fruit: "#B47B48", fruitHi: "#E3B88C" },
    bawang: { leaf: "#368C4E", leafHi: "#64C47C", fruit: "#C026D3", fruitHi: "#F0ABFC" },
    terong: { leaf: "#2C6E42", leafHi: "#4EA668", fruit: "#6D28D9", fruitHi: "#C4B5FD" },
  };
  for (const [cropId, pal] of Object.entries(cropPalettes) as Array<[CropId, typeof cropPalettes.padi]>) {
    for (let stage = 0; stage <= 3; stage++) {
      const [c, ctx] = makeCanvas(32, 36);
      const OL = "#26180F";
      if (stage === 0) {
        // Planted seeds
        for (const [sx, sy] of [[10, 26], [19, 24], [14, 29]]) {
          ctx.fillStyle = OL;
          ctx.fillRect(sx - 1, sy - 1, 5, 4);
          ctx.fillStyle = "#E6CE9A";
          ctx.fillRect(sx, sy, 3, 2);
        }
      } else if (stage === 1) {
        // Sprouts
        for (const sx of [9, 16, 22]) {
          ctx.fillStyle = OL;
          ctx.fillRect(sx - 1, 20, 4, 11);
          ctx.fillStyle = pal.leaf;
          ctx.fillRect(sx, 21, 2, 9);
          ctx.fillStyle = pal.leafHi;
          ctx.fillRect(sx - 2, 19, 6, 3);
        }
      } else if (stage === 2) {
        // Growing stalks
        for (const [sx, sh] of [[8, 16], [15, 19], [22, 16]]) {
          ctx.fillStyle = OL;
          ctx.fillRect(sx - 2, 31 - sh, 6, sh);
          ctx.fillStyle = pal.leaf;
          ctx.fillRect(sx - 1, 32 - sh, 4, sh - 2);
          ctx.fillStyle = pal.leafHi;
          ctx.fillRect(sx - 3, 32 - sh, 8, 5);
        }
      } else {
        // Ripe lush harvestable crop!
        for (const [sx, sh] of [[7, 22], [15, 25], [23, 22]]) {
          ctx.fillStyle = OL;
          ctx.fillRect(sx - 2, 32 - sh, 6, sh);
          ctx.fillStyle = pal.leaf;
          ctx.fillRect(sx - 1, 33 - sh, 4, sh - 2);
          ctx.fillStyle = pal.leafHi;
          ctx.fillRect(sx - 3, 35 - sh, 8, 6);
        }
        // Bright ripe fruits / golden rice panicles
        for (const [fx, fy] of [[8, 11], [16, 8], [23, 12], [13, 18], [20, 19]]) {
          ctx.fillStyle = OL;
          ctx.fillRect(fx - 2, fy - 2, 7, 7);
          ctx.fillStyle = pal.fruit;
          ctx.fillRect(fx - 1, fy - 1, 5, 5);
          ctx.fillStyle = pal.fruitHi;
          ctx.fillRect(fx, fy, 2, 2);
        }
      }
      addTex(scene, `crop_${cropId}_${stage}`, c);
    }
  }

  // 6. Ore Veins (coal, copper, iron, gold, pamor, gem)
  const ores: Record<string, { rock: string; vein: string; shine: string }> = {
    ore_coal: { rock: "#3B3744", vein: "#141418", shine: "#52525B" },
    ore_copper: { rock: "#57534E", vein: "#D97706", shine: "#FDE68A" },
    ore_iron: { rock: "#52525B", vein: "#CBD5E1", shine: "#F8FAFC" },
    ore_gold: { rock: "#57534E", vein: "#FACC15", shine: "#FEF9C3" },
    ore_pamor: { rock: "#312E81", vein: "#A855F7", shine: "#F3E8FF" },
    ore_gem: { rock: "#1E293B", vein: "#06B6D4", shine: "#CFFAFE" },
  };
  for (const [key, o] of Object.entries(ores)) {
    const [c, ctx] = makeCanvas(32, 32);
    ctx.fillStyle = "#1F1815";
    ctx.fillRect(4, 9, 24, 19);
    ctx.fillRect(7, 6, 18, 22);
    ctx.fillStyle = o.rock;
    ctx.fillRect(6, 10, 20, 16);
    ctx.fillRect(8, 8, 16, 18);
    // Shaded rock facets
    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.fillRect(8, 8, 14, 5);
    // Metallic / gem veins
    for (const [vx, vy] of [[9, 12], [17, 10], [13, 18], [20, 17]]) {
      ctx.fillStyle = o.vein;
      ctx.fillRect(vx, vy, 5, 5);
      ctx.fillStyle = o.shine;
      ctx.fillRect(vx + 1, vy + 1, 2, 2);
    }
    addTex(scene, `prop_${key}`, c);
  }

  // 7. Cave Ladders, Elevator, Chests, Torch
  {
    const [c, ctx] = makeCanvas(32, 32);
    ctx.fillStyle = "#5C3818";
    ctx.fillRect(7, 2, 4, 28);
    ctx.fillRect(21, 2, 4, 28);
    ctx.fillStyle = "#C28A4E";
    for (let ry = 6; ry <= 24; ry += 6) ctx.fillRect(9, ry, 14, 3);
    addTex(scene, "prop_cave_ladder_up", c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    ctx.fillStyle = "#090A0F";
    ctx.fillRect(4, 4, 24, 24);
    ctx.strokeStyle = "#FACC15";
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, 24, 24);
    ctx.fillStyle = "#C28A4E";
    ctx.fillRect(9, 6, 3, 20);
    ctx.fillRect(20, 6, 3, 20);
    for (const ry of [10, 16, 22]) ctx.fillRect(10, ry, 12, 2);
    addTex(scene, "prop_cave_ladder_down", c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    ctx.fillStyle = "#1E293B";
    ctx.fillRect(3, 2, 26, 28);
    ctx.fillStyle = "#0F172A";
    ctx.fillRect(6, 6, 20, 22);
    ctx.fillStyle = "#94A3B8";
    for (const bx of [10, 15, 20]) ctx.fillRect(bx, 6, 2, 22);
    ctx.fillStyle = "#4ADE80";
    ctx.fillRect(12, 2, 8, 3);
    addTex(scene, "prop_cave_elevator", c);
  }
  for (const opened of [false, true]) {
    const [c, ctx] = makeCanvas(32, 32);
    ctx.fillStyle = "#29180D";
    ctx.fillRect(4, 8, 24, 19);
    ctx.fillStyle = opened ? "#5C3A21" : "#9A5B2C";
    ctx.fillRect(6, 10, 20, 15);
    ctx.fillStyle = "#FACC15";
    ctx.fillRect(6, 10, 20, 3);
    ctx.fillRect(14, 14, 4, 5);
    addTex(scene, opened ? "prop_cave_chest_open" : "prop_cave_chest_closed", c);
  }
  {
    const [c, ctx] = makeCanvas(32, 32);
    ctx.fillStyle = "#334155";
    ctx.fillRect(13, 12, 6, 17);
    ctx.fillStyle = "#F97316";
    ctx.fillRect(11, 5, 10, 9);
    ctx.fillStyle = "#FEF08A";
    ctx.fillRect(13, 7, 6, 5);
    addTex(scene, "prop_cave_torch", c);
  }

  // 8. Signpost, Cemara Pine, Tea Bush, Seashell, Mushroom, Eggs, Wood Fence Tile
  {
    const [c, ctx] = makeCanvas(32, 34);
    ctx.fillStyle = "#3A2212";
    ctx.fillRect(13, 14, 6, 17);
    ctx.fillStyle = "#7D4E26";
    ctx.fillRect(14, 15, 4, 15);
    ctx.fillStyle = "#3A2212";
    ctx.fillRect(4, 5, 24, 13);
    ctx.fillStyle = "#BA844B";
    ctx.fillRect(6, 7, 20, 9);
    ctx.fillStyle = "#D8A66E";
    ctx.fillRect(6, 7, 20, 2);
    ctx.fillStyle = "#5C381A";
    ctx.fillRect(9, 10, 14, 2);
    ctx.fillRect(9, 13, 10, 2);
    addTex(scene, "prop_signpost", c);
  }
  {
    const [c, ctx] = makeCanvas(48, 66);
    ctx.fillStyle = "#3A2212";
    ctx.fillRect(20, 48, 8, 16);
    ctx.fillStyle = "#784926";
    ctx.fillRect(21, 49, 6, 14);
    const tiers = [
      [6, 36, 36, 15],
      [10, 24, 28, 14],
      [15, 13, 18, 13],
      [19, 5, 10, 10],
    ];
    for (const [tx, ty, tw, th] of tiers) {
      ctx.fillStyle = "#163826";
      ctx.fillRect(tx - 1, ty - 1, tw + 2, th + 2);
      ctx.fillStyle = "#1E5B3A";
      ctx.fillRect(tx, ty, tw, th);
      ctx.fillStyle = "#2E8555";
      ctx.fillRect(tx + 2, ty + 1, tw - 4, Math.max(3, Math.floor(th * 0.45)));
    }
    addTex(scene, "prop_tree_cemara", c);
  }
  for (const ripe of [false, true]) {
    const [c, ctx] = makeCanvas(34, 34);
    ctx.fillStyle = "#1B4326";
    ctx.fillRect(4, 10, 26, 19);
    ctx.fillRect(7, 7, 20, 22);
    ctx.fillStyle = "#2E7A42";
    ctx.fillRect(6, 11, 22, 16);
    ctx.fillStyle = "#48A85B";
    ctx.fillRect(8, 9, 18, 8);
    if (ripe) {
      for (const [bx, by] of [[10, 12], [18, 10], [23, 16], [13, 19]]) {
        ctx.fillStyle = "#BBF7D0";
        ctx.fillRect(bx, by, 4, 4);
      }
    }
    addTex(scene, ripe ? "prop_tea_bush_ripe" : "prop_tea_bush", c);
  }
  {
    const [c, ctx] = makeCanvas(24, 24);
    ctx.fillStyle = "#5C3A28";
    ctx.fillRect(5, 8, 14, 11);
    ctx.fillStyle = "#FBCFE8";
    ctx.fillRect(6, 9, 12, 9);
    ctx.fillStyle = "#F472B6";
    ctx.fillRect(8, 11, 8, 5);
    ctx.fillStyle = "#FFF1F2";
    ctx.fillRect(10, 10, 4, 3);
    addTex(scene, "prop_seashell", c);
  }
  {
    const [c, ctx] = makeCanvas(24, 24);
    ctx.fillStyle = "#3A2212";
    ctx.fillRect(9, 13, 6, 8);
    ctx.fillStyle = "#F5E6D0";
    ctx.fillRect(10, 14, 4, 6);
    ctx.fillStyle = "#3A2212";
    ctx.fillRect(4, 6, 16, 9);
    ctx.fillStyle = "#C2410C";
    ctx.fillRect(5, 7, 14, 7);
    ctx.fillStyle = "#FEF3C7";
    ctx.fillRect(8, 9, 3, 3);
    ctx.fillRect(14, 10, 2, 2);
    addTex(scene, "prop_mushroom", c);
  }
  for (const duck of [false, true]) {
    const [c, ctx] = makeCanvas(22, 22);
    ctx.fillStyle = "#3A2212";
    ctx.fillRect(6, 5, 10, 13);
    ctx.fillStyle = duck ? "#A7F3D0" : "#FEF3C7";
    ctx.fillRect(7, 6, 8, 11);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(8, 7, 3, 4);
    addTex(scene, duck ? "prop_egg_bebek" : "prop_egg_ayam", c);
  }
  {
    // Single 32x32 wood fence tile (repeated seamlessly across fence props!)
    const [c, ctx] = makeCanvas(32, 32);
    ctx.fillStyle = "rgba(22,16,10,0.25)";
    ctx.fillRect(0, 27, 32, 5);
    // Horizontal rails
    ctx.fillStyle = "#3E2616";
    ctx.fillRect(0, 11, 32, 5);
    ctx.fillRect(0, 20, 32, 5);
    ctx.fillStyle = "#A46B39";
    ctx.fillRect(0, 12, 32, 3);
    ctx.fillRect(0, 21, 32, 3);
    ctx.fillStyle = "#C68B53";
    ctx.fillRect(0, 12, 32, 1);
    ctx.fillRect(0, 21, 32, 1);
    // Two vertical posts per 32px tile
    for (const px of [1, 17]) {
      ctx.fillStyle = "#3B2414";
      ctx.fillRect(px, 5, 7, 24);
      ctx.fillStyle = "#915B2E";
      ctx.fillRect(px + 1, 6, 5, 22);
      ctx.fillStyle = "#BE834D";
      ctx.fillRect(px + 1, 6, 2, 20);
      ctx.fillStyle = "#D69E66";
      ctx.fillRect(px + 1, 6, 5, 2);
    }
    // Little grass tuft at left post base
    ctx.fillStyle = "#2E6A34";
    ctx.fillRect(0, 24, 5, 4);
    ctx.fillStyle = "#4D9A48";
    ctx.fillRect(1, 23, 3, 3);
    addTex(scene, "prop_wood_fence_seg", c);
  }

  // 9. Four Crisp Pixel Monsters (slime_hijau, slime_batu, kelelawar, golem_batu)
  for (const [key, body, hi, dk, eye] of [
    ["mon_slime_hijau", "#22C55E", "#86EFAC", "#15803D", "#14532D"],
    ["mon_slime_batu", "#78716C", "#D6D3D1", "#44403C", "#F59E0B"],
  ] as const) {
    const [c, ctx] = makeCanvas(28, 24);
    ctx.fillStyle = "#1E1410";
    ctx.fillRect(4, 6, 20, 16);
    ctx.fillRect(6, 4, 16, 18);
    ctx.fillStyle = body;
    ctx.fillRect(6, 7, 16, 13);
    ctx.fillRect(8, 5, 12, 15);
    ctx.fillStyle = hi;
    ctx.fillRect(8, 7, 6, 4);
    ctx.fillStyle = dk;
    ctx.fillRect(6, 17, 16, 3);
    ctx.fillStyle = eye;
    ctx.fillRect(9, 12, 3, 4);
    ctx.fillRect(16, 12, 3, 4);
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(9, 12, 1, 1);
    ctx.fillRect(16, 12, 1, 1);
    addTex(scene, key, c);
  }
  {
    // Kelelawar Gua (Cave Bat)
    const [c, ctx] = makeCanvas(32, 24);
    ctx.fillStyle = "#1E1328";
    ctx.fillRect(1, 7, 10, 9);
    ctx.fillRect(21, 7, 10, 9);
    ctx.fillRect(10, 5, 12, 13);
    ctx.fillStyle = "#581C87";
    ctx.fillRect(2, 8, 8, 6);
    ctx.fillRect(22, 8, 8, 6);
    ctx.fillStyle = "#7E22CE";
    ctx.fillRect(11, 6, 10, 10);
    ctx.fillStyle = "#FACC15";
    ctx.fillRect(13, 10, 2, 2);
    ctx.fillRect(17, 10, 2, 2);
    addTex(scene, "mon_kelelawar", c);
  }
  {
    // Golem Batu Purba
    const [c, ctx] = makeCanvas(36, 40);
    ctx.fillStyle = "#1C1917";
    ctx.fillRect(5, 6, 26, 28);
    ctx.fillRect(9, 2, 18, 12);
    ctx.fillStyle = "#57534E";
    ctx.fillRect(7, 8, 22, 24);
    ctx.fillStyle = "#78716C";
    ctx.fillRect(9, 8, 18, 10);
    ctx.fillStyle = "#F97316";
    ctx.fillRect(12, 12, 4, 3);
    ctx.fillRect(20, 12, 4, 3);
    ctx.fillStyle = "#FDE047";
    ctx.fillRect(13, 13, 2, 1);
    ctx.fillRect(21, 13, 2, 1);
    addTex(scene, "mon_golem_batu", c);
  }
}
