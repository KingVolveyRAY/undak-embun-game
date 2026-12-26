import { CropId, ItemDef, SceneId, SeasonId, ToolKind } from "./types";

export const SEASON_ORDER: SeasonId[] = ["rendeng", "gadu", "pancaroba", "labuh"];
export const DAYS_PER_SEASON = 7;
export const MAX_TOOL_LEVEL = 5;
export const MAX_PLAYER_STAMINA_CAP = 260;
export const MOUNT_PRICE = 1500;
export const BUS_TICKET_PRICE = 50;

export interface SeasonMeta {
  id: SeasonId;
  name: string;
  subtitle: string;
  description: string;
  badgeColor: string;
  rainChance: number;
  groundTint: string;
  foliageShift: string;
}

export const SEASONS: Record<SeasonId, SeasonMeta> = {
  rendeng: {
    id: "rendeng",
    name: "Rendeng",
    subtitle: "Musim Tanam Sejuk",
    description: "Embun pagi tebal, air irigasi jernih, padi dan kangkung tumbuh subur.",
    badgeColor: "#2D6A4F",
    rainChance: 0.35,
    groundTint: "#68994B",
    foliageShift: "#3E7B3A",
  },
  gadu: {
    id: "gadu",
    name: "Gadu",
    subtitle: "Panen Raya Keemasan",
    description: "Mentari hangat menerangi terasering, hasil panen jagung dan cabai melimpah.",
    badgeColor: "#C98A1A",
    rainChance: 0.1,
    groundTint: "#889A46",
    foliageShift: "#5D8736",
  },
  pancaroba: {
    id: "pancaroba",
    name: "Pancaroba",
    subtitle: "Angin Gunung & Senja",
    description: "Langit jingga tembaga dan angin sepoi membawa daun bambu melayang.",
    badgeColor: "#B35C2E",
    rainChance: 0.25,
    groundTint: "#8A8247",
    foliageShift: "#787335",
  },
  labuh: {
    id: "labuh",
    name: "Labuh",
    subtitle: "Hujan Tropis Penyubur",
    description: "Hujan deras kerap turun menyiram seluruh petak sawah secara otomatis.",
    badgeColor: "#2F667C",
    rainChance: 0.72,
    groundTint: "#55874F",
    foliageShift: "#2F6E45",
  },
};

export interface SpecialEventDef {
  id: string;
  season: SeasonId;
  dayInSeason: number; // 1..7
  name: string;
  shortLabel: string;
  description: string;
  bonusText: string;
  accentColor: string;
  cropSellMultiplier?: number;
  fishSellMultiplier?: number;
  shopDiscount?: number; // 0.2 = 20% off
  forgeDiscount?: number;
}

export const SPECIAL_EVENTS: SpecialEventDef[] = [
  {
    id: "gotong_royong",
    season: "rendeng",
    dayInSeason: 1,
    name: "Hari Pembukaan & Gotong Royong",
    shortLabel: "Gotong Royong",
    description: "Warga Desa Embun merayakan musim tanam baru dengan penuh semangat.",
    bonusText: "Diskon benih 15% di Warung Bu Sari & suasana desa meriah.",
    accentColor: "#2D6A4F",
    shopDiscount: 0.15,
  },
  {
    id: "sedekah_bumi",
    season: "rendeng",
    dayInSeason: 4,
    name: "Festival Sedekah Bumi",
    shortLabel: "Sedekah Bumi",
    description: "Syukuran panen Nusantara! Lampion menyala dan hasil sawah dihargai lebih tinggi.",
    bonusText: "Hasil panen di Kotak Penjualan bernilai +25%!",
    accentColor: "#D97706",
    cropSellMultiplier: 1.25,
  },
  {
    id: "pasar_malam",
    season: "gadu",
    dayInSeason: 4,
    name: "Pasar Malam Panen Raya",
    shortLabel: "Pasar Malam",
    description: "Pesta dagang termeriah di Kampung Warga dan Pesisir Selatan.",
    bonusText: "Diskon 20% di Warung Bu Sari & Pedagang Pesisir!",
    accentColor: "#B45309",
    shopDiscount: 0.2,
  },
  {
    id: "lomba_mancing",
    season: "pancaroba",
    dayInSeason: 4,
    name: "Lomba Mancing Nusantara",
    shortLabel: "Lomba Mancing",
    description: "Para pemancing berkumpul di Empang dan Dermaga Pesisir Selatan.",
    bonusText: "Nilai jual seluruh ikan & tangkapan laut +35%!",
    accentColor: "#0E7490",
    fishSellMultiplier: 1.35,
  },
  {
    id: "malam_lentera",
    season: "labuh",
    dayInSeason: 4,
    name: "Malam Lentera Embun",
    shortLabel: "Malam Lentera",
    description: "Kunang-kunang emas menghiasi desa dan api tungku Kang Asep menyala terang.",
    bonusText: "Diskon 20% biaya Rupiah tempa alat & pedang di Bengkel Kang Asep!",
    accentColor: "#6D28D9",
    forgeDiscount: 0.2,
  },
];

export function getActiveEvent(day: number, season: SeasonId): SpecialEventDef | null {
  const dayInSeason = ((day - 1) % DAYS_PER_SEASON) + 1;
  return SPECIAL_EVENTS.find((e) => e.season === season && e.dayInSeason === dayInSeason) ?? null;
}

export interface RegionMeta {
  id: SceneId;
  name: string;
  shortName: string;
  description: string;
  viaBus?: boolean;
  indoor?: boolean;
  mapX: number; // % 0..100 on World Map
  mapY: number; // % 0..100 on World Map
  badgeColor: string;
}

