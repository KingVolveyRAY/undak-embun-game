import {
  AnimalEntity,
  CropPlot,
  GroundType,
  MonsterEntity,
  MonsterKind,
  NpcEntity,
  PropKind,
  SceneId,
  SeasonId,
  VillageQuest,
  WorldProp,
} from "./types";

export const TILE_SIZE = 32;

export const LADANG_W = 36;
export const LADANG_H = 26;

export const KAMPUNG_W = 36;
export const KAMPUNG_H = 26;

export const HUTAN_W = 34;
export const HUTAN_H = 22;

export const PESISIR_W = 34;
export const PESISIR_H = 22;

export const LEMBAH_W = 34;
export const LEMBAH_H = 22;

export const GUA_W = 24;
export const GUA_H = 18;

export const RUMAH_W = 13;
export const RUMAH_H = 10;

// Backwards-compatible aliases
export const DESA_W = LADANG_W;
export const DESA_H = LADANG_H;

export interface MapData {
  width: number;
  height: number;
  ground: GroundType[][];
}

function makeGrid(w: number, h: number, base: GroundType): GroundType[][] {
  return Array.from({ length: h }, () => Array.from({ length: w }, () => base));
}

function fillRect(
  ground: GroundType[][],
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  g: GroundType,
): void {
  const h = ground.length;
  const w = ground[0].length;
  for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) {
    for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) {
      ground[y][x] = g;
    }
  }
}

export function buildLadangMap(): MapData {
  const ground = makeGrid(LADANG_W, LADANG_H, "grass");

  // Lush meadow framing
  fillRect(ground, 0, 0, LADANG_W - 1, 2, "grass_lush");
  fillRect(ground, 0, LADANG_H - 3, LADANG_W - 1, LADANG_H - 1, "grass_lush");
  fillRect(ground, 0, 0, 2, LADANG_H - 1, "grass_lush");
  fillRect(ground, LADANG_W - 3, 0, LADANG_W - 1, LADANG_H - 1, "grass_lush");

  // Stone front yard of Rumah Limasan
  fillRect(ground, 8, 7, 13, 8, "stone_path");

  // Main farm lanes
  fillRect(ground, 10, 7, 12, 19, "dirt_path"); // north-south yard lane
  fillRect(ground, 6, 9, 35, 11, "dirt_path"); // EAST EXIT ROAD directly to Kampung Warga!
  fillRect(ground, 18, 0, 20, 10, "dirt_path"); // NORTH EXIT TRAIL to Hutan & Gua!
  fillRect(ground, 11, 18, 29, 19, "dirt_path"); // lower terraced sawah lane

  // Empang Ikan Pribadi (west-center) with bamboo jetty
  fillRect(ground, 3, 13, 7, 17, "water_pond");
  ground[13][3] = "grass";
  ground[17][3] = "grass";
  ground[13][7] = "grass";
  ground[17][7] = "grass";
  ground[15][7] = "bamboo_bridge";
  ground[15][8] = "dirt_path";
  ground[15][9] = "dirt_path";

  // Subak Irrigation canals feeding the 3-tier Sawah Berundak
  fillRect(ground, 31, 12, 32, 23, "irrigation");
  fillRect(ground, 15, 12, 31, 12, "irrigation");
  fillRect(ground, 15, 17, 31, 17, "irrigation");
  // Bamboo bridges across irrigation
  ground[12][20] = "bamboo_bridge";
  ground[12][21] = "bamboo_bridge";
  ground[17][20] = "bamboo_bridge";
  ground[17][21] = "bamboo_bridge";
  ground[18][31] = "bamboo_bridge";
  ground[18][32] = "bamboo_bridge";

  // Undak 1 (Atas): x 15..29, y 13..15
  fillRect(ground, 15, 13, 29, 15, "terrace_soil");
  fillRect(ground, 15, 16, 29, 16, "terrace_wall");
  ground[16][20] = "stone_path";
  ground[16][21] = "stone_path";

  // Undak 2 (Bawah): x 15..29, y 20..22
  fillRect(ground, 15, 20, 29, 22, "terrace_soil");
  fillRect(ground, 15, 23, 29, 23, "terrace_wall");

  // Extra fertile kebun petak in south-west
  fillRect(ground, 3, 20, 7, 22, "terrace_soil");

  return { width: LADANG_W, height: LADANG_H, ground };
}

export function buildKampungMap(): MapData {
  const ground = makeGrid(KAMPUNG_W, KAMPUNG_H, "grass");

  fillRect(ground, 0, 0, KAMPUNG_W - 1, 2, "grass_lush");
  fillRect(ground, 0, KAMPUNG_H - 2, KAMPUNG_W - 1, KAMPUNG_H - 1, "grass_lush");
  fillRect(ground, KAMPUNG_W - 3, 0, KAMPUNG_W - 1, KAMPUNG_H - 1, "grass_lush");

  // West entrance road coming from Ladang (matches y=9..11!)
  fillRect(ground, 0, 9, 31, 11, "dirt_path");
  // Neat stone porches directly in front of Warung, Bengkel, Balai Desa & Pos Ronda
  fillRect(ground, 6, 7, 15, 8, "stone_path");
  fillRect(ground, 20, 7, 29, 8, "stone_path");
  // North trail to Hutan & Gua
  fillRect(ground, 17, 0, 19, 9, "dirt_path");
  // South boulevard toward Kandang Kuda & Halte Bus
  fillRect(ground, 15, 11, 17, 20, "dirt_path");
  fillRect(ground, 15, 12, 17, 13, "stone_path");
  fillRect(ground, 6, 18, 22, 20, "dirt_path");
  // Asphalt bus lane on south-east for the Nusantara Bus!
  fillRect(ground, 21, 19, 35, 22, "bus_asphalt");

  // Scenic village brook on east border with bridge
  fillRect(ground, 32, 3, 33, 18, "irrigation");
  ground[10][32] = "bamboo_bridge";
  ground[10][33] = "bamboo_bridge";

  return { width: KAMPUNG_W, height: KAMPUNG_H, ground };
}

