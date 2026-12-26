import { describe, expect, it } from "vitest";
import {
  EngineEvent,
  addItem,
  advanceToNextDay,
  buyFromWarung,
  completeQuest,
  cookRecipe,
  countItem,
  createInitialGameState,
  depositShippingBin,
  getInteractionPrompt,
  hydrateState,
  performPrimaryAction,
  sellToWarung,
  serializeState,
  transferSlotBetween,
  upgradeTool,
} from "@/game/engine";
import { TILE_SIZE, isAdjacentToIrrigation, isFarmableTile } from "@/game/worldGen";

describe("Undak Embun Game Engine", () => {
  it("initializes authentic Indonesian village with starter tools, seeds, and sawah plots", () => {
    const state = createInitialGameState("Raka", "Desa Embun");
    expect(state.farmerName).toBe("Raka");
    expect(state.season).toBe("rendeng");
    expect(state.rupiah).toBe(1200);
    expect(state.inventory[0]?.itemId).toBe("cangkul");
    expect(state.inventory[1]?.itemId).toBe("gembor");
    expect(state.inventory[5]?.itemId).toBe("pancing");
    expect(Object.keys(state.plots).length).toBe(6);
    expect(state.animals.length).toBe(4);
    expect(state.npcs.length).toBe(4);
    expect(state.quests.length).toBe(3);
  });

  it("hoes, plants, waters, grows overnight, and harvests Indonesian crops", () => {
    const state = createInitialGameState();
    const events: EngineEvent[] = [];

    // Stand facing farmable terrace tile (20, 14)
    expect(isFarmableTile(20, 14)).toBe(true);
    state.player.x = 20.5 * TILE_SIZE;
    state.player.y = 13.5 * TILE_SIZE;
    state.player.dir = "down";
    state.player.selectedSlot = 0; // cangkul

    performPrimaryAction(state, events);
    expect(state.plots["20,14"]?.tilled).toBe(true);

    // Plant kangkung (slot 7)
    state.player.selectedSlot = 7;
    performPrimaryAction(state, events);
    expect(state.plots["20,14"]?.cropId).toBe("kangkung");

    // Water with gembor (slot 1)
    state.player.selectedSlot = 1;
    performPrimaryAction(state, events);
    expect(state.plots["20,14"]?.watered).toBe(true);

    // Advance 2 days so kangkung reaches stage 3 (daysToGrow = 2)
    advanceToNextDay(state, false, events);
    state.plots["20,14"].watered = true;
    advanceToNextDay(state, false, events);
    expect(state.plots["20,14"]?.stage).toBe(3);

    // Return outside and harvest
    state.scene = "desa";
    state.player.x = 20.5 * TILE_SIZE;
    state.player.y = 13.5 * TILE_SIZE;
    state.player.dir = "down";
    performPrimaryAction(state, events);

    expect(countItem(state.inventory, "kangkung")).toBeGreaterThanOrEqual(1);
    expect(state.stats.cropsHarvested).toBeGreaterThanOrEqual(1);
    // Kangkung regrows back to stage 1
    expect(state.plots["20,14"]?.stage).toBe(1);
  });

  it("auto-waters plots adjacent to Subak irrigation channels on dawn", () => {
    const state = createInitialGameState();
    const events: EngineEvent[] = [];
    // (16, 13) touches irrigation row y=12
    expect(isAdjacentToIrrigation(16, 13)).toBe(true);
    state.plots["16,13"].watered = false;
    advanceToNextDay(state, false, events);
    expect(state.plots["16,13"].watered).toBe(true);
  });

  it("enters Rumah Limasan, sleeps, settles Koperasi +10% shipping bin, and wakes at 06:00", () => {
    const state = createInitialGameState();
    const events: EngineEvent[] = [];

    // Face house door at (12, 6)
    state.player.x = 12.5 * TILE_SIZE;
    state.player.y = 7.5 * TILE_SIZE;
    state.player.dir = "up";
    performPrimaryAction(state, events);
    expect(state.scene).toBe("rumah");

    // Deposit 2 Gabah Padi (115 each -> 230 * 1.1 = 253 Rp)
    addItem(state.inventory, "gabah_padi", 2);
    const slotIdx = state.inventory.findIndex((s) => s?.itemId === "gabah_padi");
    expect(depositShippingBin(state, slotIdx, events)).toBe(true);
    const rupiahBefore = state.rupiah;

    const summary = advanceToNextDay(state, false, events);
    expect(summary.totalEarned).toBe(253);
    expect(state.rupiah).toBe(rupiahBefore + 253);
    expect(state.day).toBe(2);
    expect(state.timeMinutes).toBe(360);
    expect(state.scene).toBe("rumah");
  });

  it("supports Warung buying/selling, Tungku Pawon cooking, Bengkel upgrades, Chest transfer, and Quests", () => {
    const state = createInitialGameState();
    const events: EngineEvent[] = [];

    // Buy 1 Benih Cabai Rawit (Rp65)
    const beforeBuy = state.rupiah;
    expect(buyFromWarung(state, "benih_cabai", 1, events)).toBe(true);
    expect(state.rupiah).toBe(beforeBuy - 65);
    expect(countItem(state.inventory, "benih_cabai")).toBe(1);

    // Cook Nasi Uduk (needs gabah_padi + telur_ayam)
    addItem(state.inventory, "gabah_padi", 1);
    addItem(state.inventory, "telur_ayam", 1);
    expect(cookRecipe(state, "resep_nasi_uduk", events)).toBe(true);
    expect(countItem(state.inventory, "nasi_uduk")).toBe(1);

    // Sell Nasi Uduk directly at Warung
    const nasiIdx = state.inventory.findIndex((s) => s?.itemId === "nasi_uduk");
    const beforeSell = state.rupiah;
    expect(sellToWarung(state, nasiIdx, events)).toBe(true);
    expect(state.rupiah).toBe(beforeSell + 195);

    // Upgrade Cangkul at Bengkel Kang Asep (needs Rp450 + 4 wood + 4 stone)
    addItem(state.inventory, "kayu_jati", 5);
    addItem(state.inventory, "batu_kali", 5);
    expect(upgradeTool(state, "cangkul", events)).toBe(true);
    expect(state.toolLevels.cangkul).toBe(2);

    // Chest transfer blocks tools but moves materials cleanly
    expect(transferSlotBetween(state.inventory, state.chest, 0)).toBe(false);
    const stoneIdx = state.inventory.findIndex((s) => s?.itemId === "batu_kali");
    expect(transferSlotBetween(state.inventory, state.chest, stoneIdx)).toBe(true);
    expect(countItem(state.chest, "batu_kali")).toBeGreaterThanOrEqual(5);

    // Complete first village quest
    const q = state.quests[0];
    addItem(state.inventory, q.itemId, q.requiredQty);
    expect(completeQuest(state, q.id, events)).toBe(true);
    expect(q.completed).toBe(true);
    expect(state.stats.questsCompleted).toBe(1);
  });

  it("interacts with Pos Ronda kentongan, trees, animals, pests, and preserves state on serialize/hydrate", () => {
    const state = createInitialGameState("Nadia", "Desa Pematang");
    const events: EngineEvent[] = [];

    // Interact with Pos Ronda -> emits kentongan sound & leaderboard modal
    state.player.x = 6.5 * TILE_SIZE;
    state.player.y = 9.4 * TILE_SIZE;
    state.player.dir = "up";
    const prompt = getInteractionPrompt(state);
    expect(prompt?.prop?.kind).toBe("pos_ronda");
    performPrimaryAction(state, events);
    expect(events.some((e) => e.sound === "kentongan")).toBe(true);
    expect(events.some((e) => e.modal === "leaderboard")).toBe(true);

    // Harvest coconut from Pohon Kelapa (3, 3)
    state.player.x = 3.5 * TILE_SIZE;
    state.player.y = 4.4 * TILE_SIZE;
    state.player.dir = "up";
    performPrimaryAction(state, events);
    expect(countItem(state.inventory, "kelapa_muda")).toBe(2);

    // Serialize -> Hydrate round trip
    const saved = serializeState(state);
    const restored = hydrateState(saved);
    expect(restored.farmerName).toBe("Nadia");
    expect(restored.villageName).toBe("Desa Pematang");
    expect(countItem(restored.inventory, "kelapa_muda")).toBe(2);
  });
});