export const REGIONS: Record<SceneId, RegionMeta> = {
  rumah: {
    id: "rumah",
    name: "Rumah Limasan",
    shortName: "Rumah",
    description: "Tempat istirahat di Dipan Kelambu, memasak di Tungku Pawon, dan Peti Kayu Jati.",
    indoor: true,
    mapX: 25,
    mapY: 50,
    badgeColor: "#8C5A32",
  },
  ladang: {
    id: "ladang",
    name: "Lahan & Sawah Pemain",
    shortName: "Sawahku",
    description: "Rumah Limasan, sawah berundak, irigasi Subak, empang, ternak, dan Kotak Penjualan.",
    mapX: 20,
    mapY: 60,
    badgeColor: "#2D6A4F",
  },
  halte: {
    id: "halte",
    name: "Halte Bus Nusantara",
    shortName: "Halte Bus",
    description: "Jalan raya aspal khusus, Bus Desa, Mesin Tiket, Plang Halte, dan jalur jalan kaki penghubung Sawahku ↔ Kampung.",
    mapX: 43,
    mapY: 58,
    badgeColor: "#1D63B8",
  },
  kampung: {
    id: "kampung",
    name: "Kampung Warga Embun",
    shortName: "Kampung",
    description: "Warung Bu Sari, Bengkel Kang Asep, Balai Desa, Pos Ronda, Kandang Kuda, dan rumah warga.",
    mapX: 65,
    mapY: 58,
    badgeColor: "#B45309",
  },
  hutan: {
    id: "hutan",
    name: "Hutan Bambu & Bukit Gua",
    shortName: "Hutan",
    description: "Rumpun bambu lebat, sumber kayu & batu, jalan menuju Mulut Gua Tambang.",
    mapX: 45,
    mapY: 30,
    badgeColor: "#1F6E43",
  },
  gua: {
    id: "gua",
    name: "Gua Tambang Nusantara",
    shortName: "Gua Tambang",
    description: "Gua bertingkat penuh batu mineral, bijih logam langka, dan monster penjaga gua.",
    indoor: true,
    mapX: 46,
    mapY: 14,
    badgeColor: "#475569",
  },
  pesisir: {
    id: "pesisir",
    name: "Pesisir Selatan (Bus)",
    shortName: "Pesisir",
    description: "Pantai tropis, dermaga nelayan untuk ikan laut langka, dan Pedagang Pesisir.",
    viaBus: true,
    mapX: 85,
    mapY: 74,
    badgeColor: "#0E7490",
  },
  lembah: {
    id: "lembah",
    name: "Lembah Kabut (Bus)",
    shortName: "Lembah Kabut",
    description: "Perkebunan teh dataran tinggi dan Pemandian Air Panas Alami pemulih tenaga penuh.",
    viaBus: true,
    mapX: 82,
    mapY: 26,
    badgeColor: "#4F46E5",
  },
};

export interface CropMeta {
  id: CropId;
  name: string;
  seedId: string;
  harvestItemId: string;
  daysToGrow: number;
  regrows: boolean;
  preferredSeasons: SeasonId[];
  colorPrimary: string;
  colorAccent: string;
}

export const CROPS: Record<CropId, CropMeta> = {
  padi: {
    id: "padi",
    name: "Padi Pandan Wangi",
    seedId: "benih_padi",
    harvestItemId: "gabah_padi",
    daysToGrow: 3,
    regrows: false,
    preferredSeasons: ["rendeng", "labuh", "gadu"],
    colorPrimary: "#E7B941",
    colorAccent: "#6E9E3C",
  },
  kangkung: {
    id: "kangkung",
    name: "Kangkung Air",
    seedId: "benih_kangkung",
    harvestItemId: "kangkung",
    daysToGrow: 2,
    regrows: true,
    preferredSeasons: ["rendeng", "labuh"],
    colorPrimary: "#3B9A54",
    colorAccent: "#77C97E",
  },
  cabai: {
    id: "cabai",
    name: "Cabai Rawit Merah",
    seedId: "benih_cabai",
    harvestItemId: "cabai_rawit",
    daysToGrow: 3,
    regrows: true,
    preferredSeasons: ["gadu", "pancaroba"],
    colorPrimary: "#D63A2B",
    colorAccent: "#3E8740",
  },
  jagung: {
    id: "jagung",
    name: "Jagung Manis Desa",
    seedId: "benih_jagung",
    harvestItemId: "jagung_manis",
    daysToGrow: 4,
    regrows: true,
    preferredSeasons: ["gadu", "pancaroba"],
    colorPrimary: "#F0C43B",
    colorAccent: "#56963E",
  },
  singkong: {
    id: "singkong",
    name: "Singkong Mentega",
    seedId: "benih_singkong",
    harvestItemId: "singkong",
    daysToGrow: 3,
    regrows: false,
    preferredSeasons: ["gadu", "pancaroba", "rendeng", "labuh"],
    colorPrimary: "#A9754F",
    colorAccent: "#4E8A44",
  },
  bawang: {
    id: "bawang",
    name: "Bawang Merah Brebes",
    seedId: "benih_bawang",
    harvestItemId: "bawang_merah",
    daysToGrow: 3,
    regrows: false,
    preferredSeasons: ["gadu", "pancaroba", "rendeng"],
    colorPrimary: "#B6496C",
    colorAccent: "#62A149",
  },
  terong: {
    id: "terong",
    name: "Terong Ungu Kampung",
    seedId: "benih_terong",
    harvestItemId: "terong_ungu",
    daysToGrow: 3,
    regrows: true,
    preferredSeasons: ["rendeng", "pancaroba", "labuh"],
    colorPrimary: "#744191",
    colorAccent: "#4E8D47",
  },
};