export function buildHutanMap(): MapData {
  const ground = makeGrid(HUTAN_W, HUTAN_H, "grass_lush");
  fillRect(ground, 3, 4, HUTAN_W - 4, HUTAN_H - 3, "grass");

  // Rocky cliff ridge along the north edge around Cave Entrance
  fillRect(ground, 0, 0, HUTAN_W - 1, 3, "terrace_wall");
  fillRect(ground, 14, 2, 19, 5, "stone_path"); // cave plaza

  // Forest stream running west-to-east with twin bamboo bridges
  fillRect(ground, 1, 12, HUTAN_W - 2, 13, "irrigation");
  fillRect(ground, 8, 12, 10, 13, "bamboo_bridge");
  fillRect(ground, 23, 12, 25, 13, "bamboo_bridge");

  // Trails connecting South-West (Ladang) & South-East (Kampung) up to Cave Entrance!
  fillRect(ground, 8, 14, 10, HUTAN_H - 1, "dirt_path"); // south-west -> ladang
  fillRect(ground, 23, 14, 25, HUTAN_H - 1, "dirt_path"); // south-east -> kampung
  fillRect(ground, 8, 8, 25, 10, "dirt_path"); // mid forest crossroad
  fillRect(ground, 15, 5, 18, 10, "dirt_path"); // approach to Cave Entrance
  fillRect(ground, 8, 9, 10, 12, "dirt_path");
  fillRect(ground, 23, 9, 25, 12, "dirt_path");

  return { width: HUTAN_W, height: HUTAN_H, ground };
}

export function buildPesisirMap(): MapData {
  const ground = makeGrid(PESISIR_W, PESISIR_H, "sand");

  // Northern coastal road & lush palm bluff
  fillRect(ground, 0, 0, PESISIR_W - 1, 5, "grass");
  fillRect(ground, 0, 2, 16, 4, "bus_asphalt"); // bus arrival road
  fillRect(ground, 14, 4, 20, 7, "dirt_path"); // walkway to beach & merchant

  // Ocean covering southern third
  fillRect(ground, 0, 14, PESISIR_W - 1, PESISIR_H - 1, "ocean");
  // Natural shoreline curve
  fillRect(ground, 0, 13, 6, 13, "ocean");
  fillRect(ground, 27, 13, PESISIR_W - 1, 13, "ocean");

  // Long wooden fisherman's pier extending into deep ocean for saltwater fishing!
  fillRect(ground, 15, 12, 18, 19, "wood_pier");
  fillRect(ground, 13, 18, 20, 19, "wood_pier");

  return { width: PESISIR_W, height: PESISIR_H, ground };
}

export function buildLembahMap(): MapData {
  const ground = makeGrid(LEMBAH_W, LEMBAH_H, "tea_grass");

  // Mountain ridge north
  fillRect(ground, 0, 0, LEMBAH_W - 1, 2, "terrace_wall");

  // Bus arrival road on west-south
  fillRect(ground, 0, 16, 13, 19, "bus_asphalt");
  fillRect(ground, 12, 8, 15, 17, "stone_path");
  fillRect(ground, 12, 8, 26, 10, "stone_path");

  // Natural Steaming Hot Spring (Pemandian Air Panas Alami) — walkable healing pool!
  fillRect(ground, 20, 5, 28, 12, "stone_path"); // stone deck rim
  fillRect(ground, 21, 6, 27, 11, "hot_spring"); // soothing warm water
  // Entry steps on west side
  ground[8][20] = "stone_path";
  ground[9][20] = "stone_path";

  // Lush hillside grass on west
  fillRect(ground, 1, 3, 11, 14, "grass_lush");
  fillRect(ground, 3, 6, 9, 11, "dirt_path");

  return { width: LEMBAH_W, height: LEMBAH_H, ground };
}

export function buildGuaMap(): MapData {
  const ground = makeGrid(GUA_W, GUA_H, "cave_floor");
  // Thick cavern perimeter walls
  fillRect(ground, 0, 0, GUA_W - 1, 1, "cave_wall");
  fillRect(ground, 0, GUA_H - 1, GUA_W - 1, GUA_H - 1, "cave_wall");
  fillRect(ground, 0, 0, 1, GUA_H - 1, "cave_wall");
  fillRect(ground, GUA_W - 2, 0, GUA_W - 1, GUA_H - 1, "cave_wall");
  // Natural cavern rock corners
  ground[2][2] = "cave_wall";
  ground[2][GUA_W - 3] = "cave_wall";
  ground[GUA_H - 2][2] = "cave_wall";
  ground[GUA_H - 2][GUA_W - 3] = "cave_wall";
  return { width: GUA_W, height: GUA_H, ground };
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

  for (let y = 4; y <= 6; y++) {
    for (let x = 4; x <= 8; x++) {
      ground[y][x] = "woven_mat";
    }
  }
  ground[RUMAH_H - 1][6] = "wood_floor";
  return { width: RUMAH_W, height: RUMAH_H, ground };
}

export const LADANG_MAP = buildLadangMap();
export const KAMPUNG_MAP = buildKampungMap();
export const HUTAN_MAP = buildHutanMap();
export const PESISIR_MAP = buildPesisirMap();
export const LEMBAH_MAP = buildLembahMap();
export const GUA_MAP = buildGuaMap();
export const RUMAH_MAP = buildRumahMap();

// Backwards-compatible alias
export const DESA_MAP = LADANG_MAP;

export function getMap(scene: SceneId): MapData {
  switch (scene) {
    case "ladang":
      return LADANG_MAP;
    case "kampung":
      return KAMPUNG_MAP;
    case "hutan":
      return HUTAN_MAP;
    case "pesisir":
      return PESISIR_MAP;
    case "lembah":
      return LEMBAH_MAP;
    case "gua":
      return GUA_MAP;
    case "rumah":
      return RUMAH_MAP;
  }
}

