export type SeasonId = "rendeng" | "gadu" | "pancaroba" | "labuh";

export type WeatherId = "cerah" | "berawan" | "gerimis" | "hujan";

export type SceneId =
  | "ladang"
  | "rumah"
  | "halte"
  | "kampung"
  | "hutan"
  | "gua"
  | "pesisir"
  | "lembah";

export type Direction = "down" | "up" | "left" | "right";

export type HatStyle = "caping" | "iket" | "peci" | "kerudung" | "none";

export type HairStyle = "pendek" | "belah" | "panjang" | "cepol" | "ikal";

export interface PlayerAppearance {
  skinColor: string;
  hairStyle: HairStyle;
  hairColor: string;
  hatStyle: HatStyle;
  shirtColor: string;
  pantsColor: string;
}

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
  | "house_wall"
  | "cave_floor"
  | "cave_wall"
  | "sand"
  | "ocean"
  | "wood_pier"
  | "hot_spring"
  | "tea_grass"
  | "bus_asphalt"
  | "bus_sidewalk";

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
  | "weapon"
  | "seed"
  | "crop"
  | "fish"
  | "food"
  | "material"
  | "animal_product"
  | "elixir";

export interface WeaponStats {
  attack: number;
  critChance: number; // 0..1
  range: number; // pixels
  material: string;
  bladeColor: string;
  glowColor: string;
}

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
  buyPrice?: number;
  sellPrice?: number;
  staminaRestore?: number;
  hpRestore?: number;
  maxStaminaBoost?: number;
  cropId?: CropId;
  toolKind?: ToolKind;
  weaponStats?: WeaponStats;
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
  | "shipping_box"
  | "shipping_basket"
  | "well"
  | "warung"
  | "forge"
  | "notice_board"
  | "pos_ronda"
  | "saung"
  | "leuit"
  | "stable"
  | "bus_stop"
  | "bus_vehicle"
  | "bus_ticket_machine"
  | "bus_sign"
  | "bus_bench"
  | "wood_fence"
  | "coastal_merchant"
  | "cave_entrance"
  | "cave_ladder_up"
  | "cave_ladder_down"
  | "cave_elevator"
  | "cave_chest"
  | "cave_torch"
  | "signpost"
  | "lantern"
  | "tree_kelapa"
  | "tree_pisang"
  | "tree_mangga"
  | "tree_bambu"
  | "tree_beringin"
  | "tree_cemara"
  | "tea_bush"
  | "rock"
  | "ore_coal"
  | "ore_copper"
  | "ore_iron"
  | "ore_gold"
  | "ore_pamor"
  | "ore_gem"
  | "weed"
  | "stump"
  | "wild_flower"
  | "seashell"
  | "mushroom"
  | "egg_ayam"
  | "egg_bebek"
  | "village_house";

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
  opened?: boolean;
  label: string;
  signText?: string;
}

export interface AnimalEntity {
  id: string;
  scene: SceneId;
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

export type MonsterKind =
  | "slime_hijau"
  | "slime_gua"
  | "kelelawar"
  | "laba_batu"
  | "golem_batu"
  | "roh_gua";

export interface MonsterEntity {
  id: string;
  scene: SceneId;
  kind: MonsterKind;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  attack: number;
  speed: number;
  hitFlash: number;
  knockVx: number;
  knockVy: number;
  attackCooldown: number;
  moveTimer: number;
  vx: number;
  vy: number;
}

export interface NpcEntity {
  id: string;
  scene: SceneId;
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
  eventBonusApplied?: string;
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
  monstersDefeated: number;
  oresMined: number;
  deepestCaveFloor: number;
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
  actionTool: ToolKind | "pedang" | null;
  activeWeaponId: string | null;
  stamina: number;
  maxStamina: number;
  hp: number;
  maxHp: number;
  invulnTimer: number;
  waterCharge: number;
  maxWaterCharge: number;
  selectedSlot: number;
  restedSaungToday: boolean;
  sippedTeaToday: boolean;
  speedBuffTimer: number;
  mountOwned: boolean;
  mounted: boolean;
  mountName: string;
  appearance: PlayerAppearance;
}

export interface CaveProgress {
  currentFloor: number;
  maxFloorReached: number;
  claimedChests: number[]; // floor numbers whose treasure chests were opened
  ladderRevealed: boolean;
}

export interface SceneTransitionState {
  active: boolean;
  phase: "fadeout" | "fadein";
  alpha: number; // 0..1
  targetScene: SceneId;
  targetX: number;
  targetY: number;
  targetDir: Direction;
  targetCaveFloor?: number;
  bannerText?: string;
  isBusRide?: boolean;
}

export interface GameState {
  version: number;
  saveId: string;
  farmerName: string;
  farmName: string;
  villageName: string;
  favoriteThing: string;
  scene: SceneId;
  day: number;
  season: SeasonId;
  weather: WeatherId;
  timeMinutes: number; // 360 (06:00) to 1560 (02:00 next day)
  rupiah: number;
  player: PlayerState;
  toolLevels: ToolLevels;
  cave: CaveProgress;
  inventory: Array<InventorySlot | null>; // 24 slots (0..8 hotbar, 9..23 backpack)
  chest: Array<InventorySlot | null>; // 24 slots inside Rumah Limasan
  shippingBin: InventorySlot[];
  plots: Record<string, CropPlot>; // key: `${tx},${ty}` in scene "ladang"
  props: WorldProp[];
  caveProps: WorldProp[]; // active props for current cave floor
  animals: AnimalEntity[];
  monsters: MonsterEntity[]; // active monsters across farm + current cave floor
  npcs: NpcEntity[];
  quests: VillageQuest[];
  stats: GameStats;
  fishing: FishingState;
  lastSummary: DaySummary | null;
  sleepTransition: { active: boolean; phase: "fadeout" | "saving" | "summary"; timer: number; exhausted: boolean };
  sceneTransition: SceneTransitionState | null;
  toast: { text: string; timer: number } | null;
  moveTarget: { x: number; y: number } | null;
  hotSpringTimer: number;
  stepAudioTimer: number;
}

export interface SerializedSave {
  version: number;
  saveId?: string;
  farmerName: string;
  farmName?: string;
  villageName: string;
  favoriteThing?: string;
  scene: SceneId | "desa";
  day: number;
  season: SeasonId;
  weather: WeatherId;
  timeMinutes: number;
  rupiah: number;
  player: PlayerState;
  toolLevels: ToolLevels;
  cave?: CaveProgress;
  inventory: Array<InventorySlot | null>;
  chest: Array<InventorySlot | null>;
  shippingBin: InventorySlot[];
  plots: Record<string, CropPlot>;
  props: WorldProp[];
  animals: AnimalEntity[];
  npcs: NpcEntity[];
  quests: VillageQuest[];
  stats: Partial<GameStats> & { pestsCleared?: number };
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
