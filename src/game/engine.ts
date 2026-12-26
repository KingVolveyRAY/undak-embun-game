import {
  BUS_TICKET_PRICE,
  COOKING_RECIPES,
  CROPS,
  DAYS_PER_SEASON,
  FISH_TABLE,
  ITEMS,
  MAX_PLAYER_STAMINA_CAP,
  MAX_TOOL_LEVEL,
  MOUNT_PRICE,
  NPC_DIALOGUES,
  REGIONS,
  SEASON_ORDER,
  SEASONS,
  SWORD_RECIPES,
  TOOL_TIERS,
  TOOL_UPGRADES,
  formatRupiah,
  getActiveEvent,
} from "./catalog";
import type { VoiceProfile } from "./audio";
import { DEFAULT_APPEARANCE } from "./characterArt";
import {
  AnimalEntity,
  DaySummary,
  Direction,
  GameState,
  InventorySlot,
  MonsterEntity,
  NpcEntity,
  PlayerAppearance,
  SceneId,
  SeasonId,
  SerializedSave,
  ToolKind,
  WeatherId,
  WorldProp,
} from "./types";
import {
  HALTE_W,
  HUTAN_H,
  LADANG_MAP,
  LADANG_W,
  RUMAH_MAP,
  TILE_SIZE,
  createInitialAnimals,
  createInitialFarmMonsters,
  createInitialNpcs,
  createInitialPlots,
  createInitialProps,
  generateCaveFloor,
  generateDailyQuests,
  getMap,
  isAdjacentToIrrigation,
  isFarmableTile,
  isWalkableGround,
} from "./worldGen";

export type ModalKind =
  | null
  | "warung"
  | "coastal_shop"
  | "forge"
  | "cooking"
  | "chest"
  | "shipping"
  | "quests"
  | "leaderboard"
  | "profile"
  | "help"
  | "bag"
  | "npc"
  | "map"
  | "settings"
  | "bus"
  | "stable"
  | "cave_elevator"
  | "events";

export type SoundEffectKind =
  | "dig"
  | "water"
  | "chop"
  | "mine"
  | "harvest"
  | "pickup"
  | "coin"
  | "kentongan"
  | "cast"
  | "bite"
  | "catch"
  | "pet"
  | "sword"
  | "hit"
  | "monster_die"
  | "player_hurt"
  | "door"
  | "dawn"
  | "wakeup"
  | "footstep"
  | "hoofstep"
  | "mount"
  | "bus"
  | "forge"
  | "powerup"
  | "stairs"
  | "eat"
  | "error";

export interface EngineEvent {
  type: "sound" | "float" | "particle" | "modal" | "save" | "npc_dialog" | "voice";
  sound?: SoundEffectKind;
  x?: number;
  y?: number;
  text?: string;
  color?: string;
  particleKind?: "soil" | "water" | "leaf" | "spark" | "heart" | "wood" | "stone" | "gold" | "slash" | "steam";
  modal?: ModalKind;
  npcId?: string;
  npcLine?: string;
  voice?: VoiceProfile;
  voiceText?: string;
}

export interface MoveInput {
  dx: number;
  dy: number;
}

export interface TargetPrompt {
  label: string;
  actionHint: string;
  tx: number;
  ty: number;
  prop?: WorldProp;
  npc?: NpcEntity;
  animal?: AnimalEntity;
  monster?: MonsterEntity;
}

export const INVENTORY_SIZE = 24;
export const CHEST_SIZE = 24;

export interface NewGameOptions {
  farmerName?: string;
  farmName?: string;
  villageName?: string;
  favoriteThing?: string;
  appearance?: Partial<PlayerAppearance>;
  saveId?: string;
}

export function createInitialGameState(
  farmerNameOrOpts: string | NewGameOptions = "Petani Baru",
  villageNameArg = "Desa Embun",
): GameState {
  const opts: NewGameOptions =
    typeof farmerNameOrOpts === "string"
      ? { farmerName: farmerNameOrOpts, villageName: villageNameArg }
      : farmerNameOrOpts;

  const farmerName = (opts.farmerName || "Petani Baru").trim() || "Petani Baru";
  const farmName = (opts.farmName || "Embun").trim() || "Embun";
  const villageName = (opts.villageName || `Ladang ${farmName}`).trim();
  const favoriteThing = (opts.favoriteThing || "Kopi Tubruk").trim() || "Kopi Tubruk";
  const saveId = opts.saveId || `farm_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`;
  const appearance: PlayerAppearance = { ...DEFAULT_APPEARANCE, ...(opts.appearance || {}) };

  const inventory: Array<InventorySlot | null> = Array(INVENTORY_SIZE).fill(null);
  inventory[0] = { itemId: "cangkul", qty: 1 };
  inventory[1] = { itemId: "gembor", qty: 1 };
  inventory[2] = { itemId: "arit", qty: 1 };
  inventory[3] = { itemId: "golok", qty: 1 };
  inventory[4] = { itemId: "belencong", qty: 1 };
  inventory[5] = { itemId: "pancing", qty: 1 };
  inventory[6] = { itemId: "pedang_kayu", qty: 1 };
  inventory[7] = { itemId: "benih_padi", qty: 8 };
  inventory[8] = { itemId: "kopi_tubruk", qty: 2 };
  inventory[9] = { itemId: "benih_kangkung", qty: 6 };

  const chest: Array<InventorySlot | null> = Array(CHEST_SIZE).fill(null);
  chest[0] = { itemId: "benih_cabai", qty: 4 };
  chest[1] = { itemId: "pisang_goreng", qty: 2 };
  chest[2] = { itemId: "kayu_jati", qty: 6 };
  chest[3] = { itemId: "batu_kali", qty: 4 };

  return {
    version: 2,
    saveId,
    farmerName,
    farmName,
    villageName,
    favoriteThing,
    scene: "ladang",
    day: 1,
    season: "rendeng",
    weather: "cerah",
    timeMinutes: 390, // 06:30 pagi
    rupiah: 1200,
    player: {
      x: 10.5 * TILE_SIZE,
      y: 8.4 * TILE_SIZE,
      dir: "down",
      moving: false,
      animTime: 0,
      actionTimer: 0,
      actionTool: null,
      activeWeaponId: null,
      stamina: 100,
      maxStamina: 100,
      hp: 100,
      maxHp: 100,
      invulnTimer: 0,
      waterCharge: 20,
      maxWaterCharge: 20,
      selectedSlot: 0,
      restedSaungToday: false,
      sippedTeaToday: false,
      speedBuffTimer: 0,
      mountOwned: false,
      mounted: false,
      mountName: "Si Kilat",
      appearance,
    },
    toolLevels: {
      cangkul: 1,
      gembor: 1,
      arit: 1,
      golok: 1,
      belencong: 1,
      pancing: 1,
    },
    cave: {
      currentFloor: 1,
      maxFloorReached: 1,
      claimedChests: [],
      ladderRevealed: false,
    },
    inventory,
    chest,
    shippingBin: [],
    plots: createInitialPlots(),
    props: createInitialProps(),
    caveProps: [],
    animals: createInitialAnimals(),
    monsters: createInitialFarmMonsters(),
    npcs: createInitialNpcs(),
    quests: generateDailyQuests(1, "rendeng"),
    stats: {
      totalEarned: 0,
      cropsHarvested: 0,
      fishCaught: 0,
      monstersDefeated: 0,
      oresMined: 0,
      deepestCaveFloor: 1,
      questsCompleted: 0,
      dishesCooked: 0,
    },
    fishing: {
      active: false,
      phase: "waiting",
      timer: 0,
      targetFishId: "ikan_lele",
      fishPos: 0.5,
      fishVel: 0,
      barPos: 0.45,
      barVel: 0,
      barHeight: 0.28,
      progress: 0.3,
      waterTx: 6,
      waterTy: 15,
      holding: false,
    },
    lastSummary: null,
    sleepTransition: { active: false, phase: "fadeout", timer: 0, exhausted: false },
    sceneTransition: null,
    toast: null,
    moveTarget: null,
    hotSpringTimer: 0,
    stepAudioTimer: 0,
  };
}

export function serializeState(state: GameState): SerializedSave {
  return {
    version: 2,
    saveId: state.saveId,
    farmerName: state.farmerName,
    farmName: state.farmName,
    villageName: state.villageName,
    favoriteThing: state.favoriteThing,
    scene: state.scene,
    day: state.day,
    season: state.season,
    weather: state.weather,
    timeMinutes: Math.floor(state.timeMinutes),
    rupiah: Math.floor(state.rupiah),
    player: { ...state.player, appearance: { ...state.player.appearance } },
    toolLevels: { ...state.toolLevels },
    cave: { ...state.cave, claimedChests: [...state.cave.claimedChests] },
    inventory: state.inventory.map((s) => (s ? { ...s } : null)),
    chest: state.chest.map((s) => (s ? { ...s } : null)),
    shippingBin: state.shippingBin.map((s) => ({ ...s })),
    plots: Object.fromEntries(
      Object.entries(state.plots).map(([k, v]) => [k, { ...v }]),
    ),
    props: state.props.map((p) => ({ ...p })),
    animals: state.animals.map((a) => ({ ...a })),
    npcs: state.npcs.map((n) => ({ ...n })),
    quests: state.quests.map((q) => ({ ...q })),
    stats: { ...state.stats },
  };
}

const VALID_SCENES = new Set<SceneId>(["ladang", "rumah", "halte", "kampung", "hutan", "gua", "pesisir", "lembah"]);

export function hydrateState(saved: Partial<SerializedSave>): GameState {
  const base = createInitialGameState(saved.farmerName || "Petani Desa", saved.villageName || "Desa Embun");
  if (!saved || typeof saved !== "object") return base;

  const isLegacyV1 = !saved.version || saved.version < 2;

  const inventory = Array.isArray(saved.inventory)
    ? Array.from({ length: INVENTORY_SIZE }, (_, i) => saved.inventory?.[i] ?? null)
    : base.inventory;
  const chest = Array.isArray(saved.chest)
    ? Array.from({ length: CHEST_SIZE }, (_, i) => saved.chest?.[i] ?? null)
    : base.chest;

  // Ensure legacy players automatically receive a starter wooden sword if they don't own any sword yet!
  const hasAnySword =
    inventory.some((s) => s && ITEMS[s.itemId]?.category === "weapon") ||
    chest.some((s) => s && ITEMS[s.itemId]?.category === "weapon");
  if (!hasAnySword) {
    addItem(inventory, "pedang_kayu", 1);
  }

  let scene: SceneId = "ladang";
  if (saved.scene && saved.scene !== "desa" && VALID_SCENES.has(saved.scene as SceneId)) {
    scene = saved.scene as SceneId;
  } else if (saved.scene === "rumah") {
    scene = "rumah";
  }

  // If migrating from v1 (single-zone "desa") -> reset props/npcs/animals to the new v2 multi-zone layout while keeping hearts/plots/inventory/rupiah!
  const npcs = isLegacyV1
    ? base.npcs.map((n) => {
        const old = saved.npcs?.find((o) => o.id === n.id);
        return old ? { ...n, hearts: old.hearts, talkedToday: old.talkedToday, giftedToday: old.giftedToday } : n;
      })
    : Array.isArray(saved.npcs) && saved.npcs.length > 0
      ? saved.npcs.map((n) => ({ ...n, scene: n.scene || "kampung" }))
      : base.npcs;

  const animals = isLegacyV1
    ? base.animals.map((a) => {
        const old = saved.animals?.find((o) => o.id === a.id);
        return old ? { ...a, hearts: old.hearts, pettedToday: old.pettedToday } : a;
      })
    : Array.isArray(saved.animals) && saved.animals.length > 0
      ? saved.animals.map((a) => ({ ...a, scene: a.scene || "ladang" }))
      : base.animals;

  let props =
    !isLegacyV1 && Array.isArray(saved.props) && saved.props.length > 0
      ? saved.props.filter((p) => p.kind !== "bus_stop")
      : base.props;

  // Seamless v2.2/bus-zone migration: ensure dedicated Halte Bus zone props & separated bus components exist
  if (props !== base.props) {
    const existingIds = new Set(props.map((p) => p.id));
    const hasHalteProps = props.some((p) => p.scene === "halte");
    const migratedAdditions = base.props.filter((bp) => {
      if (existingIds.has(bp.id)) return false;
      if (!hasHalteProps && bp.scene === "halte") return true;
      if (
        bp.kind === "bus_vehicle" ||
        bp.kind === "bus_ticket_machine" ||
        bp.kind === "bus_sign" ||
        bp.kind === "bus_bench"
      ) {
        return true;
      }
      return false;
    });
    if (migratedAdditions.length > 0) {
      props = [...props, ...migratedAdditions];
    }
  }

  const hydrated: GameState = {
    ...base,
    version: 2,
    saveId: saved.saveId || base.saveId,
    farmerName: saved.farmerName ?? base.farmerName,
    farmName: saved.farmName ?? (saved.villageName?.replace(/^Ladang\s+/i, "") || base.farmName),
    villageName: saved.villageName ?? base.villageName,
    favoriteThing: saved.favoriteThing ?? base.favoriteThing,
    scene: scene === "gua" ? "hutan" : scene, // spawn safely outside cave entrance on reload
    day: typeof saved.day === "number" && saved.day >= 1 ? saved.day : base.day,
    season: saved.season && SEASONS[saved.season] ? saved.season : base.season,
    weather: saved.weather ?? base.weather,
    timeMinutes: typeof saved.timeMinutes === "number" ? saved.timeMinutes : base.timeMinutes,
    rupiah: typeof saved.rupiah === "number" ? saved.rupiah : base.rupiah,
    player: {
      ...base.player,
      ...(saved.player || {}),
      x: isLegacyV1 ? base.player.x : (saved.player?.x ?? base.player.x),
      y: isLegacyV1 ? base.player.y : (saved.player?.y ?? base.player.y),
      hp: saved.player?.hp ?? base.player.hp,
      maxHp: saved.player?.maxHp ?? base.player.maxHp,
      mountOwned: saved.player?.mountOwned ?? false,
      mounted: false,
      mountName: saved.player?.mountName || "Si Kilat",
      appearance: { ...DEFAULT_APPEARANCE, ...(saved.player?.appearance || {}) },
      actionTimer: 0,
      actionTool: null,
      activeWeaponId: null,
      invulnTimer: 0,
      moving: false,
    },
    toolLevels: { ...base.toolLevels, ...(saved.toolLevels || {}) },
    cave: {
      currentFloor: saved.cave?.currentFloor ?? 1,
      maxFloorReached: Math.max(1, saved.cave?.maxFloorReached ?? 1),
      claimedChests: Array.isArray(saved.cave?.claimedChests) ? saved.cave.claimedChests : [],
      ladderRevealed: false,
    },
    inventory,
    chest,
    shippingBin: Array.isArray(saved.shippingBin) ? saved.shippingBin : [],
    plots: saved.plots && typeof saved.plots === "object" ? saved.plots : base.plots,
    props,
    animals,
    npcs,
    quests: Array.isArray(saved.quests) && saved.quests.length > 0 ? saved.quests : base.quests,
    stats: {
      ...base.stats,
      ...(saved.stats || {}),
      monstersDefeated: saved.stats?.monstersDefeated ?? saved.stats?.pestsCleared ?? 0,
    },
  };

  if (scene === "gua") {
    hydrated.player.x = 16.5 * TILE_SIZE;
    hydrated.player.y = 5.4 * TILE_SIZE;
  }

  return hydrated;
}