export function isWalkableGround(g: GroundType): boolean {
  return (
    g !== "water_pond" &&
    g !== "irrigation" &&
    g !== "ocean" &&
    g !== "terrace_wall" &&
    g !== "house_wall" &&
    g !== "cave_wall"
  );
}

export function isFarmableTile(tx: number, ty: number): boolean {
  if (tx < 1 || ty < 1 || tx >= LADANG_W - 1 || ty >= LADANG_H - 1) return false;
  return LADANG_MAP.ground[ty][tx] === "terrace_soil";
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
    if (nx >= 0 && ny >= 0 && nx < LADANG_W && ny < LADANG_H) {
      const g = LADANG_MAP.ground[ny][nx];
      if (g === "irrigation" || g === "water_pond") return true;
    }
  }
  return false;
}

export function createInitialProps(): WorldProp[] {
  return [
    // =========================================================================
    // 1. LADANG (PLAYER'S FARM, HOUSE, SAWAH BERUNDAK, KOTAK PENJUALAN)
    // =========================================================================
    {
      id: "rumah_limasan",
      scene: "ladang",
      kind: "house_door",
      tx: 8,
      ty: 3,
      w: 5,
      h: 4,
      solid: true,
      label: "Rumah Limasan (Masuk)",
    },
    {
      id: "kotak_penjualan",
      scene: "ladang",
      kind: "shipping_box",
      tx: 14,
      ty: 7,
      w: 2,
      h: 1,
      solid: true,
      label: "Kotak Penjualan Panen (Terjual Otomatis Tiap Pagi)",
    },
    {
      id: "sumur_timba",
      scene: "ladang",
      kind: "well",
      tx: 16,
      ty: 5,
      w: 2,
      h: 2,
      solid: true,
      label: "Sumur Timba Batu Kali",
    },
    {
      id: "saung_sawah",
      scene: "ladang",
      kind: "saung",
      tx: 9,
      ty: 20,
      w: 3,
      h: 3,
      solid: true,
      label: "Saung Sawah (Istirahat)",
    },
    {
      id: "sign_east_kampung",
      scene: "ladang",
      kind: "signpost",
      tx: 33,
      ty: 8,
      w: 1,
      h: 1,
      solid: true,
      label: "Papan Arah: Kampung Warga ->",
      signText: "Ke Timur (->): Kampung Warga (Warung Bu Sari, Bengkel Kang Asep, Kandang Kuda & Halte Bus).",
    },
    {
      id: "sign_north_hutan",
      scene: "ladang",
      kind: "signpost",
      tx: 21,
      ty: 2,
      w: 1,
      h: 1,
      solid: true,
      label: "Papan Arah: Hutan & Gua ^",
      signText: "Ke Utara (^): Hutan Bambu dan Mulut Gua Tambang Nusantara.",
    },

    // Farm lanterns
    { id: "lantern_l1", scene: "ladang", kind: "lantern", tx: 7, ty: 8, w: 1, h: 1, solid: true, lit: true, label: "Lentera Halaman" },
    { id: "lantern_l2", scene: "ladang", kind: "lantern", tx: 14, ty: 9, w: 1, h: 1, solid: true, lit: true, label: "Lentera Sawah" },
    { id: "lantern_l3", scene: "ladang", kind: "lantern", tx: 29, ty: 9, w: 1, h: 1, solid: true, lit: true, label: "Lentera Jalan Desa" },
    { id: "lantern_l4", scene: "ladang", kind: "lantern", tx: 13, ty: 18, w: 1, h: 1, solid: true, lit: true, label: "Lentera Sawah" },

    // Fruit & timber trees on player's farm
    { id: "kelapa_1", scene: "ladang", kind: "tree_kelapa", tx: 3, ty: 3, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, hasFruit: true, label: "Pohon Kelapa" },
    { id: "kelapa_2", scene: "ladang", kind: "tree_kelapa", tx: 27, ty: 4, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, hasFruit: true, label: "Pohon Kelapa" },
    { id: "kelapa_3", scene: "ladang", kind: "tree_kelapa", tx: 33, ty: 15, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, hasFruit: true, label: "Pohon Kelapa" },
    { id: "pisang_1", scene: "ladang", kind: "tree_pisang", tx: 5, ty: 5, w: 1, h: 1, solid: true, hp: 3, maxHp: 3, hasFruit: true, label: "Pohon Pisang Raja" },
    { id: "pisang_2", scene: "ladang", kind: "tree_pisang", tx: 23, ty: 4, w: 1, h: 1, solid: true, hp: 3, maxHp: 3, hasFruit: true, label: "Pohon Pisang Raja" },
    { id: "mangga_1", scene: "ladang", kind: "tree_mangga", tx: 30, ty: 4, w: 1, h: 1, solid: true, hp: 6, maxHp: 6, hasFruit: true, label: "Pohon Mangga Harum" },
    { id: "mangga_2", scene: "ladang", kind: "tree_mangga", tx: 33, ty: 21, w: 1, h: 1, solid: true, hp: 6, maxHp: 6, hasFruit: true, label: "Pohon Mangga Harum" },
    { id: "bambu_1", scene: "ladang", kind: "tree_bambu", tx: 2, ty: 8, w: 1, h: 1, solid: true, hp: 4, maxHp: 4, hasFruit: false, label: "Rumpun Bambu Petung" },
    { id: "bambu_2", scene: "ladang", kind: "tree_bambu", tx: 2, ty: 18, w: 1, h: 1, solid: true, hp: 4, maxHp: 4, hasFruit: false, label: "Rumpun Bambu Petung" },
    { id: "beringin_1", scene: "ladang", kind: "tree_beringin", tx: 1, ty: 2, w: 2, h: 2, solid: true, hp: 10, maxHp: 10, hasFruit: false, label: "Pohon Beringin Keramat" },

    // Farm debris (rocks, stumps, weeds, melati)
    { id: "rock_1", scene: "ladang", kind: "rock", tx: 23, ty: 14, w: 1, h: 1, solid: true, hp: 2, maxHp: 2, label: "Batu Kali" },
    { id: "rock_2", scene: "ladang", kind: "rock", tx: 26, ty: 15, w: 1, h: 1, solid: true, hp: 2, maxHp: 2, label: "Batu Kali" },
    { id: "rock_3", scene: "ladang", kind: "rock", tx: 24, ty: 21, w: 1, h: 1, solid: true, hp: 2, maxHp: 2, label: "Batu Kali" },
    { id: "rock_4", scene: "ladang", kind: "rock", tx: 6, ty: 21, w: 1, h: 1, solid: true, hp: 2, maxHp: 2, label: "Batu Kali" },
    { id: "stump_1", scene: "ladang", kind: "stump", tx: 25, ty: 13, w: 1, h: 1, solid: true, hp: 3, maxHp: 3, label: "Tunggul Jati" },
    { id: "stump_2", scene: "ladang", kind: "stump", tx: 27, ty: 20, w: 1, h: 1, solid: true, hp: 3, maxHp: 3, label: "Tunggul Jati" },
    { id: "weed_1", scene: "ladang", kind: "weed", tx: 21, ty: 14, w: 1, h: 1, solid: false, hp: 1, maxHp: 1, label: "Alang-alang" },
    { id: "weed_2", scene: "ladang", kind: "weed", tx: 24, ty: 15, w: 1, h: 1, solid: false, hp: 1, maxHp: 1, label: "Alang-alang" },
    { id: "weed_3", scene: "ladang", kind: "weed", tx: 19, ty: 21, w: 1, h: 1, solid: false, hp: 1, maxHp: 1, label: "Alang-alang" },
    { id: "weed_4", scene: "ladang", kind: "weed", tx: 22, ty: 22, w: 1, h: 1, solid: false, hp: 1, maxHp: 1, label: "Alang-alang" },
    { id: "melati_1", scene: "ladang", kind: "wild_flower", tx: 8, ty: 13, w: 1, h: 1, solid: false, label: "Bunga Melati Liar" },
    { id: "melati_2", scene: "ladang", kind: "wild_flower", tx: 14, ty: 23, w: 1, h: 1, solid: false, label: "Bunga Melati Liar" },

    // =========================================================================
    // 2. KAMPUNG WARGA (SEPARATED VILLAGE TOWN: SHOPS, BLACKSMITH, STABLE, BUS)
    // =========================================================================
    {
      id: "warung_bu_sari",
      scene: "kampung",
      kind: "warung",
      tx: 6,
      ty: 3,
      w: 4,
      h: 4,
      solid: true,
      label: "Warung Bu Sari (Benih, Jajanan & Buah Stamina)",
    },
    {
      id: "bengkel_kang_asep",
      scene: "kampung",
      kind: "forge",
      tx: 12,
      ty: 3,
      w: 4,
      h: 4,
      solid: true,
      label: "Bengkel Pandai Besi Kang Asep (Tempa Alat & Pedang)",
    },
    {
      id: "papan_balai",
      scene: "kampung",
      kind: "notice_board",
      tx: 20,
      ty: 5,
      w: 2,
      h: 2,
      solid: true,
      label: "Papan Misi Balai Desa",
    },
    {
      id: "pos_ronda",
      scene: "kampung",
      kind: "pos_ronda",
      tx: 23,
      ty: 4,
      w: 3,
      h: 3,
      solid: true,
      label: "Pos Ronda & Kentongan (Papan Panen Desa)",
    },
    {
      id: "leuit_lumbung",
      scene: "kampung",
      kind: "leuit",
      tx: 27,
      ty: 5,
      w: 2,
      h: 2,
      solid: true,
      label: "Leuit Lumbung Padi Desa",
    },
    {
      id: "keranjang_jual_kampung",
      scene: "kampung",
      kind: "shipping_basket",
      tx: 30,
      ty: 6,
      w: 1,
      h: 1,
      solid: true,
      label: "Keranjang Koperasi (+10% Besok)",
    },
    {
      id: "kandang_kuda",
      scene: "kampung",
      kind: "stable",
      tx: 6,
      ty: 14,
      w: 4,
      h: 3,
      solid: true,
      label: "Kandang Kuda Sumbawa (Adopsi Tunggangan)",
    },
    {
      id: "halte_bus_kampung",
      scene: "kampung",
      kind: "bus_stop",
      tx: 23,
      ty: 15,
      w: 5,
      h: 3,
      solid: true,
      label: "Halte Bus Desa (Ke Pesisir & Lembah Kabut)",
    },
    {
      id: "rumah_warga_1",
      scene: "kampung",
      kind: "village_house",
      tx: 1,
      ty: 14,
      w: 4,
      h: 4,
      solid: true,
      label: "Rumah Keluarga Bu Sari",
    },
    {
      id: "rumah_warga_2",
      scene: "kampung",
      kind: "village_house",
      tx: 19,
      ty: 13,
      w: 3,
      h: 3,
      solid: true,
      label: "Rumah Pak Lurah Danu",
    },
    {
      id: "sign_kampung_west",
      scene: "kampung",
      kind: "signpost",
      tx: 2,
      ty: 8,
      w: 1,
      h: 1,
      solid: true,
      label: "<- Kembali ke Lahan & Sawah Pemain",
      signText: "Ke Barat (<-): Lahan Sawah Berundak & Rumah Limasan milikmu.",
    },
    {
      id: "sign_kampung_north",
      scene: "kampung",
      kind: "signpost",
      tx: 16,
      ty: 2,
      w: 1,
      h: 1,
      solid: true,
      label: "^ Ke Hutan Bambu & Gua Tambang",
      signText: "Ke Utara (^): Hutan Bambu dan Gua Tambang Nusantara.",
    },

    // Kampung lanterns & greenery
    { id: "lantern_k1", scene: "kampung", kind: "lantern", tx: 5, ty: 8, w: 1, h: 1, solid: true, lit: true, label: "Lentera Kampung" },
    { id: "lantern_k2", scene: "kampung", kind: "lantern", tx: 16, ty: 8, w: 1, h: 1, solid: true, lit: true, label: "Lentera Kampung" },
    { id: "lantern_k3", scene: "kampung", kind: "lantern", tx: 22, ty: 8, w: 1, h: 1, solid: true, lit: true, label: "Lentera Kampung" },
    { id: "lantern_k4", scene: "kampung", kind: "lantern", tx: 22, ty: 18, w: 1, h: 1, solid: true, lit: true, label: "Lentera Halte Bus" },
    { id: "tree_k1", scene: "kampung", kind: "tree_beringin", tx: 2, ty: 3, w: 2, h: 2, solid: true, hp: 10, maxHp: 10, label: "Beringin Alun-Alun" },
    { id: "tree_k2", scene: "kampung", kind: "tree_mangga", tx: 30, ty: 12, w: 1, h: 1, solid: true, hp: 6, maxHp: 6, hasFruit: true, label: "Pohon Mangga Kampung" },
    { id: "tree_k3", scene: "kampung", kind: "tree_kelapa", tx: 12, ty: 21, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, hasFruit: true, label: "Pohon Kelapa" },

    // =========================================================================
    // 3. HUTAN BAMBU & BUKIT GUA (NORTH OF LADANG & KAMPUNG -> CAVE ENTRANCE)
    // =========================================================================
    {
      id: "mulut_gua_tambang",
      scene: "hutan",
      kind: "cave_entrance",
      tx: 15,
      ty: 1,
      w: 4,
      h: 3,
      solid: true,
      label: "Mulut Gua Tambang Nusantara (Masuk)",
    },
    {
      id: "sign_hutan_gua",
      scene: "hutan",
      kind: "signpost",
      tx: 13,
      ty: 4,
      w: 1,
      h: 1,
      solid: true,
      label: "Peringatan Gua Tambang",
      signText: "Bawa Pedang dan Belencong sebelum masuk Gua Tambang! Semakin jauh menjelajah, tantangannya makin besar.",
    },
    { id: "hutan_bambu_1", scene: "hutan", kind: "tree_bambu", tx: 4, ty: 5, w: 1, h: 1, solid: true, hp: 4, maxHp: 4, label: "Rumpun Bambu Hutan" },
    { id: "hutan_bambu_2", scene: "hutan", kind: "tree_bambu", tx: 6, ty: 6, w: 1, h: 1, solid: true, hp: 4, maxHp: 4, label: "Rumpun Bambu Hutan" },
    { id: "hutan_bambu_3", scene: "hutan", kind: "tree_bambu", tx: 27, ty: 5, w: 1, h: 1, solid: true, hp: 4, maxHp: 4, label: "Rumpun Bambu Hutan" },
    { id: "hutan_bambu_4", scene: "hutan", kind: "tree_bambu", tx: 29, ty: 7, w: 1, h: 1, solid: true, hp: 4, maxHp: 4, label: "Rumpun Bambu Hutan" },
    { id: "hutan_bambu_5", scene: "hutan", kind: "tree_bambu", tx: 5, ty: 16, w: 1, h: 1, solid: true, hp: 4, maxHp: 4, label: "Rumpun Bambu Hutan" },
    { id: "hutan_bambu_6", scene: "hutan", kind: "tree_bambu", tx: 28, ty: 16, w: 1, h: 1, solid: true, hp: 4, maxHp: 4, label: "Rumpun Bambu Hutan" },
    { id: "hutan_beringin", scene: "hutan", kind: "tree_beringin", tx: 15, ty: 15, w: 2, h: 2, solid: true, hp: 10, maxHp: 10, label: "Beringin Hutan Tua" },
    { id: "hutan_stump_1", scene: "hutan", kind: "stump", tx: 11, ty: 6, w: 1, h: 1, solid: true, hp: 3, maxHp: 3, label: "Tunggul Jati" },
    { id: "hutan_stump_2", scene: "hutan", kind: "stump", tx: 22, ty: 6, w: 1, h: 1, solid: true, hp: 3, maxHp: 3, label: "Tunggul Jati" },
    { id: "hutan_rock_1", scene: "hutan", kind: "rock", tx: 12, ty: 16, w: 1, h: 1, solid: true, hp: 2, maxHp: 2, label: "Batu Kali" },
    { id: "hutan_rock_2", scene: "hutan", kind: "rock", tx: 20, ty: 16, w: 1, h: 1, solid: true, hp: 2, maxHp: 2, label: "Batu Kali" },
    { id: "hutan_jamur_1", scene: "hutan", kind: "mushroom", tx: 5, ty: 10, w: 1, h: 1, solid: false, label: "Jamur Kayu Hutan" },
    { id: "hutan_jamur_2", scene: "hutan", kind: "mushroom", tx: 28, ty: 10, w: 1, h: 1, solid: false, label: "Jamur Kayu Hutan" },
    { id: "hutan_melati_1", scene: "hutan", kind: "wild_flower", tx: 13, ty: 18, w: 1, h: 1, solid: false, label: "Bunga Melati Liar" },
    { id: "lantern_h1", scene: "hutan", kind: "lantern", tx: 14, ty: 5, w: 1, h: 1, solid: true, lit: true, label: "Lentera Gua" },
    { id: "lantern_h2", scene: "hutan", kind: "lantern", tx: 19, ty: 5, w: 1, h: 1, solid: true, lit: true, label: "Lentera Gua" },

    // =========================================================================
    // 4. PESISIR SELATAN (VIA BUS — BEACH, OCEAN FISHING PIER, COASTAL MERCHANT)
    // =========================================================================
    {
      id: "halte_bus_pesisir",
      scene: "pesisir",
      kind: "bus_stop",
      tx: 5,
      ty: 1,
      w: 5,
      h: 3,
      solid: true,
      label: "Halte Bus Pesisir (Kembali / Pindah Tujuan)",
    },
    {
      id: "pedagang_pesisir",
      scene: "pesisir",
      kind: "coastal_merchant",
      tx: 21,
      ty: 4,
      w: 4,
      h: 3,
      solid: true,
      label: "Kios Pedagang Pesisir (Buah Stamina & Benih)",
    },
    { id: "pesisir_kelapa_1", scene: "pesisir", kind: "tree_kelapa", tx: 2, ty: 6, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, hasFruit: true, label: "Pohon Kelapa Pantai" },
    { id: "pesisir_kelapa_2", scene: "pesisir", kind: "tree_kelapa", tx: 11, ty: 6, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, hasFruit: true, label: "Pohon Kelapa Pantai" },
    { id: "pesisir_kelapa_3", scene: "pesisir", kind: "tree_kelapa", tx: 27, ty: 5, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, hasFruit: true, label: "Pohon Kelapa Pantai" },
    { id: "pesisir_kelapa_4", scene: "pesisir", kind: "tree_kelapa", tx: 30, ty: 7, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, hasFruit: true, label: "Pohon Kelapa Pantai" },
    { id: "kerang_1", scene: "pesisir", kind: "seashell", tx: 8, ty: 11, w: 1, h: 1, solid: false, label: "Kerang Mutiara" },
    { id: "kerang_2", scene: "pesisir", kind: "seashell", tx: 24, ty: 11, w: 1, h: 1, solid: false, label: "Kerang Mutiara" },
    { id: "kerang_3", scene: "pesisir", kind: "seashell", tx: 12, ty: 12, w: 1, h: 1, solid: false, label: "Kerang Mutiara" },
    { id: "lantern_p1", scene: "pesisir", kind: "lantern", tx: 14, ty: 12, w: 1, h: 1, solid: true, lit: true, label: "Lentera Dermaga" },
    { id: "lantern_p2", scene: "pesisir", kind: "lantern", tx: 19, ty: 12, w: 1, h: 1, solid: true, lit: true, label: "Lentera Dermaga" },

    // =========================================================================
    // 5. LEMBAH KABUT (VIA BUS — HIGHLAND TEA PLANTATION & HEALING HOT SPRING)
    // =========================================================================
    {
      id: "halte_bus_lembah",
      scene: "lembah",
      kind: "bus_stop",
      tx: 4,
      ty: 15,
      w: 5,
      h: 3,
      solid: true,
      label: "Halte Bus Lembah Kabut (Kembali / Pindah Tujuan)",
    },
    {
      id: "sign_hot_spring",
      scene: "lembah",
      kind: "signpost",
      tx: 19,
      ty: 7,
      w: 1,
      h: 1,
      solid: true,
      label: "Pemandian Air Panas Alami",
      signText: "Masuk dan berendamlah di Pemandian Air Panas untuk memulihkan Tenaga dan Darahmu hingga penuh!",
    },
    { id: "lembah_cemara_1", scene: "lembah", kind: "tree_cemara", tx: 3, ty: 4, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, label: "Pohon Cemara Gunung" },
    { id: "lembah_cemara_2", scene: "lembah", kind: "tree_cemara", tx: 8, ty: 4, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, label: "Pohon Cemara Gunung" },
    { id: "lembah_cemara_3", scene: "lembah", kind: "tree_cemara", tx: 30, ty: 4, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, label: "Pohon Cemara Gunung" },
    { id: "lembah_cemara_4", scene: "lembah", kind: "tree_cemara", tx: 30, ty: 14, w: 1, h: 1, solid: true, hp: 5, maxHp: 5, label: "Pohon Cemara Gunung" },
    { id: "lembah_teh_1", scene: "lembah", kind: "tea_bush", tx: 16, ty: 13, w: 1, h: 1, solid: true, hasFruit: true, label: "Perdu Teh Kabut" },
    { id: "lembah_teh_2", scene: "lembah", kind: "tea_bush", tx: 18, ty: 13, w: 1, h: 1, solid: true, hasFruit: true, label: "Perdu Teh Kabut" },
    { id: "lembah_teh_3", scene: "lembah", kind: "tea_bush", tx: 20, ty: 13, w: 1, h: 1, solid: true, hasFruit: true, label: "Perdu Teh Kabut" },
    { id: "lembah_teh_4", scene: "lembah", kind: "tea_bush", tx: 22, ty: 15, w: 1, h: 1, solid: true, hasFruit: true, label: "Perdu Teh Kabut" },
    { id: "lembah_teh_5", scene: "lembah", kind: "tea_bush", tx: 24, ty: 15, w: 1, h: 1, solid: true, hasFruit: true, label: "Perdu Teh Kabut" },
    { id: "lembah_jamur_1", scene: "lembah", kind: "mushroom", tx: 5, ty: 9, w: 1, h: 1, solid: false, label: "Jamur Kayu Hutan" },
    { id: "lembah_jamur_2", scene: "lembah", kind: "mushroom", tx: 28, ty: 17, w: 1, h: 1, solid: false, label: "Jamur Kayu Hutan" },
    { id: "lantern_m1", scene: "lembah", kind: "lantern", tx: 20, ty: 12, w: 1, h: 1, solid: true, lit: true, label: "Lentera Pemandian" },
    { id: "lantern_m2", scene: "lembah", kind: "lantern", tx: 28, ty: 12, w: 1, h: 1, solid: true, lit: true, label: "Lentera Pemandian" },

    // =========================================================================
    // 6. RUMAH LIMASAN INTERIOR PROPS
    // =========================================================================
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
      label: "Pintu Keluar ke Halaman Sawah",
    },
  ];
}