export const ITEMS: Record<string, ItemDef> = {
  // === PERALATAN TANI NUSANTARA ===
  cangkul: {
    id: "cangkul",
    name: "Cangkul",
    category: "tool",
    toolKind: "cangkul",
    description: "Menggemburkan tanah petak sawah dan ladang agar siap ditanami.",
  },
  gembor: {
    id: "gembor",
    name: "Gembor Siram",
    category: "tool",
    toolKind: "gembor",
    description: "Menyiram tanaman sawah. Isi ulang airnya di Sumur Timba atau saluran irigasi.",
  },
  arit: {
    id: "arit",
    name: "Arit Sabit",
    category: "tool",
    toolKind: "arit",
    description: "Membabat alang-alang dan rumput liar dengan cepat.",
  },
  golok: {
    id: "golok",
    name: "Golok Kayu",
    category: "tool",
    toolKind: "golok",
    description: "Menebang pohon, tunggul kayu jati, dan rumpun bambu.",
  },
  belencong: {
    id: "belencong",
    name: "Belencong",
    category: "tool",
    toolKind: "belencong",
    description: "Memecah batu kali dan menambang bijih logam di dalam Gua Tambang.",
  },
  pancing: {
    id: "pancing",
    name: "Pancing Bambu",
    category: "tool",
    toolKind: "pancing",
    description: "Memancing ikan di empang desa, sungai hutan, maupun dermaga Pesisir Selatan.",
  },

  // === PEDANG & SENJATA TEMPA (BERDASARKAN BAHAN) ===
  pedang_kayu: {
    id: "pedang_kayu",
    name: "Pedang Kayu Jati",
    category: "weapon",
    buyPrice: 180,
    sellPrice: 60,
    description: "Pedang latihan dari kayu jati keras. Cukup ampuh menghalau Slime sawah dan penghuni awal gua.",
    weaponStats: {
      attack: 7,
      critChance: 0.08,
      range: 42,
      material: "Kayu Jati",
      bladeColor: "#C8955A",
      glowColor: "#FDE68A",
    },
  },
  pedang_tembaga: {
    id: "pedang_tembaga",
    name: "Pedang Tembaga",
    category: "weapon",
    sellPrice: 280,
    description: "Bilah tembaga tempaan Kang Asep. Seimbang dan tajam untuk menjelajah Gua Tambang.",
    weaponStats: {
      attack: 14,
      critChance: 0.12,
      range: 45,
      material: "Bijih Tembaga",
      bladeColor: "#E07A3C",
      glowColor: "#FDBA74",
    },
  },
  pedang_besi: {
    id: "pedang_besi",
    name: "Pedang Besi Tempa",
    category: "weapon",
    sellPrice: 620,
    description: "Pedang baja besi padat dengan tebasan berat yang menembus kulit monster gua.",
    weaponStats: {
      attack: 23,
      critChance: 0.16,
      range: 48,
      material: "Bijih Besi",
      bladeColor: "#CBD5E1",
      glowColor: "#F1F5F9",
    },
  },
  pedang_emas: {
    id: "pedang_emas",
    name: "Pedang Emas Majapahit",
    category: "weapon",
    sellPrice: 1350,
    description: "Senjata bersepuh emas murni dengan daya serang tinggi dan peluang kritikal besar.",
    weaponStats: {
      attack: 36,
      critChance: 0.24,
      range: 52,
      material: "Bijih Emas",
      bladeColor: "#FACC15",
      glowColor: "#FEF08A",
    },
  },
  pedang_pamor: {
    id: "pedang_pamor",
    name: "Keris Pamor Meteor",
    category: "weapon",
    sellPrice: 2600,
    description: "Mahakarya empu Nusantara dari batu meteor pamor. Daya tebas dahsyat dan jangkauan luas.",
    weaponStats: {
      attack: 54,
      critChance: 0.34,
      range: 58,
      material: "Bijih Pamor Meteor",
      bladeColor: "#A855F7",
      glowColor: "#67E8F9",
    },
  },

  // === ITEM PENAMBAH KAPASITAS STAMINA MAKSIMAL ===
  jamu_sakti: {
    id: "jamu_sakti",
    name: "Jamu Keraton Kuno",
    category: "elixir",
    buyPrice: 1100,
    sellPrice: 450,
    staminaRestore: 150,
    hpRestore: 100,
    maxStaminaBoost: 15,
    description: "Ramuan herbal legendaris. Meningkatkan kapasitas Tenaga Maksimal secara permanen +15!",
  },
  buah_dewata: {
    id: "buah_dewata",
    name: "Buah Dewata Nusantara",
    category: "elixir",
    buyPrice: 2000,
    sellPrice: 800,
    staminaRestore: 250,
    hpRestore: 120,
    maxStaminaBoost: 25,
    description: "Buah mistis bercahaya emas. Meningkatkan kapasitas Tenaga Maksimal secara permanen +25 dan memulihkan tenaga penuh!",
  },

  // === BENIH NUSANTARA ===
  benih_padi: {
    id: "benih_padi",
    name: "Benih Padi",
    category: "seed",
    cropId: "padi",
    buyPrice: 40,
    sellPrice: 20,
    description: "Padi Pandan Wangi, panen 3 hari. Komoditas utama sawah berundak.",
  },
  benih_kangkung: {
    id: "benih_kangkung",
    name: "Benih Kangkung",
    category: "seed",
    cropId: "kangkung",
    buyPrice: 30,
    sellPrice: 15,
    description: "Tumbuh cepat 2 hari dan bisa dipanen berulang kali.",
  },
  benih_cabai: {
    id: "benih_cabai",
    name: "Benih Cabai Rawit",
    category: "seed",
    cropId: "cabai",
    buyPrice: 65,
    sellPrice: 30,
    description: "Pedas dicari warga desa, panen 3 hari dan berbuah berulang.",
  },
  benih_jagung: {
    id: "benih_jagung",
    name: "Benih Jagung",
    category: "seed",
    cropId: "jagung",
    buyPrice: 80,
    sellPrice: 40,
    description: "Jagung manis unggulan, panen 4 hari dan terus berbuah.",
  },
  benih_singkong: {
    id: "benih_singkong",
    name: "Bibit Singkong",
    category: "seed",
    cropId: "singkong",
    buyPrice: 50,
    sellPrice: 25,
    description: "Tahan segala musim Nusantara, panen 3 hari.",
  },
  benih_bawang: {
    id: "benih_bawang",
    name: "Bibit Bawang Merah",
    category: "seed",
    cropId: "bawang",
    buyPrice: 70,
    sellPrice: 35,
    description: "Bumbu wajib dapur Nusantara, bernilai jual tinggi.",
  },
  benih_terong: {
    id: "benih_terong",
    name: "Benih Terong Ungu",
    category: "seed",
    cropId: "terong",
    buyPrice: 55,
    sellPrice: 25,
    description: "Panen 3 hari dan bisa dipetik berulang di musim hujan.",
  },

  // === HASIL PANEN, BUAH & FORAGING ===
  gabah_padi: {
    id: "gabah_padi",
    name: "Gabah Padi",
    category: "crop",
    sellPrice: 115,
    staminaRestore: 10,
    hpRestore: 8,
    description: "Bulir padi Pandan Wangi yang harum dan bernas.",
  },
  kangkung: {
    id: "kangkung",
    name: "Kangkung Segar",
    category: "crop",
    sellPrice: 65,
    staminaRestore: 12,
    hpRestore: 8,
    description: "Sayuran hijau segar petikan sawah berair.",
  },
  cabai_rawit: {
    id: "cabai_rawit",
    name: "Cabai Rawit",
    category: "crop",
    sellPrice: 120,
    staminaRestore: 8,
    hpRestore: 6,
    description: "Cabai merah menyala khas sambal pedesaan.",
  },
  jagung_manis: {
    id: "jagung_manis",
    name: "Jagung Manis",
    category: "crop",
    sellPrice: 145,
    staminaRestore: 16,
    hpRestore: 12,
    description: "Tongkol jagung kuning padat dan manis.",
  },
  singkong: {
    id: "singkong",
    name: "Singkong Mentega",
    category: "crop",
    sellPrice: 125,
    staminaRestore: 18,
    hpRestore: 14,
    description: "Umbi singkong empuk, cocok direbus atau digoreng.",
  },
  bawang_merah: {
    id: "bawang_merah",
    name: "Bawang Merah",
    category: "crop",
    sellPrice: 175,
    staminaRestore: 6,
    hpRestore: 6,
    description: "Bawang merah segar beraroma kuat.",
  },
  terong_ungu: {
    id: "terong_ungu",
    name: "Terong Ungu",
    category: "crop",
    sellPrice: 110,
    staminaRestore: 14,
    hpRestore: 10,
    description: "Terong mengilap, nikmat dibakar dengan sambal terasi.",
  },
  kelapa_muda: {
    id: "kelapa_muda",
    name: "Kelapa Muda",
    category: "crop",
    sellPrice: 85,
    staminaRestore: 22,
    hpRestore: 18,
    description: "Air kelapa segar langsung jatuh dari pohon desa.",
  },
  pisang_raja: {
    id: "pisang_raja",
    name: "Pisang Raja",
    category: "crop",
    sellPrice: 75,
    staminaRestore: 20,
    hpRestore: 15,
    description: "Pisang matang manis, bahan utama pisang goreng madu.",
  },
  mangga_harum: {
    id: "mangga_harum",
    name: "Mangga Harum Manis",
    category: "crop",
    sellPrice: 95,
    staminaRestore: 24,
    hpRestore: 20,
    description: "Mangga ranum harum dari kebun samping rumah.",
  },
  bunga_melati: {
    id: "bunga_melati",
    name: "Bunga Melati",
    category: "crop",
    sellPrice: 55,
    description: "Melati putih wangi untuk seduhan teh dan hadiah warga.",
  },
  jamur_hutan: {
    id: "jamur_hutan",
    name: "Jamur Kayu Hutan",
    category: "crop",
    sellPrice: 95,
    staminaRestore: 22,
    hpRestore: 18,
    description: "Jamur liar segar dari lembapnya Hutan Bambu dan Lembah Kabut.",
  },
  daun_teh: {
    id: "daun_teh",
    name: "Pucuk Teh Kabut",
    category: "crop",
    sellPrice: 110,
    staminaRestore: 15,
    hpRestore: 12,
    description: "Daun teh pilihan petikan perkebunan Lembah Kabut.",
  },
  kerang_mutiara: {
    id: "kerang_mutiara",
    name: "Kerang Mutiara",
    category: "crop",
    sellPrice: 160,
    description: "Kerang berkilau yang terdampar di pasir Pesisir Selatan.",
  },

  // === IKAN AIR TAWAR & IKAN LAUT PESISIR ===
  ikan_lele: {
    id: "ikan_lele",
    name: "Ikan Lele",
    category: "fish",
    sellPrice: 110,
    staminaRestore: 15,
    hpRestore: 12,
    description: "Ikan lele empang yang lincah, cocok untuk pecel lele.",
  },
  ikan_nila: {
    id: "ikan_nila",
    name: "Ikan Nila Merah",
    category: "fish",
    sellPrice: 135,
    staminaRestore: 18,
    hpRestore: 15,
    description: "Nila berdaging tebal dari perairan desa yang bersih.",
  },
  ikan_gurame: {
    id: "ikan_gurame",
    name: "Ikan Gurame",
    category: "fish",
    sellPrice: 240,
    staminaRestore: 22,
    hpRestore: 18,
    description: "Ikan primadona empang Nusantara, harganya sangat tinggi.",
  },
  belut_sawah: {
    id: "belut_sawah",
    name: "Belut Sawah",
    category: "fish",
    sellPrice: 165,
    staminaRestore: 18,
    hpRestore: 14,
    description: "Belut licin penghuni saluran irigasi sawah.",
  },
  udang_kali: {
    id: "udang_kali",
    name: "Udang Kali",
    category: "fish",
    sellPrice: 125,
    staminaRestore: 14,
    hpRestore: 12,
    description: "Udang air tawar manis yang biasa muncul di pagi hari.",
  },
  ikan_kakap: {
    id: "ikan_kakap",
    name: "Kakap Merah Pesisir",
    category: "fish",
    sellPrice: 260,
    staminaRestore: 26,
    hpRestore: 22,
    description: "Ikan laut merah segar hasil pancingan dermaga Pesisir Selatan.",
  },
  cumi_cumi: {
    id: "cumi_cumi",
    name: "Cumi-Cumi Laut",
    category: "fish",
    sellPrice: 210,
    staminaRestore: 20,
    hpRestore: 16,
    description: "Cumi segar berharga mahal di pasar pesisir.",
  },
  kepiting_bakau: {
    id: "kepiting_bakau",
    name: "Kepiting Bakau",
    category: "fish",
    sellPrice: 295,
    staminaRestore: 24,
    hpRestore: 20,
    description: "Kepiting besar incaran kolektor dan warung Nusantara.",
  },
  ikan_tuna: {
    id: "ikan_tuna",
    name: "Tuna Samudra",
    category: "fish",
    sellPrice: 420,
    staminaRestore: 35,
    hpRestore: 30,
    description: "Tangkapan langka penuh tenaga dari lautan dalam Pesisir Selatan.",
  },

  // === PRODUK TERNAK ===
  telur_ayam: {
    id: "telur_ayam",
    name: "Telur Ayam Kampung",
    category: "animal_product",
    sellPrice: 90,
    staminaRestore: 16,
    hpRestore: 14,
    description: "Telur segar ayam kampung kuning pekat.",
  },
  telur_bebek: {
    id: "telur_bebek",
    name: "Telur Bebek Sawah",
    category: "animal_product",
    sellPrice: 115,
    staminaRestore: 18,
    hpRestore: 16,
    description: "Telur bebek bercangkang biru muda, gurih dan bergizi.",
  },

  // === BAHAN ALAM, BIJIH ORE & MINERAL GUA ===
  kayu_jati: {
    id: "kayu_jati",
    name: "Kayu Jati",
    category: "material",
    sellPrice: 25,
    description: "Potongan kayu kokoh untuk bahan kerajinan dan gagang senjata.",
  },
  bambu: {
    id: "bambu",
    name: "Bambu Petung",
    category: "material",
    sellPrice: 20,
    description: "Batang bambu lentur untuk pagar, saung, dan joran.",
  },
  batu_kali: {
    id: "batu_kali",
    name: "Batu Kali",
    category: "material",
    sellPrice: 25,
    description: "Batu sungai keras dari ladang dan gua.",
  },
  batu_bara: {
    id: "batu_bara",
    name: "Batu Bara",
    category: "material",
    sellPrice: 45,
    description: "Bahan bakar tungku pandai besi untuk melebur bijih logam di Bengkel Kang Asep.",
  },
  bijih_tembaga: {
    id: "bijih_tembaga",
    name: "Bijih Tembaga",
    category: "material",
    sellPrice: 65,
    description: "Bijih logam kemerahan hasil menambang di Gua Tambang. Bahan tempa alat dan pedang.",
  },
  bijih_besi: {
    id: "bijih_besi",
    name: "Bijih Besi",
    category: "material",
    sellPrice: 120,
    description: "Bijih besi kelabu yang kuat dari kedalaman Gua Tambang. Bahan tempa pandai besi.",
  },
  bijih_emas: {
    id: "bijih_emas",
    name: "Bijih Emas",
    category: "material",
    sellPrice: 220,
    description: "Bongkahan emas berkilau dari lorong dalam Gua Tambang. Sangat berharga untuk tempaan unggul.",
  },
  bijih_pamor: {
    id: "bijih_pamor",
    name: "Bijih Pamor Meteor",
    category: "material",
    sellPrice: 420,
    description: "Logam mistis bercahaya ungu kebiruan dari dasar terdalam Gua Tambang.",
  },
  kristal_kuarsa: {
    id: "kristal_kuarsa",
    name: "Kristal Kuarsa",
    category: "material",
    sellPrice: 185,
    description: "Kristal bening berkilau dari rongga Gua Tambang.",
  },
  permata_zamrud: {
    id: "permata_zamrud",
    name: "Permata Zamrud",
    category: "material",
    sellPrice: 480,
    description: "Batu permata hijau zamrud langka yang bernilai jual luar biasa.",
  },
  lendir_slime: {
    id: "lendir_slime",
    name: "Lendir Slime",
    category: "material",
    sellPrice: 40,
    description: "Gel kenyal sisa Slime sawah atau gua, berguna sebagai bahan kompos dan dagangan.",
  },
  sayap_kelelawar: {
    id: "sayap_kelelawar",
    name: "Sayap Kelelawar",
    category: "material",
    sellPrice: 65,
    description: "Didapat dari kelelawar di dalam Gua Tambang.",
  },
  serat_rumput: {
    id: "serat_rumput",
    name: "Rumput Hijauan",
    category: "material",
    sellPrice: 12,
    description: "Pakan alami ternak dan bahan kompos sawah.",
  },
  pupuk_alami: {
    id: "pupuk_alami",
    name: "Kompos Alami",
    category: "material",
    sellPrice: 45,
    description: "Pupuk organik bernilai jual.",
  },

  // === MASAKAN & JAJANAN NUSANTARA ===
  kopi_tubruk: {
    id: "kopi_tubruk",
    name: "Kopi Tubruk Desa",
    category: "food",
    buyPrice: 90,
    sellPrice: 45,
    staminaRestore: 42,
    hpRestore: 25,
    description: "Kopi hitam harum seduhan warung, pulihkan tenaga dan tambah gesit.",
  },
  nasi_uduk: {
    id: "nasi_uduk",
    name: "Nasi Uduk Hangat",
    category: "food",
    buyPrice: 150,
    sellPrice: 195,
    staminaRestore: 65,
    hpRestore: 55,
    description: "Nasi gurih santan dengan telur dan bawang goreng renyah.",
  },
  pecel_lele: {
    id: "pecel_lele",
    name: "Pecel Lele Sambal",
    category: "food",
    sellPrice: 290,
    staminaRestore: 80,
    hpRestore: 75,
    description: "Lele goreng garing berpadu sambal cabai rawit ulek.",
  },
  pisang_goreng: {
    id: "pisang_goreng",
    name: "Pisang Goreng Madu",
    category: "food",
    buyPrice: 110,
    sellPrice: 165,
    staminaRestore: 50,
    hpRestore: 40,
    description: "Pisang raja hangat renyah teman bersantai di saung.",
  },
  tumis_kangkung: {
    id: "tumis_kangkung",
    name: "Tumis Kangkung Bawang",
    category: "food",
    sellPrice: 230,
    staminaRestore: 60,
    hpRestore: 50,
    description: "Kangkung sawah tumis bawang merah dan cabai rawit.",
  },
  es_kelapa: {
    id: "es_kelapa",
    name: "Es Kelapa Muda",
    category: "food",
    sellPrice: 140,
    staminaRestore: 48,
    hpRestore: 40,
    description: "Minuman segar pelepas dahaga di tengah terik sawah.",
  },
  teh_kabut: {
    id: "teh_kabut",
    name: "Teh Hangat Lembah",
    category: "food",
    sellPrice: 240,
    staminaRestore: 75,
    hpRestore: 65,
    description: "Seduhan pucuk teh Lembah Kabut yang menenangkan jiwa dan raga.",
  },
};