export function addItem(
  slots: Array<InventorySlot | null>,
  itemId: string,
  qty: number,
): boolean {
  if (qty <= 0 || !ITEMS[itemId]) return false;
  const cat = ITEMS[itemId].category;
  const nonStackable = cat === "tool" || cat === "weapon";
  if (!nonStackable) {
    for (const slot of slots) {
      if (slot && slot.itemId === itemId) {
        slot.qty += qty;
        return true;
      }
    }
  }
  const emptyIdx = slots.findIndex((s) => s === null);
  if (emptyIdx === -1) return false;
  slots[emptyIdx] = { itemId, qty };
  return true;
}

export function removeItem(
  slots: Array<InventorySlot | null>,
  itemId: string,
  qty: number,
): boolean {
  if (countItem(slots, itemId) < qty) return false;
  let remaining = qty;
  for (let i = 0; i < slots.length && remaining > 0; i++) {
    const slot = slots[i];
    if (slot && slot.itemId === itemId) {
      const take = Math.min(slot.qty, remaining);
      slot.qty -= take;
      remaining -= take;
      if (slot.qty <= 0) slots[i] = null;
    }
  }
  return true;
}

export function countItem(slots: Array<InventorySlot | null>, itemId: string): number {
  let total = 0;
  for (const s of slots) {
    if (s && s.itemId === itemId) total += s.qty;
  }
  return total;
}

export function getSelectedSlot(state: GameState): InventorySlot | null {
  return state.inventory[state.player.selectedSlot] ?? null;
}

export function transferSlotBetween(
  from: Array<InventorySlot | null>,
  to: Array<InventorySlot | null>,
  index: number,
): boolean {
  const slot = from[index];
  if (!slot) return false;
  const def = ITEMS[slot.itemId];
  if (!def || def.category === "tool") return false;
  if (!addItem(to, slot.itemId, slot.qty)) return false;
  from[index] = null;
  return true;
}

export function swapInventorySlots(state: GameState, a: number, b: number): void {
  if (a < 0 || b < 0 || a >= state.inventory.length || b >= state.inventory.length) return;
  const temp = state.inventory[a];
  state.inventory[a] = state.inventory[b];
  state.inventory[b] = temp;
}

export function getActiveProps(state: GameState): WorldProp[] {
  if (state.scene === "gua") return state.caveProps;
  return state.props;
}

export function getFacingTile(state: GameState): { tx: number; ty: number } {
  const px = Math.floor(state.player.x / TILE_SIZE);
  const py = Math.floor(state.player.y / TILE_SIZE);
  switch (state.player.dir) {
    case "up":
      return { tx: px, ty: py - 1 };
    case "down":
      return { tx: px, ty: py + 1 };
    case "left":
      return { tx: px - 1, ty: py };
    case "right":
      return { tx: px + 1, ty: py };
  }
}

export function isPointBlocked(state: GameState, px: number, py: number, radius = 9): boolean {
  const map = getMap(state.scene);
  const props = getActiveProps(state);
  const corners = [
    [px - radius, py - radius * 0.5],
    [px + radius, py - radius * 0.5],
    [px - radius, py + radius * 0.7],
    [px + radius, py + radius * 0.7],
  ];

  for (const [cx, cy] of corners) {
    const tx = Math.floor(cx / TILE_SIZE);
    const ty = Math.floor(cy / TILE_SIZE);
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
    if (!isWalkableGround(map.ground[ty][tx])) return true;

    for (const prop of props) {
      if (prop.scene !== state.scene || !prop.solid) continue;
      const x0 = prop.tx * TILE_SIZE + 3;
      const y0 = prop.ty * TILE_SIZE + 5;
      const x1 = (prop.tx + prop.w) * TILE_SIZE - 3;
      const y1 = (prop.ty + prop.h) * TILE_SIZE - 3;
      if (cx >= x0 && cx <= x1 && cy >= y0 && cy <= y1) {
        return true;
      }
    }
  }
  return false;
}

export function findPropAtTile(state: GameState, tx: number, ty: number): WorldProp | undefined {
  const props = getActiveProps(state);
  return props.find(
    (p) =>
      p.scene === state.scene &&
      tx >= p.tx &&
      tx < p.tx + p.w &&
      ty >= p.ty &&
      ty < p.ty + p.h,
  );
}