// =========================================================================
// MULTI-FLOOR CAVE GENERATOR (Organic Ore Progression & Cave-Only Monsters!)
// =========================================================================
function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function pickCaveNodeKind(floor: number, rand: () => number): { kind: PropKind; hp: number; label: string } {
  const r = rand();
  // Organic floor-depth ore variety curve (never explicitly spoiled in UI!)
  if (floor <= 3) {
    if (r < 0.36) return { kind: "ore_copper", hp: 3, label: "Bongkahan Bijih Tembaga" };
    if (r < 0.56) return { kind: "ore_coal", hp: 2, label: "Batu Bara" };
    return { kind: "rock", hp: 2, label: "Batu Gua" };
  }
  if (floor <= 8) {
    if (r < 0.32) return { kind: "ore_iron", hp: 4, label: "Bongkahan Bijih Besi" };
    if (r < 0.56) return { kind: "ore_copper", hp: 3, label: "Bongkahan Bijih Tembaga" };
    if (r < 0.72) return { kind: "ore_coal", hp: 3, label: "Batu Bara" };
    if (r < 0.78) return { kind: "ore_gem", hp: 4, label: "Kristal Kuarsa" };
    return { kind: "rock", hp: 3, label: "Batu Gua Keras" };
  }
  if (floor <= 13) {
    if (r < 0.30) return { kind: "ore_gold", hp: 6, label: "Bongkahan Bijih Emas" };
    if (r < 0.58) return { kind: "ore_iron", hp: 4, label: "Bongkahan Bijih Besi" };
    if (r < 0.72) return { kind: "ore_coal", hp: 3, label: "Batu Bara" };
    if (r < 0.84) return { kind: "ore_gem", hp: 5, label: "Kristal Gua" };
    return { kind: "rock", hp: 4, label: "Batu Basal Gua" };
  }
  // Deepest abyssal floors 14+
  if (r < 0.28) return { kind: "ore_pamor", hp: 8, label: "Bongkahan Bijih Pamor Meteor" };
  if (r < 0.56) return { kind: "ore_gold", hp: 6, label: "Bongkahan Bijih Emas" };
  if (r < 0.72) return { kind: "ore_gem", hp: 6, label: "Permata Zamrud" };
  if (r < 0.86) return { kind: "ore_iron", hp: 5, label: "Bongkahan Bijih Besi" };
  return { kind: "ore_coal", hp: 4, label: "Batu Bara Pekat" };
}

