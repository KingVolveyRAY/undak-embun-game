# Undak Embun Design Direction

## Design Read
Reading this as: full-viewport interactive 2D Indonesian rural farming RPG web game ("Undak Embun") for desktop, tablet, and mobile players, in a bespoke Nusantara pixel-craft + teak-and-bamboo HUD visual language, dial ENERGY 2 / RHYTHM 2 / MOTION 2.

## Identity & Originality (Distinct from Stardew Valley)
- Architectural voice: Rumah Limasan/Joglo kayu jati & genteng tanah liat, Saung bambu beratap ijuk, Leuit Sunda (lumbung padi), Pos Ronda + kentongan bambu, Sumur timba batu kali, sawah berundak (terasering) dengan saluran irigasi aktif.
- Tropical Indonesian seasons (Pranata Mangsa): Rendeng (musim tanam sejuk & embun), Gadu (panen raya keemasan), Pancaroba (angin gunung & senja tembaga), Labuh (hujan deras yang menyiram sawah otomatis).
- HUD motif: Kayu jati gelap (#2C1F17), kertas lontar hangat (#F4E7CF), anyaman bambu tipis sebagai border, aksen tunggal hijau pandan (#2D6A4F) dan kuning padi (#D99B26).

## Palette (3 Core + 1 Accent)
- Core 1 (Kayu Jati / Wood Frame): #2C1F17 / #443023
- Core 2 (Kertas Lontar / Surface): #F4E7CF (teks gelap #231811, kontras > 11:1)
- Core 3 (Hijau Pandan / Action Primary): #265C42 (teks putih #FBF6EC, kontras > 7.5:1)
- Accent (Kuning Gabah / Highlight & Rupiah): #C98A1A (teks gelap #1E130C atau border aktif)

## Typography
- Display / Title: Plus Jakarta Sans Bold & crisp pixel-aligned bitmap feel in-canvas (readable at all phone & desktop sizes).
- UI Body / HUD: Plus Jakarta Sans (clear Indonesian diacritics, crisp tabular numbers `tabular-nums` for clock, Rupiah, stamina).
- Copywriting: Natural Indonesian, zero em dashes, zero buzzwords, concrete action labels.

## Adaptive Layout & Craftsmanship
- Full-screen live game canvas (`100dvh`, zero scroll overflow, `touch-action: none` on canvas).
- Safe-area aware HUD (`env(safe-area-inset-*)`), minimum 44x44px touch targets with >= 8px gaps on mobile/tablet.
- Keyboard accessible modals (Tab, Enter, Escape, visible focus rings).
- Complete UI states (loading, empty, error) for cloud save, farmer profile, and village leaderboard.
