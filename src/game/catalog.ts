import { CropId, ItemDef, SeasonId, ToolKind } from "./types";

export const SEASON_ORDER: SeasonId[] = ["rendeng", "gadu", "pancaroba", "labuh"];
export const DAYS_PER_SEASON = 7;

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
  // Peralatan Tani Nusantara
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
    description: "Membabat alang-alang, memanen cepat, dan mengusir hama sawah.",
  },
  golok: {
    id: "golok",
    name: "Golok Kayu",
    category: "tool",
    toolKind: "golok",
    description: "Menebang tunggul, rumpun kayu, dan mengusir keong mas atau wereng.",
  },
  belencong: {
    id: "belencong",
    name: "Belencong",
    category: "tool",
    toolKind: "belencong",
    description: "Memecah batu kali di lahan sawah menjadi bahan bangunan.",
  },
  pancing: {
    id: "pancing",
    name: "Pancing Bambu",
    category: "tool",
    toolKind: "pancing",
    description: "Memancing ikan air tawar di empang desa dan aliran sungai.",
  },

  // Benih Nusantara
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

  // Hasil Panen & Buah Desa
  gabah_padi: {
    id: "gabah_padi",
    name: "Gabah Padi",
    category: "crop",
    sellPrice: 115,
    staminaRestore: 10,
    description: "Bulir padi Pandan Wangi yang harum dan bernas.",
  },
  kangkung: {
    id: "kangkung",
    name: "Kangkung Segar",
    category: "crop",
    sellPrice: 65,
    staminaRestore: 12,
    description: "Sayuran hijau segar petikan sawah berair.",
  },
  cabai_rawit: {
    id: "cabai_rawit",
    name: "Cabai Rawit",
    category: "crop",
    sellPrice: 120,
    staminaRestore: 8,
    description: "Cabai merah menyala khas sambal pedesaan.",
  },
  jagung_manis: {
    id: "jagung_manis",
    name: "Jagung Manis",
    category: "crop",
    sellPrice: 145,
    staminaRestore: 16,
    description: "Tongkol jagung kuning padat dan manis.",
  },
  singkong: {
    id: "singkong",
    name: "Singkong Mentega",
    category: "crop",
    sellPrice: 125,
    staminaRestore: 18,
    description: "Umbi singkong empuk, cocok direbus atau digoreng.",
  },
  bawang_merah: {
    id: "bawang_merah",
    name: "Bawang Merah",
    category: "crop",
    sellPrice: 175,
    staminaRestore: 6,
    description: "Bawang merah segar beraroma kuat.",
  },
  terong_ungu: {
    id: "terong_ungu",
    name: "Terong Ungu",
    category: "crop",
    sellPrice: 110,
    staminaRestore: 14,
    description: "Terong mengilap, nikmat dibakar dengan sambal terasi.",
  },
  kelapa_muda: {
    id: "kelapa_muda",
    name: "Kelapa Muda",
    category: "crop",
    sellPrice: 85,
    staminaRestore: 22,
    description: "Air kelapa segar langsung jatuh dari pohon desa.",
  },
  pisang_raja: {
    id: "pisang_raja",
    name: "Pisang Raja",
    category: "crop",
    sellPrice: 75,
    staminaRestore: 20,
    description: "Pisang matang manis, bahan utama pisang goreng madu.",
  },
  mangga_harum: {
    id: "mangga_harum",
    name: "Mangga Harum Manis",
    category: "crop",
    sellPrice: 95,
    staminaRestore: 24,
    description: "Mangga ranum harum dari kebun samping rumah.",
  },
  bunga_melati: {
    id: "bunga_melati",
    name: "Bunga Melati",
    category: "crop",
    sellPrice: 55,
    description: "Melati putih wangi untuk seduhan teh dan hadiah warga.",
  },

  // Ikan Air Tawar Nusantara
  ikan_lele: {
    id: "ikan_lele",
    name: "Ikan Lele",
    category: "fish",
    sellPrice: 110,
    staminaRestore: 15,
    description: "Ikan lele empang yang lincah, cocok untuk pecel lele.",
  },
  ikan_nila: {
    id: "ikan_nila",
    name: "Ikan Nila Merah",
    category: "fish",
    sellPrice: 135,
    staminaRestore: 18,
    description: "Nila berdaging tebal dari perairan desa yang bersih.",
  },
  ikan_gurame: {
    id: "ikan_gurame",
    name: "Ikan Gurame",
    category: "fish",
    sellPrice: 240,
    staminaRestore: 22,
    description: "Ikan primadona empang Nusantara, harganya sangat tinggi.",
  },
  belut_sawah: {
    id: "belut_sawah",
    name: "Belut Sawah",
    category: "fish",
    sellPrice: 165,
    staminaRestore: 18,
    description: "Belut licin penghuni saluran irigasi sawah.",
  },
  udang_kali: {
    id: "udang_kali",
    name: "Udang Kali",
    category: "fish",
    sellPrice: 125,
    staminaRestore: 14,
    description: "Udang air tawar manis yang biasa muncul di pagi hari.",
  },

  // Produk Ternak
  telur_ayam: {
    id: "telur_ayam",
    name: "Telur Ayam Kampung",
    category: "animal_product",
    sellPrice: 90,
    staminaRestore: 16,
    description: "Telur segar ayam kampung kuning pekat.",
  },
  telur_bebek: {
    id: "telur_bebek",
    name: "Telur Bebek Sawah",
    category: "animal_product",
    sellPrice: 115,
    staminaRestore: 18,
    description: "Telur bebek bercangkang biru muda, gurih dan bergizi.",
  },

  // Bahan Alam
  kayu_jati: {
    id: "kayu_jati",
    name: "Kayu Jati",
    category: "material",
    sellPrice: 25,
    description: "Potongan kayu kokoh untuk bahan peningkatan alat tani.",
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
    sellPrice: 30,
    description: "Batu sungai keras, dipakai pandai besi menempa alat.",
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
    name: "Kompos Keong",
    category: "material",
    sellPrice: 45,
    description: "Hasil mengolah hama sawah menjadi penyubur bernilai jual.",
  },

  // Masakan & Jajanan Nusantara
  kopi_tubruk: {
    id: "kopi_tubruk",
    name: "Kopi Tubruk Desa",
    category: "food",
    buyPrice: 90,
    sellPrice: 45,
    staminaRestore: 42,
    description: "Kopi hitam harum seduhan warung, pulihkan tenaga dan tambah gesit.",
  },
  nasi_uduk: {
    id: "nasi_uduk",
    name: "Nasi Uduk Hangat",
    category: "food",
    buyPrice: 150,
    sellPrice: 195,
    staminaRestore: 65,
    description: "Nasi gurih santan dengan telur dan bawang goreng renyah.",
  },
  pecel_lele: {
    id: "pecel_lele",
    name: "Pecel Lele Sambal",
    category: "food",
    sellPrice: 290,
    staminaRestore: 80,
    description: "Lele goreng garing berpadu sambal cabai rawit ulek.",
  },
  pisang_goreng: {
    id: "pisang_goreng",
    name: "Pisang Goreng Madu",
    category: "food",
    buyPrice: 110,
    sellPrice: 165,
    staminaRestore: 50,
    description: "Pisang raja hangat renyah teman bersantai di saung.",
  },
  tumis_kangkung: {
    id: "tumis_kangkung",
    name: "Tumis Kangkung Bawang",
    category: "food",
    sellPrice: 230,
    staminaRestore: 60,
    description: "Kangkung sawah tumis bawang merah dan cabai rawit.",
  },
  es_kelapa: {
    id: "es_kelapa",
    name: "Es Kelapa Muda",
    category: "food",
    sellPrice: 140,
    staminaRestore: 48,
    description: "Minuman segar pelepas dahaga di tengah terik sawah.",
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
    description: "Pulihkan 65 Tenaga dan bernilai jual Rp195.",
  },
  {
    id: "resep_pecel_lele",
    outputItemId: "pecel_lele",
    ingredients: [
      { itemId: "ikan_lele", qty: 1 },
      { itemId: "cabai_rawit", qty: 1 },
    ],
    description: "Pulihkan 80 Tenaga dan bernilai jual Rp290.",
  },
  {
    id: "resep_pisang_goreng",
    outputItemId: "pisang_goreng",
    ingredients: [{ itemId: "pisang_raja", qty: 2 }],
    description: "Pulihkan 50 Tenaga, jajanan favorit warga desa.",
  },
  {
    id: "resep_tumis_kangkung",
    outputItemId: "tumis_kangkung",
    ingredients: [
      { itemId: "kangkung", qty: 1 },
      { itemId: "bawang_merah", qty: 1 },
    ],
    description: "Pulihkan 60 Tenaga dan bernilai jual Rp230.",
  },
  {
    id: "resep_es_kelapa",
    outputItemId: "es_kelapa",
    ingredients: [{ itemId: "kelapa_muda", qty: 1 }],
    description: "Pulihkan 48 Tenaga dan berikan bonus langkah cepat.",
  },
];

