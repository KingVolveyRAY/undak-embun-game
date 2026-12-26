"use client";

export type SpriteKey =
  | "tile_grass_rendeng"
  | "tile_grass_gadu"
  | "tile_grass_pancaroba"
  | "tile_grass_labuh"
  | "tile_dirt"
  | "tile_sawah"
  | "tile_sawah_wet"
  | "tile_wood_interior"
  | "tile_stone_path"
  | "tile_terrace_wall"
  | "rumah_limasan"
  | "warung"
  | "forge"
  | "pos_ronda"
  | "saung"
  | "leuit"
  | "well"
  | "notice_board"
  | "shipping_basket"
  | "lantern_lit"
  | "lantern_off"
  | "tree_kelapa"
  | "tree_kelapa_fruit"
  | "tree_pisang"
  | "tree_pisang_fruit"
  | "tree_mangga"
  | "tree_mangga_fruit"
  | "tree_bambu"
  | "tree_beringin"
  | "rock"
  | "stump"
  | "weed"
  | "wild_flower"
  | "interior_bed"
  | "interior_tungku"
  | "interior_chest"
  | "interior_tea_table"
  | "interior_rug"
  | "player_down"
  | "player_up"
  | "player_left"
  | "player_right"
  | "npc_pak_lurah"
  | "npc_bu_sari"
  | "npc_kang_asep"
  | "npc_mbah_karso"
  | "animal_ayam"
  | "animal_bebek"
  | "pest_keong"
  | "pest_wereng";

const ALL_KEYS: SpriteKey[] = [
  "tile_grass_rendeng",
  "tile_grass_gadu",
  "tile_grass_pancaroba",
  "tile_grass_labuh",
  "tile_dirt",
  "tile_sawah",
  "tile_sawah_wet",
  "tile_wood_interior",
  "tile_stone_path",
  "tile_terrace_wall",
  "rumah_limasan",
  "warung",
  "forge",
  "pos_ronda",
  "saung",
  "leuit",
  "well",
  "notice_board",
  "shipping_basket",
  "lantern_lit",
  "lantern_off",
  "tree_kelapa",
  "tree_kelapa_fruit",
  "tree_pisang",
  "tree_pisang_fruit",
  "tree_mangga",
  "tree_mangga_fruit",
  "tree_bambu",
  "tree_beringin",
  "rock",
  "stump",
  "weed",
  "wild_flower",
  "interior_bed",
  "interior_tungku",
  "interior_chest",
  "interior_tea_table",
  "interior_rug",
  "player_down",
  "player_up",
  "player_left",
  "player_right",
  "npc_pak_lurah",
  "npc_bu_sari",
  "npc_kang_asep",
  "npc_mbah_karso",
  "animal_ayam",
  "animal_bebek",
  "pest_keong",
  "pest_wereng",
];

const cache: Partial<Record<SpriteKey, HTMLImageElement>> = {};
let startedLoading = false;

export function preloadSprites(): void {
  if (startedLoading || typeof window === "undefined") return;
  startedLoading = true;
  for (const key of ALL_KEYS) {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      cache[key] = img;
    };
    img.src = `/sprites/${key}.png`;
  }
}

export function getSprite(key: SpriteKey): HTMLImageElement | null {
  if (!startedLoading && typeof window !== "undefined") {
    preloadSprites();
  }
  const img = cache[key];
  if (!img || !img.complete || img.naturalWidth === 0) return null;
  return img;
}