function findNearestEntity<T extends { x: number; y: number; scene?: SceneId }>(
  list: T[],
  scene: SceneId,
  px: number,
  py: number,
  maxDist: number,
): T | undefined {
  let best: T | undefined;
  let bestDist = maxDist;
  for (const item of list) {
    if (item.scene && item.scene !== scene) continue;
    const d = Math.hypot(item.x - px, item.y - py);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return best;
}

// =============================================================================
// SCENE TRANSITIONS (SMOOTH FADE OUT -> SWAP SCENE -> FADE IN) & CAVE FLOORS
// =============================================================================
export function enterCaveFloor(state: GameState, floor: number): void {
  const clamped = Math.max(1, Math.min(30, floor));
  state.scene = "gua";
  state.cave.currentFloor = clamped;
  state.cave.maxFloorReached = Math.max(state.cave.maxFloorReached, clamped);
  state.stats.deepestCaveFloor = Math.max(state.stats.deepestCaveFloor, clamped);
  state.cave.ladderRevealed = false;
  state.player.mounted = false;

  const generated = generateCaveFloor(clamped, state.day, state.cave.claimedChests);
  state.caveProps = generated.props;
  // Replace only cave monsters; preserve farm slimes in ladang!
  const farmMonsters = state.monsters.filter((m) => m.scene !== "gua");
  state.monsters = [...farmMonsters, ...generated.monsters];

  state.player.x = 3.5 * TILE_SIZE;
  state.player.y = 3.6 * TILE_SIZE;
  state.player.dir = "down";
  state.moveTarget = null;
}

export function startSceneTransition(
  state: GameState,
  targetScene: SceneId,
  targetX: number,
  targetY: number,
  targetDir: Direction,
  events: EngineEvent[],
  opts?: { targetCaveFloor?: number; bannerText?: string; isBusRide?: boolean },
): void {
  if (state.sceneTransition?.active) return;
  state.fishing.active = false;
  state.moveTarget = null;
  state.sceneTransition = {
    active: true,
    phase: "fadeout",
    alpha: 0,
    targetScene,
    targetX,
    targetY,
    targetDir,
    targetCaveFloor: opts?.targetCaveFloor,
    bannerText: opts?.bannerText ?? REGIONS[targetScene].name,
    isBusRide: opts?.isBusRide,
  };
  if (opts?.isBusRide) {
    events.push({ type: "sound", sound: "bus" });
  } else if (targetScene === "gua") {
    events.push({ type: "sound", sound: "stairs" });
  } else {
    events.push({ type: "sound", sound: "door" });
  }
}

export function applySceneTransitionNow(state: GameState): void {
  const tr = state.sceneTransition;
  if (!tr) return;
  if (tr.targetScene === "gua") {
    enterCaveFloor(state, tr.targetCaveFloor ?? 1);
  } else {
    state.scene = tr.targetScene;
    state.player.x = tr.targetX;
    state.player.y = tr.targetY;
    state.player.dir = tr.targetDir;
    if (tr.targetScene === "rumah") {
      state.player.mounted = false;
    }
  }
  const regionText =
    tr.targetScene === "gua"
      ? `Gua Tambang — Lantai ${state.cave.currentFloor}`
      : tr.bannerText || REGIONS[tr.targetScene].name;
  state.toast = { text: regionText, timer: 2.2 };
}

export function rideBusTo(state: GameState, dest: "halte" | "pesisir" | "lembah", events: EngineEvent[]): boolean {
  if (state.scene === dest) {
    state.toast = { text: `Kamu sudah berada di ${REGIONS[dest].name}.`, timer: 2.0 };
    return false;
  }
  if (state.rupiah < BUS_TICKET_PRICE) {
    state.toast = { text: `Ongkos Bus Desa ${formatRupiah(BUS_TICKET_PRICE)}. Rupiah belum cukup.`, timer: 2.4 };
    events.push({ type: "sound", sound: "error" });
    return false;
  }
  state.rupiah -= BUS_TICKET_PRICE;
  if (dest === "pesisir") {
    startSceneTransition(state, "pesisir", 8.5 * TILE_SIZE, 5.6 * TILE_SIZE, "down", events, {
      bannerText: "Tiba di Pesisir Selatan",
      isBusRide: true,
    });
  } else if (dest === "lembah") {
    startSceneTransition(state, "lembah", 8.5 * TILE_SIZE, 17.5 * TILE_SIZE, "up", events, {
      bannerText: "Tiba di Lembah Kabut",
      isBusRide: true,
    });
  } else {
    startSceneTransition(state, "halte", 13.5 * TILE_SIZE, 7.6 * TILE_SIZE, "down", events, {
      bannerText: "Tiba di Halte Bus Nusantara",
      isBusRide: true,
    });
  }
  return true;
}

export function buyMount(state: GameState, events: EngineEvent[]): boolean {
  if (state.player.mountOwned) {
    state.toast = { text: `${state.player.mountName} sudah menjadi tungganganmu! Tekan R untuk naik.`, timer: 2.4 };
    return false;
  }
  if (state.rupiah < MOUNT_PRICE) {
    state.toast = { text: `Butuh ${formatRupiah(MOUNT_PRICE)} untuk mengadopsi Kuda Sumbawa.`, timer: 2.4 };
    events.push({ type: "sound", sound: "error" });
    return false;
  }
  state.rupiah -= MOUNT_PRICE;
  state.player.mountOwned = true;
  state.player.mounted = true;
  events.push({ type: "sound", sound: "mount" });
  events.push({ type: "sound", sound: "coin" });
  state.toast = { text: "Kuda Sumbawa 'Si Kilat' siap menemani! Tekan [R] atau ikon Kuda untuk naik/turun.", timer: 3.6 };
  return true;
}

export function toggleMount(state: GameState, events: EngineEvent[]): boolean {
  if (!state.player.mountOwned) {
    state.toast = { text: "Adopsi Kuda Sumbawa dulu di Kandang Kuda Kampung Warga!", timer: 2.6 };
    events.push({ type: "sound", sound: "error" });
    return false;
  }
  if (state.scene === "rumah" || state.scene === "gua") {
    state.player.mounted = false;
    state.toast = { text: "Kuda menunggu di luar ruangan / gua.", timer: 2.2 };
    events.push({ type: "sound", sound: "error" });
    return false;
  }
  if (state.fishing.active) return false;
  state.player.mounted = !state.player.mounted;
  events.push({ type: "sound", sound: "mount" });
  events.push({
    type: "float",
    x: state.player.x,
    y: state.player.y - 20,
    text: state.player.mounted ? `Naik ${state.player.mountName}!` : "Turun dari Kuda",
    color: "#FDE68A",
  });
  return true;
}

// =============================================================================
// INTERACTION PROMPTS
// =============================================================================
export function getInteractionPrompt(state: GameState): TargetPrompt | null {
  if (state.fishing.active) {
    return {
      label:
        state.fishing.phase === "bite"
          ? "Ikan menyambar! Tarik sekarang!"
          : state.fishing.phase === "reeling"
            ? "Tahan tombol agar ikan tetap di zona hijau"
            : "Menunggu ikan menyambar kail...",
      actionHint: "Tarik",
      tx: state.fishing.waterTx,
      ty: state.fishing.waterTy,
    };
  }

  const { tx, ty } = getFacingTile(state);
  const faceX = (tx + 0.5) * TILE_SIZE;
  const faceY = (ty + 0.5) * TILE_SIZE;
  const selected = getSelectedSlot(state);
  const selectedDef = selected ? ITEMS[selected.itemId] : null;

  // 1. If holding a Sword and a monster is within reach, prioritize combat prompt!
  const nearbyMonster = findNearestEntity(
    state.monsters,
    state.scene,
    faceX,
    faceY,
    selectedDef?.weaponStats ? selectedDef.weaponStats.range : 38,
  );
  if (nearbyMonster && selectedDef?.category === "weapon") {
    return {
      label: `Serang ${nearbyMonster.name} (${nearbyMonster.hp}/${nearbyMonster.maxHp} HP) dengan ${selectedDef.name}`,
      actionHint: "Tebas",
      tx,
      ty,
      monster: nearbyMonster,
    };
  }

  // 2. Nearby NPC in current scene
  const npc = findNearestEntity(state.npcs, state.scene, faceX, faceY, 34);
  if (npc) {
    const canGift =
      selectedDef &&
      selectedDef.category !== "tool" &&
      selectedDef.category !== "weapon" &&
      !npc.giftedToday;
    return {
      label: canGift
        ? `Berikan ${selectedDef.name} atau Ngobrol: ${npc.name}`
        : `Ngobrol dengan ${npc.name} (${npc.role})`,
      actionHint: "Ngobrol",
      tx,
      ty,
      npc,
    };
  }

  // 3. Nearby monster (even without sword selected)
  if (nearbyMonster) {
    return {
      label: `Hadapi ${nearbyMonster.name} (${nearbyMonster.hp}/${nearbyMonster.maxHp} HP) — Pilih Pedang!`,
      actionHint: "Serang",
      tx,
      ty,
      monster: nearbyMonster,
    };
  }

  // 4. Nearby animal
  const animal = findNearestEntity(state.animals, state.scene, faceX, faceY, 32);
  if (animal) {
    return {
      label: animal.pettedToday
        ? `${animal.name} sudah senang hari ini`
        : `Elus ${animal.name} (${animal.kind === "ayam" ? "Ayam Kampung" : "Bebek Sawah"})`,
      actionHint: "Elus",
      tx,
      ty,
      animal,
    };
  }

  // 5. Props on facing tile or player's tile
  const ptx = Math.floor(state.player.x / TILE_SIZE);
  const pty = Math.floor(state.player.y / TILE_SIZE);
  const prop = findPropAtTile(state, tx, ty) || findPropAtTile(state, ptx, pty);
  if (prop && prop.kind !== "wood_fence") {
    if (
      prop.kind === "tree_kelapa" ||
      prop.kind === "tree_pisang" ||
      prop.kind === "tree_mangga" ||
      prop.kind === "tea_bush"
    ) {
      if (prop.hasFruit) {
        return { label: `Petik dari ${prop.label}`, actionHint: "Petik", tx, ty, prop };
      }
      if (selectedDef?.toolKind === "golok" && prop.kind !== "tea_bush") {
        return { label: `Tebang ${prop.label} (${prop.hp}/${prop.maxHp})`, actionHint: "Tebang", tx, ty, prop };
      }
      return { label: `${prop.label} (tumbuh lagi besok)`, actionHint: "Cek", tx, ty, prop };
    }
    if (
      prop.kind === "tree_bambu" ||
      prop.kind === "tree_beringin" ||
      prop.kind === "tree_cemara" ||
      prop.kind === "stump"
    ) {
      return {
        label:
          selectedDef?.toolKind === "golok"
            ? `Tebang ${prop.label} (${prop.hp}/${prop.maxHp})`
            : `${prop.label} (pakai Golok untuk menebang)`,
        actionHint: "Tebang",
        tx,
        ty,
        prop,
      };
    }
    if (
      prop.kind === "rock" ||
      prop.kind === "ore_coal" ||
      prop.kind === "ore_copper" ||
      prop.kind === "ore_iron" ||
      prop.kind === "ore_gold" ||
      prop.kind === "ore_pamor" ||
      prop.kind === "ore_gem"
    ) {
      return {
        label:
          selectedDef?.toolKind === "belencong"
            ? `Tambang ${prop.label} (${prop.hp}/${prop.maxHp})`
            : `${prop.label} (pakai Belencong untuk menambang)`,
        actionHint: "Tambang",
        tx,
        ty,
        prop,
      };
    }
    if (prop.kind === "weed") return { label: "Babat Alang-alang", actionHint: "Babat", tx, ty, prop };
    if (prop.kind === "wild_flower" || prop.kind === "seashell" || prop.kind === "mushroom") {
      return { label: `Ambil ${prop.label}`, actionHint: "Ambil", tx, ty, prop };
    }
    if (prop.kind === "egg_ayam" || prop.kind === "egg_bebek") {
      return { label: `Ambil ${prop.label}`, actionHint: "Ambil", tx, ty, prop };
    }
    return { label: prop.label, actionHint: "Interaksi", tx, ty, prop };
  }

  // 6. Water / Ocean / Farm interactions
  const map = getMap(state.scene);
  if (tx >= 0 && ty >= 0 && tx < map.width && ty < map.height) {
    const ground = map.ground[ty][tx];
    if (ground === "water_pond" || ground === "irrigation" || ground === "ocean") {
      if (selectedDef?.toolKind === "pancing") {
        return {
          label:
            ground === "ocean"
              ? "Lempar Pancing ke Laut Pesisir"
              : ground === "water_pond"
                ? "Lempar Pancing ke Empang"
                : "Pancing di Aliran Sungai",
          actionHint: "Mancing",
          tx,
          ty,
        };
      }
      if (selectedDef?.toolKind === "gembor" && ground !== "ocean") {
        return { label: "Isi Gembor dari Air Desa", actionHint: "Isi Air", tx, ty };
      }
      return {
        label: ground === "ocean" ? "Laut Pesisir (pakai Pancing)" : "Air Jernih (pakai Pancing / Gembor)",
        actionHint: "Cek",
        tx,
        ty,
      };
    }

    if (state.scene === "ladang" && isFarmableTile(tx, ty)) {
      const key = `${tx},${ty}`;
      const plot = state.plots[key];
      if (plot?.cropId) {
        const crop = CROPS[plot.cropId];
        if (plot.stage >= 3) {
          return { label: `Panen ${crop.name}`, actionHint: "Panen", tx, ty };
        }
        if (selectedDef?.toolKind === "gembor") {
          return {
            label: plot.watered
              ? `${crop.name} sudah disiram`
              : `Siram ${crop.name} (Air: ${state.player.waterCharge}/${state.player.maxWaterCharge})`,
            actionHint: "Siram",
            tx,
            ty,
          };
        }
        return {
          label: `${crop.name} (Tahap ${plot.stage}/3, ${plot.watered ? "Basah" : "Perlu Disiram"})`,
          actionHint: "Cek",
          tx,
          ty,
        };
      }
      if (plot?.tilled) {
        if (selectedDef?.category === "seed") {
          return { label: `Tanam ${selectedDef.name}`, actionHint: "Tanam", tx, ty };
        }
        if (selectedDef?.toolKind === "gembor") {
          return { label: "Siram Petak Sawah", actionHint: "Siram", tx, ty };
        }
        return { label: "Petak Gembur (pilih Benih untuk menanam)", actionHint: "Cek", tx, ty };
      }
      if (selectedDef?.toolKind === "cangkul") {
        return { label: "Cangkul Petak Sawah", actionHint: "Cangkul", tx, ty };
      }
      return { label: "Lahan Sawah Berundak (pakai Cangkul)", actionHint: "Cek", tx, ty };
    }
  }

  // 7. Sword free-swing anywhere!
  if (selectedDef?.category === "weapon") {
    return {
      label: `Ayun ${selectedDef.name} (${selectedDef.weaponStats?.attack ?? 5} ATK)`,
      actionHint: "Tebas",
      tx,
      ty,
    };
  }

  // 8. Edible food or Max Stamina Elixir
  if (selectedDef && (selectedDef.category === "food" || selectedDef.category === "elixir")) {
    if (selectedDef.maxStaminaBoost) {
      return {
        label: `Konsumsi ${selectedDef.name} (+${selectedDef.maxStaminaBoost} Max Tenaga Permanen!)`,
        actionHint: "Minum",
        tx,
        ty,
      };
    }
    if (selectedDef.staminaRestore) {
      return {
        label: `Santap ${selectedDef.name} (+${selectedDef.staminaRestore} Tenaga)`,
        actionHint: "Makan",
        tx,
        ty,
      };
    }
  }

  return null;
}

function consumeStamina(state: GameState, cost: number, events: EngineEvent[]): boolean {
  if (state.player.stamina < cost) {
    state.toast = { text: "Tenaga habis! Istirahat di Saung, Pemandian Air Panas, santap makanan, atau tidur.", timer: 2.8 };
    events.push({ type: "sound", sound: "error" });
    return false;
  }
  state.player.stamina = Math.max(0, state.player.stamina - cost);
  return true;
}

function pickFish(season: SeasonId, coastal: boolean): string {
  const pool = FISH_TABLE.filter((f) => Boolean(f.coastal) === coastal && f.seasons.includes(season));
  const list = pool.length > 0 ? pool : FISH_TABLE;
  const totalWeight = list.reduce((sum, f) => sum + f.weight, 0);
  let r = Math.random() * totalWeight;
  for (const fish of list) {
    r -= fish.weight;
    if (r <= 0) return fish.id;
  }
  return list[0]?.id ?? "ikan_lele";
}

// =============================================================================
// SWORD COMBAT & MONSTER LOOT
// =============================================================================
function maybeSpawnCaveLadder(state: GameState, tx: number, ty: number, events: EngineEvent[]): void {
  if (state.scene !== "gua" || state.cave.ladderRevealed) return;
  const remainingNodes = state.caveProps.filter(
    (p) =>
      p.kind === "rock" ||
      p.kind === "ore_coal" ||
      p.kind === "ore_copper" ||
      p.kind === "ore_iron" ||
      p.kind === "ore_gold" ||
      p.kind === "ore_pamor" ||
      p.kind === "ore_gem",
  ).length;
  const remainingMonsters = state.monsters.filter((m) => m.scene === "gua").length;

  const chance = remainingNodes <= 4 || remainingMonsters === 0 ? 1 : 0.22;
  if (Math.random() <= chance) {
    state.cave.ladderRevealed = true;
    const clampedTx = Math.max(3, Math.min(20, tx));
    const clampedTy = Math.max(3, Math.min(15, ty));
    state.caveProps.push({
      id: `cave_down_${state.cave.currentFloor}`,
      scene: "gua",
      kind: "cave_ladder_down",
      tx: clampedTx,
      ty: clampedTy,
      w: 1,
      h: 1,
      solid: false,
      label: `Tangga Turun ke Lantai ${state.cave.currentFloor + 1}`,
    });
    events.push({ type: "sound", sound: "pickup" });
    events.push({
      type: "float",
      x: clampedTx * TILE_SIZE + 16,
      y: clampedTy * TILE_SIZE - 6,
      text: "Tangga Turun Ditemukan!",
      color: "#FDE047",
    });
    state.toast = { text: `Tangga menuju Lantai ${state.cave.currentFloor + 1} terbuka!`, timer: 2.6 };
  }
}

function handleMonsterDefeated(state: GameState, m: MonsterEntity, events: EngineEvent[]): void {
  state.monsters = state.monsters.filter((x) => x.id !== m.id);
  state.stats.monstersDefeated += 1;
  events.push({ type: "sound", sound: "monster_die" });
  events.push({ type: "particle", x: m.x, y: m.y, particleKind: "spark" });

  let dropItem = "lendir_slime";
  let rupiahGain = 35;
  if (m.kind === "slime_hijau") {
    dropItem = "lendir_slime";
    rupiahGain = 35;
  } else if (m.kind === "slime_gua") {
    dropItem = Math.random() < 0.45 ? "bijih_tembaga" : "lendir_slime";
    rupiahGain = 50;
  } else if (m.kind === "kelelawar") {
    dropItem = Math.random() < 0.4 ? "batu_bara" : "sayap_kelelawar";
    rupiahGain = 65;
  } else if (m.kind === "laba_batu") {
    dropItem = Math.random() < 0.55 ? "bijih_besi" : "batu_bara";
    rupiahGain = 95;
  } else if (m.kind === "golem_batu") {
    dropItem = Math.random() < 0.55 ? "bijih_emas" : "bijih_besi";
    rupiahGain = 150;
  } else if (m.kind === "roh_gua") {
    dropItem = Math.random() < 0.5 ? "bijih_pamor" : "permata_zamrud";
    rupiahGain = 220;
  }

  addItem(state.inventory, dropItem, 1);
  state.rupiah += rupiahGain;
  state.stats.totalEarned += rupiahGain;
  events.push({ type: "sound", sound: "pickup" });
  events.push({
    type: "float",
    x: m.x,
    y: m.y - 22,
    text: `+1 ${ITEMS[dropItem]?.name ?? dropItem} & ${formatRupiah(rupiahGain)}`,
    color: "#FDE047",
  });

  if (state.scene === "gua") {
    maybeSpawnCaveLadder(state, Math.floor(m.x / TILE_SIZE), Math.floor(m.y / TILE_SIZE), events);
  }
}

export function swingSword(state: GameState, weaponId: string, events: EngineEvent[]): boolean {
  const def = ITEMS[weaponId];
  if (!def?.weaponStats) return false;
  const stats = def.weaponStats;
  state.player.actionTimer = 0.24;
  state.player.actionTool = "pedang";
  state.player.activeWeaponId = weaponId;
  events.push({ type: "sound", sound: "sword" });

  // Compute directional slash center
  const dirVec: Record<Direction, [number, number]> = {
    up: [0, -1],
    down: [0, 1],
    left: [-1, 0],
    right: [1, 0],
  };
  const [vx, vy] = dirVec[state.player.dir];
  const hitCenterX = state.player.x + vx * (stats.range * 0.58);
  const hitCenterY = state.player.y + vy * (stats.range * 0.58);
  events.push({ type: "particle", x: hitCenterX, y: hitCenterY, particleKind: "slash" });

  let hitAny = false;
  const targets = state.monsters.filter((m) => m.scene === state.scene);
  for (const m of targets) {
    const dist = Math.hypot(m.x - hitCenterX, m.y - hitCenterY);
    if (dist <= stats.range * 0.78) {
      hitAny = true;
      const isCrit = Math.random() < stats.critChance;
      const dmg = isCrit ? Math.round(stats.attack * 1.7) : stats.attack;
      m.hp -= dmg;
      m.hitFlash = 0.24;
      const kd = Math.max(1, Math.hypot(m.x - state.player.x, m.y - state.player.y));
      m.knockVx = ((m.x - state.player.x) / kd) * 195;
      m.knockVy = ((m.y - state.player.y) / kd) * 195;
      events.push({ type: "sound", sound: "hit" });
      events.push({ type: "particle", x: m.x, y: m.y, particleKind: isCrit ? "gold" : "spark" });
      events.push({
        type: "float",
        x: m.x,
        y: m.y - 16,
        text: isCrit ? `KRITIKAL -${dmg}!` : `-${dmg}`,
        color: isCrit ? "#FDE047" : "#F87171",
      });
      if (m.hp <= 0) {
        handleMonsterDefeated(state, m, events);
      }
    }
  }
  return hitAny;
}

// =============================================================================
// PRIMARY ACTION HANDLER
// =============================================================================
export function performPrimaryAction(state: GameState, events: EngineEvent[]): void {
  if (state.sleepTransition.active || state.sceneTransition?.active) return;

  // Handle active fishing interaction
  if (state.fishing.active) {
    if (state.fishing.phase === "waiting") {
      state.fishing.active = false;
      events.push({ type: "float", x: state.player.x, y: state.player.y - 18, text: "Pancing ditarik", color: "#F4E7CF" });
      return;
    }
    if (state.fishing.phase === "bite") {
      state.fishing.phase = "reeling";
      state.fishing.progress = 0.34;
      state.fishing.barHeight = Math.min(0.46, 0.24 + state.toolLevels.pancing * 0.045);
      state.fishing.barPos = 0.45;
      state.fishing.fishPos = 0.5;
      events.push({ type: "sound", sound: "water" });
      return;
    }
    return;
  }

  const prompt = getInteractionPrompt(state);
  const selected = getSelectedSlot(state);
  const selectedDef = selected ? ITEMS[selected.itemId] : null;
  const { tx, ty } = getFacingTile(state);
  const cx = (tx + 0.5) * TILE_SIZE;
  const cy = (ty + 0.5) * TILE_SIZE;

  // 1. Sword combat takes instant priority when holding a sword and monster is nearby (or swinging freely without blocking interactive props!)
  if (selectedDef?.category === "weapon" && (prompt?.monster || !prompt?.prop && !prompt?.npc && !prompt?.animal)) {
    swingSword(state, selectedDef.id, events);
    return;
  }

  // 2. NPC talk / gift
  if (prompt?.npc) {
    handleNpcInteraction(state, prompt.npc, events);
    return;
  }

  // 3. Fallback hit on monster if not holding a sword
  if (prompt?.monster) {
    const tool = selectedDef?.toolKind;
    const dmg = tool === "golok" || tool === "arit" ? 3 + state.toolLevels[tool] : 2;
    state.player.actionTimer = 0.24;
    state.player.actionTool = tool ?? "arit";
    prompt.monster.hp -= dmg;
    prompt.monster.hitFlash = 0.22;
    const kd = Math.max(1, Math.hypot(prompt.monster.x - state.player.x, prompt.monster.y - state.player.y));
    prompt.monster.knockVx = ((prompt.monster.x - state.player.x) / kd) * 140;
    prompt.monster.knockVy = ((prompt.monster.y - state.player.y) / kd) * 140;
    events.push({ type: "sound", sound: "hit" });
    events.push({ type: "float", x: prompt.monster.x, y: prompt.monster.y - 14, text: `-${dmg}`, color: "#F87171" });
    if (prompt.monster.hp <= 0) {
      handleMonsterDefeated(state, prompt.monster, events);
    }
    return;
  }

  // 4. Animal petting
  if (prompt?.animal) {
    const animalVoice: VoiceProfile = prompt.animal.kind === "bebek" ? "bebek" : "ayam";
    if (!prompt.animal.pettedToday) {
      prompt.animal.pettedToday = true;
      prompt.animal.hearts = Math.min(5, prompt.animal.hearts + 1);
      events.push({ type: "voice", voice: animalVoice, voiceText: prompt.animal.kind === "bebek" ? "kwek kwek" : "petok petok" });
      events.push({ type: "particle", x: prompt.animal.x, y: prompt.animal.y - 10, particleKind: "heart" });
      events.push({
        type: "float",
        x: prompt.animal.x,
        y: prompt.animal.y - 18,
        text: `${prompt.animal.name} senang!`,
        color: "#FDE68A",
      });
    } else {
      events.push({ type: "voice", voice: animalVoice, voiceText: "pek" });
      events.push({
        type: "float",
        x: prompt.animal.x,
        y: prompt.animal.y - 16,
        text: `${prompt.animal.name} sehat (${prompt.animal.hearts} hati)`,
        color: "#F4E7CF",
      });
    }
    return;
  }

  // 5. Prop interaction
  if (prompt?.prop) {
    handlePropInteraction(state, prompt.prop, events);
    return;
  }

  // 6. Water / Ocean Fishing or Refilling Water
  const map = getMap(state.scene);
  if (tx >= 0 && ty >= 0 && tx < map.width && ty < map.height) {
    const ground = map.ground[ty][tx];

    if (ground === "water_pond" || ground === "irrigation" || ground === "ocean") {
      if (selectedDef?.toolKind === "pancing") {
        if (!consumeStamina(state, 3, events)) return;
        state.player.mounted = false;
        state.player.actionTimer = 0.3;
        state.player.actionTool = "pancing";
        state.fishing = {
          active: true,
          phase: "waiting",
          timer: 1.3 + Math.random() * 1.9,
          targetFishId: pickFish(state.season, ground === "ocean"),
          fishPos: 0.5,
          fishVel: 0,
          barPos: 0.45,
          barVel: 0,
          barHeight: 0.28,
          progress: 0.3,
          waterTx: tx,
          waterTy: ty,
          holding: false,
        };
        events.push({ type: "sound", sound: "cast" });
        events.push({ type: "particle", x: cx, y: cy, particleKind: "water" });
        return;
      }
      if (selectedDef?.toolKind === "gembor" && ground !== "ocean") {
        state.player.waterCharge = state.player.maxWaterCharge;
        state.player.actionTimer = 0.22;
        state.player.actionTool = "gembor";
        events.push({ type: "sound", sound: "water" });
        events.push({ type: "particle", x: cx, y: cy, particleKind: "water" });
        events.push({ type: "float", x: cx, y: cy - 12, text: "Gembor Penuh!", color: "#7DD3FC" });
        return;
      }
    }

    // Farming on Ladang terrace_soil
    if (state.scene === "ladang" && isFarmableTile(tx, ty)) {
      const key = `${tx},${ty}`;
      const plot = state.plots[key];

      // Harvest ripe crop regardless of tool!
      if (plot?.cropId && plot.stage >= 3) {
        const crop = CROPS[plot.cropId];
        const bonusQty = crop.preferredSeasons.includes(state.season) && Math.random() < 0.35 ? 2 : 1;
        if (addItem(state.inventory, crop.harvestItemId, bonusQty)) {
          state.stats.cropsHarvested += bonusQty;
          if (crop.regrows) {
            plot.stage = 1;
            plot.daysGrown = 1;
          } else {
            delete plot.cropId;
            plot.stage = 0;
            plot.daysGrown = 0;
          }
          events.push({ type: "sound", sound: "harvest" });
          events.push({ type: "sound", sound: "pickup" });
          events.push({ type: "particle", x: cx, y: cy, particleKind: "leaf" });
          events.push({
            type: "float",
            x: cx,
            y: cy - 14,
            text: `+${bonusQty} ${ITEMS[crop.harvestItemId].name}`,
            color: "#FDE047",
          });
        } else {
          state.toast = { text: "Kantong penuh! Simpan barang ke Peti Kayu Jati atau Kotak Penjualan.", timer: 2.8 };
          events.push({ type: "sound", sound: "error" });
        }
        return;
      }

      // Hoeing
      if (selectedDef?.toolKind === "cangkul") {
        const cost = Math.max(1, 3 - Math.floor(state.toolLevels.cangkul / 2));
        if (!consumeStamina(state, cost, events)) return;
        state.player.actionTimer = 0.25;
        state.player.actionTool = "cangkul";
        const targets: Array<[number, number]> = [[tx, ty]];
        const dx = state.player.dir === "right" ? 1 : state.player.dir === "left" ? -1 : 0;
        const dy = state.player.dir === "down" ? 1 : state.player.dir === "up" ? -1 : 0;
        const extraCount = state.toolLevels.cangkul >= 5 ? 2 : state.toolLevels.cangkul >= 3 ? 1 : 0;
        for (let step = 1; step <= extraCount; step++) {
          const ntx = tx + dx * step;
          const nty = ty + dy * step;
          if (isFarmableTile(ntx, nty) && !findPropAtTile(state, ntx, nty)) {
            targets.push([ntx, nty]);
          }
        }
        let tilledAny = false;
        for (const [ttx, tty] of targets) {
          const k = `${ttx},${tty}`;
          if (!state.plots[k]) {
            const autoWet = state.weather === "hujan" || isAdjacentToIrrigation(ttx, tty);
            state.plots[k] = { tilled: true, watered: autoWet, stage: 0, daysGrown: 0 };
            tilledAny = true;
          }
        }
        if (tilledAny) {
          events.push({ type: "sound", sound: "dig" });
          events.push({ type: "particle", x: cx, y: cy, particleKind: "soil" });
          events.push({ type: "float", x: cx, y: cy - 12, text: `-${cost} Tenaga`, color: "#FDBA74" });
        }
        return;
      }

      // Planting seed
      if (selectedDef?.category === "seed" && selectedDef.cropId) {
        if (!plot || !plot.tilled) {
          state.toast = { text: "Cangkul tanah sawah terlebih dahulu sebelum menanam benih.", timer: 2.3 };
          events.push({ type: "sound", sound: "error" });
          return;
        }
        if (plot.cropId) {
          state.toast = { text: "Petak ini sudah ada tanamannya.", timer: 2.0 };
          return;
        }
        if (removeItem(state.inventory, selectedDef.id, 1)) {
          plot.cropId = selectedDef.cropId;
          plot.stage = 0;
          plot.daysGrown = 0;
          if (state.weather === "hujan" || isAdjacentToIrrigation(tx, ty)) {
            plot.watered = true;
          }
          events.push({ type: "sound", sound: "dig" });
          events.push({ type: "particle", x: cx, y: cy, particleKind: "leaf" });
          events.push({
            type: "float",
            x: cx,
            y: cy - 14,
            text: `Tanam ${CROPS[selectedDef.cropId].name}`,
            color: "#86EFAC",
          });
        }
        return;
      }

      // Watering
      if (selectedDef?.toolKind === "gembor") {
        if (state.player.waterCharge <= 0) {
          state.toast = { text: "Air gembor habis! Isi ulang di Sumur Timba atau saluran irigasi.", timer: 2.6 };
          events.push({ type: "sound", sound: "error" });
          return;
        }
        if (!plot || !plot.tilled) {
          state.toast = { text: "Cangkul petak sawah dulu sebelum disiram.", timer: 2.0 };
          return;
        }
        if (!consumeStamina(state, 1, events)) return;
        state.player.waterCharge = Math.max(0, state.player.waterCharge - 1);
        state.player.actionTimer = 0.25;
        state.player.actionTool = "gembor";
        plot.watered = true;
        if (state.toolLevels.gembor >= 2) {
          const adj = [
            [tx + 1, ty],
            [tx - 1, ty],
            ...(state.toolLevels.gembor >= 4 ? [[tx, ty + 1], [tx, ty - 1]] : []),
          ];
          for (const [ax, ay] of adj) {
            const ap = state.plots[`${ax},${ay}`];
            if (ap && ap.tilled) ap.watered = true;
          }
        }
        events.push({ type: "sound", sound: "water" });
        events.push({ type: "particle", x: cx, y: cy, particleKind: "water" });
        return;
      }
    }
  }

  // 7. Eat selected food or consume Max Stamina Elixir
  if (selectedDef && (selectedDef.category === "food" || selectedDef.category === "elixir")) {
    eatSelectedItem(state, events);
  }
}

export function eatSelectedItem(state: GameState, events: EngineEvent[]): boolean {
  const slot = getSelectedSlot(state);
  if (!slot) return false;
  const def = ITEMS[slot.itemId];
  if (!def || (!def.staminaRestore && !def.maxStaminaBoost)) return false;
  if (!removeItem(state.inventory, slot.itemId, 1)) return false;

  if (def.maxStaminaBoost) {
    const before = state.player.maxStamina;
    state.player.maxStamina = Math.min(MAX_PLAYER_STAMINA_CAP, state.player.maxStamina + def.maxStaminaBoost);
    state.player.stamina = state.player.maxStamina;
    state.player.hp = state.player.maxHp;
    const gained = state.player.maxStamina - before;
    events.push({ type: "sound", sound: "powerup" });
    events.push({ type: "particle", x: state.player.x, y: state.player.y - 10, particleKind: "gold" });
    events.push({
      type: "float",
      x: state.player.x,
      y: state.player.y - 24,
      text: gained > 0 ? `MAX TENAGA +${gained}! (${state.player.maxStamina})` : "Tenaga & Darah Penuh!",
      color: "#FDE047",
    });
    state.toast = {
      text: `Rasanya unik... pikiranmu langsung teringat akan ${state.favoriteThing}! Max Tenaga kini ${state.player.maxStamina}!`,
      timer: 4.2,
    };
    return true;
  }

  const restore = def.staminaRestore ?? 0;
  const hpGain = def.hpRestore ?? Math.round(restore * 0.7);
  state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + restore);
  state.player.hp = Math.min(state.player.maxHp, state.player.hp + hpGain);
  if (slot.itemId === "kopi_tubruk" || slot.itemId === "es_kelapa") {
    state.player.speedBuffTimer = 45;
  }
  events.push({ type: "sound", sound: "eat" });
  events.push({
    type: "float",
    x: state.player.x,
    y: state.player.y - 20,
    text: `+${restore} Tenaga`,
    color: "#86EFAC",
  });
  return true;
}