export interface FishDef {
  id: string;
  difficulty: number; // 0.25..0.85
  weight: number;
  seasons: SeasonId[];
}

export const FISH_TABLE: FishDef[] = [
  { id: "ikan_lele", difficulty: 0.3, weight: 34, seasons: ["rendeng", "gadu", "pancaroba", "labuh"] },
  { id: "udang_kali", difficulty: 0.35, weight: 22, seasons: ["rendeng", "gadu", "pancaroba"] },
  { id: "ikan_nila", difficulty: 0.45, weight: 24, seasons: ["rendeng", "gadu", "pancaroba", "labuh"] },
  { id: "belut_sawah", difficulty: 0.58, weight: 15, seasons: ["rendeng", "labuh", "pancaroba"] },
  { id: "ikan_gurame", difficulty: 0.72, weight: 10, seasons: ["gadu", "pancaroba", "labuh"] },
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
];

export interface ToolUpgradeDef {
  tool: ToolKind;
  name: string;
  nextLabel: (level: number) => string;
  rupiahCost: (level: number) => number;
  woodCost: (level: number) => number;
  stoneCost: (level: number) => number;
  benefit: string;
}

export const TOOL_UPGRADES: ToolUpgradeDef[] = [
  {
    tool: "cangkul",
    name: "Cangkul",
    nextLabel: (lv) => (lv === 1 ? "Cangkul Besi Tempa" : "Cangkul Baja Nusantara"),
    rupiahCost: (lv) => lv * 450,
    woodCost: (lv) => lv * 4,
    stoneCost: (lv) => lv * 4,
    benefit: "Hemat tenaga dan mencangkul 2 petak sekaligus pada level 3.",
  },
  {
    tool: "gembor",
    name: "Gembor Siram",
    nextLabel: (lv) => (lv === 1 ? "Gembor Tembaga" : "Gembor Irigasi Emas"),
    rupiahCost: (lv) => lv * 400,
    woodCost: (lv) => lv * 3,
    stoneCost: (lv) => lv * 3,
    benefit: "Kapasitas air lebih besar dan menyiram lebih luas.",
  },
  {
    tool: "arit",
    name: "Arit Sabit",
    nextLabel: (lv) => (lv === 1 ? "Sabit Pamor" : "Sabit Baja Tajam"),
    rupiahCost: (lv) => lv * 380,
    woodCost: (lv) => lv * 3,
    stoneCost: (lv) => lv * 4,
    benefit: "Daya tebas hama sawah jauh lebih kuat.",
  },
  {
    tool: "golok",
    name: "Golok Kayu",
    nextLabel: (lv) => (lv === 1 ? "Golok Pandai Besi" : "Parang Baja"),
    rupiahCost: (lv) => lv * 420,
    woodCost: (lv) => lv * 4,
    stoneCost: (lv) => lv * 4,
    benefit: "Menebang pohon dan tunggul dua kali lebih cepat.",
  },
  {
    tool: "belencong",
    name: "Belencong",
    nextLabel: (lv) => (lv === 1 ? "Belencong Besi" : "Belencong Baja"),
    rupiahCost: (lv) => lv * 400,
    woodCost: (lv) => lv * 3,
    stoneCost: (lv) => lv * 5,
    benefit: "Memecah batu kali dengan sekali hantam lebih hemat tenaga.",
  },
  {
    tool: "pancing",
    name: "Pancing Bambu",
    nextLabel: (lv) => (lv === 1 ? "Pancing Rotan Lentur" : "Pancing Bambu Petung Pro"),
    rupiahCost: (lv) => lv * 500,
    woodCost: (lv) => lv * 5,
    stoneCost: (lv) => lv * 2,
    benefit: "Area tangkap mini-game memancing lebih lebar dan stabil.",
  },
];

