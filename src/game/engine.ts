import {
  COOKING_RECIPES,
  CROPS,
  DAYS_PER_SEASON,
  FISH_TABLE,
  ITEMS,
  NPC_DIALOGUES,
  SEASON_ORDER,
  SEASONS,
  TOOL_UPGRADES,
  formatRupiah,
} from "./catalog";
import {
  AnimalEntity,
  DaySummary,
  Direction,
  GameState,
  InventorySlot,
  NpcEntity,
  PestEntity,
  SeasonId,
  SerializedSave,
  ToolKind,
  WeatherId,
  WorldProp,
} from "./types";
import {
  DESA_H,
  DESA_MAP,
  DESA_W,
  RUMAH_MAP,
  TILE_SIZE,
  createInitialAnimals,
  createInitialNpcs,
  createInitialPests,
  createInitialPlots,
  createInitialProps,
  generateDailyQuests,
  getMap,
  isAdjacentToIrrigation,
  isFarmableTile,
  isWalkableGround,
} from "./worldGen";

export type ModalKind =
  | null
  | "warung"
  | "forge"
  | "cooking"
  | "chest"
  | "shipping"
  | "quests"
  | "leaderboard"
  | "profile"
  | "help"
  | "bag"
  | "npc";

import type { VoiceProfile } from "./audio";

export interface EngineEvent {
  type: "sound" | "float" | "particle" | "modal" | "save" | "npc_dialog" | "voice";
  sound?:
    | "dig"
    | "water"
    | "chop"
    | "mine"
    | "harvest"
    | "coin"
    | "kentongan"
    | "bite"
    | "catch"
    | "pet"
    | "hit"
    | "door"
    | "dawn"
    | "error";
  x?: number;
  y?: number;
  text?: string;
  color?: string;
  particleKind?: "soil" | "water" | "leaf" | "spark" | "heart" | "wood" | "stone";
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
  pest?: PestEntity;
}

const INVENTORY_SIZE = 18;
const CHEST_SIZE = 18;