function handleNpcInteraction(state: GameState, npc: NpcEntity, events: EngineEvent[]): void {
  const selected = getSelectedSlot(state);
  const selectedDef = selected ? ITEMS[selected.itemId] : null;

  if (
    selectedDef &&
    selectedDef.category !== "tool" &&
    selectedDef.category !== "weapon" &&
    !npc.giftedToday
  ) {
    removeItem(state.inventory, selectedDef.id, 1);
    npc.giftedToday = true;
    const isFav = selectedDef.id === npc.favoriteItem;
    npc.hearts = Math.min(5, npc.hearts + (isFav ? 2 : 1));
    events.push({ type: "sound", sound: "pet" });
    events.push({ type: "particle", x: npc.x, y: npc.y - 12, particleKind: "heart" });
    const line = isFav
      ? `Wah, ${selectedDef.name} kesukaanku! Terima kasih banyak, ${state.farmerName}!`
      : `Terima kasih atas ${selectedDef.name}-nya, ${state.farmerName}. Baik sekali kamu!`;
    events.push({ type: "npc_dialog", npcId: npc.id, npcLine: line, modal: "npc" });
    return;
  }

  if (!npc.talkedToday) {
    npc.talkedToday = true;
    npc.hearts = Math.min(5, npc.hearts + 0.5);
  }
  const activeEv = getActiveEvent(state.day, state.season);
  const lines = NPC_DIALOGUES[npc.id]?.[state.season] ?? ["Salam hangat dari Desa Embun!"];
  const baseLine = lines[state.day % lines.length];
  const line = activeEv && state.day % 2 === 0
    ? `Selamat merayakan ${activeEv.name}! ${activeEv.bonusText} ${baseLine}`
    : baseLine;
  events.push({ type: "sound", sound: "pet" });
  events.push({ type: "npc_dialog", npcId: npc.id, npcLine: line, modal: "npc" });
}