function makeCaveMonster(id: string, kind: MonsterKind, tx: number, ty: number, floor: number): MonsterEntity {
  const scale = 1 + (floor - 1) * 0.08;
  const specs: Record<MonsterKind, { name: string; hp: number; atk: number; speed: number }> = {
    slime_hijau: { name: "Slime Sawah", hp: 14, atk: 5, speed: 34 },
    slime_gua: { name: "Slime Gua", hp: Math.round(18 * scale), atk: Math.round(7 * scale), speed: 42 },
    kelelawar: { name: "Kelelawar Gua", hp: Math.round(22 * scale), atk: Math.round(9 * scale), speed: 62 },
    laba_batu: { name: "Laba-Laba Batu", hp: Math.round(34 * scale), atk: Math.round(12 * scale), speed: 54 },
    golem_batu: { name: "Golem Batu", hp: Math.round(52 * scale), atk: Math.round(16 * scale), speed: 36 },
    roh_gua: { name: "Roh Penjaga Gua", hp: Math.round(68 * scale), atk: Math.round(20 * scale), speed: 58 },
  };
  const s = specs[kind];
  return {
    id,
    scene: "gua",
    kind,
    name: s.name,
    x: (tx + 0.5) * TILE_SIZE,
    y: (ty + 0.5) * TILE_SIZE,
    hp: s.hp,
    maxHp: s.hp,
    attack: s.atk,
    speed: s.speed,
    hitFlash: 0,
    knockVx: 0,
    knockVy: 0,
    attackCooldown: 0,
    moveTimer: 0.8,
    vx: 0,
    vy: 0,
  };
}