export function createInitialGameState(
  farmerName = "Petani Baru",
  villageName = "Desa Embun",
): GameState {
  const inventory: Array<InventorySlot | null> = Array(INVENTORY_SIZE).fill(null);
  inventory[0] = { itemId: "cangkul", qty: 1 };
  inventory[1] = { itemId: "gembor", qty: 1 };
  inventory[2] = { itemId: "arit", qty: 1 };
  inventory[3] = { itemId: "golok", qty: 1 };
  inventory[4] = { itemId: "belencong", qty: 1 };
  inventory[5] = { itemId: "pancing", qty: 1 };
  inventory[6] = { itemId: "benih_padi", qty: 8 };
  inventory[7] = { itemId: "benih_kangkung", qty: 6 };
  inventory[8] = { itemId: "kopi_tubruk", qty: 2 };

  const chest: Array<InventorySlot | null> = Array(CHEST_SIZE).fill(null);
  chest[0] = { itemId: "benih_cabai", qty: 4 };
  chest[1] = { itemId: "pisang_goreng", qty: 2 };
  chest[2] = { itemId: "kayu_jati", qty: 6 };
  chest[3] = { itemId: "batu_kali", qty: 4 };

  return {
    version: 1,
    farmerName,
    villageName,
    scene: "desa",
    day: 1,
    season: "rendeng",
    weather: "cerah",
    timeMinutes: 390, // 06:30 pagi
    rupiah: 1200,
    player: {
      x: 12.5 * TILE_SIZE,
      y: 8.4 * TILE_SIZE,
      dir: "down",
      moving: false,
      animTime: 0,
      actionTimer: 0,
      actionTool: null,
      stamina: 100,
      maxStamina: 100,
      waterCharge: 20,
      maxWaterCharge: 20,
      selectedSlot: 0,
      restedSaungToday: false,
      sippedTeaToday: false,
      speedBuffTimer: 0,
    },
    toolLevels: {
      cangkul: 1,
      gembor: 1,
      arit: 1,
      golok: 1,
      belencong: 1,
      pancing: 1,
    },
    inventory,
    chest,
    shippingBin: [],
    plots: createInitialPlots(),
    props: createInitialProps(),
    animals: createInitialAnimals(),
    pests: createInitialPests(),
    npcs: createInitialNpcs(),
    quests: generateDailyQuests(1, "rendeng"),
    stats: {
      totalEarned: 0,
      cropsHarvested: 0,
      fishCaught: 0,
      pestsCleared: 0,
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
    toast: null,
    moveTarget: null,
  };
}

export function serializeState(state: GameState): SerializedSave {
  return {
    version: state.version,
    farmerName: state.farmerName,
    villageName: state.villageName,
    scene: state.scene,
    day: state.day,
    season: state.season,
    weather: state.weather,
    timeMinutes: Math.floor(state.timeMinutes),
    rupiah: Math.floor(state.rupiah),
    player: { ...state.player },
    toolLevels: { ...state.toolLevels },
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

export function hydrateState(saved: Partial<SerializedSave>): GameState {
  const base = createInitialGameState(saved.farmerName || "Petani Desa", saved.villageName || "Desa Embun");
  if (!saved || typeof saved !== "object") return base;

  const inventory = Array.isArray(saved.inventory)
    ? Array.from({ length: INVENTORY_SIZE }, (_, i) => saved.inventory?.[i] ?? null)
    : base.inventory;
  const chest = Array.isArray(saved.chest)
    ? Array.from({ length: CHEST_SIZE }, (_, i) => saved.chest?.[i] ?? null)
    : base.chest;

  return {
    ...base,
    version: saved.version ?? base.version,
    farmerName: saved.farmerName ?? base.farmerName,
    villageName: saved.villageName ?? base.villageName,
    scene: saved.scene === "rumah" ? "rumah" : "desa",
    day: typeof saved.day === "number" && saved.day >= 1 ? saved.day : base.day,
    season: saved.season && SEASONS[saved.season] ? saved.season : base.season,
    weather: saved.weather ?? base.weather,
    timeMinutes: typeof saved.timeMinutes === "number" ? saved.timeMinutes : base.timeMinutes,
    rupiah: typeof saved.rupiah === "number" ? saved.rupiah : base.rupiah,
    player: { ...base.player, ...(saved.player || {}), actionTimer: 0, actionTool: null, moving: false },
    toolLevels: { ...base.toolLevels, ...(saved.toolLevels || {}) },
    inventory,
    chest,
    shippingBin: Array.isArray(saved.shippingBin) ? saved.shippingBin : [],
    plots: saved.plots && typeof saved.plots === "object" ? saved.plots : base.plots,
    props: Array.isArray(saved.props) && saved.props.length > 0 ? saved.props : base.props,
    animals: Array.isArray(saved.animals) && saved.animals.length > 0 ? saved.animals : base.animals,
    npcs: Array.isArray(saved.npcs) && saved.npcs.length > 0 ? saved.npcs : base.npcs,
    quests: Array.isArray(saved.quests) && saved.quests.length > 0 ? saved.quests : base.quests,
    stats: { ...base.stats, ...(saved.stats || {}) },
  };
}

export function addItem(
  slots: Array<InventorySlot | null>,
  itemId: string,
  qty: number,
): boolean {
  if (qty <= 0 || !ITEMS[itemId]) return false;
  const isTool = ITEMS[itemId].category === "tool";
  if (!isTool) {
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

    for (const prop of state.props) {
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
  return state.props.find(
    (p) =>
      p.scene === state.scene &&
      tx >= p.tx &&
      tx < p.tx + p.w &&
      ty >= p.ty &&
      ty < p.ty + p.h,
  );
}

function findNearestEntity<T extends { x: number; y: number }>(
  list: T[],
  px: number,
  py: number,
  maxDist: number,
): T | undefined {
  let best: T | undefined;
  let bestDist = maxDist;
  for (const item of list) {
    const d = Math.hypot(item.x - px, item.y - py);
    if (d < bestDist) {
      bestDist = d;
      best = item;
    }
  }
  return best;
}

export function getInteractionPrompt(state: GameState): TargetPrompt | null {
  if (state.fishing.active) {
    return {
      label:
        state.fishing.phase === "bite"
          ? "Ikan menyambar! Tarik sekarang!"
          : state.fishing.phase === "reeling"
            ? "Tahan tombol untuk menjaga ikan di zona hijau"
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

  // 1. Check nearby NPC in Desa
  if (state.scene === "desa") {
    const npc = findNearestEntity(state.npcs, faceX, faceY, 34);
    if (npc) {
      const canGift = selectedDef && selectedDef.category !== "tool" && !npc.giftedToday;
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

    // 2. Check nearby pest
    const pest = findNearestEntity(state.pests, faceX, faceY, 34);
    if (pest) {
      return {
        label: `Usir ${pest.kind === "keong_mas" ? "Keong Mas" : "Wereng Sawah"} (${pest.hp}/${pest.maxHp} HP)`,
        actionHint: "Tebas",
        tx,
        ty,
        pest,
      };
    }

    // 3. Check nearby animal
    const animal = findNearestEntity(state.animals, faceX, faceY, 32);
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
  }

  // 4. Check prop on facing tile OR player's current tile (for floor mats/eggs/flowers/weeds)
  const ptx = Math.floor(state.player.x / TILE_SIZE);
  const pty = Math.floor(state.player.y / TILE_SIZE);
  const prop = findPropAtTile(state, tx, ty) || findPropAtTile(state, ptx, pty);
  if (prop) {
    if (prop.kind === "tree_kelapa" || prop.kind === "tree_pisang" || prop.kind === "tree_mangga") {
      if (prop.hasFruit) {
        return { label: `Petik buah dari ${prop.label}`, actionHint: "Petik", tx, ty, prop };
      }
      if (selectedDef?.toolKind === "golok") {
        return { label: `Tebang ${prop.label} (${prop.hp}/${prop.maxHp})`, actionHint: "Tebang", tx, ty, prop };
      }
      return { label: `${prop.label} (buah tumbuh besok / pakai Golok)`, actionHint: "Cek", tx, ty, prop };
    }
    if (prop.kind === "tree_bambu" || prop.kind === "tree_beringin" || prop.kind === "stump") {
      return {
        label:
          selectedDef?.toolKind === "golok"
            ? `Tebang ${prop.label} (${prop.hp}/${prop.maxHp})`
            : `${prop.label} (gunakan Golok untuk menebang)`,
        actionHint: "Tebang",
        tx,
        ty,
        prop,
      };
    }
    if (prop.kind === "rock") {
      return {
        label:
          selectedDef?.toolKind === "belencong"
            ? `Pecah ${prop.label} (${prop.hp}/${prop.maxHp})`
            : `${prop.label} (gunakan Belencong untuk memecah)`,
        actionHint: "Pecah",
        tx,
        ty,
        prop,
      };
    }
    if (prop.kind === "weed") {
      return { label: "Babat Alang-alang", actionHint: "Babat", tx, ty, prop };
    }
    if (prop.kind === "wild_flower") {
      return { label: "Petik Bunga Melati Liar", actionHint: "Petik", tx, ty, prop };
    }
    if (prop.kind === "egg_ayam" || prop.kind === "egg_bebek") {
      return { label: `Ambil ${prop.label}`, actionHint: "Ambil", tx, ty, prop };
    }
    return { label: prop.label, actionHint: "Interaksi", tx, ty, prop };
  }

  // 5. Outdoor water / sawah interactions
  if (state.scene === "desa") {
    const map = DESA_MAP;
    if (tx >= 0 && ty >= 0 && tx < map.width && ty < map.height) {
      const ground = map.ground[ty][tx];
      if (ground === "water_pond" || ground === "irrigation") {
        if (selectedDef?.toolKind === "pancing") {
          return {
            label: ground === "water_pond" ? "Lempar Pancing ke Empang" : "Pancing di Saluran Irigasi",
            actionHint: "Mancing",
            tx,
            ty,
          };
        }
        if (selectedDef?.toolKind === "gembor") {
          return { label: "Isi Gembor dari Air Desa", actionHint: "Isi Air", tx, ty };
        }
        return { label: "Air Jernih (pakai Pancing atau Gembor)", actionHint: "Cek", tx, ty };
      }

      if (isFarmableTile(tx, ty)) {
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
  }

  // 6. Edible selected item
  if (selectedDef && selectedDef.staminaRestore && selectedDef.category === "food") {
    return {
      label: `Santap ${selectedDef.name} (+${selectedDef.staminaRestore} Tenaga)`,
      actionHint: "Makan",
      tx,
      ty,
    };
  }

  return null;
}

function consumeStamina(state: GameState, cost: number, events: EngineEvent[]): boolean {
  if (state.player.stamina < cost) {
    state.toast = { text: "Tenaga habis! Istirahat di Saung, santap makanan, atau tidur di Dipan.", timer: 2.8 };
    events.push({ type: "sound", sound: "error" });
    return false;
  }
  state.player.stamina = Math.max(0, state.player.stamina - cost);
  return true;
}

function pickFish(season: SeasonId): string {
  const pool = FISH_TABLE.filter((f) => f.seasons.includes(season));
  const totalWeight = pool.reduce((sum, f) => sum + f.weight, 0);
  let r = Math.random() * totalWeight;
  for (const fish of pool) {
    r -= fish.weight;
    if (r <= 0) return fish.id;
  }
  return pool[0]?.id ?? "ikan_lele";
}

export function performPrimaryAction(state: GameState, events: EngineEvent[]): void {
  if (state.sleepTransition.active) return;

  // Handle active fishing interaction
  if (state.fishing.active) {
    if (state.fishing.phase === "waiting") {
      state.fishing.active = false;
      events.push({ type: "float", x: state.player.x, y: state.player.y - 18, text: "Pancing ditarik", color: "#F4E7CF" });
      return;
    }
    if (state.fishing.phase === "bite") {
      state.fishing.phase = "reeling";
      state.fishing.progress = 0.32;
      state.fishing.barHeight = Math.min(0.42, 0.24 + state.toolLevels.pancing * 0.05);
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

  // 1. NPC talk / gift
  if (prompt?.npc) {
    handleNpcInteraction(state, prompt.npc, events);
    return;
  }

  // 2. Pest attack
  if (prompt?.pest) {
    const tool = selectedDef?.toolKind;
    const dmg = tool === "arit" || tool === "golok" ? 1 + state.toolLevels[tool] : 1;
    state.player.actionTimer = 0.24;
    state.player.actionTool = tool ?? "arit";
    prompt.pest.hp -= dmg;
    prompt.pest.hitFlash = 0.22;
    events.push({ type: "sound", sound: "hit" });
    events.push({ type: "float", x: prompt.pest.x, y: prompt.pest.y - 14, text: `-${dmg}`, color: "#F87171" });
    events.push({ type: "particle", x: prompt.pest.x, y: prompt.pest.y, particleKind: "leaf" });

    if (prompt.pest.hp <= 0) {
      state.pests = state.pests.filter((p) => p.id !== prompt.pest!.id);
      state.stats.pestsCleared += 1;
      addItem(state.inventory, "pupuk_alami", 1);
      state.rupiah += 35;
      state.stats.totalEarned += 35;
      events.push({ type: "sound", sound: "coin" });
      events.push({
        type: "float",
        x: prompt.pest.x,
        y: prompt.pest.y - 24,
        text: "+1 Kompos Keong & Rp35",
        color: "#FBBF24",
      });
    }
    return;
  }

  // 3. Animal petting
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

  // 4. Prop interaction
  if (prompt?.prop) {
    handlePropInteraction(state, prompt.prop, events);
    return;
  }

  // 5. Water / Farming on Desa map
  if (state.scene === "desa" && tx >= 0 && ty >= 0 && tx < DESA_W && ty < DESA_H) {
    const ground = DESA_MAP.ground[ty][tx];

    // Fishing or refilling water at pond/irrigation
    if (ground === "water_pond" || ground === "irrigation") {
      if (selectedDef?.toolKind === "pancing") {
        if (!consumeStamina(state, 3, events)) return;
        state.player.actionTimer = 0.3;
        state.player.actionTool = "pancing";
        state.fishing = {
          active: true,
          phase: "waiting",
          timer: 1.4 + Math.random() * 2.1,
          targetFishId: pickFish(state.season),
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
        events.push({ type: "sound", sound: "water" });
        events.push({ type: "particle", x: cx, y: cy, particleKind: "water" });
        return;
      }
      if (selectedDef?.toolKind === "gembor") {
        state.player.waterCharge = state.player.maxWaterCharge;
        state.player.actionTimer = 0.22;
        state.player.actionTool = "gembor";
        events.push({ type: "sound", sound: "water" });
        events.push({ type: "particle", x: cx, y: cy, particleKind: "water" });
        events.push({ type: "float", x: cx, y: cy - 12, text: "Gembor Penuh!", color: "#7DD3FC" });
        return;
      }
    }

    // Farming on terrace_soil
    if (isFarmableTile(tx, ty)) {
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
          events.push({ type: "particle", x: cx, y: cy, particleKind: "leaf" });
          events.push({
            type: "float",
            x: cx,
            y: cy - 14,
            text: `+${bonusQty} ${ITEMS[crop.harvestItemId].name}`,
            color: "#FDE047",
          });
        } else {
          state.toast = { text: "Kantong penuh! Simpan barang ke Peti Kayu Jati atau jual dulu.", timer: 2.8 };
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
        if (state.toolLevels.cangkul >= 3) {
          const dx = state.player.dir === "right" ? 1 : state.player.dir === "left" ? -1 : 0;
          const dy = state.player.dir === "down" ? 1 : state.player.dir === "up" ? -1 : 0;
          if (isFarmableTile(tx + dx, ty + dy) && !findPropAtTile(state, tx + dx, ty + dy)) {
            targets.push([tx + dx, ty + dy]);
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
          // Level 2+ waters one adjacent tilled plot too
          const adj = [
            [tx + 1, ty],
            [tx - 1, ty],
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

  // 6. Eat selected food item
  if (selectedDef && selectedDef.category === "food" && selectedDef.staminaRestore) {
    eatSelectedItem(state, events);
  }
}

export function eatSelectedItem(state: GameState, events: EngineEvent[]): boolean {
  const slot = getSelectedSlot(state);
  if (!slot) return false;
  const def = ITEMS[slot.itemId];
  if (!def || !def.staminaRestore) return false;
  if (!removeItem(state.inventory, slot.itemId, 1)) return false;

  state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + def.staminaRestore);
  if (slot.itemId === "kopi_tubruk" || slot.itemId === "es_kelapa") {
    state.player.speedBuffTimer = 45;
  }
  events.push({ type: "sound", sound: "harvest" });
  events.push({
    type: "float",
    x: state.player.x,
    y: state.player.y - 20,
    text: `+${def.staminaRestore} Tenaga`,
    color: "#86EFAC",
  });
  return true;
}

function handleNpcInteraction(state: GameState, npc: NpcEntity, events: EngineEvent[]): void {
  const selected = getSelectedSlot(state);
  const selectedDef = selected ? ITEMS[selected.itemId] : null;

  // Gift if holding non-tool item and haven't gifted today
  if (selectedDef && selectedDef.category !== "tool" && !npc.giftedToday) {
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
  const lines = NPC_DIALOGUES[npc.id]?.[state.season] ?? ["Salam hangat dari Desa Embun!"];
  const line = lines[state.day % lines.length];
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
      state.scene = "rumah";
      state.player.x = 6.5 * TILE_SIZE;
      state.player.y = 8.1 * TILE_SIZE;
      state.player.dir = "up";
      state.moveTarget = null;
      events.push({ type: "sound", sound: "door" });
      state.toast = { text: "Masuk ke Rumah Limasan", timer: 1.8 };
      return;

    case "house_exit":
      state.scene = "desa";
      state.player.x = 12.5 * TILE_SIZE;
      state.player.y = 7.6 * TILE_SIZE;
      state.player.dir = "down";
      state.moveTarget = null;
      events.push({ type: "sound", sound: "door" });
      state.toast = { text: "Kembali ke Halaman Desa Embun", timer: 1.8 };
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
        state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + 20);
        events.push({ type: "sound", sound: "harvest" });
        events.push({ type: "voice", voice: "narrator", voiceText: "segar teh melati" });
        events.push({ type: "float", x: cx, y: cy - 12, text: "+20 Tenaga (Teh Melati)", color: "#86EFAC" });
      } else {
        events.push({ type: "voice", voice: "narrator", voiceText: "besok seduh lagi" });
        state.toast = { text: "Teko teh melati sudah dinikmati hari ini. Besok seduh lagi ya.", timer: 2.2 };
      }
      return;

    case "window": {
      const seasonMeta = SEASONS[state.season];
      events.push({ type: "voice", voice: "narrator", voiceText: `langit ${seasonMeta.name} ${state.weather}` });
      state.toast = {
        text: `Langit ${seasonMeta.name}: cuaca ${state.weather}. ${seasonMeta.description}`,
        timer: 3.4,
      };
      return;
    }

    case "well":
      state.player.waterCharge = state.player.maxWaterCharge;
      events.push({ type: "sound", sound: "water" });
      events.push({ type: "voice", voice: "narrator", voiceText: "air gembor penuh" });
      events.push({ type: "particle", x: cx, y: cy, particleKind: "water" });
      events.push({ type: "float", x: cx, y: cy - 14, text: "Air Gembor Penuh!", color: "#7DD3FC" });
      return;

    case "warung":
      events.push({ type: "voice", voice: "bu_sari", voiceText: "mari mampir ke warung" });
      events.push({ type: "modal", modal: "warung" });
      return;

    case "forge":
      events.push({ type: "voice", voice: "kang_asep", voiceText: "ayo tempa alatmu" });
      events.push({ type: "modal", modal: "forge" });
      return;

    case "shipping_basket":
      events.push({ type: "voice", voice: "narrator", voiceText: "keranjang koperasi desa" });
      events.push({ type: "modal", modal: "shipping" });
      return;

    case "leuit": {
      const totalShip = state.shippingBin.reduce((s, i) => s + i.qty, 0);
      events.push({ type: "voice", voice: "mbah_karso", voiceText: "lumbung leuit padi" });
      state.toast = {
        text: `Leuit Lumbung Padi: ${state.stats.cropsHarvested} panen tercatat, ${totalShip} barang di Keranjang Koperasi.`,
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
      events.push({ type: "voice", voice: "pak_lurah", voiceText: "papan panen desa" });
      events.push({ type: "float", x: cx, y: cy - 16, text: "Tok... Tok... Tok!", color: "#FDE68A" });
      events.push({ type: "modal", modal: "leaderboard" });
      return;

    case "saung":
      if (!state.player.restedSaungToday) {
        state.player.restedSaungToday = true;
        state.player.stamina = Math.min(state.player.maxStamina, state.player.stamina + 30);
        state.timeMinutes = Math.min(1500, state.timeMinutes + 25);
        events.push({ type: "sound", sound: "harvest" });
        events.push({ type: "voice", voice: "narrator", voiceText: "rehat sejenak di saung" });
        events.push({ type: "float", x: cx, y: cy - 16, text: "Rehat di Saung (+30 Tenaga)", color: "#86EFAC" });
      } else {
        events.push({ type: "voice", voice: "narrator", voiceText: "angin sepoi saung" });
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
      if (addItem(state.inventory, "bunga_melati", 1)) {
        state.props = state.props.filter((p) => p.id !== prop.id);
        events.push({ type: "sound", sound: "harvest" });
        events.push({ type: "particle", x: cx, y: cy, particleKind: "leaf" });
        events.push({ type: "float", x: cx, y: cy - 12, text: "+1 Bunga Melati", color: "#FEF08A" });
      }
      return;

    case "egg_ayam":
    case "egg_bebek": {
      const itemId = prop.kind === "egg_ayam" ? "telur_ayam" : "telur_bebek";
      if (addItem(state.inventory, itemId, 1)) {
        state.props = state.props.filter((p) => p.id !== prop.id);
        events.push({ type: "sound", sound: "harvest" });
        events.push({ type: "float", x: cx, y: cy - 12, text: `+1 ${ITEMS[itemId].name}`, color: "#FEF08A" });
      }
      return;
    }

    case "weed":
      state.player.actionTimer = 0.2;
      state.player.actionTool = "arit";
      state.props = state.props.filter((p) => p.id !== prop.id);
      addItem(state.inventory, "serat_rumput", 1);
      if (Math.random() < 0.28) addItem(state.inventory, "benih_kangkung", 1);
      events.push({ type: "sound", sound: "chop" });
      events.push({ type: "particle", x: cx, y: cy, particleKind: "leaf" });
      events.push({ type: "float", x: cx, y: cy - 12, text: "+1 Rumput Hijauan", color: "#86EFAC" });
      return;

    case "rock": {
      if (selectedDef?.toolKind !== "belencong") {
        state.toast = { text: "Pilih Belencong (slot 5) untuk memecah Batu Kali.", timer: 2.3 };
        events.push({ type: "sound", sound: "error" });
        return;
      }
      if (!consumeStamina(state, 2, events)) return;
      state.player.actionTimer = 0.24;
      state.player.actionTool = "belencong";
      prop.hp = (prop.hp ?? 2) - state.toolLevels.belencong;
      events.push({ type: "sound", sound: "mine" });
      events.push({ type: "particle", x: cx, y: cy, particleKind: "stone" });
      if (prop.hp <= 0) {
        state.props = state.props.filter((p) => p.id !== prop.id);
        addItem(state.inventory, "batu_kali", 2);
        events.push({ type: "float", x: cx, y: cy - 14, text: "+2 Batu Kali", color: "#CBD5E1" });
      }
      return;
    }

    case "stump":
    case "tree_bambu":
    case "tree_beringin":
    case "tree_kelapa":
    case "tree_pisang":
    case "tree_mangga": {
      // Fruit harvesting takes priority when fruit is ripe!
      if (prop.hasFruit && (prop.kind === "tree_kelapa" || prop.kind === "tree_pisang" || prop.kind === "tree_mangga")) {
        const fruitId =
          prop.kind === "tree_kelapa"
            ? "kelapa_muda"
            : prop.kind === "tree_pisang"
              ? "pisang_raja"
              : "mangga_harum";
        if (addItem(state.inventory, fruitId, 2)) {
          prop.hasFruit = false;
          events.push({ type: "sound", sound: "harvest" });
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
      if (!consumeStamina(state, 2, events)) return;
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
          // Turn chopped tree into a stump!
          prop.kind = "stump";
          prop.hp = 2;
          prop.maxHp = 2;
          prop.hasFruit = false;
          prop.label = "Tunggul Jati";
        }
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

export function buyFromWarung(state: GameState, itemId: string, qty = 1, events: EngineEvent[]): boolean {
  const def = ITEMS[itemId];
  if (!def || !def.buyPrice) return false;
  const total = def.buyPrice * qty;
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
  const gain = def.sellPrice * slot.qty;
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
  events.push({ type: "sound", sound: "harvest" });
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
  // Verify space before removing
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

export function upgradeTool(state: GameState, tool: ToolKind, events: EngineEvent[]): boolean {
  const def = TOOL_UPGRADES.find((u) => u.tool === tool);
  if (!def) return false;
  const level = state.toolLevels[tool];
  if (level >= 3) return false;

  const rupiahCost = def.rupiahCost(level);
  const woodCost = def.woodCost(level);
  const stoneCost = def.stoneCost(level);

  const totalWood = countItem(state.inventory, "kayu_jati") + countItem(state.inventory, "bambu");
  if (state.rupiah < rupiahCost || totalWood < woodCost || countItem(state.inventory, "batu_kali") < stoneCost) {
    state.toast = { text: "Rupiah, Kayu/Bambu, atau Batu Kali belum mencukupi.", timer: 2.5 };
    events.push({ type: "sound", sound: "error" });
    return false;
  }

  state.rupiah -= rupiahCost;
  const takeJati = Math.min(woodCost, countItem(state.inventory, "kayu_jati"));
  if (takeJati > 0) removeItem(state.inventory, "kayu_jati", takeJati);
  const remWood = woodCost - takeJati;
  if (remWood > 0) removeItem(state.inventory, "bambu", remWood);
  removeItem(state.inventory, "batu_kali", stoneCost);

  state.toolLevels[tool] = level + 1;
  if (tool === "gembor") {
    state.player.maxWaterCharge = 20 + state.toolLevels.gembor * 10;
    state.player.waterCharge = state.player.maxWaterCharge;
  }
  events.push({ type: "sound", sound: "coin" });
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

export function triggerSleep(state: GameState, exhausted: boolean, events: EngineEvent[]): void {
  if (state.sleepTransition.active) return;
  state.fishing.active = false;
  state.moveTarget = null;
  state.sleepTransition = {
    active: true,
    phase: "fadeout",
    timer: 1.5,
    exhausted,
  };
  events.push({ type: "sound", sound: "dawn" });
}

export function advanceToNextDay(state: GameState, exhausted: boolean, events: EngineEvent[]): DaySummary {
  const dayFinished = state.day;
  const seasonFinished = state.season;

  // 1. Settle Koperasi Shipping Bin (+10% village cooperative bonus!)
  const soldItems: DaySummary["soldItems"] = [];
  let totalEarned = 0;
  for (const slot of state.shippingBin) {
    const def = ITEMS[slot.itemId];
    if (!def || !def.sellPrice) continue;
    const subtotal = Math.round(def.sellPrice * slot.qty * 1.1);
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

  // 3. Roll Weather based on Indonesian Season
  const rainRoll = Math.random();
  const rainChance = SEASONS[nextSeason].rainChance;
  let nextWeather: WeatherId = "cerah";
  if (rainRoll < rainChance * 0.65) nextWeather = "hujan";
  else if (rainRoll < rainChance) nextWeather = "gerimis";
  else if (rainRoll < rainChance + 0.22) nextWeather = "berawan";
  state.weather = nextWeather;

  // 4. Grow watered crops, then reset watering (auto-water if hujan or adjacent to irrigation!)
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

  // 5. Regrow tree fruits, spawn animal eggs for happy animals, refresh wild melati & occasional pests
  for (const prop of state.props) {
    if (prop.kind === "tree_kelapa" || prop.kind === "tree_pisang" || prop.kind === "tree_mangga") {
      if (!prop.hasFruit && Math.random() < 0.7) prop.hasFruit = true;
    }
  }

  for (const animal of state.animals) {
    if (animal.pettedToday) {
      const etx = Math.max(9, Math.min(15, Math.floor(animal.x / TILE_SIZE)));
      const ety = Math.max(12, Math.min(17, Math.floor(animal.y / TILE_SIZE)));
      const eggKind = animal.kind === "ayam" ? "egg_ayam" : "egg_bebek";
      if (!findPropAtTile(state, etx, ety) && isWalkableGround(DESA_MAP.ground[ety][etx])) {
        state.props.push({
          id: `egg_${state.day}_${animal.id}`,
          scene: "desa",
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

  // Maintain 2 pests in untended eastern sawah if fewer than 2 exist
  if (state.pests.length < 2) {
    state.pests.push({
      id: `pest_d${state.day}_${Math.floor(Math.random() * 999)}`,
      kind: Math.random() < 0.5 ? "keong_mas" : "wereng",
      x: (23 + Math.random() * 5) * TILE_SIZE,
      y: (20.5 + Math.random() * 2) * TILE_SIZE,
      hp: 3,
      maxHp: 3,
      hitFlash: 0,
      moveTimer: 1.5,
      vx: 0,
      vy: 0,
    });
  }

  // 6. New daily village quests
  state.quests = generateDailyQuests(state.day, state.season);

  // 7. Wake up inside Rumah Limasan next to Dipan Kelambu at 06:00 AM
  state.scene = "rumah";
  state.timeMinutes = 360;
  state.player.x = 3.5 * TILE_SIZE;
  state.player.y = 3.6 * TILE_SIZE;
  state.player.dir = "down";
  state.player.stamina = exhausted ? Math.floor(state.player.maxStamina * 0.7) : state.player.maxStamina;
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
  };
  state.lastSummary = summary;
  events.push({ type: "save" });
  return summary;
}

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

  // Handle Sleep Transition sequence
  if (state.sleepTransition.active) {
    state.sleepTransition.timer -= clampedDt;
    if (state.sleepTransition.phase === "fadeout" && state.sleepTransition.timer <= 0) {
      state.sleepTransition.phase = "saving";
      state.sleepTransition.timer = 1.1;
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

  // Advance village clock (1 real second = 1.6 in-game minutes -> 1 full day ~ 12 real mins, cozy pace)
  state.timeMinutes += clampedDt * 1.6;
  if (state.timeMinutes >= 1560) {
    // 02:00 AM exhaustion!
    triggerSleep(state, true, events);
    return;
  }

  if (state.player.actionTimer > 0) {
    state.player.actionTimer = Math.max(0, state.player.actionTimer - clampedDt);
    if (state.player.actionTimer === 0) state.player.actionTool = null;
  }
  if (state.player.speedBuffTimer > 0) {
    state.player.speedBuffTimer = Math.max(0, state.player.speedBuffTimer - clampedDt);
  }

  // Determine velocity from keyboard/joystick OR tap-to-move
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
    const baseSpeed = state.player.speedBuffTimer > 0 ? 156 : 122;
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
    state.player.animTime += clampedDt * 8;
  } else {
    state.player.moving = false;
  }

  // Auto-exit Rumah Limasan when stepping onto bottom door mat
  if (state.scene === "rumah") {
    const tx = Math.floor(state.player.x / TILE_SIZE);
    const ty = Math.floor(state.player.y / TILE_SIZE);
    if (tx === 6 && ty >= RUMAH_MAP.height - 1) {
      state.scene = "desa";
      state.player.x = 12.5 * TILE_SIZE;
      state.player.y = 7.6 * TILE_SIZE;
      state.player.dir = "down";
      state.moveTarget = null;
      events.push({ type: "sound", sound: "door" });
    }
  }

  // Update living entities in Desa
  if (state.scene === "desa") {
    updateAnimals(state, clampedDt);
    updatePests(state, clampedDt);
    updateNpcs(state, clampedDt);
  }
}

function updateFishing(state: GameState, dt: number, events: EngineEvent[]): void {
  const f = state.fishing;
  if (f.phase === "waiting") {
    f.timer -= dt;
    if (f.timer <= 0) {
      f.phase = "bite";
      f.timer = 1.6;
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

  // Reeling tension physics (inspired by classic cozy fishing mini-games)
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
    // Keep roaming cozy around central yard (x: 9..15.5, y: 11..17.5)
    if (nx > 9 * TILE_SIZE && nx < 15.5 * TILE_SIZE && ny > 11.2 * TILE_SIZE && ny < 17.4 * TILE_SIZE) {
      if (!isPointBlocked(state, nx, ny, 7)) {
        a.x = nx;
        a.y = ny;
        if (Math.hypot(a.vx, a.vy) > 1) a.animFrame += dt * 6;
      }
    }
  }
}

function updatePests(state: GameState, dt: number): void {
  for (const p of state.pests) {
    if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
    p.moveTimer -= dt;
    if (p.moveTimer <= 0) {
      p.moveTimer = 1.2 + Math.random() * 1.8;
      const angle = Math.random() * Math.PI * 2;
      p.vx = Math.cos(angle) * 18;
      p.vy = Math.sin(angle) * 18;
    }
    const nx = p.x + p.vx * dt;
    const ny = p.y + p.vy * dt;
    if (nx > 16.5 * TILE_SIZE && nx < 29.5 * TILE_SIZE && ny > 13.2 * TILE_SIZE && ny < 22.5 * TILE_SIZE) {
      if (!isPointBlocked(state, nx, ny, 7)) {
        p.x = nx;
        p.y = ny;
      }
    }
  }
}

function updateNpcs(state: GameState, dt: number): void {
  for (const npc of state.npcs) {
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
    if (Math.hypot(nx - npc.homeX, ny - npc.homeY) < 42 && !isPointBlocked(state, nx, ny, 9)) {
      npc.x = nx;
      npc.y = ny;
    }
  }
}