function handlePropInteraction(state: GameState, prop: WorldProp, events: EngineEvent[]): void {
  const cx = (prop.tx + prop.w * 0.5) * TILE_SIZE;
  const cy = (prop.ty + prop.h * 0.5) * TILE_SIZE;
  const selected = getSelectedSlot(state);
  const selectedDef = selected ? ITEMS[selected.itemId] : null;

  switch (prop.kind) {
    case "house_door":
      startSceneTransition(state, "rumah", 6.5 * TILE_SIZE, 8.1 * TILE_SIZE, "up", events, {
        bannerText: "Rumah Limasan",
      });
      return;

    case "house_exit":
      startSceneTransition(state, "ladang", 10.5 * TILE_SIZE, 7.6 * TILE_SIZE, "down", events, {
        bannerText: "Lahan & Sawah Pemain",
      });
      return;

    case "cave_entrance":
      if (state.cave.maxFloorReached >= 5) {
        events.push({ type: "modal", modal: "cave_elevator" });
      } else {
        startSceneTransition(state, "gua", 3.5 * TILE_SIZE, 3.6 * TILE_SIZE, "down", events, {
          targetCaveFloor: 1,
          bannerText: "Gua Tambang — Lantai 1",
        });
      }
      return;

    case "cave_ladder_up":
      if (state.cave.currentFloor <= 1) {
        startSceneTransition(state, "hutan", 16.5 * TILE_SIZE, 5.2 * TILE_SIZE, "down", events, {
          bannerText: "Hutan Bambu & Bukit Gua",
        });
      } else {
        startSceneTransition(state, "gua", 3.5 * TILE_SIZE, 3.6 * TILE_SIZE, "down", events, {
          targetCaveFloor: state.cave.currentFloor - 1,
          bannerText: `Gua Tambang — Lantai ${state.cave.currentFloor - 1}`,
        });
      }
      return;

    case "cave_ladder_down": {
      const nextFloor = state.cave.currentFloor + 1;
      startSceneTransition(state, "gua", 3.5 * TILE_SIZE, 3.6 * TILE_SIZE, "down", events, {
        targetCaveFloor: nextFloor,
        bannerText: `Gua Tambang — Lantai ${nextFloor}`,
      });
      return;
    }

    case "cave_elevator":
      events.push({ type: "modal", modal: "cave_elevator" });
      return;

    case "cave_chest": {
      if (prop.opened) {
        state.toast = { text: "Peti harta ini sudah dibuka.", timer: 2.0 };
        return;
      }
      prop.opened = true;
      const fl = state.cave.currentFloor;
      if (!state.cave.claimedChests.includes(fl)) {
        state.cave.claimedChests.push(fl);
      }
      if (fl === 5) {
        addItem(state.inventory, "bijih_besi", 4);
        addItem(state.inventory, "jamu_sakti", 1);
        state.toast = { text: "Harta Lantai 5: +4 Bijih Besi & 1 Jamu Keraton Kuno!", timer: 3.4 };
      } else if (fl === 10) {
        addItem(state.inventory, "buah_dewata", 1);
        addItem(state.inventory, "bijih_emas", 4);
        state.toast = { text: "Harta Lantai 10: +1 Buah Dewata Nusantara & 4 Bijih Emas!", timer: 3.6 };
      } else if (fl === 15) {
        addItem(state.inventory, "bijih_pamor", 3);
        addItem(state.inventory, "permata_zamrud", 1);
        state.toast = { text: "Harta Lantai 15: +3 Bijih Pamor Meteor & 1 Permata Zamrud!", timer: 3.6 };
      } else {
        addItem(state.inventory, "buah_dewata", 1);
        addItem(state.inventory, "bijih_pamor", 4);
        state.rupiah += 1500;
        state.stats.totalEarned += 1500;
        state.toast = { text: `Harta Lantai ${fl}: +1 Buah Dewata, 4 Bijih Pamor & Rp1.500!`, timer: 3.6 };
      }
      events.push({ type: "sound", sound: "powerup" });
      events.push({ type: "particle", x: cx, y: cy, particleKind: "gold" });
      return;
    }

    case "cave_torch":
      prop.lit = prop.lit === false;
      events.push({ type: "sound", sound: "kentongan" });
      return;

    case "bed":
      triggerSleep(state, false, events);
      return;

    case "tungku":
      events.push({ type: "voice", voice: "narrator", voiceText: "tungku pawon hangat" });
      events.push({ type: "modal", modal: "cooking" });
      return;

    case "storage_chest":
      events.push({ type: "voice", voice: "narrator", voiceText: "peti kayu jati" });
      events.push({ type: "modal", modal: "chest" });
      return;

    case "tea_table":
      if (!state.player.sippedTeaToday) {
        state.player.sippedTeaToday = true;
        state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + 25);
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + 25);
        events.push({ type: "sound", sound: "eat" });
        events.push({ type: "voice", voice: "narrator", voiceText: "segar teh melati" });
        events.push({ type: "float", x: cx, y: cy - 12, text: "+25 Tenaga (Teh Melati)", color: "#86EFAC" });
      } else {
        state.toast = { text: "Teko teh melati sudah dinikmati hari ini. Besok seduh lagi ya.", timer: 2.2 };
      }
      return;

    case "window": {
      const seasonMeta = SEASONS[state.season];
      state.toast = {
        text: `Langit ${seasonMeta.name}: cuaca ${state.weather}. ${seasonMeta.description}`,
        timer: 3.4,
      };
      return;
    }

    case "well":
      state.player.waterCharge = state.player.maxWaterCharge;
      events.push({ type: "sound", sound: "water" });
      events.push({ type: "particle", x: cx, y: cy, particleKind: "water" });
      events.push({ type: "float", x: cx, y: cy - 14, text: "Air Gembor Penuh!", color: "#7DD3FC" });
      return;

    case "warung":
      events.push({ type: "voice", voice: "bu_sari", voiceText: "mari mampir ke warung" });
      events.push({ type: "modal", modal: "warung" });
      return;

    case "coastal_merchant":
      events.push({ type: "voice", voice: "bu_sari", voiceText: "selamat datang di pesisir" });
      events.push({ type: "modal", modal: "coastal_shop" });
      return;

    case "forge":
      events.push({ type: "voice", voice: "kang_asep", voiceText: "ayo tempa alat dan pedangmu" });
      events.push({ type: "modal", modal: "forge" });
      return;

    case "stable":
      events.push({ type: "voice", voice: "mbah_karso", voiceText: "kuda sumbawa gagah" });
      events.push({ type: "modal", modal: "stable" });
      return;

    case "bus_stop":
    case "bus_vehicle":
    case "bus_ticket_machine":
      events.push({ type: "modal", modal: "bus" });
      return;

    case "bus_sign":
      state.toast = {
        text: prop.signText || "Halte Bus Desa Nusantara — Beli tiket Rp50 di Mesin Tiket atau naik langsung ke Bus.",
        timer: 3.6,
      };
      return;

    case "bus_bench":
      if (state.player.stamina < state.player.maxStamina) {
        state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + 3);
        events.push({ type: "float", x: cx, y: cy - 10, text: "+3 Tenaga", color: "#4ADE80" });
      }
      state.toast = { text: "Duduk sejenak di Bangku Tunggu Halte sambil menikmati sejuknya angin desa.", timer: 2.5 };
      return;

    case "wood_fence":
      return;

    case "shipping_box":
    case "shipping_basket":
      events.push({ type: "voice", voice: "narrator", voiceText: "kotak penjualan panen" });
      events.push({ type: "modal", modal: "shipping" });
      return;

    case "leuit": {
      const totalShip = state.shippingBin.reduce((s, i) => s + i.qty, 0);
      events.push({ type: "voice", voice: "mbah_karso", voiceText: "lumbung leuit padi" });
      state.toast = {
        text: `Leuit Lumbung Padi: ${state.stats.cropsHarvested} panen tercatat, ${totalShip} barang siap terjual besok pagi.`,
        timer: 3.0,
      };
      return;
    }

    case "notice_board":
      events.push({ type: "voice", voice: "pak_lurah", voiceText: "pesanan warga desa" });
      events.push({ type: "modal", modal: "quests" });
      return;

    case "pos_ronda":
      events.push({ type: "sound", sound: "kentongan" });
      events.push({ type: "float", x: cx, y: cy - 16, text: "Tok... Tok... Tok!", color: "#FDE68A" });
      events.push({ type: "modal", modal: "leaderboard" });
      return;

    case "village_house":
      state.toast = { text: `${prop.label} — terdengar obrolan hangat warga dari dalam.`, timer: 2.4 };
      return;

    case "signpost":
      state.toast = { text: prop.signText || prop.label, timer: 3.4 };
      return;

    case "saung":
      if (!state.player.restedSaungToday) {
        state.player.restedSaungToday = true;
        state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + 35);
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + 35);
        state.timeMinutes = Math.min(1500, state.timeMinutes + 25);
        events.push({ type: "sound", sound: "harvest" });
        events.push({ type: "float", x: cx, y: cy - 16, text: "Rehat di Saung (+35 Tenaga)", color: "#86EFAC" });
      } else {
        state.toast = { text: "Angin sepoi di Saung sangat sejuk. Kamu sudah rehat hari ini.", timer: 2.4 };
      }
      return;

    case "lantern":
      prop.lit = !prop.lit;
      events.push({ type: "sound", sound: "kentongan" });
      events.push({
        type: "float",
        x: cx,
        y: cy - 12,
        text: prop.lit ? "Lentera Menyala" : "Lentera Padam",
        color: "#FDE68A",
      });
      return;

    case "wild_flower":
    case "seashell":
    case "mushroom": {
      const itemId =
        prop.kind === "seashell" ? "kerang_mutiara" : prop.kind === "mushroom" ? "jamur_hutan" : "bunga_melati";
      if (addItem(state.inventory, itemId, 1)) {
        state.props = state.props.filter((p) => p.id !== prop.id);
        events.push({ type: "sound", sound: "pickup" });
        events.push({ type: "particle", x: cx, y: cy, particleKind: "leaf" });
        events.push({ type: "float", x: cx, y: cy - 12, text: `+1 ${ITEMS[itemId].name}`, color: "#FEF08A" });
      }
      return;
    }

    case "egg_ayam":
    case "egg_bebek": {
      const itemId = prop.kind === "egg_ayam" ? "telur_ayam" : "telur_bebek";
      if (addItem(state.inventory, itemId, 1)) {
        state.props = state.props.filter((p) => p.id !== prop.id);
        events.push({ type: "sound", sound: "pickup" });
        events.push({ type: "float", x: cx, y: cy - 12, text: `+1 ${ITEMS[itemId].name}`, color: "#FEF08A" });
      }
      return;
    }

    case "weed":
      state.player.actionTimer = 0.2;
      state.player.actionTool = "arit";
      state.props = state.props.filter((p) => p.id !== prop.id);
      addItem(state.inventory, "serat_rumput", 1);
      if (Math.random() < 0.25 + state.toolLevels.arit * 0.06) {
        addItem(state.inventory, "benih_kangkung", 1);
      }
      events.push({ type: "sound", sound: "chop" });
      events.push({ type: "sound", sound: "pickup" });
      events.push({ type: "particle", x: cx, y: cy, particleKind: "leaf" });
      events.push({ type: "float", x: cx, y: cy - 12, text: "+1 Rumput Hijauan", color: "#86EFAC" });
      return;

    case "rock":
    case "ore_coal":
    case "ore_copper":
    case "ore_iron":
    case "ore_gold":
    case "ore_pamor":
    case "ore_gem": {
      if (selectedDef?.toolKind !== "belencong") {
        state.toast = { text: "Pilih Belencong (slot 5) untuk memecah batu dan menambang bijih!", timer: 2.4 };
        events.push({ type: "sound", sound: "error" });
        return;
      }
      const cost = Math.max(1, 3 - Math.floor(state.toolLevels.belencong / 2));
      if (!consumeStamina(state, cost, events)) return;
      state.player.actionTimer = 0.24;
      state.player.actionTool = "belencong";
      prop.hp = (prop.hp ?? 2) - state.toolLevels.belencong;
      events.push({ type: "sound", sound: "mine" });
      events.push({
        type: "particle",
        x: cx,
        y: cy,
        particleKind: prop.kind === "ore_gold" || prop.kind === "ore_pamor" ? "gold" : "stone",
      });

      if (prop.hp <= 0) {
        if (state.scene === "gua") {
          state.caveProps = state.caveProps.filter((p) => p.id !== prop.id);
        } else {
          state.props = state.props.filter((p) => p.id !== prop.id);
        }
        state.stats.oresMined += 1;

        let dropId = "batu_kali";
        let dropQty = 2;
        if (prop.kind === "ore_coal") {
          dropId = "batu_bara";
          dropQty = 2;
        } else if (prop.kind === "ore_copper") {
          dropId = "bijih_tembaga";
          dropQty = 2;
        } else if (prop.kind === "ore_iron") {
          dropId = "bijih_besi";
          dropQty = 2;
        } else if (prop.kind === "ore_gold") {
          dropId = "bijih_emas";
          dropQty = 2;
        } else if (prop.kind === "ore_pamor") {
          dropId = "bijih_pamor";
          dropQty = 1 + (Math.random() < 0.45 ? 1 : 0);
        } else if (prop.kind === "ore_gem") {
          dropId = state.cave.currentFloor >= 12 ? "permata_zamrud" : "kristal_kuarsa";
          dropQty = 1;
        }

        addItem(state.inventory, dropId, dropQty);
        events.push({ type: "sound", sound: "pickup" });
        events.push({
          type: "float",
          x: cx,
          y: cy - 14,
          text: `+${dropQty} ${ITEMS[dropId].name}`,
          color: prop.kind === "rock" ? "#CBD5E1" : "#FDE047",
        });

        if (state.scene === "gua") {
          maybeSpawnCaveLadder(state, prop.tx, prop.ty, events);
        }
      }
      return;
    }

    case "tea_bush":
      if (prop.hasFruit) {
        if (addItem(state.inventory, "daun_teh", 2)) {
          prop.hasFruit = false;
          events.push({ type: "sound", sound: "pickup" });
          events.push({ type: "particle", x: cx, y: cy - 8, particleKind: "leaf" });
          events.push({ type: "float", x: cx, y: cy - 18, text: "+2 Pucuk Teh Kabut", color: "#86EFAC" });
        }
      }
      return;

    case "stump":
    case "tree_bambu":
    case "tree_beringin":
    case "tree_cemara":
    case "tree_kelapa":
    case "tree_pisang":
    case "tree_mangga": {
      if (
        prop.hasFruit &&
        (prop.kind === "tree_kelapa" || prop.kind === "tree_pisang" || prop.kind === "tree_mangga")
      ) {
        const fruitId =
          prop.kind === "tree_kelapa"
            ? "kelapa_muda"
            : prop.kind === "tree_pisang"
              ? "pisang_raja"
              : "mangga_harum";
        if (addItem(state.inventory, fruitId, 2)) {
          prop.hasFruit = false;
          events.push({ type: "sound", sound: "harvest" });
          events.push({ type: "sound", sound: "pickup" });
          events.push({ type: "particle", x: cx, y: cy - 16, particleKind: "leaf" });
          events.push({
            type: "float",
            x: cx,
            y: cy - 22,
            text: `+2 ${ITEMS[fruitId].name}`,
            color: "#FDE047",
          });
        } else {
          state.toast = { text: "Kantong penuh!", timer: 2.0 };
        }
        return;
      }

      if (prop.kind === "tree_beringin") {
        state.toast = { text: "Pohon Beringin keramat dijaga seluruh warga Desa Embun.", timer: 2.5 };
        return;
      }

      if (selectedDef?.toolKind !== "golok") {
        state.toast = { text: "Pilih Golok Kayu (slot 4) untuk menebang kayu atau bambu.", timer: 2.3 };
        events.push({ type: "sound", sound: "error" });
        return;
      }
      const cost = Math.max(1, 3 - Math.floor(state.toolLevels.golok / 2));
      if (!consumeStamina(state, cost, events)) return;
      state.player.actionTimer = 0.25;
      state.player.actionTool = "golok";
      prop.hp = (prop.hp ?? 3) - state.toolLevels.golok;
      events.push({ type: "sound", sound: "chop" });
      events.push({ type: "particle", x: cx, y: cy - 8, particleKind: "wood" });
      if (prop.hp <= 0) {
        const matId = prop.kind === "tree_bambu" ? "bambu" : "kayu_jati";
        const amount = prop.kind === "stump" ? 2 : 3;
        addItem(state.inventory, matId, amount);
        if (prop.kind === "stump" || prop.kind === "tree_bambu") {
          state.props = state.props.filter((p) => p.id !== prop.id);
        } else {
          prop.kind = "stump";
          prop.hp = 2;
          prop.maxHp = 2;
          prop.hasFruit = false;
          prop.label = "Tunggul Jati";
        }
        events.push({ type: "sound", sound: "pickup" });
        events.push({
          type: "float",
          x: cx,
          y: cy - 16,
          text: `+${amount} ${ITEMS[matId].name}`,
          color: "#FDBA74",
        });
      }
      return;
    }
  }
}