export interface CookingRecipe {
  id: string;
  outputItemId: string;
  ingredients: Array<{ itemId: string; qty: number }>;
  description: string;
}

export const COOKING_RECIPES: CookingRecipe[] = [
  {
    id: "resep_nasi_uduk",
    outputItemId: "nasi_uduk",
    ingredients: [
      { itemId: "gabah_padi", qty: 1 },
      { itemId: "telur_ayam", qty: 1 },
    ],
    description: "Pulihkan 65 Tenaga & 55 Darah. Nilai jual Rp195.",
  },
  {
    id: "resep_pecel_lele",
    outputItemId: "pecel_lele",
    ingredients: [
      { itemId: "ikan_lele", qty: 1 },
      { itemId: "cabai_rawit", qty: 1 },
    ],
    description: "Pulihkan 80 Tenaga & 75 Darah. Nilai jual Rp290.",
  },
  {
    id: "resep_pisang_goreng",
    outputItemId: "pisang_goreng",
    ingredients: [{ itemId: "pisang_raja", qty: 2 }],
    description: "Pulihkan 50 Tenaga & 40 Darah, jajanan favorit warga desa.",
  },
  {
    id: "resep_tumis_kangkung",
    outputItemId: "tumis_kangkung",
    ingredients: [
      { itemId: "kangkung", qty: 1 },
      { itemId: "bawang_merah", qty: 1 },
    ],
    description: "Pulihkan 60 Tenaga & 50 Darah. Nilai jual Rp230.",
  },
  {
    id: "resep_es_kelapa",
    outputItemId: "es_kelapa",
    ingredients: [{ itemId: "kelapa_muda", qty: 1 }],
    description: "Pulihkan 48 Tenaga & berikan bonus langkah cepat.",
  },
  {
    id: "resep_teh_kabut",
    outputItemId: "teh_kabut",
    ingredients: [
      { itemId: "daun_teh", qty: 2 },
      { itemId: "bunga_melati", qty: 1 },
    ],
    description: "Pulihkan 75 Tenaga & 65 Darah, harum menenangkan.",
  },
];

