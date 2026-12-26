import { describe, expect, it } from "vitest";
import { ITEMS, getActiveEvent } from "@/game/catalog";
import {
  EngineEvent,
  addItem,
  advanceToNextDay,
  applySceneTransitionNow,
  buyFromWarung,
  buyMount,
  completeQuest,
  cookRecipe,
  countItem,
  craftSword,
  createInitialGameState,
  depositShippingBin,
  eatSelectedItem,
  enterCaveFloor,
  getInteractionPrompt,
  hydrateState,
  performPrimaryAction,
  rideBusTo,
  sellToWarung,
  serializeState,
  swingSword,
  tickGame,
  toggleMount,
  transferSlotBetween,
  upgradeTool,
} from "@/game/engine";
import { HALTE_W, LADANG_W, TILE_SIZE, isAdjacentToIrrigation, isFarmableTile } from "@/game/worldGen";

describe("Undak Embun v2 Game Engine", () => {
  it("separates player farm (ladang), dedicated halte bus zone, and kampung warga with separated bus components", () => {
    const state = createInitialGameState("Raka", "Desa Embun");
    expect(state.scene).toBe("ladang");
    expect(state.inventory[0]?.itemId).toBe("cangkul");
    expect(state.inventory[6]?.itemId).toBe("pedang_kayu");

    // Farm has Rumah Limasan & Kotak Penjualan; Halte Bus has separated Bus/Ticket/Sign/Bench; Kampung has shops & stable!
    expect(state.props.some((p) => p.scene === "ladang" && p.kind === "shipping_box")).toBe(true);
    expect(state.props.some((p) => p.scene === "halte" && p.kind === "bus_vehicle")).toBe(true);
    expect(state.props.some((p) => p.scene === "halte" && p.kind === "bus_ticket_machine")).toBe(true);
    expect(state.props.some((p) => p.scene === "halte" && p.kind === "bus_sign")).toBe(true);
    expect(state.props.some((p) => p.scene === "halte" && p.kind === "bus_bench")).toBe(true);
    expect(state.props.some((p) => p.scene === "kampung" && p.kind === "warung")).toBe(true);
    expect(state.props.some((p) => p.scene === "kampung" && p.kind === "forge")).toBe(true);
    expect(state.props.some((p) => p.scene === "kampung" && p.kind === "bus_stop")).toBe(false);
    expect(state.props.some((p) => p.scene === "kampung" && p.kind === "stable")).toBe(true);
    expect(state.npcs.every((n) => n.scene === "kampung")).toBe(true);

    // Only Slime Sawah spawns on player's farm
    expect(state.monsters.length).toBeGreaterThan(0);
    expect(state.monsters.every((m) => m.scene === "ladang" && m.kind === "slime_hijau")).toBe(true);
  });

  it("triggers smooth fade transitions ladang -> halte -> kampung and rides Bus Desa to pesisir & back to halte", () => {
    const state = createInitialGameState();
    const events: EngineEvent[] = [];

    // Walk to eastern border of ladang -> enters dedicated Halte Bus Nusantara!
    state.player.x = (LADANG_W - 0.9) * TILE_SIZE;
    state.player.y = 10.5 * TILE_SIZE;
    tickGame(state, 0.04, { dx: 1, dy: 0 }, events);

    expect(state.sceneTransition?.active).toBe(true);
    expect(state.sceneTransition?.targetScene).toBe("halte");

    applySceneTransitionNow(state);
    expect(state.scene).toBe("halte");

    // Walk to eastern border of halte -> enters Kampung Warga!
    state.sceneTransition = null;
    state.player.x = (HALTE_W - 0.9) * TILE_SIZE;
    state.player.y = 16.4 * TILE_SIZE;
    tickGame(state, 0.04, { dx: 1, dy: 0 }, events);
    expect((state.sceneTransition as { targetScene?: string } | null)?.targetScene).toBe("kampung");
    applySceneTransitionNow(state);
    expect(state.scene).toBe("kampung");

    // Now ride Bus Desa to Pesisir Selatan and back to Halte Bus Nusantara!
    state.sceneTransition = null;
    const beforeBus = state.rupiah;
    expect(rideBusTo(state, "pesisir", events)).toBe(true);
    expect(state.rupiah).toBe(beforeBus - 50);
    expect(events.some((e) => e.sound === "bus")).toBe(true);
    applySceneTransitionNow(state);
    expect(state.scene).toBe("pesisir");

    state.sceneTransition = null;
    expect(rideBusTo(state, "halte", events)).toBe(true);
    applySceneTransitionNow(state);
    expect(state.scene).toBe("halte");
  });

  it("hoes, plants, waters, grows overnight, and auto-sells Shipping Box every morning with wakeup SFX", () => {
    const state = createInitialGameState();
    const events: EngineEvent[] = [];

    expect(isFarmableTile(20, 14)).toBe(true);
    state.player.x = 20.5 * TILE_SIZE;
    state.player.y = 13.5 * TILE_SIZE;
    state.player.dir = "down";
    state.player.selectedSlot = 0; // cangkul

    performPrimaryAction(state, events);
    expect(state.plots["20,14"]?.tilled).toBe(true);

    // Plant padi (slot 7)
    state.player.selectedSlot = 7;
    performPrimaryAction(state, events);
    expect(state.plots["20,14"]?.cropId).toBe("padi");

    // Water with gembor (slot 1)
    state.player.selectedSlot = 1;
    performPrimaryAction(state, events);
    expect(state.plots["20,14"]?.watered).toBe(true);

    // Subak auto-watering check (row 13 touches irrigation row 12)
    expect(isAdjacentToIrrigation(16, 13)).toBe(true);
    state.plots["16,13"].watered = false;

    // Deposit 2 Gabah Padi into Shipping Box (115 * 2 * 1.1 = 253 Rp)
    addItem(state.inventory, "gabah_padi", 2);
    const slotIdx = state.inventory.findIndex((s) => s?.itemId === "gabah_padi");
    expect(depositShippingBin(state, slotIdx, events)).toBe(true);
    const rupiahBefore = state.rupiah;

    const summary = advanceToNextDay(state, false, events);
    expect(summary.totalEarned).toBe(253);
    expect(state.rupiah).toBe(rupiahBefore + 253);
    expect(state.plots["16,13"].watered).toBe(true);
    expect(state.day).toBe(2);
    expect(state.timeMinutes).toBe(360);
    expect(state.scene).toBe("rumah");
    expect(events.some((e) => e.sound === "wakeup")).toBe(true);
  });

  it("supports multi-floor Cave with progressive ore tiers, cave-only monsters, and material-scaled sword combat", () => {
    const state = createInitialGameState();
    const events: EngineEvent[] = [];

    // Floor 1: shallow ores (copper/coal/rock) & cave monsters
    enterCaveFloor(state, 1);
    expect(state.scene).toBe("gua");
    const floor1Monsters = state.monsters.filter((m) => m.scene === "gua");
    expect(floor1Monsters.length).toBeGreaterThanOrEqual(3);
    expect(state.caveProps.some((p) => p.kind === "ore_copper" || p.kind === "ore_coal")).toBe(true);

    // Floor 16: deep ores include gold/pamor/gem
    enterCaveFloor(state, 16);
    expect(state.cave.maxFloorReached).toBe(16);
    const hasDeepOres = state.caveProps.some(
      (p) => p.kind === "ore_pamor" || p.kind === "ore_gold" || p.kind === "ore_gem",
    );
    expect(hasDeepOres).toBe(true);

    // Sword combat scales cleanly by weapon material!
    expect(ITEMS.pedang_pamor.weaponStats!.attack).toBeGreaterThan(ITEMS.pedang_emas.weaponStats!.attack);
    expect(ITEMS.pedang_emas.weaponStats!.attack).toBeGreaterThan(ITEMS.pedang_besi.weaponStats!.attack);
    expect(ITEMS.pedang_besi.weaponStats!.attack).toBeGreaterThan(ITEMS.pedang_tembaga.weaponStats!.attack);
    expect(ITEMS.pedang_tembaga.weaponStats!.attack).toBeGreaterThan(ITEMS.pedang_kayu.weaponStats!.attack);

    const target = state.monsters.find((m) => m.scene === "gua")!;
    state.player.x = target.x - 24;
    state.player.y = target.y;
    state.player.dir = "right";
    const hpBefore = target.hp;
    expect(swingSword(state, "pedang_pamor", events)).toBe(true);
    expect(target.hp).toBeLessThan(hpBefore);
    expect(events.some((e) => e.sound === "sword")).toBe(true);
    expect(events.some((e) => e.sound === "hit")).toBe(true);
  });

  it("upgrades tools using mined ores, crafts material swords, boosts max stamina permanently, and adopts horse mount", () => {
    const state = createInitialGameState();
    const events: EngineEvent[] = [];
    state.rupiah = 10000;

    // 1. Upgrade Belencong Lv.1 -> Lv.2 using 5 Bijih Tembaga + 2 Batu Bara
    addItem(state.inventory, "bijih_tembaga", 10);
    addItem(state.inventory, "batu_bara", 10);
    expect(upgradeTool(state, "belencong", events)).toBe(true);
    expect(state.toolLevels.belencong).toBe(2);
    expect(events.some((e) => e.sound === "forge")).toBe(true);

    // 2. Forge Pedang Tembaga at Bengkel Kang Asep
    addItem(state.inventory, "kayu_jati", 4);
    expect(craftSword(state, "pedang_tembaga", events)).toBe(true);
    expect(countItem(state.inventory, "pedang_tembaga")).toBe(1);

    // 3. Consume Buah Dewata Nusantara -> permanently increases maxStamina (+25)
    addItem(state.inventory, "buah_dewata", 1);
    const fruitSlot = state.inventory.findIndex((s) => s?.itemId === "buah_dewata");
    state.player.selectedSlot = fruitSlot;
    expect(eatSelectedItem(state, events)).toBe(true);
    expect(state.player.maxStamina).toBe(125);
    expect(state.player.stamina).toBe(125);
    expect(events.some((e) => e.sound === "powerup")).toBe(true);

    // 4. Buy & toggle Kuda Sumbawa Mount
    expect(buyMount(state, events)).toBe(true);
    expect(state.player.mountOwned).toBe(true);
    expect(state.player.mounted).toBe(true);
    expect(toggleMount(state, events)).toBe(true);
    expect(state.player.mounted).toBe(false);
  });

  it("supports Warung, Cooking, Chest transfer, Quests, Special Events, and legacy v1 save migration", () => {
    const state = createInitialGameState("Nadia", "Desa Pematang");
    const events: EngineEvent[] = [];

    // Day 1 Rendeng has active Gotong Royong event (15% shop discount)
    expect(getActiveEvent(1, "rendeng")?.id).toBe("gotong_royong");
    expect(getActiveEvent(4, "rendeng")?.id).toBe("sedekah_bumi");

    expect(buyFromWarung(state, "benih_cabai", 1, events)).toBe(true);
    expect(countItem(state.inventory, "benih_cabai")).toBe(1);

    addItem(state.inventory, "gabah_padi", 1);
    addItem(state.inventory, "telur_ayam", 1);
    expect(cookRecipe(state, "resep_nasi_uduk", events)).toBe(true);

    const nasiIdx = state.inventory.findIndex((s) => s?.itemId === "nasi_uduk");
    expect(sellToWarung(state, nasiIdx, events)).toBe(true);

    // Chest blocks tools but moves materials
    expect(transferSlotBetween(state.inventory, state.chest, 0)).toBe(false);
    addItem(state.inventory, "batu_kali", 3);
    const stoneIdx = state.inventory.findIndex((s) => s?.itemId === "batu_kali");
    expect(transferSlotBetween(state.inventory, state.chest, stoneIdx)).toBe(true);

    // Complete first quest
    const q = state.quests[0];
    addItem(state.inventory, q.itemId, q.requiredQty);
    expect(completeQuest(state, q.id, events)).toBe(true);

    // Interact with Pos Ronda in Kampung
    state.scene = "kampung";
    state.player.x = 24.5 * TILE_SIZE;
    state.player.y = 7.4 * TILE_SIZE;
    state.player.dir = "up";
    const prompt = getInteractionPrompt(state);
    expect(prompt?.prop?.kind).toBe("pos_ronda");

    // Legacy v1 ("desa") save migrates seamlessly to v2 ("ladang") with starter sword!
    const saved = serializeState(state);
    const v1Like = { ...saved, version: 1, scene: "desa" as const };
    const restored = hydrateState(v1Like);
    expect(restored.scene).toBe("ladang");
    expect(restored.farmerName).toBe("Nadia");
    expect(restored.version).toBe(2);
  });

  it("supports custom character appearance, farmName, and favoriteThing Stardrop flavor", () => {
    const state = createInitialGameState({
      farmerName: "Sari",
      farmName: "Bintang",
      favoriteThing: "Sate Maranggi",
      appearance: { hatStyle: "kerudung", shirtColor: "#9C3A2B", skinColor: "#D1996C" },
    });
    const events: EngineEvent[] = [];
    expect(state.farmName).toBe("Bintang");
    expect(state.favoriteThing).toBe("Sate Maranggi");
    expect(state.player.appearance.hatStyle).toBe("kerudung");

    // Eating Buah Dewata quotes the player's Favorite Thing (Stardew Stardrop tribute!)
    addItem(state.inventory, "buah_dewata", 1);
    state.player.selectedSlot = state.inventory.findIndex((s) => s?.itemId === "buah_dewata");
    expect(eatSelectedItem(state, events)).toBe(true);
    expect(state.toast?.text).toContain("Sate Maranggi");

    // Appearance & farmName survive serialize/hydrate
    const restored = hydrateState(serializeState(state));
    expect(restored.farmName).toBe("Bintang");
    expect(restored.favoriteThing).toBe("Sate Maranggi");
    expect(restored.player.appearance.hatStyle).toBe("kerudung");
    expect(restored.player.appearance.shirtColor).toBe("#9C3A2B");
  });
});