// =============================================================================
// SHOPS, SHIPPING BOX, COOKING, ORE-BASED BLACKSMITH UPGRADES & SWORD FORGING
// =============================================================================
export function getEffectiveShopPrice(state: GameState, itemId: string): number {
  const base = ITEMS[itemId]?.buyPrice ?? 0;
  const ev = getActiveEvent(state.day, state.season);
  if (ev?.shopDiscount) {
    return Math.max(5, Math.round(base * (1 - ev.shopDiscount)));
  }
  return base;
}

export function buyFromWarung(state: GameState, itemId: string, qty = 1, events: EngineEvent[]): boolean {
  const def = ITEMS[itemId];
  if (!def || !def.buyPrice) return false;
  const unitPrice = getEffectiveShopPrice(state, itemId);
  const total = unitPrice * qty;
  if (state.rupiah < total) {
    state.toast = { text: `Rupiah tidak cukup (butuh ${formatRupiah(total)}).`, timer: 2.2 };
    events.push({ type: "sound", sound: "error" });
    return false;
  }
  if (!addItem(state.inventory, itemId, qty)) {
    state.toast = { text: "Kantong penuh!", timer: 2.2 };
    events.push({ type: "sound", sound: "error" });
    return false;
  }
  state.rupiah -= total;
  events.push({ type: "sound", sound: "coin" });
  return true;
}

export function sellToWarung(state: GameState, slotIndex: number, events: EngineEvent[]): boolean {
  const slot = state.inventory[slotIndex];
  if (!slot) return false;
  const def = ITEMS[slot.itemId];
  if (!def || !def.sellPrice || def.category === "tool") return false;
  const ev = getActiveEvent(state.day, state.season);
  let mult = 1;
  if (ev?.fishSellMultiplier && def.category === "fish") mult = ev.fishSellMultiplier;
  if (ev?.cropSellMultiplier && def.category === "crop") mult = ev.cropSellMultiplier;

  const gain = Math.round(def.sellPrice * slot.qty * mult);
  state.inventory[slotIndex] = null;
  state.rupiah += gain;
  state.stats.totalEarned += gain;
  events.push({ type: "sound", sound: "coin" });
  return true;
}

export function depositShippingBin(state: GameState, slotIndex: number, events: EngineEvent[]): boolean {
  const slot = state.inventory[slotIndex];
  if (!slot) return false;
  const def = ITEMS[slot.itemId];
  if (!def || !def.sellPrice || def.category === "tool") return false;

  const existing = state.shippingBin.find((s) => s.itemId === slot.itemId);
  if (existing) {
    existing.qty += slot.qty;
  } else {
    state.shippingBin.push({ itemId: slot.itemId, qty: slot.qty });
  }
  state.inventory[slotIndex] = null;
  events.push({ type: "sound", sound: "pickup" });
  return true;
}

export function cookRecipe(state: GameState, recipeId: string, events: EngineEvent[]): boolean {
  const recipe = COOKING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return false;
  for (const ing of recipe.ingredients) {
    if (countItem(state.inventory, ing.itemId) < ing.qty) {
      state.toast = { text: `Bahan kurang: butuh ${ing.qty} ${ITEMS[ing.itemId].name}.`, timer: 2.4 };
      events.push({ type: "sound", sound: "error" });
      return false;
    }
  }
  const hasStack = state.inventory.some((s) => s?.itemId === recipe.outputItemId);
  const hasEmpty = state.inventory.some((s) => s === null);
  if (!hasStack && !hasEmpty) {
    state.toast = { text: "Kantong penuh!", timer: 2.2 };
    return false;
  }
  for (const ing of recipe.ingredients) {
    removeItem(state.inventory, ing.itemId, ing.qty);
  }
  addItem(state.inventory, recipe.outputItemId, 1);
  state.stats.dishesCooked += 1;
  events.push({ type: "sound", sound: "harvest" });
  return true;
}

export function getToolNextTier(currentLevel: number) {
  return TOOL_TIERS.find((t) => t.level === currentLevel + 1) ?? null;
}

export function getEffectiveForgeRupiah(state: GameState, baseCost: number): number {
  const ev = getActiveEvent(state.day, state.season);
  if (ev?.forgeDiscount) {
    return Math.max(50, Math.round(baseCost * (1 - ev.forgeDiscount)));
  }
  return baseCost;
}

export function upgradeTool(state: GameState, tool: ToolKind, events: EngineEvent[]): boolean {
  const def = TOOL_UPGRADES.find((u) => u.tool === tool);
  if (!def) return false;
  const level = state.toolLevels[tool];
  if (level >= MAX_TOOL_LEVEL) return false;

  const tier = getToolNextTier(level);
  if (!tier) return false;

  const rupiahCost = getEffectiveForgeRupiah(state, tier.rupiahCost);
  const haveOre = countItem(state.inventory, tier.ore.itemId);
  const haveCoal = countItem(state.inventory, "batu_bara");

  if (state.rupiah < rupiahCost || haveOre < tier.ore.qty || haveCoal < tier.coalQty) {
    state.toast = {
      text: `Butuh ${formatRupiah(rupiahCost)}, ${tier.ore.qty} ${ITEMS[tier.ore.itemId].name}, dan ${tier.coalQty} Batu Bara.`,
      timer: 2.8,
    };
    events.push({ type: "sound", sound: "error" });
    return false;
  }

  state.rupiah -= rupiahCost;
  removeItem(state.inventory, tier.ore.itemId, tier.ore.qty);
  removeItem(state.inventory, "batu_bara", tier.coalQty);

  state.toolLevels[tool] = tier.level;
  if (tool === "gembor") {
    state.player.maxWaterCharge = 20 + state.toolLevels.gembor * 10;
    state.player.waterCharge = state.player.maxWaterCharge;
  }
  events.push({ type: "sound", sound: "forge" });
  state.toast = { text: `${def.name} berhasil ditempa menjadi tingkat ${tier.tierName} (Lv.${tier.level})!`, timer: 3.0 };
  return true;
}

export function craftSword(state: GameState, swordId: string, events: EngineEvent[]): boolean {
  const recipe = SWORD_RECIPES.find((r) => r.itemId === swordId);
  if (!recipe) return false;
  const rupiahCost = getEffectiveForgeRupiah(state, recipe.rupiahCost);
  if (state.rupiah < rupiahCost) {
    state.toast = { text: `Rupiah belum cukup (butuh ${formatRupiah(rupiahCost)}).`, timer: 2.4 };
    events.push({ type: "sound", sound: "error" });
    return false;
  }
  for (const m of recipe.materials) {
    if (countItem(state.inventory, m.itemId) < m.qty) {
      state.toast = { text: `Bahan kurang: butuh ${m.qty} ${ITEMS[m.itemId].name}.`, timer: 2.5 };
      events.push({ type: "sound", sound: "error" });
      return false;
    }
  }
  if (!state.inventory.some((s) => s === null)) {
    state.toast = { text: "Kantong penuh! Kosongkan 1 slot dulu.", timer: 2.4 };
    events.push({ type: "sound", sound: "error" });
    return false;
  }

  state.rupiah -= rupiahCost;
  for (const m of recipe.materials) {
    removeItem(state.inventory, m.itemId, m.qty);
  }
  addItem(state.inventory, swordId, 1);
  events.push({ type: "sound", sound: "forge" });
  state.toast = { text: `${ITEMS[swordId].name} selesai ditempa dan masuk ke Kantong!`, timer: 3.0 };
  return true;
}