export function generateCaveFloor(
  floor: number,
  day: number,
  claimedChests: number[],
): { props: WorldProp[]; monsters: MonsterEntity[] } {
  const rand = seededRand(day * 997 + floor * 131);
  const props: WorldProp[] = [];
  const monsters: MonsterEntity[] = [];
  const occupied = new Set<string>();

  const mark = (tx: number, ty: number) => occupied.add(`${tx},${ty}`);

  // Safe entrance area around (3..6, 2..5)
  props.push({
    id: `cave_up_${floor}`,
    scene: "gua",
    kind: "cave_ladder_up",
    tx: 3,
    ty: 2,
    w: 1,
    h: 1,
    solid: true,
    label: floor === 1 ? "Tangga Keluar ke Hutan" : `Tangga Naik (Ke Lantai ${floor - 1} / Keluar)`,
  });
  mark(3, 2);

  // Elevator on floor 1 and every 5th checkpoint floor
  if (floor === 1 || floor % 5 === 0) {
    props.push({
      id: `cave_elev_${floor}`,
      scene: "gua",
      kind: "cave_elevator",
      tx: 6,
      ty: 2,
      w: 1,
      h: 1,
      solid: true,
      label: "Lift Tambang (Pilih Lantai Terbuka)",
    });
    mark(6, 2);
  }

  // Reserve player spawn (3..5, 3..5)
  for (let sy = 2; sy <= 5; sy++) {
    for (let sx = 2; sx <= 6; sx++) mark(sx, sy);
  }

  // Cave torches for atmospheric warm orange pools inside the dark echoing cavern
  const torchSpots: Array<[number, number]> = [
    [2, 4],
    [11, 2],
    [20, 4],
    [11, 15],
    [20, 14],
  ];
  torchSpots.forEach(([tx, ty], i) => {
    props.push({
      id: `cave_torch_${floor}_${i}`,
      scene: "gua",
      kind: "cave_torch",
      tx,
      ty,
      w: 1,
      h: 1,
      solid: true,
      lit: true,
      label: "Obor Dinding Gua",
    });
    mark(tx, ty);
  });

  // Milestone treasure chest on floors 5, 10, 15, 20!
  if (floor % 5 === 0 && !claimedChests.includes(floor)) {
    props.push({
      id: `cave_chest_${floor}`,
      scene: "gua",
      kind: "cave_chest",
      tx: 12,
      ty: 8,
      w: 1,
      h: 1,
      solid: true,
      opened: false,
      label: `Peti Harta Gua Lantai ${floor}`,
    });
    mark(12, 8);
  }

  // Place 24..32 rocks & ore veins scattered organically across the cavern
  const nodeCount = 24 + Math.min(10, Math.floor(floor * 0.6));
  let attempts = 0;
  let placed = 0;
  while (placed < nodeCount && attempts < 260) {
    attempts++;
    const tx = 3 + Math.floor(rand() * (GUA_W - 6));
    const ty = 3 + Math.floor(rand() * (GUA_H - 5));
    if (occupied.has(`${tx},${ty}`)) continue;
    const spec = pickCaveNodeKind(floor, rand);
    props.push({
      id: `cave_node_${floor}_${placed}`,
      scene: "gua",
      kind: spec.kind,
      tx,
      ty,
      w: 1,
      h: 1,
      solid: true,
      hp: spec.hp,
      maxHp: spec.hp,
      label: spec.label,
    });
    mark(tx, ty);
    placed++;
  }

  // Spawn 3..6 cave monsters suited to floor depth (well away from spawn safe zone)
  const monsterPool: MonsterKind[] =
    floor <= 3
      ? ["slime_gua", "kelelawar"]
      : floor <= 8
        ? ["slime_gua", "kelelawar", "laba_batu"]
        : floor <= 13
          ? ["kelelawar", "laba_batu", "golem_batu"]
          : ["laba_batu", "golem_batu", "roh_gua"];

  const monsterCount = Math.min(6, 3 + Math.floor(floor / 4));
  for (let i = 0; i < monsterCount; i++) {
    let mtx = 14;
    let mty = 9;
    for (let t = 0; t < 40; t++) {
      const rx = 8 + Math.floor(rand() * (GUA_W - 11));
      const ry = 4 + Math.floor(rand() * (GUA_H - 7));
      if (!occupied.has(`${rx},${ry}`)) {
        mtx = rx;
        mty = ry;
        mark(rx, ry);
        break;
      }
    }
    const kind = monsterPool[Math.floor(rand() * monsterPool.length)];
    monsters.push(makeCaveMonster(`cave_mob_${floor}_${i}`, kind, mtx, mty, floor));
  }

  return { props, monsters };
}

