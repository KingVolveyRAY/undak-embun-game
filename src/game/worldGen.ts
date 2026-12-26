import {
  AnimalEntity,
  CropPlot,
  GroundType,
  NpcEntity,
  PestEntity,
  SceneId,
  SeasonId,
  VillageQuest,
  WorldProp,
} from "./types";

export const TILE_SIZE = 32;

export const DESA_W = 36;
export const DESA_H = 26;

export const RUMAH_W = 13;
export const RUMAH_H = 10;

export interface MapData {
  width: number;
  height: number;
  ground: GroundType[][];
}

export function buildDesaMap(): MapData {
  const ground: GroundType[][] = Array.from({ length: DESA_H }, () =>
    Array.from({ length: DESA_W }, () => "grass" as GroundType),
  );

  const fill = (x0: number, y0: number, x1: number, y1: number, g: GroundType) => {
    for (let y = Math.max(0, y0); y <= Math.min(DESA_H - 1, y1); y++) {
      for (let x = Math.max(0, x0); x <= Math.min(DESA_W - 1, x1); x++) {
        ground[y][x] = g;
      }
    }
  };

  // Lush meadow border patches
  fill(0, 0, DESA_W - 1, 2, "grass_lush");
  fill(0, DESA_H - 3, DESA_W - 1, DESA_H - 1, "grass_lush");
  fill(0, 0, 2, DESA_H - 1, "grass_lush");
  fill(DESA_W - 3, 0, DESA_W - 1, DESA_H - 1, "grass_lush");

  // Organic village dirt roads connecting Rumah, Warung, Pos Ronda, Sawah, and Empang
  fill(11, 7, 13, 19, "dirt_path"); // main vertical lane from Rumah Limasan
  fill(6, 10, 29, 11, "dirt_path"); // east-west village street
  fill(22, 6, 23, 11, "dirt_path"); // spur to Warung Bu Sari & Bengkel
  fill(12, 18, 29, 19, "dirt_path"); // lower terraced sawah lane
  fill(10, 7, 14, 8, "stone_path"); // batu kali front porch of Rumah Limasan
  fill(20, 7, 25, 8, "stone_path"); // front yard of Warung & Balai Desa

  // Empang Ikan (Village Fish Pond) in west-center with wooden/bamboo jetty
  fill(4, 13, 8, 17, "water_pond");
  ground[13][4] = "grass";
  ground[17][4] = "grass";
  ground[13][8] = "grass";
  ground[17][8] = "grass";
  ground[15][8] = "bamboo_bridge";
  ground[15][9] = "dirt_path";
  ground[15][10] = "dirt_path";

  // Saluran Irigasi (Subak / Indonesian Sawah Irrigation Canal) running down east edge and feeding the terraces
  fill(31, 3, 32, 23, "irrigation");
  fill(16, 12, 31, 12, "irrigation"); // upper irrigation feed
  fill(16, 17, 31, 17, "irrigation"); // mid irrigation feed
  // Bamboo bridges across irrigation canals
  ground[12][21] = "bamboo_bridge";
  ground[12][22] = "bamboo_bridge";
  ground[17][21] = "bamboo_bridge";
  ground[17][22] = "bamboo_bridge";
  ground[10][31] = "bamboo_bridge";
  ground[10][32] = "bamboo_bridge";
  ground[18][31] = "bamboo_bridge";
  ground[18][32] = "bamboo_bridge";

  // 3-Tier Sawah Berundak (Indonesian Rice Terraces!)
  // Undak 1 (Atas): x 16..29, y 13..15
  fill(16, 13, 29, 15, "terrace_soil");
  // Retaining bund / galengan terrace wall between Undak 1 and Undak 2
  fill(16, 16, 29, 16, "terrace_wall");
  ground[16][21] = "stone_path";
  ground[16][22] = "stone_path";

  // Undak 2 (Bawah): x 16..29, y 20..22
  fill(16, 20, 29, 22, "terrace_soil");
  // Retaining bund below Undak 2
  fill(16, 23, 29, 23, "terrace_wall");

  // Extra fertile kebun petak in south-west near Saung & Pos Ronda
  fill(4, 20, 9, 22, "terrace_soil");

  return { width: DESA_W, height: DESA_H, ground };
}