export function completeQuest(state: GameState, questId: string, events: EngineEvent[]): boolean {
  const quest = state.quests.find((q) => q.id === questId);
  if (!quest || quest.completed) return false;
  if (countItem(state.inventory, quest.itemId) < quest.requiredQty) {
    state.toast = { text: `Belum cukup ${ITEMS[quest.itemId].name}.`, timer: 2.2 };
    events.push({ type: "sound", sound: "error" });
    return false;
  }
  removeItem(state.inventory, quest.itemId, quest.requiredQty);
  quest.completed = true;
  state.rupiah += quest.rewardRupiah;
  state.stats.totalEarned += quest.rewardRupiah;
  state.stats.questsCompleted += 1;
  const npc = state.npcs.find((n) => n.id === quest.npcId);
  if (npc) npc.hearts = Math.min(5, npc.hearts + 1);
  events.push({ type: "sound", sound: "coin" });
  return true;
}

// =============================================================================
// SLEEP, DAILY AUTO-SALE SHIPPING BOX & MORNING WAKEUP
// =============================================================================
export function triggerSleep(state: GameState, exhausted: boolean, events: EngineEvent[]): void {
  if (state.sleepTransition.active) return;
  state.fishing.active = false;
  state.moveTarget = null;
  state.player.mounted = false;
  state.sleepTransition = {
    active: true,
    phase: "fadeout",
    timer: 1.4,
    exhausted,
  };
  events.push({ type: "sound", sound: "dawn" });
}

export function advanceToNextDay(state: GameState, exhausted: boolean, events: EngineEvent[]): DaySummary {
  const dayFinished = state.day;
  const seasonFinished = state.season;
  const activeEv = getActiveEvent(dayFinished, seasonFinished);

  // 1. Auto-sell everything placed in Kotak Penjualan / Keranjang Koperasi (+10% + Event Bonus!)
  const soldItems: DaySummary["soldItems"] = [];
  let totalEarned = 0;
  for (const slot of state.shippingBin) {
    const def = ITEMS[slot.itemId];
    if (!def || !def.sellPrice) continue;
    let mult = 1.1;
    if (activeEv?.cropSellMultiplier && def.category === "crop") {
      mult *= activeEv.cropSellMultiplier;
    } else if (activeEv?.fishSellMultiplier && def.category === "fish") {
      mult *= activeEv.fishSellMultiplier;
    }
    const subtotal = Math.round(def.sellPrice * slot.qty * mult);
    totalEarned += subtotal;
    soldItems.push({ itemId: slot.itemId, name: def.name, qty: slot.qty, subtotal });
  }
  state.shippingBin = [];
  state.rupiah += totalEarned;
  state.stats.totalEarned += totalEarned;

  // 2. Advance Day & Season
  state.day += 1;
  const seasonIdx = Math.floor((state.day - 1) / DAYS_PER_SEASON) % SEASON_ORDER.length;
  const nextSeason = SEASON_ORDER[seasonIdx];
  const seasonChanged = nextSeason !== state.season ? nextSeason : undefined;
  state.season = nextSeason;

  // 3. Roll Weather
  const rainRoll = Math.random();
  const rainChance = SEASONS[nextSeason].rainChance;
  let nextWeather: WeatherId = "cerah";
  if (rainRoll < rainChance * 0.65) nextWeather = "hujan";
  else if (rainRoll < rainChance) nextWeather = "gerimis";
  else if (rainRoll < rainChance + 0.22) nextWeather = "berawan";
  state.weather = nextWeather;

  // 4. Grow watered crops & auto-water plots touching Subak irrigation or during rain
  for (const [key, plot] of Object.entries(state.plots)) {
    const [txStr, tyStr] = key.split(",");
    const tx = Number(txStr);
    const ty = Number(tyStr);
    if (plot.cropId && plot.watered) {
      const crop = CROPS[plot.cropId];
      plot.daysGrown += 1;
      const ratio = plot.daysGrown / crop.daysToGrow;
      if (ratio >= 1) plot.stage = 3;
      else if (ratio >= 0.6) plot.stage = 2;
      else if (ratio >= 0.3) plot.stage = 1;
    }
    plot.watered = nextWeather === "hujan" || nextWeather === "gerimis" || isAdjacentToIrrigation(tx, ty);
  }

  // 5. Regrow tree fruits & tea bushes, spawn animal eggs
  for (const prop of state.props) {
    if (
      prop.kind === "tree_kelapa" ||
      prop.kind === "tree_pisang" ||
      prop.kind === "tree_mangga" ||
      prop.kind === "tea_bush"
    ) {
      if (!prop.hasFruit && Math.random() < 0.75) prop.hasFruit = true;
    }
  }

  for (const animal of state.animals) {
    if (animal.pettedToday) {
      const etx = Math.max(8, Math.min(14, Math.floor(animal.x / TILE_SIZE)));
      const ety = Math.max(12, Math.min(17, Math.floor(animal.y / TILE_SIZE)));
      const eggKind = animal.kind === "ayam" ? "egg_ayam" : "egg_bebek";
      const occupied = state.props.some(
        (p) => p.scene === "ladang" && etx >= p.tx && etx < p.tx + p.w && ety >= p.ty && ety < p.ty + p.h,
      );
      if (!occupied && isWalkableGround(LADANG_MAP.ground[ety][etx])) {
        state.props.push({
          id: `egg_${state.day}_${animal.id}`,
          scene: "ladang",
          kind: eggKind,
          tx: etx,
          ty: ety,
          w: 1,
          h: 1,
          solid: false,
          label: eggKind === "egg_ayam" ? "Telur Ayam Kampung" : "Telur Bebek Sawah",
        });
      }
    }
    animal.pettedToday = false;
  }

  for (const npc of state.npcs) {
    npc.talkedToday = false;
    npc.giftedToday = false;
  }

  // Refresh farm slimes ONLY (max 2 slimes on player's farm; zero other monsters outside cave!)
  const farmSlimes = state.monsters.filter((m) => m.scene === "ladang");
  if (farmSlimes.length < 2) {
    farmSlimes.push({
      id: `farm_slime_d${state.day}_${Math.floor(Math.random() * 999)}`,
      scene: "ladang",
      kind: "slime_hijau",
      name: "Slime Sawah",
      x: (23 + Math.random() * 5) * TILE_SIZE,
      y: (20.5 + Math.random() * 2) * TILE_SIZE,
      hp: 14,
      maxHp: 14,
      attack: 4,
      speed: 32,
      hitFlash: 0,
      knockVx: 0,
      knockVy: 0,
      attackCooldown: 0,
      moveTimer: 1.5,
      vx: 0,
      vy: 0,
    });
  }
  state.monsters = farmSlimes;
  state.caveProps = [];

  // 6. New daily quests
  state.quests = generateDailyQuests(state.day, state.season);

  // 7. Wake up inside Rumah Limasan at 06:00 AM with wakeup chime!
  state.scene = "rumah";
  state.timeMinutes = 360;
  state.player.x = 3.5 * TILE_SIZE;
  state.player.y = 3.6 * TILE_SIZE;
  state.player.dir = "down";
  state.player.stamina = exhausted ? Math.floor(state.player.maxStamina * 0.7) : state.player.maxStamina;
  state.player.hp = state.player.maxHp;
  state.player.mounted = false;
  state.player.restedSaungToday = false;
  state.player.sippedTeaToday = false;
  state.player.speedBuffTimer = 0;

  const summary: DaySummary = {
    dayFinished,
    seasonFinished,
    soldItems,
    totalEarned,
    exhausted,
    newSeason: seasonChanged,
    eventBonusApplied: activeEv?.cropSellMultiplier || activeEv?.fishSellMultiplier ? activeEv.name : undefined,
  };
  state.lastSummary = summary;
  events.push({ type: "sound", sound: "wakeup" });
  events.push({ type: "save" });
  return summary;
}

// =============================================================================
// MAIN SIMULATION TICK
// =============================================================================
export function tickGame(
  state: GameState,
  dt: number,
  input: MoveInput,
  events: EngineEvent[],
): void {
  const clampedDt = Math.min(0.05, Math.max(0, dt));

  if (state.toast) {
    state.toast.timer -= clampedDt;
    if (state.toast.timer <= 0) state.toast = null;
  }

  // Handle Smooth Scene Fade Transition
  if (state.sceneTransition?.active) {
    const tr = state.sceneTransition;
    const fadeSpeed = tr.isBusRide ? 1.85 : 3.4;
    if (tr.phase === "fadeout") {
      tr.alpha = Math.min(1, tr.alpha + clampedDt * fadeSpeed);
      if (tr.alpha >= 1) {
        applySceneTransitionNow(state);
        tr.phase = "fadein";
      }
    } else {
      tr.alpha = Math.max(0, tr.alpha - clampedDt * fadeSpeed);
      if (tr.alpha <= 0) {
        state.sceneTransition = null;
      }
    }
    return;
  }

  // Handle Sleep Transition sequence
  if (state.sleepTransition.active) {
    state.sleepTransition.timer -= clampedDt;
    if (state.sleepTransition.phase === "fadeout" && state.sleepTransition.timer <= 0) {
      state.sleepTransition.phase = "saving";
      state.sleepTransition.timer = 1.0;
      advanceToNextDay(state, state.sleepTransition.exhausted, events);
    } else if (state.sleepTransition.phase === "saving" && state.sleepTransition.timer <= 0) {
      state.sleepTransition.phase = "summary";
    }
    return;
  }

  // Active Fishing Mini-game physics
  if (state.fishing.active) {
    updateFishing(state, clampedDt, events);
    return;
  }

  // Advance village clock (1 real second = 1.6 in-game minutes)
  state.timeMinutes += clampedDt * 1.6;
  if (state.timeMinutes >= 1560) {
    triggerSleep(state, true, events);
    return;
  }

  if (state.player.actionTimer > 0) {
    state.player.actionTimer = Math.max(0, state.player.actionTimer - clampedDt);
    if (state.player.actionTimer === 0) {
      state.player.actionTool = null;
      state.player.activeWeaponId = null;
    }
  }
  if (state.player.speedBuffTimer > 0) {
    state.player.speedBuffTimer = Math.max(0, state.player.speedBuffTimer - clampedDt);
  }
  if (state.player.invulnTimer > 0) {
    state.player.invulnTimer = Math.max(0, state.player.invulnTimer - clampedDt);
  }

  // Movement from keyboard/joystick OR tap-to-move
  let mx = input.dx;
  let my = input.dy;
  if (Math.hypot(mx, my) > 0.08) {
    state.moveTarget = null;
  } else if (state.moveTarget) {
    const diffX = state.moveTarget.x - state.player.x;
    const diffY = state.moveTarget.y - state.player.y;
    const dist = Math.hypot(diffX, diffY);
    if (dist < 6) {
      state.moveTarget = null;
    } else {
      mx = diffX / dist;
      my = diffY / dist;
    }
  }

  const mag = Math.hypot(mx, my);
  if (mag > 0.08) {
    const nx = mx / Math.max(1, mag);
    const ny = my / Math.max(1, mag);
    let baseSpeed = 124;
    if (state.player.mounted) baseSpeed = 194;
    else if (state.player.speedBuffTimer > 0) baseSpeed = 158;
    const stepX = nx * baseSpeed * clampedDt;
    const stepY = ny * baseSpeed * clampedDt;

    if (Math.abs(nx) > Math.abs(ny)) {
      state.player.dir = nx > 0 ? "right" : "left";
    } else {
      state.player.dir = ny > 0 ? "down" : "up";
    }

    let moved = false;
    if (!isPointBlocked(state, state.player.x + stepX, state.player.y)) {
      state.player.x += stepX;
      moved = true;
    }
    if (!isPointBlocked(state, state.player.x, state.player.y + stepY)) {
      state.player.y += stepY;
      moved = true;
    }
    if (!moved && state.moveTarget) {
      state.moveTarget = null;
    }
    state.player.moving = moved;
    state.player.animTime += clampedDt * (state.player.mounted ? 11 : 8);

    // Subtle footsteps / horse hoofsteps audio cadence
    if (moved) {
      state.stepAudioTimer -= clampedDt;
      if (state.stepAudioTimer <= 0) {
        state.stepAudioTimer = state.player.mounted ? 0.24 : 0.34;
        events.push({ type: "sound", sound: state.player.mounted ? "hoofstep" : "footstep" });
      }
    }
  } else {
    state.player.moving = false;
  }

  // Hot Spring natural regeneration inside Lembah Kabut!
  if (state.scene === "lembah") {
    const ptx = Math.floor(state.player.x / TILE_SIZE);
    const pty = Math.floor(state.player.y / TILE_SIZE);
    const g = getMap("lembah").ground[pty]?.[ptx];
    if (g === "hot_spring") {
      state.player.mounted = false;
      state.hotSpringTimer += clampedDt;
      if (state.hotSpringTimer >= 0.65) {
        state.hotSpringTimer = 0;
        const needHeal = state.player.stamina < state.player.maxStamina || state.player.hp < state.player.maxHp;
        if (needHeal) {
          state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + 8);
          state.player.hp = Math.min(state.player.maxHp, state.player.hp + 8);
          events.push({ type: "particle", x: state.player.x, y: state.player.y - 8, particleKind: "steam" });
          events.push({ type: "float", x: state.player.x, y: state.player.y - 18, text: "+8 Tenaga & Darah", color: "#7DD3FC" });
        }
      }
    }
  }

  // Automatic Seamless Zone Border Transitions (Fade Out -> New Map!)
  checkBorderTransitions(state, events);

  // Update living entities in current scene
  if (state.scene === "ladang") {
    updateAnimals(state, clampedDt);
  }
  if (state.scene === "kampung") {
    updateNpcs(state, clampedDt);
  }
  if (state.scene === "ladang" || state.scene === "gua") {
    updateMonsters(state, clampedDt, events);
  }
}

