import type { PlayerAppearance, SeasonId, SerializedSave } from "@/game/types";
import { DEFAULT_APPEARANCE } from "@/game/characterArt";

const SLOTS_INDEX_KEY = "undak_embun_save_slots_v2";
const SLOT_PREFIX = "undak_embun_slot_";

export interface SaveSlotSummary {
  saveId: string;
  farmerName: string;
  farmName: string;
  day: number;
  season: SeasonId;
  rupiah: number;
  updatedAt: string;
  appearance: PlayerAppearance;
}

export function listLocalSaveSlots(): SaveSlotSummary[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SLOTS_INDEX_KEY);
    const list: SaveSlotSummary[] = raw ? JSON.parse(raw) : [];
    return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export function saveToLocalSlot(state: SerializedSave): void {
  if (typeof window === "undefined") return;
  const saveId = state.saveId || `farm_${state.farmerName.toLowerCase().replace(/[^a-z0-9]/g, "_") || "default"}`;
  const normalized: SerializedSave = { ...state, saveId };
  try {
    localStorage.setItem(`${SLOT_PREFIX}${saveId}`, JSON.stringify(normalized));
    const list = listLocalSaveSlots().filter((s) => s.saveId !== saveId);
    list.unshift({
      saveId,
      farmerName: normalized.farmerName,
      farmName: normalized.farmName || normalized.villageName || "Embun",
      day: normalized.day,
      season: normalized.season,
      rupiah: normalized.rupiah,
      updatedAt: new Date().toISOString(),
      appearance: normalized.player?.appearance || DEFAULT_APPEARANCE,
    });
    localStorage.setItem(SLOTS_INDEX_KEY, JSON.stringify(list.slice(0, 8)));
  } catch {
    // Ignore storage quota issues
  }
}

export function loadLocalSaveSlot(saveId: string): SerializedSave | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(`${SLOT_PREFIX}${saveId}`);
    if (!raw) return null;
    return JSON.parse(raw) as SerializedSave;
  } catch {
    return null;
  }
}

export function deleteLocalSaveSlot(saveId: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(`${SLOT_PREFIX}${saveId}`);
    const list = listLocalSaveSlots().filter((s) => s.saveId !== saveId);
    localStorage.setItem(SLOTS_INDEX_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}