export function buildRumahMap(): MapData {
  const ground: GroundType[][] = Array.from({ length: RUMAH_H }, (_, y) =>
    Array.from({ length: RUMAH_W }, (_, x) => {
      if (y <= 1 || y === RUMAH_H - 1 || x === 0 || x === RUMAH_W - 1) {
        return "house_wall" as GroundType;
      }
      return "wood_floor" as GroundType;
    }),
  );

  // Woven tikar pandan / batik carpet in center of Rumah Limasan
  for (let y = 4; y <= 6; y++) {
    for (let x = 4; x <= 8; x++) {
      ground[y][x] = "woven_mat";
    }
  }
  // Exit mat at bottom center
  ground[RUMAH_H - 1][6] = "wood_floor";

  return { width: RUMAH_W, height: RUMAH_H, ground };
}

export const DESA_MAP = buildDesaMap();
export const RUMAH_MAP = buildRumahMap();

export function getMap(scene: SceneId): MapData {
  return scene === "desa" ? DESA_MAP : RUMAH_MAP;
}

export function isWalkableGround(g: GroundType): boolean {
  return g !== "water_pond" && g !== "irrigation" && g !== "terrace_wall" && g !== "house_wall";
}

export function isFarmableTile(tx: number, ty: number): boolean {
  if (tx < 1 || ty < 1 || tx >= DESA_W - 1 || ty >= DESA_H - 1) return false;
  const g = DESA_MAP.ground[ty][tx];
  return g === "terrace_soil";
}

export function isAdjacentToIrrigation(tx: number, ty: number): boolean {
  const dirs = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];
  for (const [dx, dy] of dirs) {
    const nx = tx + dx;
    const ny = ty + dy;
    if (nx >= 0 && ny >= 0 && nx < DESA_W && ny < DESA_H) {
      const g = DESA_MAP.ground[ny][nx];
      if (g === "irrigation" || g === "water_pond") return true;
    }
  }
  return false;
}