function checkBorderTransitions(state: GameState, events: EngineEvent[]): void {
  if (state.sceneTransition?.active) return;
  const px = state.player.x;
  const py = state.player.y;
  const tx = Math.floor(px / TILE_SIZE);
  const ty = Math.floor(py / TILE_SIZE);

  // Rumah Limasan bottom exit mat -> Ladang
  if (state.scene === "rumah" && tx === 6 && ty >= RUMAH_MAP.height - 1) {
    startSceneTransition(state, "ladang", 10.5 * TILE_SIZE, 7.6 * TILE_SIZE, "down", events, {
      bannerText: "Lahan & Sawah Pemain",
    });
    return;
  }

  // Ladang -> RIGHT EDGE walks smoothly to Dedicated Halte Bus Nusantara!
  if (state.scene === "ladang") {
    if (px >= (LADANG_W - 0.85) * TILE_SIZE && ty >= 8 && ty <= 12) {
      startSceneTransition(state, "halte", 1.8 * TILE_SIZE, 16.4 * TILE_SIZE, "right", events, {
        bannerText: "Halte Bus Nusantara",
      });
      return;
    }
    // Ladang -> TOP EDGE walks smoothly to Hutan Bambu & Gua!
    if (py <= 0.9 * TILE_SIZE && tx >= 17 && tx <= 21) {
      startSceneTransition(state, "hutan", 9.5 * TILE_SIZE, (HUTAN_H - 1.9) * TILE_SIZE, "up", events, {
        bannerText: "Hutan Bambu & Bukit Gua",
      });
      return;
    }
  }

  // Dedicated Halte Bus Nusantara -> LEFT EDGE returns to Ladang; RIGHT EDGE continues to Kampung Warga!
  if (state.scene === "halte") {
    if (px <= 0.85 * TILE_SIZE && ty >= 14 && ty <= 18) {
      startSceneTransition(state, "ladang", (LADANG_W - 1.9) * TILE_SIZE, 10.4 * TILE_SIZE, "left", events, {
        bannerText: "Lahan & Sawah Pemain",
      });
      return;
    }
    if (px >= (HALTE_W - 0.85) * TILE_SIZE && ty >= 14 && ty <= 18) {
      startSceneTransition(state, "kampung", 1.8 * TILE_SIZE, 10.4 * TILE_SIZE, "right", events, {
        bannerText: "Kampung Warga Embun",
      });
      return;
    }
  }

  // Kampung Warga -> LEFT EDGE returns smoothly to Halte Bus; TOP EDGE walks to Hutan!
  if (state.scene === "kampung") {
    if (px <= 0.85 * TILE_SIZE && ty >= 8 && ty <= 12) {
      startSceneTransition(state, "halte", (HALTE_W - 1.9) * TILE_SIZE, 16.4 * TILE_SIZE, "left", events, {
        bannerText: "Halte Bus Nusantara",
      });
      return;
    }
    if (py <= 0.9 * TILE_SIZE && tx >= 16 && tx <= 20) {
      startSceneTransition(state, "hutan", 24.5 * TILE_SIZE, (HUTAN_H - 1.9) * TILE_SIZE, "up", events, {
        bannerText: "Hutan Bambu & Bukit Gua",
      });
      return;
    }
  }

  // Hutan Bambu -> BOTTOM EDGE returns smoothly to Ladang (west) or Kampung (east)
  if (state.scene === "hutan" && py >= (HUTAN_H - 0.85) * TILE_SIZE) {
    if (tx <= 15) {
      startSceneTransition(state, "ladang", 19.5 * TILE_SIZE, 1.9 * TILE_SIZE, "down", events, {
        bannerText: "Lahan & Sawah Pemain",
      });
    } else {
      startSceneTransition(state, "kampung", 18.5 * TILE_SIZE, 1.9 * TILE_SIZE, "down", events, {
        bannerText: "Kampung Warga Embun",
      });
    }
  }
}

function updateFishing(state: GameState, dt: number, events: EngineEvent[]): void {
  const f = state.fishing;
  if (f.phase === "waiting") {
    f.timer -= dt;
    if (f.timer <= 0) {
      f.phase = "bite";
      f.timer = 1.65;
      events.push({ type: "sound", sound: "bite" });
      events.push({
        type: "float",
        x: f.waterTx * TILE_SIZE + 16,
        y: f.waterTy * TILE_SIZE - 8,
        text: "!",
        color: "#FDE047",
      });
    }
    return;
  }

  if (f.phase === "bite") {
    f.timer -= dt;
    if (f.timer <= 0) {
      f.active = false;
      events.push({
        type: "float",
        x: f.waterTx * TILE_SIZE + 16,
        y: f.waterTy * TILE_SIZE - 8,
        text: "Ikan lepas...",
        color: "#FCA5A5",
      });
    }
    return;
  }

  const fishDef = FISH_TABLE.find((x) => x.id === f.targetFishId) ?? FISH_TABLE[0];
  const agility = 0.7 + fishDef.difficulty * 1.4;
  if (Math.random() < dt * (1.2 + fishDef.difficulty * 1.6)) {
    f.fishVel = (Math.random() - 0.5) * agility;
  }
  f.fishPos += f.fishVel * dt;
  if (f.fishPos < 0.08) {
    f.fishPos = 0.08;
    f.fishVel = Math.abs(f.fishVel) * 0.7;
  } else if (f.fishPos > 0.92) {
    f.fishPos = 0.92;
    f.fishVel = -Math.abs(f.fishVel) * 0.7;
  }

  const accel = f.holding ? 2.4 : -2.1;
  f.barVel = Math.max(-1.2, Math.min(1.2, f.barVel + accel * dt));
  f.barPos += f.barVel * dt;
  const half = f.barHeight * 0.5;
  if (f.barPos < half) {
    f.barPos = half;
    f.barVel = 0;
  } else if (f.barPos > 1 - half) {
    f.barPos = 1 - half;
    f.barVel = 0;
  }

  const inside = Math.abs(f.fishPos - f.barPos) <= half + 0.03;
  f.progress = Math.max(0, Math.min(1, f.progress + (inside ? 0.34 : -0.2) * dt));

  if (f.progress >= 1) {
    f.active = false;
    state.stats.fishCaught += 1;
    const fishItem = ITEMS[f.targetFishId];
    addItem(state.inventory, f.targetFishId, 1);
    events.push({ type: "sound", sound: "catch" });
    events.push({ type: "sound", sound: "pickup" });
    events.push({ type: "particle", x: f.waterTx * TILE_SIZE + 16, y: f.waterTy * TILE_SIZE + 16, particleKind: "water" });
    events.push({
      type: "float",
      x: state.player.x,
      y: state.player.y - 22,
      text: `Dapat ${fishItem.name}!`,
      color: "#FDE047",
    });
  } else if (f.progress <= 0) {
    f.active = false;
    events.push({ type: "sound", sound: "error" });
    events.push({
      type: "float",
      x: state.player.x,
      y: state.player.y - 20,
      text: "Tali pancing kendor, ikan kabur!",
      color: "#FCA5A5",
    });
  }
}

function updateAnimals(state: GameState, dt: number): void {
  for (const a of state.animals) {
    if (a.scene !== state.scene) continue;
    a.moveTimer -= dt;
    if (a.moveTimer <= 0) {
      a.moveTimer = 1.4 + Math.random() * 2.4;
      if (Math.random() < 0.45) {
        a.vx = 0;
        a.vy = 0;
      } else {
        const angle = Math.random() * Math.PI * 2;
        a.vx = Math.cos(angle) * 24;
        a.vy = Math.sin(angle) * 24;
        a.dir = Math.abs(a.vx) > Math.abs(a.vy) ? (a.vx > 0 ? "right" : "left") : a.vy > 0 ? "down" : "up";
      }
    }
    const nx = a.x + a.vx * dt;
    const ny = a.y + a.vy * dt;
    if (nx > 8 * TILE_SIZE && nx < 14.5 * TILE_SIZE && ny > 11.2 * TILE_SIZE && ny < 17.4 * TILE_SIZE) {
      if (!isPointBlocked(state, nx, ny, 7)) {
        a.x = nx;
        a.y = ny;
        if (Math.hypot(a.vx, a.vy) > 1) a.animFrame += dt * 6;
      }
    }
  }
}

function updateMonsters(state: GameState, dt: number, events: EngineEvent[]): void {
  const isCave = state.scene === "gua";
  for (const m of state.monsters) {
    if (m.scene !== state.scene) continue;
    if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt);
    if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);

    // Apply knockback decay
    if (Math.hypot(m.knockVx, m.knockVy) > 5) {
      const knx = m.x + m.knockVx * dt;
      const kny = m.y + m.knockVy * dt;
      if (!isPointBlocked(state, knx, kny, 8)) {
        m.x = knx;
        m.y = kny;
      }
      m.knockVx *= Math.pow(0.02, dt);
      m.knockVy *= Math.pow(0.02, dt);
      continue;
    }

    const dx = state.player.x - m.x;
    const dy = state.player.y - m.y;
    const dist = Math.hypot(dx, dy);
    const aggroRange = isCave ? 168 : 92;

    if (dist < aggroRange && dist > 10) {
      // Chase player!
      m.vx = (dx / dist) * m.speed;
      m.vy = (dy / dist) * m.speed;
    } else {
      m.moveTimer -= dt;
      if (m.moveTimer <= 0) {
        m.moveTimer = 1.2 + Math.random() * 1.8;
        const angle = Math.random() * Math.PI * 2;
        m.vx = Math.cos(angle) * (m.speed * 0.5);
        m.vy = Math.sin(angle) * (m.speed * 0.5);
      }
    }

    const nx = m.x + m.vx * dt;
    const ny = m.y + m.vy * dt;
    const canFly = m.kind === "kelelawar" || m.kind === "roh_gua";
    const withinFarmBounds =
      isCave || (nx > 15 * TILE_SIZE && nx < 30 * TILE_SIZE && ny > 12.5 * TILE_SIZE && ny < 23 * TILE_SIZE);

    if (withinFarmBounds) {
      if (canFly) {
        if (nx > 2.2 * TILE_SIZE && nx < 21.8 * TILE_SIZE && ny > 2.2 * TILE_SIZE && ny < 16.5 * TILE_SIZE) {
          m.x = nx;
          m.y = ny;
        }
      } else {
        if (!isPointBlocked(state, nx, m.y, 7)) m.x = nx;
        if (!isPointBlocked(state, m.x, ny, 7)) m.y = ny;
      }
    }

    // Contact attack against player
    if (dist < 18 && state.player.invulnTimer <= 0 && m.attackCooldown <= 0) {
      state.player.hp = Math.max(0, state.player.hp - m.attack);
      state.player.invulnTimer = 0.95;
      m.attackCooldown = 1.05;
      events.push({ type: "sound", sound: "player_hurt" });
      events.push({
        type: "float",
        x: state.player.x,
        y: state.player.y - 20,
        text: `-${m.attack} Darah`,
        color: "#FCA5A5",
      });

      if (state.player.hp <= 0) {
        // Rescued safely to Rumah Limasan
        state.player.hp = Math.round(state.player.maxHp * 0.6);
        state.player.stamina = Math.max(25, Math.round(state.player.stamina * 0.7));
        const fee = Math.min(state.rupiah, 50);
        state.rupiah -= fee;
        startSceneTransition(state, "rumah", 3.5 * TILE_SIZE, 3.6 * TILE_SIZE, "down", events, {
          bannerText: "Diselamatkan Warga ke Rumah Limasan",
        });
        state.toast = {
          text: `Kamu pingsan di gua! Warga membawamu pulang dengan aman${fee > 0 ? ` (biaya ramuan ${formatRupiah(fee)})` : ""}.`,
          timer: 4.0,
        };
        return;
      }
    }
  }
}

function updateNpcs(state: GameState, dt: number): void {
  for (const npc of state.npcs) {
    if (npc.scene !== state.scene) continue;
    npc.moveTimer -= dt;
    if (npc.moveTimer <= 0) {
      npc.moveTimer = 2.5 + Math.random() * 3.0;
      if (Math.random() < 0.55) {
        npc.vx = 0;
        npc.vy = 0;
      } else {
        const angle = Math.random() * Math.PI * 2;
        npc.vx = Math.cos(angle) * 18;
        npc.vy = Math.sin(angle) * 18;
        npc.dir = Math.abs(npc.vx) > Math.abs(npc.vy) ? (npc.vx > 0 ? "right" : "left") : npc.vy > 0 ? "down" : "up";
      }
    }
    const nx = npc.x + npc.vx * dt;
    const ny = npc.y + npc.vy * dt;
    if (Math.hypot(nx - npc.homeX, ny - npc.homeY) < 48 && !isPointBlocked(state, nx, ny, 9)) {
      npc.x = nx;
      npc.y = ny;
    }
  }
}
