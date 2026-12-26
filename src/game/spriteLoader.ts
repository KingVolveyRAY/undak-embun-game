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
  | "shipping_box"
  | "stable"
  | "bus_stop"
  | "bus_vehicle"
  | "bus_ticket_machine"
  | "bus_sign"
  | "bus_bench"
  | "cave_entrance"
  | "coastal_merchant"
  | "horse_side"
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
  "shipping_box",
  "stable",
  "bus_vehicle",
  "bus_ticket_machine",
  "bus_sign",
  "bus_bench",
  "cave_entrance",
  "coastal_merchant",
  "horse_side",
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
let loadedCount = 0;

export function getSpriteLoadProgress(): { loaded: number; total: number } {
  return { loaded: loadedCount, total: ALL_KEYS.length };
}

export function preloadSprites(onProgress?: (loaded: number, total: number) => void): void {
  if (typeof window === "undefined") return;
  if (startedLoading) {
    onProgress?.(loadedCount, ALL_KEYS.length);
    return;
  }
  startedLoading = true;
  for (const key of ALL_KEYS) {
    const img = new Image();
    img.decoding = "async";
    const done = () => {
      loadedCount += 1;
      onProgress?.(loadedCount, ALL_KEYS.length);
    };
    img.onload = () => {
      cache[key] = img;
      done();
    };
    img.onerror = done;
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