export function createInitialProps(): WorldProp[] {
  const props: WorldProp[] = [
    // === DESA BUILDINGS & INTERACTIVE STRUCTURES ===
    {
      id: "rumah_limasan",
      scene: "desa",
      kind: "house_door",
      tx: 10,
      ty: 3,
      w: 5,
      h: 4,
      solid: true,
      label: "Rumah Limasan (Masuk)",
    },
    {
      id: "sumur_timba",
      scene: "desa",
      kind: "well",
      tx: 16,
      ty: 7,
      w: 2,
      h: 2,
      solid: true,
      label: "Sumur Timba Batu Kali",
    },
    {
      id: "papan_balai",
      scene: "desa",
      kind: "notice_board",
      tx: 18,
      ty: 6,
      w: 2,
      h: 2,
      solid: true,
      label: "Papan Misi Balai Desa",
    },
    {
      id: "warung_bu_sari",
      scene: "desa",
      kind: "warung",
      tx: 21,
      ty: 3,
      w: 4,
      h: 4,
      solid: true,
      label: "Warung Bu Sari (Benih & Jajanan)",
    },
    {
      id: "bengkel_kang_asep",
      scene: "desa",
      kind: "forge",
      tx: 26,
      ty: 3,
      w: 4,
      h: 4,
      solid: true,
      label: "Bengkel Kang Asep (Tempa Alat)",
    },
    {
      id: "leuit_lumbung",
      scene: "desa",
      kind: "leuit",
      tx: 26,
      ty: 8,
      w: 2,
      h: 2,
      solid: true,
      label: "Leuit Lumbung Padi",
    },
    {
      id: "keranjang_jual",
      scene: "desa",
      kind: "shipping_basket",
      tx: 28,
      ty: 9,
      w: 1,
      h: 1,
      solid: true,
      label: "Keranjang Koperasi (+10% Besok)",
    },
    {
      id: "pos_ronda",
      scene: "desa",
      kind: "pos_ronda",
      tx: 5,
      ty: 6,
      w: 3,
      h: 3,
      solid: true,
      label: "Pos Ronda & Kentongan (Papan Desa)",
    },
    {
      id: "saung_sawah",
      scene: "desa",
      kind: "saung",
      tx: 11,
      ty: 20,
      w: 3,
      h: 3,
      solid: true,
      label: "Saung Sawah (Istirahat)",
    },

    // Bamboo lanterns along paths (auto-lit at dusk, interactive toggle!)
    { id: "lantern_1", scene: "desa", kind: "lantern", tx: 9, ty: 8, w: 1, h: 1, solid: true, lit: true, label: "Lentera Bambu" },
    { id: "lantern_2", scene: "desa", kind: "lantern", tx: 15, ty: 9, w: 1, h: 1, solid: true, lit: true, label: "Lentera Bambu" },
    { id: "lantern_3", scene: "desa", kind: "lantern", tx: 20, ty: 9, w: 1, h: 1, solid: true, lit: true, label: "Lentera Bambu" },
    { id: "lantern_4", scene: "desa", kind: "lantern", tx: 10, ty: 17, w: 1, h: 1, solid: true, lit: true, label: "Lentera Sawah" },
    { id: "lantern_5", scene: "desa", kind: "lantern", tx: 15, ty: 18, w: 1, h: 1, solid: true, lit: true, label: "Lentera Sawah" },
    { id: "lantern_6", scene: "desa", kind: "lantern", tx: 29, ty: 18, w: 1, h: 1, solid: true, lit: true, label: "Lentera Irigasi" },

    // Authentic Indonesian trees (fruit-bearing & choppable!)
    { id: "kelapa_1", scene: "desa", kind: "tree_kelapa", tx: 3, ty: 3, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, hasFruit: true, label: "Pohon Kelapa" },
    { id: "kelapa_2", scene: "desa", kind: "tree_kelapa", tx: 33, ty: 5, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, hasFruit: true, label: "Pohon Kelapa" },
    { id: "kelapa_3", scene: "desa", kind: "tree_kelapa", tx: 33, ty: 14, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, hasFruit: true, label: "Pohon Kelapa" },
    { id: "kelapa_4", scene: "desa", kind: "tree_kelapa", tx: 2, ty: 18, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, hasFruit: true, label: "Pohon Kelapa" },
    { id: "pisang_1", scene: "desa", kind: "tree_pisang", tx: 8, ty: 4, w: 1, h: 1, solid: true, hp: 3, maxHp: 3, hasFruit: true, label: "Pohon Pisang Raja" },
    { id: "pisang_2", scene: "desa", kind: "tree_pisang", tx: 15, ty: 4, w: 1, h: 1, solid: true, hp: 3, maxHp: 3, hasFruit: true, label: "Pohon Pisang Raja" },
    { id: "pisang_3", scene: "desa", kind: "tree_pisang", tx: 3, ty: 11, w: 1, h: 1, solid: true, hp: 3, maxHp: 3, hasFruit: true, label: "Pohon Pisang Raja" },
    { id: "mangga_1", scene: "desa", kind: "tree_mangga", tx: 17, ty: 3, w: 1, h: 1, solid: true, hp: 6, maxHp: 6, hasFruit: true, label: "Pohon Mangga Harum" },
    { id: "mangga_2", scene: "desa", kind: "tree_mangga", tx: 33, ty: 20, w: 1, h: 1, solid: true, hp: 6, maxHp: 6, hasFruit: true, label: "Pohon Mangga Harum" },
    { id: "bambu_1", scene: "desa", kind: "tree_bambu", tx: 2, ty: 8, w: 1, h: 1, solid: true, hp: 4, maxHp: 4, hasFruit: false, label: "Rumpun Bambu Petung" },
    { id: "bambu_2", scene: "desa", kind: "tree_bambu", tx: 2, ty: 15, w: 1, h: 1, solid: true, hp: 4, maxHp: 4, hasFruit: false, label: "Rumpun Bambu Petung" },
    { id: "bambu_3", scene: "desa", kind: "tree_bambu", tx: 33, ty: 9, w: 1, h: 1, solid: true, hp: 4, maxHp: 4, hasFruit: false, label: "Rumpun Bambu Petung" },
    { id: "bambu_4", scene: "desa", kind: "tree_bambu", tx: 3, ty: 23, w: 1, h: 1, solid: true, hp: 4, maxHp: 4, hasFruit: false, label: "Rumpun Bambu Petung" },
    { id: "beringin_1", scene: "desa", kind: "tree_beringin", tx: 1, ty: 2, w: 2, h: 2, solid: true, hp: 10, maxHp: 10, hasFruit: false, label: "Pohon Beringin Keramat" },

    // Clearable rocks, stumps, weeds, and wild melati flowers across the terraces
    { id: "rock_1", scene: "desa", kind: "rock", tx: 23, ty: 14, w: 1, h: 1, solid: true, hp: 2, maxHp: 2, label: "Batu Kali" },
    { id: "rock_2", scene: "desa", kind: "rock", tx: 26, ty: 15, w: 1, h: 1, solid: true, hp: 2, maxHp: 2, label: "Batu Kali" },
    { id: "rock_3", scene: "desa", kind: "rock", tx: 24, ty: 21, w: 1, h: 1, solid: true, hp: 2, maxHp: 2, label: "Batu Kali" },
    { id: "rock_4", scene: "desa", kind: "rock", tx: 28, ty: 22, w: 1, h: 1, solid: true, hp: 2, maxHp: 2, label: "Batu Kali" },
    { id: "rock_5", scene: "desa", kind: "rock", tx: 7, ty: 21, w: 1, h: 1, solid: true, hp: 2, maxHp: 2, label: "Batu Kali" },

    { id: "stump_1", scene: "desa", kind: "stump", tx: 25, ty: 13, w: 1, h: 1, solid: true, hp: 3, maxHp: 3, label: "Tunggul Jati" },
    { id: "stump_2", scene: "desa", kind: "stump", tx: 27, ty: 20, w: 1, h: 1, solid: true, hp: 3, maxHp: 3, label: "Tunggul Jati" },
    { id: "stump_3", scene: "desa", kind: "stump", tx: 5, ty: 22, w: 1, h: 1, solid: true, hp: 3, maxHp: 3, label: "Tunggul Jati" },

    { id: "weed_1", scene: "desa", kind: "weed", tx: 21, ty: 14, w: 1, h: 1, solid: false, hp: 1, maxHp: 1, label: "Alang-alang" },
    { id: "weed_2", scene: "desa", kind: "weed", tx: 24, ty: 15, w: 1, h: 1, solid: false, hp: 1, maxHp: 1, label: "Alang-alang" },
    { id: "weed_3", scene: "desa", kind: "weed", tx: 28, ty: 14, w: 1, h: 1, solid: false, hp: 1, maxHp: 1, label: "Alang-alang" },
    { id: "weed_4", scene: "desa", kind: "weed", tx: 19, ty: 21, w: 1, h: 1, solid: false, hp: 1, maxHp: 1, label: "Alang-alang" },
    { id: "weed_5", scene: "desa", kind: "weed", tx: 22, ty: 22, w: 1, h: 1, solid: false, hp: 1, maxHp: 1, label: "Alang-alang" },
    { id: "weed_6", scene: "desa", kind: "weed", tx: 8, ty: 20, w: 1, h: 1, solid: false, hp: 1, maxHp: 1, label: "Alang-alang" },

    { id: "melati_1", scene: "desa", kind: "wild_flower", tx: 9, ty: 13, w: 1, h: 1, solid: false, label: "Bunga Melati Liar" },
    { id: "melati_2", scene: "desa", kind: "wild_flower", tx: 14, ty: 23, w: 1, h: 1, solid: false, label: "Bunga Melati Liar" },
    { id: "melati_3", scene: "desa", kind: "wild_flower", tx: 30, ty: 7, w: 1, h: 1, solid: false, label: "Bunga Melati Liar" },

    // === RUMAH LIMASAN INTERIOR PROPS (ALL INTERACTIVE!) ===
    {
      id: "rumah_bed",
      scene: "rumah",
      kind: "bed",
      tx: 1,
      ty: 2,
      w: 2,
      h: 3,
      solid: true,
      label: "Dipan Kelambu (Tidur & Simpan)",
    },
    {
      id: "rumah_chest",
      scene: "rumah",
      kind: "storage_chest",
      tx: 1,
      ty: 6,
      w: 1,
      h: 2,
      solid: true,
      label: "Peti Kayu Jati (Penyimpanan)",
    },
    {
      id: "rumah_tungku",
      scene: "rumah",
      kind: "tungku",
      tx: 9,
      ty: 2,
      w: 3,
      h: 2,
      solid: true,
      label: "Tungku Pawon (Masak Nusantara)",
    },
    {
      id: "rumah_tea_table",
      scene: "rumah",
      kind: "tea_table",
      tx: 9,
      ty: 6,
      w: 2,
      h: 2,
      solid: true,
      label: "Meja Teh Melati (Minum Teh)",
    },
    {
      id: "rumah_window_left",
      scene: "rumah",
      kind: "window",
      tx: 4,
      ty: 1,
      w: 2,
      h: 1,
      solid: true,
      label: "Jendela Jati (Cek Langit & Cuaca)",
    },
    {
      id: "rumah_window_right",
      scene: "rumah",
      kind: "window",
      tx: 7,
      ty: 1,
      w: 2,
      h: 1,
      solid: true,
      label: "Jendela Jati (Cek Langit & Cuaca)",
    },
    {
      id: "rumah_exit",
      scene: "rumah",
      kind: "house_exit",
      tx: 6,
      ty: 9,
      w: 1,
      h: 1,
      solid: false,
      label: "Pintu Keluar ke Desa",
    },
  ];
  return props;
}

