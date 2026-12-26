export type SeasonId = "rendeng" | "gadu" | "pancaroba" | "labuh";

export type WeatherId = "cerah" | "berawan" | "gerimis" | "hujan";

export type SceneId = "desa" | "rumah";

export type Direction = "down" | "up" | "left" | "right";

export type GroundType =
  | "grass"
  | "grass_lush"
  | "terrace_soil"
  | "dirt_path"
  | "stone_path"
  | "water_pond"
  | "irrigation"
  | "bamboo_bridge"
  | "terrace_wall"
  | "wood_floor"
  | "woven_mat"
  | "house_wall";

export type CropId =
  | "padi"
  | "cabai"
  | "jagung"
  | "kangkung"
  | "singkong"
  | "bawang"
  | "terong";

export type ToolKind =
  | "cangkul"
  | "gembor"
  | "arit"
  | "golok"
  | "belencong"
  | "pancing";

export type ItemCategory =
  | "tool"
  | "seed"
  | "crop"
  | "fish"
  | "food"
  | "material"
  | "animal_product";

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  buyPrice?: number;
  sellPrice?: number;
  staminaRestore?: number;
  cropId?: CropId;
  toolKind?: ToolKind;
}

export interface InventorySlot {
  itemId: string;
  qty: number;
}

export interface CropPlot {
  tilled: boolean;
  watered: boolean;
  cropId?: CropId;
  stage: number; // 0..3 (3 = siap panen)
  daysGrown: number;
}

export type PropKind =
  | "house_door"
  | "house_exit"
  | "bed"
  | "tungku"
  | "storage_chest"
  | "tea_table"
  | "window"
  | "shipping_basket"
  | "well"
  | "warung"
  | "forge"
  | "notice_board"
  | "pos_ronda"
  | "saung"
  | "leuit"
  | "lantern"
  | "tree_kelapa"
  | "tree_pisang"
  | "tree_mangga"
  | "tree_bambu"
  | "tree_beringin"
  | "rock"
  | "weed"
  | "stump"
  | "wild_flower"
  | "egg_ayam"
  | "egg_bebek";

export interface WorldProp {
  id: string;
  scene: SceneId;
  kind: PropKind;
  tx: number;
  ty: number;
  w: number;
  h: number;
  solid: boolean;
  hp?: number;
  maxHp?: number;
  hasFruit?: boolean;
  lit?: boolean;
  label: string;
}

export interface AnimalEntity {
  id: string;
  kind: "ayam" | "bebek";
  name: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  dir: Direction;
  pettedToday: boolean;
  hearts: number;
  moveTimer: number;
  animFrame: number;
}

export interface PestEntity {
  id: string;
  kind: "keong_mas" | "wereng";
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  hitFlash: number;
  moveTimer: number;
  vx: number;
  vy: number;
}

export interface NpcEntity {
  id: string;
  name: string;
  role: string;
  x: number;
  y: number;
  homeX: number;
  homeY: number;
  dir: Direction;
  hearts: number;
  talkedToday: boolean;
  giftedToday: boolean;
  favoriteItem: string;
  shirtColor: string;
  accentColor: string;
  hatKind: "peci" | "kerudung" | "iket" | "caping";
  moveTimer: number;
  vx: number;
  vy: number;
}

export interface VillageQuest {
  id: string;
  npcId: string;
  npcName: string;
  title: string;
  itemId: string;
  requiredQty: number;
  rewardRupiah: number;
  completed: boolean;
}

export interface FloatingText {
  id: number;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  gravity?: number;
}

export interface FishingState {
  active: boolean;
  phase: "waiting" | "bite" | "reeling";
  timer: number;
  targetFishId: string;
  fishPos: number; // 0..1
  fishVel: number;
  barPos: number; // 0..1
  barVel: number;
  barHeight: number;
  progress: number; // 0..1
  waterTx: number;
  waterTy: number;
  holding: boolean;
}

export interface DaySummary {
  dayFinished: number;
  seasonFinished: SeasonId;
  soldItems: Array<{ itemId: string; name: string; qty: number; subtotal: number }>;
  totalEarned: number;
  exhausted: boolean;
  newSeason?: SeasonId;
}

export interface ToolLevels {
  cangkul: number;
  gembor: number;
  arit: number;
  golok: number;
  belencong: number;
  pancing: number;
}

export interface GameStats {
  totalEarned: number;
  cropsHarvested: number;
  fishCaught: number;
  pestsCleared: number;
  questsCompleted: number;
  dishesCooked: number;
}

export interface PlayerState {
  x: number;
  y: number;
  dir: Direction;
  moving: boolean;
  animTime: number;
  actionTimer: number;
  actionTool: ToolKind | null;
  stamina: number;
  maxStamina: number;
  waterCharge: number;
  maxWaterCharge: number;
  selectedSlot: number;
  restedSaungToday: boolean;
  sippedTeaToday: boolean;
  speedBuffTimer: number;
}

export interface GameState {
  version: number;
  farmerName: string;
  villageName: string;
  scene: SceneId;
  day: number;
  season: SeasonId;
  weather: WeatherId;
  timeMinutes: number; // 360 (06:00) to 1560 (02:00 next day)
  rupiah: number;
  player: PlayerState;
  toolLevels: ToolLevels;
  inventory: Array<InventorySlot | null>; // 18 slots (0..8 hotbar, 9..17 backpack)
  chest: Array<InventorySlot | null>; // 18 slots inside Rumah Limasan
  shippingBin: InventorySlot[];
  plots: Record<string, CropPlot>; // key: `${tx},${ty}` in scene "desa"
  props: WorldProp[];
  animals: AnimalEntity[];
  pests: PestEntity[];
  npcs: NpcEntity[];
  quests: VillageQuest[];
  stats: GameStats;
  fishing: FishingState;
  lastSummary: DaySummary | null;
  sleepTransition: { active: boolean; phase: "fadeout" | "saving" | "summary"; timer: number; exhausted: boolean };
  toast: { text: string; timer: number } | null;
  moveTarget: { x: number; y: number } | null;
}

export interface SerializedSave {
  version: number;
  farmerName: string;
  villageName: string;
  scene: SceneId;
  day: number;
  season: SeasonId;
  weather: WeatherId;
  timeMinutes: number;
  rupiah: number;
  player: PlayerState;
  toolLevels: ToolLevels;
  inventory: Array<InventorySlot | null>;
  chest: Array<InventorySlot | null>;
  shippingBin: InventorySlot[];
  plots: Record<string, CropPlot>;
  props: WorldProp[];
  animals: AnimalEntity[];
  npcs: NpcEntity[];
  quests: VillageQuest[];
  stats: GameStats;
}

export interface FarmerProfile {
  id: string;
  farmerName: string;
  villageName: string;
  isGuest: boolean;
}

export interface LeaderboardEntry {
  farmerName: string;
  villageName: string;
  dayNumber: number;
  season: SeasonId;
  rupiah: number;
  totalEarned: number;
  cropsHarvested: number;
  fishCaught: number;
  questsCompleted: number;
  updatedAt: string;
}
