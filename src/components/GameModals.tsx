"use client";

import React, { useEffect, useState } from "react";
import { VoiceProfile, gameAudio } from "@/game/audio";
import {
  COOKING_RECIPES,
  ITEMS,
  SEASONS,
  TOOL_UPGRADES,
  WARUNG_STOCK_IDS,
  formatRupiah,
} from "@/game/catalog";
import { ModalKind, countItem } from "@/game/engine";
import { FarmerProfile, GameState, LeaderboardEntry, ToolKind } from "@/game/types";
import { ItemIcon } from "./ItemIcon";

interface GameModalsProps {
  modal: ModalKind;
  state: GameState;
  profile: FarmerProfile | null;
  npcDialog: { npcId: string; line: string } | null;
  syncStatus: "idle" | "saving" | "saved" | "error";
  lastSavedAt: string | null;
  onClose: () => void;
  onOpenModal: (m: ModalKind) => void;
  onBuy: (itemId: string) => void;
  onSell: (slotIndex: number) => void;
  onDepositShipping: (slotIndex: number) => void;
  onCook: (recipeId: string) => void;
  onUpgradeTool: (tool: ToolKind) => void;
  onCompleteQuest: (questId: string) => void;
  onTransferChest: (dir: "toChest" | "toBag", idx: number) => void;
  onSwapBagSlot: (a: number, b: number) => void;
  onSelectHotbar: (idx: number) => void;
  onEatSlot: (idx: number) => void;
  onManualSave: () => Promise<void>;
  onClaimAccount: (farmerName: string, villageName: string, pin: string) => Promise<string | null>;
  onSwitchAccount: (farmerName: string, pin: string) => Promise<string | null>;
  onSleepNow: () => void;
}