export function createInitialPlots(): Record<string, CropPlot> {
  // Give the player a welcoming starter patch of 6 irrigated Padi seedlings so the sawah looks alive on Day 1!
  const plots: Record<string, CropPlot> = {};
  for (let tx = 16; tx <= 18; tx++) {
    plots[`${tx},13`] = {
      tilled: true,
      watered: true,
      cropId: "padi",
      stage: 1,
      daysGrown: 1,
    };
    plots[`${tx},14`] = {
      tilled: true,
      watered: false,
      cropId: "kangkung",
      stage: 1,
      daysGrown: 1,
    };
  }
  return plots;
}

export function createInitialAnimals(): AnimalEntity[] {
  return [
    {
      id: "ayam_1",
      kind: "ayam",
      name: "Si Jago",
      x: 10.5 * TILE_SIZE,
      y: 12.2 * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: "right",
      pettedToday: false,
      hearts: 1,
      moveTimer: 1.4,
      animFrame: 0,
    },
    {
      id: "ayam_2",
      kind: "ayam",
      name: "Bintik",
      x: 13.5 * TILE_SIZE,
      y: 13.5 * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: "left",
      pettedToday: false,
      hearts: 1,
      moveTimer: 2.1,
      animFrame: 0,
    },
    {
      id: "bebek_1",
      kind: "bebek",
      name: "Kwek Sawah",
      x: 9.6 * TILE_SIZE,
      y: 16.2 * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: "down",
      pettedToday: false,
      hearts: 1,
      moveTimer: 1.8,
      animFrame: 0,
    },
    {
      id: "bebek_2",
      kind: "bebek",
      name: "Gembul",
      x: 14.5 * TILE_SIZE,
      y: 16.4 * TILE_SIZE,
      vx: 0,
      vy: 0,
      dir: "right",
      pettedToday: false,
      hearts: 1,
      moveTimer: 2.6,
      animFrame: 0,
    },
  ];
}