export interface FishDef {
  id: string;
  difficulty: number; // 0.25..0.85
  weight: number;
  seasons: SeasonId[];
  coastal?: boolean;
}

export const FISH_TABLE: FishDef[] = [
  { id: "ikan_lele", difficulty: 0.3, weight: 34, seasons: ["rendeng", "gadu", "pancaroba", "labuh"] },
  { id: "udang_kali", difficulty: 0.35, weight: 22, seasons: ["rendeng", "gadu", "pancaroba"] },
  { id: "ikan_nila", difficulty: 0.45, weight: 24, seasons: ["rendeng", "gadu", "pancaroba", "labuh"] },
  { id: "belut_sawah", difficulty: 0.58, weight: 15, seasons: ["rendeng", "labuh", "pancaroba"] },
  { id: "ikan_gurame", difficulty: 0.72, weight: 10, seasons: ["gadu", "pancaroba", "labuh"] },
  // Coastal Pesisir Selatan exclusive catch!
  { id: "cumi_cumi", difficulty: 0.48, weight: 30, seasons: ["rendeng", "gadu", "pancaroba", "labuh"], coastal: true },
  { id: "ikan_kakap", difficulty: 0.56, weight: 28, seasons: ["rendeng", "gadu", "pancaroba", "labuh"], coastal: true },
  { id: "kepiting_bakau", difficulty: 0.64, weight: 22, seasons: ["rendeng", "gadu", "pancaroba", "labuh"], coastal: true },
  { id: "ikan_tuna", difficulty: 0.78, weight: 12, seasons: ["rendeng", "gadu", "pancaroba", "labuh"], coastal: true },
];