export function GameModals({
  modal,
  state,
  profile,
  npcDialog,
  syncStatus,
  lastSavedAt,
  onClose,
  onOpenModal,
  onBuy,
  onSell,
  onDepositShipping,
  onCook,
  onUpgradeTool,
  onCompleteQuest,
  onTransferChest,
  onSwapBagSlot,
  onSelectHotbar,
  onEatSlot,
  onManualSave,
  onClaimAccount,
  onSwitchAccount,
}: GameModalsProps) {
  const [warungTab, setWarungTab] = useState<"beli" | "jual">("beli");
  const [bagSelected, setBagSelected] = useState<number>(state.player.selectedSlot);

  // Typewriter pixelated speech state for NPC dialogue
  const [typedChars, setTypedChars] = useState(0);

  useEffect(() => {
    if (modal !== "npc" || !npcDialog) {
      gameAudio.stopVoiceChatter();
      return;
    }
    setTypedChars(0);
    const full = npcDialog.line;
    const voice = (npcDialog.npcId as VoiceProfile) || "narrator";
    let idx = 0;
    const id = window.setInterval(() => {
      idx += 1;
      setTypedChars(idx);
      if (idx % 2 === 1 && idx <= full.length) {
        gameAudio.playVoiceSyllable(voice, full[idx - 1]);
      }
      if (idx >= full.length) {
        window.clearInterval(id);
      }
    }, 28);
    return () => {
      window.clearInterval(id);
      gameAudio.stopVoiceChatter();
    };
  }, [modal, npcDialog]);
  const [lbState, setLbState] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [lbEntries, setLbEntries] = useState<LeaderboardEntry[]>([]);
  const [lbError, setLbError] = useState<string>("");

  // Profile / Claim / Switch form state
  const [profileTab, setProfileTab] = useState<"klaim" | "masuk">("klaim");
  const [inputName, setInputName] = useState(profile?.isGuest ? "" : profile?.farmerName || "");
  const [inputVillage, setInputVillage] = useState(state.villageName || "Desa Embun");
  const [inputPin, setInputPin] = useState("");
  const [formBusy, setFormBusy] = useState(false);
  const [formMsg, setFormMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadLeaderboard = async () => {
    setLbState("loading");
    setLbError("");
    try {
      const res = await fetch("/api/leaderboard", { cache: "no-store" });
      if (!res.ok) throw new Error("Gagal mengambil data desa.");
      const json = (await res.json()) as { entries?: LeaderboardEntry[] };
      setLbEntries(json.entries ?? []);
      setLbState("ready");
    } catch {
      setLbError("Koneksi ke Papan Panen Desa terganggu. Coba muat ulang.");
      setLbState("error");
    }
  };

  useEffect(() => {
    if (modal === "leaderboard") {
      void loadLeaderboard();
    }
    if (modal === "profile") {
      setFormMsg(null);
      setInputPin("");
      setInputName(profile?.isGuest ? "" : profile?.farmerName || "");
      setInputVillage(state.villageName || "Desa Embun");
      setProfileTab(profile?.isGuest ? "klaim" : "masuk");
    }
    if (modal === "bag") {
      setBagSelected(state.player.selectedSlot);
    }
  }, [modal, profile, state.villageName, state.player.selectedSlot]);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, onClose]);

  if (!modal) return null;

  const titleMap: Record<Exclude<ModalKind, null>, string> = {
    warung: "Warung Bu Sari",
    forge: "Bengkel Pandai Besi Kang Asep",
    cooking: "Tungku Pawon Nusantara",
    chest: "Peti Kayu Jati",
    shipping: "Keranjang Jual Koperasi",
    quests: "Papan Misi Balai Desa",
    leaderboard: "Papan Panen Desa (Live)",
    profile: "Profil Petani & Simpan Awan",
    help: "Panduan Desa Undak Embun",
    bag: "Kantong Petani",
    npc: "Obrolan Warga Desa",
  };

  const totalWood = countItem(state.inventory, "kayu_jati") + countItem(state.inventory, "bambu");
  const totalStone = countItem(state.inventory, "batu_kali");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#140D09]/75 p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="nusantara-panel relative w-full max-w-2xl max-h-[88dvh] flex flex-col rounded-xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 bg-[#2C1F17] px-4 py-3 text-[#F6ECDA] border-b-2 border-[#6D4C33]">
          <div className="min-w-0">
            <h2 id="modal-title" className="text-base sm:text-lg font-extrabold tracking-tight truncate">
              {titleMap[modal]}
            </h2>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <span className="rounded-md bg-[#473223] px-2.5 py-1 text-xs sm:text-sm font-bold text-[#FDE047] tabular-nums">
              {formatRupiah(state.rupiah)}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup jendela"
              className="min-h-11 min-w-11 rounded-lg bg-[#9C4327] px-3 text-sm font-bold text-[#FBF6EC] hover:bg-[#82361E] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C]"
            >
              Tutup
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="scroll-lontar flex-1 overflow-y-auto p-4 space-y-4 text-sm text-[#231811]">
          {/* === WARUNG BU SARI === */}
          {modal === "warung" && (
            <>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setWarungTab("beli")}
                  className={`min-h-11 flex-1 rounded-lg font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245A40] ${
                    warungTab === "beli"
                      ? "bg-[#245A40] text-[#FBF6EC]"
                      : "bg-[#E2CFA9] text-[#231811] hover:bg-[#D6BF93]"
                  }`}
                >
                  Beli Benih & Jajanan
                </button>
                <button
                  type="button"
                  onClick={() => setWarungTab("jual")}
                  className={`min-h-11 flex-1 rounded-lg font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245A40] ${
                    warungTab === "jual"
                      ? "bg-[#245A40] text-[#FBF6EC]"
                      : "bg-[#E2CFA9] text-[#231811] hover:bg-[#D6BF93]"
                  }`}
                >
                  Jual Cepat dari Kantong
                </button>
              </div>

              {warungTab === "beli" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {WARUNG_STOCK_IDS.map((id) => {
                    const item = ITEMS[id];
                    const canAfford = state.rupiah >= (item.buyPrice ?? 0);
                    return (
                      <div
                        key={id}
                        className="flex items-center justify-between gap-2.5 rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="shrink-0 rounded-md bg-[#E8D7B5] p-1.5 border border-[#C7A675]">
                            <ItemIcon itemId={id} size={28} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-[#231811] truncate">{item.name}</p>
                            <p className="text-xs text-[#543E2D] line-clamp-2">{item.description}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuy(id)}
                          className={`min-h-11 shrink-0 rounded-lg px-3 py-1.5 text-xs font-extrabold tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C] ${
                            canAfford
                              ? "bg-[#245A40] text-[#FBF6EC] hover:bg-[#1D4934]"
                              : "bg-[#D5C3A1] text-[#6B5744] cursor-not-allowed"
                          }`}
                        >
                          {formatRupiah(item.buyPrice ?? 0)}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-[#543E2D]">
                    Jual cepat membayar tunai hari ini. Untuk bonus koperasi +10 persen, taruh hasil panen di Keranjang Koperasi dekat Leuit.
                  </p>
                  {state.inventory.every((s) => !s || ITEMS[s.itemId]?.category === "tool" || !ITEMS[s.itemId]?.sellPrice) ? (
                    <div className="rounded-lg border-2 border-dashed border-[#B79462] bg-[#FBF4E4] p-6 text-center text-[#543E2D]">
                      Belum ada hasil panen, ikan, atau bahan yang bisa dijual di kantongmu.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {state.inventory.map((slot, idx) => {
                        if (!slot) return null;
                        const def = ITEMS[slot.itemId];
                        if (!def || def.category === "tool" || !def.sellPrice) return null;
                        return (
                          <div
                            key={`${slot.itemId}_${idx}`}
                            className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-2.5"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <ItemIcon itemId={slot.itemId} size={28} />
                              <div className="min-w-0">
                                <p className="font-bold truncate">
                                  {def.name} ({slot.qty}x)
                                </p>
                                <p className="text-xs text-[#543E2D] tabular-nums">
                                  Total: {formatRupiah(def.sellPrice * slot.qty)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onSell(idx)}
                              className="min-h-11 shrink-0 rounded-lg bg-[#C98A1A] px-3 text-xs font-extrabold text-[#1E130C] hover:bg-[#B47A14] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245A40]"
                            >
                              Jual
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* === BENGKEL KANG ASEP === */}
          {modal === "forge" && (
            <>
              <div className="flex flex-wrap gap-3 rounded-lg bg-[#E6D4B1] px-3 py-2 text-xs font-bold text-[#231811]">
                <span>Stok Kayu/Bambu: {totalWood}</span>
                <span>Stok Batu Kali: {totalStone}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TOOL_UPGRADES.map((u) => {
                  const lv = state.toolLevels[u.tool];
                  const isMax = lv >= 3;
                  const rCost = u.rupiahCost(lv);
                  const wCost = u.woodCost(lv);
                  const sCost = u.stoneCost(lv);
                  const ok = !isMax && state.rupiah >= rCost && totalWood >= wCost && totalStone >= sCost;

                  return (
                    <div
                      key={u.tool}
                      className="flex flex-col justify-between gap-2 rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <div className="shrink-0 rounded-md bg-[#E8D7B5] p-1.5 border border-[#C7A675]">
                          <ItemIcon itemId={u.tool} size={28} />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-extrabold">{u.name}</p>
                            <span className="rounded bg-[#2C1F17] px-1.5 py-0.5 text-[11px] font-bold text-[#FDE047]">
                              Lv.{lv}/3
                            </span>
                          </div>
                          <p className="text-xs text-[#543E2D] mt-0.5">{u.benefit}</p>
                        </div>
                      </div>
                      {isMax ? (
                        <div className="rounded-md bg-[#245A40]/15 px-2.5 py-2 text-center text-xs font-bold text-[#1D4934]">
                          Sudah Tempaan Tertinggi
                        </div>
                      ) : (
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#DFC79F]">
                          <div className="text-[11px] font-semibold text-[#473223] tabular-nums">
                            {formatRupiah(rCost)} | {wCost} Kayu | {sCost} Batu
                          </div>
                          <button
                            type="button"
                            disabled={!ok}
                            onClick={() => onUpgradeTool(u.tool)}
                            className={`min-h-11 shrink-0 rounded-lg px-3 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C] ${
                              ok
                                ? "bg-[#245A40] text-[#FBF6EC] hover:bg-[#1D4934]"
                                : "bg-[#D5C3A1] text-[#6B5744] cursor-not-allowed"
                            }`}
                          >
                            Tempa
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {/* === TUNGKU PAWON (COOKING) === */}
          {modal === "cooking" && (
            <div className="space-y-2.5">
              <p className="text-xs text-[#543E2D]">
                Olah hasil panen sawah, ikan empang, dan buah kebun menjadi masakan Nusantara untuk memulihkan tenaga atau dijual mahal.
              </p>
              {COOKING_RECIPES.map((recipe) => {
                const out = ITEMS[recipe.outputItemId];
                const canCook = recipe.ingredients.every(
                  (ing) => countItem(state.inventory, ing.itemId) >= ing.qty,
                );
                return (
                  <div
                    key={recipe.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="shrink-0 rounded-md bg-[#E8D7B5] p-1.5 border border-[#C7A675]">
                        <ItemIcon itemId={recipe.outputItemId} size={32} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-extrabold text-[#231811]">{out.name}</p>
                        <p className="text-xs text-[#543E2D]">{recipe.description}</p>
                        <div className="mt-1 flex flex-wrap gap-2">
                          {recipe.ingredients.map((ing) => {
                            const have = countItem(state.inventory, ing.itemId);
                            const enough = have >= ing.qty;
                            return (
                              <span
                                key={ing.itemId}
                                className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                                  enough ? "bg-[#245A40]/15 text-[#1D4934]" : "bg-[#9C4327]/15 text-[#82361E]"
                                }`}
                              >
                                {ITEMS[ing.itemId].name}: {have}/{ing.qty}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!canCook}
                      onClick={() => onCook(recipe.id)}
                      className={`min-h-11 shrink-0 rounded-lg px-4 text-xs font-extrabold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C] ${
                        canCook
                          ? "bg-[#245A40] text-[#FBF6EC] hover:bg-[#1D4934]"
                          : "bg-[#D5C3A1] text-[#6B5744] cursor-not-allowed"
                      }`}
                    >
                      Masak
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* === PETI KAYU JATI (CHEST) === */}
          {modal === "chest" && (
            <div className="space-y-4">
              <p className="text-xs text-[#543E2D]">
                Ketuk atau klik barang untuk memindahkan antara Peti Kayu Jati dan Kantong Petani. Peralatan utama tetap berada di kantong.
              </p>
              <div>
                <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[#473223]">
                  Isi Peti Kayu Jati
                </h3>
                <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
                  {state.chest.map((slot, idx) => (
                    <button
                      key={`chest_${idx}`}
                      type="button"
                      disabled={!slot}
                      onClick={() => onTransferChest("toBag", idx)}
                      title={slot ? `${ITEMS[slot.itemId]?.name} (${slot.qty})` : "Slot kosong"}
                      className={`relative flex min-h-12 flex-col items-center justify-center rounded-lg border-2 p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245A40] ${
                        slot
                          ? "border-[#8C6239] bg-[#FBF4E4] hover:bg-[#F1DFBA]"
                          : "border-[#D4BE96] bg-[#E8D7B7]/60 cursor-default"
                      }`}
                    >
                      {slot && (
                        <>
                          <ItemIcon itemId={slot.itemId} size={24} />
                          <span className="absolute bottom-0.5 right-1 text-[10px] font-extrabold text-[#231811] tabular-nums">
                            {slot.qty}
                          </span>
                        </>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[#473223]">
                  Kantong Petani (Klik untuk simpan ke Peti)
                </h3>
                <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
                  {state.inventory.map((slot, idx) => {
                    const isTool = slot && ITEMS[slot.itemId]?.category === "tool";
                    return (
                      <button
                        key={`bag_${idx}`}
                        type="button"
                        disabled={!slot || Boolean(isTool)}
                        onClick={() => onTransferChest("toChest", idx)}
                        title={slot ? `${ITEMS[slot.itemId]?.name}` : "Slot kosong"}
                        className={`relative flex min-h-12 flex-col items-center justify-center rounded-lg border-2 p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245A40] ${
                          slot && !isTool
                            ? "border-[#245A40] bg-[#FBF4E4] hover:bg-[#E1EFE6]"
                            : slot
                              ? "border-[#B59C73] bg-[#DFCBA5] opacity-60 cursor-not-allowed"
                              : "border-[#D4BE96] bg-[#E8D7B7]/60 cursor-default"
                        }`}
                      >
                        {slot && (
                          <>
                            <ItemIcon itemId={slot.itemId} size={24} />
                            {!isTool && (
                              <span className="absolute bottom-0.5 right-1 text-[10px] font-extrabold text-[#231811] tabular-nums">
                                {slot.qty}
                              </span>
                            )}
                          </>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* === KERANJANG KOPERASI === */}
          {modal === "shipping" && (
            <div className="space-y-4">
              <div className="rounded-lg bg-[#E6D4B1] p-3 text-xs text-[#231811]">
                Semua hasil panen, ikan, telur, dan masakan yang dimasukkan ke Keranjang Koperasi akan dibeli Koperasi Desa saat fajar dengan <strong>bonus +10 persen</strong>.
              </div>
              <div>
                <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[#473223]">
                  Siap Dijual Besok Pagi
                </h3>
                {state.shippingBin.length === 0 ? (
                  <p className="rounded-lg border-2 border-dashed border-[#B79462] bg-[#FBF4E4] p-4 text-center text-xs text-[#543E2D]">
                    Keranjang masih kosong. Pilih barang dari kantong di bawah untuk dititipkan.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {state.shippingBin.map((s) => {
                      const def = ITEMS[s.itemId];
                      const est = Math.round((def?.sellPrice ?? 0) * s.qty * 1.1);
                      return (
                        <div
                          key={s.itemId}
                          className="flex items-center justify-between rounded-lg border border-[#C7A675] bg-[#FBF4E4] px-3 py-2"
                        >
                          <div className="flex items-center gap-2">
                            <ItemIcon itemId={s.itemId} size={24} />
                            <span className="font-bold">
                              {def?.name} ({s.qty}x)
                            </span>
                          </div>
                          <span className="font-extrabold text-[#1D4934] tabular-nums">
                            {formatRupiah(est)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[#473223]">
                  Masukkan dari Kantong
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {state.inventory.map((slot, idx) => {
                    if (!slot) return null;
                    const def = ITEMS[slot.itemId];
                    if (!def || def.category === "tool" || !def.sellPrice) return null;
                    const est = Math.round(def.sellPrice * slot.qty * 1.1);
                    return (
                      <div
                        key={`${slot.itemId}_${idx}`}
                        className="flex items-center justify-between gap-2 rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-2.5"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <ItemIcon itemId={slot.itemId} size={26} />
                          <div className="min-w-0">
                            <p className="font-bold truncate">
                              {def.name} ({slot.qty}x)
                            </p>
                            <p className="text-xs text-[#1D4934] tabular-nums">Estimasi {formatRupiah(est)}</p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDepositShipping(idx)}
                          className="min-h-11 shrink-0 rounded-lg bg-[#245A40] px-3 text-xs font-extrabold text-[#FBF6EC] hover:bg-[#1D4934] transition-colors"
                        >
                          Titip
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* === PAPAN MISI BALAI DESA === */}
          {modal === "quests" && (
            <div className="space-y-3">
              <p className="text-xs text-[#543E2D]">
                Pesanan warga Desa Embun diperbarui setiap pagi. Menyelesaikan pesanan memberikan upah Rupiah dan menambah keakraban warga.
              </p>
              {state.quests.map((q) => {
                const have = countItem(state.inventory, q.itemId);
                const ready = !q.completed && have >= q.requiredQty;
                return (
                  <div
                    key={q.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="shrink-0 rounded-md bg-[#E8D7B5] p-1.5 border border-[#C7A675]">
                        <ItemIcon itemId={q.itemId} size={30} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-extrabold">{q.title}</p>
                        <p className="text-xs text-[#543E2D]">
                          Pemesan: {q.npcName} | Butuh {q.requiredQty} {ITEMS[q.itemId]?.name} (Punya: {have})
                        </p>
                        <p className="text-xs font-bold text-[#1D4934] mt-0.5 tabular-nums">
                          Imbalan: {formatRupiah(q.rewardRupiah)}
                        </p>
                      </div>
                    </div>
                    {q.completed ? (
                      <span className="rounded-lg bg-[#245A40]/15 px-3 py-2 text-xs font-extrabold text-[#1D4934] text-center">
                        Selesai
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!ready}
                        onClick={() => onCompleteQuest(q.id)}
                        className={`min-h-11 shrink-0 rounded-lg px-4 text-xs font-extrabold transition-colors ${
                          ready
                            ? "bg-[#245A40] text-[#FBF6EC] hover:bg-[#1D4934]"
                            : "bg-[#D5C3A1] text-[#6B5744] cursor-not-allowed"
                        }`}
                      >
                        Serahkan
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* === PAPAN PANEN DESA (NEON LIVE LEADERBOARD) === */}
          {modal === "leaderboard" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#543E2D]">
                  Catatan petani aktif dari seluruh Nusantara yang tersimpan langsung di Neon Database.
                </p>
                <button
                  type="button"
                  onClick={() => void loadLeaderboard()}
                  className="min-h-11 shrink-0 rounded-lg border-2 border-[#6D4C33] bg-[#E8D7B5] px-3 text-xs font-bold text-[#231811] hover:bg-[#DFC79F] transition-colors"
                >
                  Muat Ulang
                </button>
              </div>

              {lbState === "loading" && (
                <div className="rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-6 text-center text-sm font-semibold text-[#543E2D]">
                  Mengambil catatan panen desa dari awan...
                </div>
              )}

              {lbState === "error" && (
                <div className="rounded-lg border-2 border-[#9C4327] bg-[#FDF1EC] p-4 text-center space-y-2">
                  <p className="font-bold text-[#82361E]">{lbError}</p>
                  <button
                    type="button"
                    onClick={() => void loadLeaderboard()}
                    className="min-h-11 rounded-lg bg-[#9C4327] px-4 text-xs font-bold text-[#FBF6EC]"
                  >
                    Coba Lagi
                  </button>
                </div>
              )}

              {lbState === "ready" && lbEntries.length === 0 && (
                <div className="rounded-lg border-2 border-dashed border-[#B79462] bg-[#FBF4E4] p-6 text-center text-[#543E2D]">
                  Belum ada catatan panen yang tersimpan. Jadilah petani pertama yang menjual panen dan tidur di Dipan!
                </div>
              )}

              {lbState === "ready" && lbEntries.length > 0 && (
                <div className="overflow-x-auto rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4]">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-[#2C1F17] text-[#F4E7CF]">
                      <tr>
                        <th className="px-3 py-2">#</th>
                        <th className="px-3 py-2">Petani</th>
                        <th className="px-3 py-2">Hari / Musim</th>
                        <th className="px-3 py-2 text-right">Total Panen</th>
                        <th className="px-3 py-2 text-right">Hasil Jual</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#DFC79F]">
                      {lbEntries.map((row, idx) => (
                        <tr key={`${row.farmerName}_${idx}`} className="hover:bg-[#F3E4C6]">
                          <td className="px-3 py-2 font-extrabold tabular-nums">{idx + 1}</td>
                          <td className="px-3 py-2">
                            <div className="font-bold">{row.farmerName}</div>
                            <div className="text-[11px] text-[#543E2D]">{row.villageName}</div>
                          </td>
                          <td className="px-3 py-2 tabular-nums">
                            Hari {row.dayNumber} ({SEASONS[row.season]?.name || row.season})
                          </td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {row.cropsHarvested} panen, {row.fishCaught} ikan
                          </td>
                          <td className="px-3 py-2 text-right font-extrabold text-[#1D4934] tabular-nums">
                            {formatRupiah(row.totalEarned)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* === PROFIL PETANI & SIMPAN NEON === */}
          {modal === "profile" && (
            <div className="space-y-4">
              <div className="rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase text-[#543E2D]">Sesi Aktif</p>
                  <p className="text-base font-extrabold">
                    {state.farmerName} ({state.villageName})
                  </p>
                  <p className="text-xs text-[#543E2D]">
                    Status awan:{" "}
                    {syncStatus === "saving"
                      ? "Menyimpan ke Neon..."
                      : syncStatus === "error"
                        ? "Gagal tersinkron, coba simpan manual."
                        : lastSavedAt
                          ? `Tersimpan ${new Date(lastSavedAt).toLocaleTimeString("id-ID")}`
                          : "Tersambung ke Neon Cloud"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={syncStatus === "saving"}
                  onClick={() => void onManualSave()}
                  className="min-h-11 shrink-0 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC] hover:bg-[#1D4934] transition-colors"
                >
                  {syncStatus === "saving" ? "Menyimpan..." : "Simpan ke Awan"}
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setProfileTab("klaim");
                    setFormMsg(null);
                  }}
                  className={`min-h-11 flex-1 rounded-lg text-xs font-bold transition-colors ${
                    profileTab === "klaim"
                      ? "bg-[#2C1F17] text-[#F4E7CF]"
                      : "bg-[#E2CFA9] text-[#231811]"
                  }`}
                >
                  {profile?.isGuest ? "Klaim Nama & PIN" : "Perbarui Nama & PIN"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileTab("masuk");
                    setFormMsg(null);
                  }}
                  className={`min-h-11 flex-1 rounded-lg text-xs font-bold transition-colors ${
                    profileTab === "masuk"
                      ? "bg-[#2C1F17] text-[#F4E7CF]"
                      : "bg-[#E2CFA9] text-[#231811]"
                  }`}
                >
                  Lanjut dari Perangkat Lain
                </button>
              </div>

              <form
                className="space-y-3 rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3.5"
                onSubmit={async (e) => {
                  e.preventDefault();
                  setFormBusy(true);
                  setFormMsg(null);
                  const err =
                    profileTab === "klaim"
                      ? await onClaimAccount(inputName, inputVillage, inputPin)
                      : await onSwitchAccount(inputName, inputPin);
                  setFormBusy(false);
                  if (err) {
                    setFormMsg({ type: "err", text: err });
                  } else {
                    setFormMsg({
                      type: "ok",
                      text:
                        profileTab === "klaim"
                          ? "Kode Petani dan PIN berhasil disimpan! Kamu bisa melanjutkan dari HP atau laptop mana saja."
                          : "Berhasil memuat desa milikmu dari Neon Cloud!",
                    });
                    setInputPin("");
                  }
                }}
              >
                <div>
                  <label htmlFor="farmer-name-input" className="block text-xs font-bold text-[#473223] mb-1">
                    Nama Petani (2 sampai 24 karakter)
                  </label>
                  <input
                    id="farmer-name-input"
                    type="text"
                    required
                    minLength={2}
                    maxLength={24}
                    value={inputName}
                    onChange={(e) => setInputName(e.target.value)}
                    placeholder="Contoh: Raka Sawah"
                    className="w-full min-h-11 rounded-lg border-2 border-[#B79462] bg-white px-3 text-sm text-[#231811] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245A40]"
                  />
                </div>

                {profileTab === "klaim" && (
                  <div>
                    <label htmlFor="village-name-input" className="block text-xs font-bold text-[#473223] mb-1">
                      Nama Desa
                    </label>
                    <input
                      id="village-name-input"
                      type="text"
                      maxLength={28}
                      value={inputVillage}
                      onChange={(e) => setInputVillage(e.target.value)}
                      placeholder="Contoh: Desa Embun"
                      className="w-full min-h-11 rounded-lg border-2 border-[#B79462] bg-white px-3 text-sm text-[#231811] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245A40]"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="pin-input" className="block text-xs font-bold text-[#473223] mb-1">
                    PIN Rahasia 4 Angka
                  </label>
                  <input
                    id="pin-input"
                    type="password"
                    inputMode="numeric"
                    pattern="\d{4}"
                    required
                    maxLength={4}
                    value={inputPin}
                    onChange={(e) => setInputPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="4 digit angka"
                    className="w-full min-h-11 rounded-lg border-2 border-[#B79462] bg-white px-3 text-sm text-[#231811] tracking-widest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245A40]"
                  />
                </div>

                {formMsg && (
                  <p
                    className={`rounded-md px-3 py-2 text-xs font-bold ${
                      formMsg.type === "ok"
                        ? "bg-[#245A40]/15 text-[#1D4934]"
                        : "bg-[#9C4327]/15 text-[#82361E]"
                    }`}
                  >
                    {formMsg.text}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={formBusy}
                  className="min-h-11 w-full rounded-lg bg-[#245A40] px-4 text-sm font-extrabold text-[#FBF6EC] hover:bg-[#1D4934] transition-colors"
                >
                  {formBusy
                    ? "Memproses..."
                    : profileTab === "klaim"
                      ? "Simpan Kode Petani & PIN"
                      : "Masuk & Muat Desa"}
                </button>
              </form>
            </div>
          )}

          {/* === DIALOG NPC === */}
          {modal === "npc" && npcDialog && (() => {
            const npc = state.npcs.find((n) => n.id === npcDialog.npcId);
            if (!npc) return null;
            return (
              <div className="space-y-4">
                <div className="flex items-start gap-3 rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-4">
                  <div
                    className="h-14 w-14 shrink-0 rounded-lg border-2 border-[#2C1F17] flex items-center justify-center text-lg font-extrabold text-[#FBF6EC]"
                    style={{ backgroundColor: npc.shirtColor }}
                  >
                    {npc.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-extrabold">{npc.name}</p>
                      <span className="rounded bg-[#E2CFA9] px-2 py-0.5 text-xs font-bold text-[#473223]">
                        {npc.role}
                      </span>
                    </div>
                    <p className="text-xs font-bold text-[#9C4327]">
                      Keakraban: {Math.floor(npc.hearts)} / 5 Hati
                    </p>
                    <p
                      onClick={() => setTypedChars(npcDialog.line.length)}
                      className="pt-1 text-sm leading-relaxed text-[#231811] cursor-pointer min-h-[2.6rem]"
                      title="Klik untuk tampilkan seluruh kalimat"
                    >
                      {npcDialog.line.slice(0, typedChars)}
                      {typedChars < npcDialog.line.length && (
                        <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-[#245A40] align-middle animate-pulse" />
                      )}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#543E2D]">
                  Tips: Pegang barang di toolbar lalu dekati {npc.name} untuk memberi hadiah. Barang kesukaannya adalah{" "}
                  <strong>{ITEMS[npc.favoriteItem]?.name}</strong>.
                </p>
                <div className="flex flex-wrap gap-2">
                  {npc.id === "bu_sari" && (
                    <button
                      type="button"
                      onClick={() => onOpenModal("warung")}
                      className="min-h-11 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC]"
                    >
                      Buka Warung Bu Sari
                    </button>
                  )}
                  {npc.id === "kang_asep" && (
                    <button
                      type="button"
                      onClick={() => onOpenModal("forge")}
                      className="min-h-11 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC]"
                    >
                      Buka Bengkel Tempa
                    </button>
                  )}
                  {npc.id === "pak_lurah" && (
                    <button
                      type="button"
                      onClick={() => onOpenModal("quests")}
                      className="min-h-11 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC]"
                    >
                      Lihat Papan Misi
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* === KANTONG LENGKAP (18 SLOT) === */}
          {modal === "bag" && (() => {
            const slot = state.inventory[bagSelected];
            const def = slot ? ITEMS[slot.itemId] : null;
            return (
              <div className="space-y-4">
                <p className="text-xs text-[#543E2D]">
                  Baris atas (slot 1 sampai 9) tampil di toolbar cepat. Pilih barang untuk melihat info, menyantap makanan, atau menukarnya ke slot cepat.
                </p>
                <div className="grid grid-cols-6 sm:grid-cols-9 gap-2">
                  {state.inventory.map((s, idx) => (
                    <button
                      key={`inv_${idx}`}
                      type="button"
                      onClick={() => {
                        setBagSelected(idx);
                        if (idx < 9) onSelectHotbar(idx);
                      }}
                      className={`relative flex min-h-12 flex-col items-center justify-center rounded-lg border-2 p-1 transition-colors ${
                        bagSelected === idx
                          ? "border-[#245A40] bg-[#E1EFE6] ring-2 ring-[#245A40]"
                          : "border-[#B79462] bg-[#FBF4E4] hover:bg-[#F1DFBA]"
                      }`}
                    >
                      <span className="absolute top-0.5 left-1 text-[9px] font-bold text-[#6B5744]">
                        {idx < 9 ? idx + 1 : ""}
                      </span>
                      {s && (
                        <>
                          <ItemIcon itemId={s.itemId} size={24} />
                          {ITEMS[s.itemId]?.category !== "tool" && (
                            <span className="absolute bottom-0.5 right-1 text-[10px] font-extrabold tabular-nums">
                              {s.qty}
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  ))}
                </div>

                {slot && def ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3">
                    <div className="flex items-center gap-3">
                      <ItemIcon itemId={slot.itemId} size={34} />
                      <div>
                        <p className="font-extrabold">
                          {def.name} {def.category !== "tool" ? `(${slot.qty}x)` : ""}
                        </p>
                        <p className="text-xs text-[#543E2D]">{def.description}</p>
                        {def.sellPrice && (
                          <p className="text-xs font-bold text-[#1D4934] mt-0.5">
                            Harga jual: {formatRupiah(def.sellPrice)} per buah
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {def.staminaRestore && (
                        <button
                          type="button"
                          onClick={() => onEatSlot(bagSelected)}
                          className="min-h-11 rounded-lg bg-[#245A40] px-3 text-xs font-extrabold text-[#FBF6EC]"
                        >
                          Santap (+{def.staminaRestore} Tenaga)
                        </button>
                      )}
                      {bagSelected >= 9 && (
                        <button
                          type="button"
                          onClick={() => {
                            onSwapBagSlot(bagSelected, 8);
                            setBagSelected(8);
                            onSelectHotbar(8);
                          }}
                          className="min-h-11 rounded-lg bg-[#C98A1A] px-3 text-xs font-extrabold text-[#1E130C]"
                        >
                          Pindah ke Slot 9
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#543E2D]">Slot ini kosong.</p>
                )}
              </div>
            );
          })()}

          {/* === PANDUAN DESA === */}
          {modal === "help" && (
            <div className="space-y-3 text-xs sm:text-sm leading-relaxed">
              <div className="rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3 space-y-1.5">
                <h3 className="font-extrabold text-[#245A40]">Kontrol Permainan</h3>
                <p>
                  <strong>Laptop / PC:</strong> Gerak pakai <code>WASD</code> atau tombol panah. Tekan <code>E</code> atau <code>Spasi</code> (atau klik kiri) untuk mencangkul, menyiram, panen, memancing, dan berinteraksi. Pilih alat cepat dengan angka <code>1</code> sampai <code>9</code>, tekan <code>I</code> untuk Kantong, <code>M</code> untuk suara.
                </p>
                <p>
                  <strong>HP Android / iOS / Tablet:</strong> Geser joystick kiri untuk berjalan, tekan tombol hijau kanan untuk aksi atau tahan saat menarik ikan. Kamu juga bisa langsung ketuk tanah atau bangunan di layar untuk berjalan dan berinteraksi!
                </p>
              </div>
              <div className="rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3 space-y-1.5">
                <h3 className="font-extrabold text-[#245A40]">Semua Elemen Desa Interaktif</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong>Sawah Berundak & Irigasi:</strong> Cangkul tanah, tanam benih, lalu siram dengan Gembor. Petak yang menempel saluran irigasi atau saat hujan Labuh akan basah otomatis tiap pagi!</li>
                  <li><strong>Rumah Limasan:</strong> Masuk lewat pintu depan untuk tidur di Dipan Kelambu (menyimpan progres ke Neon Cloud & ganti hari), masak masakan Nusantara di Tungku Pawon, simpan barang di Peti Kayu Jati, atau seruput Teh Melati.</li>
                  <li><strong>Empang Ikan & Sumur Timba:</strong> Gunakan Pancing Bambu di tepi empang untuk mini-game menangkap Lele, Nila, Gurame, Belut, atau Udang Kali. Isi ulang air Gembor di Sumur Timba.</li>
                  <li><strong>Warung, Bengkel, Leuit, Pos Ronda, Saung:</strong> Beli benih & jual panen di Warung Bu Sari, tempa alat jadi Baja di Bengkel Kang Asep, bunyikan kentongan Pos Ronda untuk melihat Papan Panen Desa, atau rehat di Saung Sawah.</li>
                  <li><strong>Pohon Buah, Ternak & Hama:</strong> Petik Kelapa Muda, Pisang Raja, dan Mangga langsung dari pohonnya. Elus Ayam Kampung & Bebek Sawah agar bertelur besok pagi. Usir Keong Mas & Wereng dengan Arit/Golok!</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