export function createInitialPests(): PestEntity[] {
  return [
    {
      id: "pest_1",
      kind: "keong_mas",
      x: 27.5 * TILE_SIZE,
      y: 14.5 * TILE_SIZE,
      hp: 3,
      maxHp: 3,
      hitFlash: 0,
      moveTimer: 1.2,
      vx: 0,
      vy: 0,
    },
    {
      id: "pest_2",
      kind: "wereng",
      x: 25.5 * TILE_SIZE,
      y: 21.5 * TILE_SIZE,
      hp: 2,
      maxHp: 2,
      hitFlash: 0,
      moveTimer: 1.7,
      vx: 0,
      vy: 0,
    },
  ];
}

export function createInitialNpcs(): NpcEntity[] {
  return [
    {
      id: "pak_lurah",
      name: "Pak Lurah Danu",
      role: "Kepala Desa Embun",
      x: 18.5 * TILE_SIZE,
      y: 9.2 * TILE_SIZE,
      homeX: 18.5 * TILE_SIZE,
      homeY: 9.2 * TILE_SIZE,
      dir: "down",
      hearts: 1,
      talkedToday: false,
      giftedToday: false,
      favoriteItem: "gabah_padi",
      shirtColor: "#3A5A78",
      accentColor: "#D9A441",
      hatKind: "peci",
      moveTimer: 2.5,
      vx: 0,
      vy: 0,
    },
    {
      id: "bu_sari",
      name: "Bu Sari",
      role: "Pemilik Warung & Koperasi",
      x: 22.5 * TILE_SIZE,
      y: 7.7 * TILE_SIZE,
      homeX: 22.5 * TILE_SIZE,
      homeY: 7.7 * TILE_SIZE,
      dir: "down",
      hearts: 1,
      talkedToday: false,
      giftedToday: false,
      favoriteItem: "bunga_melati",
      shirtColor: "#9D4258",
      accentColor: "#F2D59B",
      hatKind: "kerudung",
      moveTimer: 3.1,
      vx: 0,
      vy: 0,
    },
    {
      id: "kang_asep",
      name: "Kang Asep",
      role: "Pandai Besi Desa",
      x: 27.5 * TILE_SIZE,
      y: 7.5 * TILE_SIZE,
      homeX: 27.5 * TILE_SIZE,
      homeY: 7.5 * TILE_SIZE,
      dir: "down",
      hearts: 1,
      talkedToday: false,
      giftedToday: false,
      favoriteItem: "kopi_tubruk",
      shirtColor: "#4D463E",
      accentColor: "#C76D32",
      hatKind: "iket",
      moveTimer: 3.5,
      vx: 0,
      vy: 0,
    },
    {
      id: "mbah_karso",
      name: "Mbah Karso",
      role: "Sesepuh Tani Sawah",
      x: 13.5 * TILE_SIZE,
      y: 19.2 * TILE_SIZE,
      homeX: 13.5 * TILE_SIZE,
      homeY: 19.2 * TILE_SIZE,
      dir: "right",
      hearts: 1,
      talkedToday: false,
      giftedToday: false,
      favoriteItem: "pisang_goreng",
      shirtColor: "#5C6F47",
      accentColor: "#E0C48D",
      hatKind: "caping",
      moveTimer: 2.9,
      vx: 0,
      vy: 0,
    },
  ];
}