export const WARUNG_STOCK_IDS = [
  "benih_padi",
  "benih_kangkung",
  "benih_cabai",
  "benih_jagung",
  "benih_singkong",
  "benih_bawang",
  "benih_terong",
  "kopi_tubruk",
  "pisang_goreng",
  "nasi_uduk",
  "jamu_sakti",
  "buah_dewata",
];

export const COASTAL_MERCHANT_STOCK_IDS = [
  "buah_dewata",
  "jamu_sakti",
  "benih_cabai",
  "benih_jagung",
  "benih_bawang",
  "kopi_tubruk",
  "nasi_uduk",
];

export interface OreRequirement {
  itemId: string;
  qty: number;
}

export interface ToolTierSpec {
  level: number; // target level 2..5
  tierName: string;
  rupiahCost: number;
  ore: OreRequirement;
  coalQty: number;
}

export const TOOL_TIERS: ToolTierSpec[] = [
  {
    level: 2,
    tierName: "Tembaga",
    rupiahCost: 450,
    ore: { itemId: "bijih_tembaga", qty: 5 },
    coalQty: 2,
  },
  {
    level: 3,
    tierName: "Besi",
    rupiahCost: 950,
    ore: { itemId: "bijih_besi", qty: 6 },
    coalQty: 3,
  },
  {
    level: 4,
    tierName: "Emas",
    rupiahCost: 1900,
    ore: { itemId: "bijih_emas", qty: 6 },
    coalQty: 4,
  },
  {
    level: 5,
    tierName: "Pamor Meteor",
    rupiahCost: 3600,
    ore: { itemId: "bijih_pamor", qty: 5 },
    coalQty: 5,
  },
];