export const NPC_DIALOGUES: Record<string, Record<SeasonId, string[]>> = {
  pak_lurah: {
    rendeng: [
      "Selamat pagi! Musim Rendeng paling pas menanam Padi Pandan Wangi di undak sawah.",
      "Jangan lupa cek Papan Balai Desa, banyak warga menitip pesanan hasil kebun.",
    ],
    gadu: [
      "Terik Gadu bikin jagung dan cabai cepat matang. Panen raya desa sedang ramai!",
      "Kalau mau bandingkan hasil panen dengan petani lain, bunyikan kentongan di Pos Ronda.",
    ],
    pancaroba: [
      "Angin gunung mulai kencang di Pancaroba. Jaga stamina, istirahatlah sebentar di Saung.",
      "Rumah Limasan kamu makin terawat, Nak. Teruskan merawat tanah leluhur ini.",
    ],
    labuh: [
      "Hujan Labuh berkah bagi desa! Sawah tidak perlu sering disiram, manfaatkan waktu untuk memancing.",
      "Hati-hati keong mas suka muncul saat lahan basah, bersihkan dengan arit atau golok.",
    ],
  },
  bu_sari: {
    rendeng: [
      "Mampir ke Warung, Nak! Benih padi, kangkung, dan kopi tubruk hangat selalu sedia.",
      "Punya hasil panen langsung? Bisa dijual ke Warung atau taruh di Keranjang Koperasi buat bonus 10 persen besok pagi.",
    ],
    gadu: [
      "Cabai rawit sedang mahal-mahalnya! Tanam yang banyak di undak tengah, ya.",
      "Kalau lelah mencangkul, beli pisang goreng atau kopi tubruk biar langkah makin gesit.",
    ],
    pancaroba: [
      "Teh melati sore ini wangi sekali. Kalau dapat bunga melati di ladang, aku suka sekali!",
      "Jangan lupa simpan persediaan bahan masak di Peti Kayu Jati dalam rumah.",
    ],
    labuh: [
      "Hujan begini paling nikmat makan Nasi Uduk Hangat atau Pecel Lele buatan Tungku Pawon.",
      "Ayam dan bebek tetap bertelur kalau rajin dielus tiap pagi.",
    ],
  },
  kang_asep: {
    rendeng: [
      "Butuh cangkul lebih tajam? Bawa Rupiah, Kayu Jati, dan Batu Kali ke Bengkel sini!",
      "Alat yang ditempa dengan baik menghemat tenaga saat membuka petak sawah baru.",
    ],
    gadu: [
      "Panas bengkel kalah sama teriknya sawah Gadu. Hebat kamu masih semangat bertani!",
      "Kalau pancingan di-upgrade, ikan gurame di empang jadi jauh lebih mudah ditarik.",
    ],
    pancaroba: [
      "Bambu petung dari kebun barat kuat sekali buat bahan joran dan pagar desa.",
      "Pecahkan batu kali di pinggir lahan, nanti kubantu tempa jadi alat baja.",
    ],
    labuh: [
      "Musim hujan begini enak menempa besi, udara sejuk! Cangkul level 3 bisa garap 2 petak sekaligus.",
      "Singgah saja ke Bengkel kapan pun mau tingkatkan peralatanmu.",
    ],
  },
  mbah_karso: {
    rendeng: [
      "Dengar gemericik irigasi di pinggir undak sawah? Petak yang menempel saluran air otomatis basah tiap pagi.",
      "Guncang pohon kelapa, pisang, dan mangga saat berbuah. Rezeki alam jangan disia-siakan.",
    ],
    gadu: [
      "Sawah berundak ini warisan nenek moyang. Rawat tanahnya, tanah akan membalas berlipat.",
      "Kalau sudah lewat tengah malam, segera pulang ke dipan agar tidak jatuh pingsan di pematang.",
    ],
    pancaroba: [
      "Kunang-kunang keluar di dekat empang saat malam tiba. Indah sekali desa kita ini.",
      "Masaklah ikan lele dan cabai di Tungku Pawon dalam rumah, tenagamu pulih seketika.",
    ],
    labuh: [
      "Belut sawah dan ikan gurame sering menyambar kail waktu hujan Labuh turun.",
      "Selamat bertani, cucuku. Semoga lumbung leuit selalu penuh gabah.",
    ],
  },
};

export function formatRupiah(amount: number): string {
  return `Rp${Math.max(0, Math.floor(amount)).toLocaleString("id-ID")}`;
}

export function formatGameTime(minutes: number): string {
  const normalized = ((Math.floor(minutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = Math.floor(normalized % 60 / 5) * 5;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