export function generateDailyQuests(day: number, season: SeasonId): VillageQuest[] {
  const pool: Array<Omit<VillageQuest, "id" | "completed">> = [
    {
      npcId: "bu_sari",
      npcName: "Bu Sari",
      title: "Pasokan Kangkung Warung",
      itemId: "kangkung",
      requiredQty: 2,
      rewardRupiah: 220,
    },
    {
      npcId: "pak_lurah",
      npcName: "Pak Lurah Danu",
      title: "Gabah Lumbung Desa",
      itemId: "gabah_padi",
      requiredQty: 3,
      rewardRupiah: 460,
    },
    {
      npcId: "kang_asep",
      npcName: "Kang Asep",
      title: "Batu Kali untuk Tempaan",
      itemId: "batu_kali",
      requiredQty: 3,
      rewardRupiah: 240,
    },
    {
      npcId: "mbah_karso",
      npcName: "Mbah Karso",
      title: "Ikan Lele Segar Empang",
      itemId: "ikan_lele",
      requiredQty: 2,
      rewardRupiah: 340,
    },
    {
      npcId: "bu_sari",
      npcName: "Bu Sari",
      title: "Kelapa Muda Pelepas Dahaga",
      itemId: "kelapa_muda",
      requiredQty: 2,
      rewardRupiah: 280,
    },
    {
      npcId: "pak_lurah",
      npcName: "Pak Lurah Danu",
      title: "Cabai Rawit untuk Kenduri",
      itemId: "cabai_rawit",
      requiredQty: 2,
      rewardRupiah: 360,
    },
  ];

  const offset = (day + (season === "gadu" ? 2 : season === "labuh" ? 3 : 0)) % pool.length;
  const picks = [pool[offset], pool[(offset + 1) % pool.length], pool[(offset + 2) % pool.length]];
  return picks.map((q, idx) => ({
    ...q,
    id: `quest_d${day}_${idx}`,
    completed: false,
  }));
}