export function createInitialPlots(): Record<string, CropPlot> {
  const plots: Record<string, CropPlot> = {};
  for (let tx = 15; tx <= 17; tx++) {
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
      scene: "ladang",
      kind: "ayam",
      name: "Si Jago",
      x: 9.5 * TILE_SIZE,
      y: 12.4 * TILE_SIZE,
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
      scene: "ladang",
      kind: "ayam",
      name: "Bintik",
      x: 12.2 * TILE_SIZE,
      y: 13.6 * TILE_SIZE,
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
      scene: "ladang",
      kind: "bebek",
      name: "Kwek Sawah",
      x: 8.8 * TILE_SIZE,
      y: 16.0 * TILE_SIZE,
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
      scene: "ladang",
      kind: "bebek",
      name: "Gembul",
      x: 13.2 * TILE_SIZE,
      y: 16.2 * TILE_SIZE,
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

// Farm monsters: ONLY Slimes appear on the player's farm/sawah area!
export function createInitialFarmMonsters(): MonsterEntity[] {
  return [
    {
      id: "farm_slime_1",
      scene: "ladang",
      kind: "slime_hijau",
      name: "Slime Sawah",
      x: 27.5 * TILE_SIZE,
      y: 14.5 * TILE_SIZE,
      hp: 14,
      maxHp: 14,
      attack: 4,
      speed: 32,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      attackCooldown: 0,
      moveTimer: 1.3,
      vx: 0,
      vy: 0,
    },
    {
      id: "farm_slime_2",
      scene: "ladang",
      kind: "slime_hijau",
      name: "Slime Embun",
      x: 26.5 * TILE_SIZE,
      y: 21.2 * TILE_SIZE,
      hp: 14,
      maxHp: 14,
      attack: 4,
      speed: 32,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      attackCooldown: 0,
      moveTimer: 1.9,
      vx: 0,
      vy: 0,
    },
  ];
}

// All 4 village NPCs live in the separated KAMPUNG WARGA zone!
export function createInitialNpcs(): NpcEntity[] {
  return [
    {
      id: "pak_lurah",
      scene: "kampung",
      name: "Pak Lurah Danu",
      role: "Kepala Desa Embun",
      x: 20.5 * TILE_SIZE,
      y: 8.6 * TILE_SIZE,
      homeX: 20.5 * TILE_SIZE,
      homeY: 8.6 * TILE_SIZE,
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
      scene: "kampung",
      name: "Bu Sari",
      role: "Pemilik Warung & Koperasi",
      x: 8.0 * TILE_SIZE,
      y: 8.2 * TILE_SIZE,
      homeX: 8.0 * TILE_SIZE,
      homeY: 8.2 * TILE_SIZE,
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
      scene: "kampung",
      name: "Kang Asep",
      role: "Pandai Besi Desa",
      x: 14.0 * TILE_SIZE,
      y: 8.2 * TILE_SIZE,
      homeX: 14.0 * TILE_SIZE,
      homeY: 8.2 * TILE_SIZE,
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
      scene: "kampung",
      name: "Mbah Karso",
      role: "Sesepuh Desa & Penjaga Halte",
      x: 18.0 * TILE_SIZE,
      y: 17.5 * TILE_SIZE,
      homeX: 18.0 * TILE_SIZE,
      homeY: 17.5 * TILE_SIZE,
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
      title: "Bijih Tembaga untuk Tempaan",
      itemId: "bijih_tembaga",
      requiredQty: 3,
      rewardRupiah: 380,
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
    {
      npcId: "kang_asep",
      npcName: "Kang Asep",
      title: "Lendir Slime untuk Pelumas Besi",
      itemId: "lendir_slime",
      requiredQty: 2,
      rewardRupiah: 260,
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