export interface ToolUpgradeDef {
  tool: ToolKind;
  name: string;
  benefit: string;
}

export const TOOL_UPGRADES: ToolUpgradeDef[] = [
  {
    tool: "cangkul",
    name: "Cangkul",
    benefit: "Lebih hemat tenaga; Lv.3+ mencangkul 2 petak sekaligus, Lv.5 mencangkul 3 petak!",
  },
  {
    tool: "gembor",
    name: "Gembor Siram",
    benefit: "Kapasitas air lebih besar dan menyiram beberapa petak sawah sekaligus.",
  },
  {
    tool: "arit",
    name: "Arit Sabit",
    benefit: "Babat alang-alang lebih rapi dengan peluang benih liar lebih besar.",
  },
  {
    tool: "golok",
    name: "Golok Kayu",
    benefit: "Menebang pohon dan rumpun bambu jauh lebih cepat dan hemat tenaga.",
  },
  {
    tool: "belencong",
    name: "Belencong",
    benefit: "Daya pecah batu dan bijih logam di Gua Tambang meningkat drastis!",
  },
  {
    tool: "pancing",
    name: "Pancing Bambu",
    benefit: "Area tangkap mini-game memancing lebih lebar dan stabil untuk ikan langka.",
  },
];

export interface SwordCraftRecipe {
  itemId: string;
  rupiahCost: number;
  materials: Array<{ itemId: string; qty: number }>;
}

export const SWORD_RECIPES: SwordCraftRecipe[] = [
  {
    itemId: "pedang_kayu",
    rupiahCost: 180,
    materials: [{ itemId: "kayu_jati", qty: 4 }],
  },
  {
    itemId: "pedang_tembaga",
    rupiahCost: 420,
    materials: [
      { itemId: "bijih_tembaga", qty: 5 },
      { itemId: "kayu_jati", qty: 2 },
    ],
  },
  {
    itemId: "pedang_besi",
    rupiahCost: 980,
    materials: [
      { itemId: "bijih_besi", qty: 6 },
      { itemId: "batu_bara", qty: 3 },
    ],
  },
  {
    itemId: "pedang_emas",
    rupiahCost: 2100,
    materials: [
      { itemId: "bijih_emas", qty: 6 },
      { itemId: "bijih_besi", qty: 3 },
    ],
  },
  {
    itemId: "pedang_pamor",
    rupiahCost: 4000,
    materials: [
      { itemId: "bijih_pamor", qty: 5 },
      { itemId: "bijih_emas", qty: 4 },
    ],
  },
];

export const NPC_DIALOGUES: Record<string, Record<SeasonId, string[]>> = {
  pak_lurah: {
    rendeng: [
      "Selamat datang di Kampung Warga! Jalan ke barat kembali ke sawahmu, ke utara menuju Hutan dan Gua Tambang.",
      "Jangan lupa cek Papan Balai Desa dan coba naik Bus Desa di selatan kampung untuk jalan-jalan ke Pesisir atau Lembah Kabut!",
    ],
    gadu: [
      "Terik Gadu bikin jagung dan cabai cepat matang. Jangan lupa isi Kotak Penjualan dekat rumahmu tiap sore!",
      "Kalau mau bandingkan hasil panen dengan petani lain, bunyikan kentongan di Pos Ronda.",
    ],
    pancaroba: [
      "Angin gunung mulai kencang di Pancaroba. Naiklah Bus ke Pemandian Air Panas di Lembah Kabut jika badan pegal.",
      "Rumah Limasan kamu makin terawat, Nak. Teruskan merawat tanah leluhur ini.",
    ],
    labuh: [
      "Hujan Labuh berkah bagi desa! Sawah tidak perlu sering disiram, manfaatkan waktu untuk menambang di Gua atau memancing.",
      "Hati-hati jika ada Slime sawah di pematang, bawa Pedangmu agar selalu siap.",
    ],
  },
  bu_sari: {
    rendeng: [
      "Mampir ke Warung di Kampung sini, Nak! Benih padi, kopi tubruk, sampai Buah Dewata penambah tenaga maksimal tersedia.",
      "Punya hasil panen? Bisa dijual langsung ke Warung atau taruh di Kotak Penjualan depan rumahmu biar terjual otomatis tiap pagi!",
    ],
    gadu: [
      "Cabai rawit sedang mahal-mahalnya! Tanam yang banyak di undak sawahmu, ya.",
      "Kalau sering bolak-balik antara sawah dan kampung, coba adopsi Kuda Desa di Kandang sebelah selatan!",
    ],
    pancaroba: [
      "Teh melati sore ini wangi sekali. Kalau dapat bunga melati atau pucuk teh Lembah Kabut, aku suka sekali!",
      "Jangan lupa simpan persediaan bijih logam di Peti Kayu Jati dalam rumah.",
    ],
    labuh: [
      "Hujan begini paling nikmat makan Nasi Uduk Hangat atau Pecel Lele buatan Tungku Pawon.",
      "Ayam dan bebek tetap bertelur kalau rajin dielus tiap pagi di halaman sawah.",
    ],
  },
  kang_asep: {
    rendeng: [
      "Mau tingkatkan alat tani atau menempa pedang baru? Kumpulkan berbagai bijih logam dari Gua Tambang di utara, lalu bawa ke Bengkel sini!",
      "Semakin kuat bahannya, semakin tajam pedang dan semakin tangguh belencongmu!",
    ],
    gadu: [
      "Kabarnya di kedalaman Gua Tambang ada logam-logam langka yang tak pernah terlihat di permukaan. Berani menelusurinya?",
      "Kalau pancingan ditempa dengan bijih logam yang lebih baik, ikan tuna di Pesisir Selatan pun mudah ditarik.",
    ],
    pancaroba: [
      "Pedang Kayu cocok buat Slime di ladang, tapi di dalam gua sebaiknya bawa pedang hasil tempaan bijih logam.",
      "Bawa Batu Bara dan bijih logam yang pas, biar kutempa jadi alat Tembaga, Besi, Emas, hingga Pamor Meteor!",
    ],
    labuh: [
      "Musim hujan begini enak menempa besi, udara sejuk! Mampir ke Bengkel kapan pun mau tempa pedang atau alat tani.",
      "Jangan lupa bawa makanan kalau turun jauh ke lorong gua, monster di sana lebih ganas.",
    ],
  },
  mbah_karso: {
    rendeng: [
      "Petak sawah yang menempel saluran irigasi otomatis basah tiap pagi. Itu kearifan Subak leluhur kita.",
      "Kalau tenaga sering habis di gua, cari Buah Dewata atau Jamu Keraton agar kapasitas tenagamu meningkat selamanya.",
    ],
    gadu: [
      "Di Pesisir Selatan ombaknya tenang untuk memancing ikan laut, naik saja Bus Desa dari halte kampung.",
      "Bila sudah lewat tengah malam, segera pulang ke dipan agar tidak jatuh pingsan di jalan.",
    ],
    pancaroba: [
      "Kunang-kunang keluar saat malam tiba. Indah sekali desa dan sawah kita ini.",
      "Pemandian Air Panas di Lembah Kabut bisa memulihkan seluruh lelahmu secara alami.",
    ],
    labuh: [
      "Belut sawah dan ikan gurame sering menyambar kail waktu hujan Labuh turun.",
      "Selamat bertani dan berpetualang, cucuku. Semoga lumbung leuit selalu penuh gabah.",
    ],
  },
};

export function formatRupiah(amount: number): string {
  return `Rp${Math.max(0, Math.floor(amount)).toLocaleString("id-ID")}`;
}

export function formatGameTime(minutes: number): string {
  const normalized = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = Math.floor((normalized % 60) / 5) * 5;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function getTimeOfDayLabel(minutes: number): "Pagi" | "Siang" | "Sore" | "Malam" | "Larut" {
  const m = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  if (m >= 300 && m < 660) return "Pagi";
  if (m >= 660 && m < 930) return "Siang";
  if (m >= 930 && m < 1110) return "Sore";
  if (m >= 1110 && m < 1380) return "Malam";
  return "Larut";
}
