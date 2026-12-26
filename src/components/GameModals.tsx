"use client";

import React, { useEffect, useState } from "react";
import { AudioSettings, VoiceProfile, gameAudio } from "@/game/audio";
import {
  BUS_TICKET_PRICE,
  COASTAL_MERCHANT_STOCK_IDS,
  COOKING_RECIPES,
  DAYS_PER_SEASON,
  ITEMS,
  MAX_TOOL_LEVEL,
  MOUNT_PRICE,
  REGIONS,
  SEASONS,
  SPECIAL_EVENTS,
  SWORD_RECIPES,
  TOOL_UPGRADES,
  WARUNG_STOCK_IDS,
  formatRupiah,
  getActiveEvent,
} from "@/game/catalog";
import {
  ModalKind,
  countItem,
  getEffectiveForgeRupiah,
  getEffectiveShopPrice,
  getToolNextTier,
} from "@/game/engine";
import { FarmerProfile, GameState, LeaderboardEntry, SceneId, ToolKind } from "@/game/types";
import { TILE_SIZE, getMap } from "@/game/worldGen";
import type { PwaInstallState } from "@/lib/usePwaInstall";
import { EventStarIcon, HorseIcon, InstallAppIcon, SeasonIcon } from "./HudIcons";
import { ItemIcon } from "./ItemIcon";
import { PlayerAvatarCanvas } from "./PlayerAvatarCanvas";

interface GameModalsProps {
  modal: ModalKind;
  state: GameState;
  profile: FarmerProfile | null;
  npcDialog: { npcId: string; line: string } | null;
  syncStatus: "idle" | "saving" | "saved" | "error";
  lastSavedAt: string | null;
  audioSettings: AudioSettings;
  touchMode: boolean;
  pwa: PwaInstallState;
  onToggleTouchMode: () => void;
  onChangeAudio: (next: Partial<AudioSettings>) => void;
  onClose: () => void;
  onOpenModal: (m: ModalKind) => void;
  onBuy: (itemId: string) => void;
  onSell: (slotIndex: number) => void;
  onDepositShipping: (slotIndex: number) => void;
  onCook: (recipeId: string) => void;
  onUpgradeTool: (tool: ToolKind) => void;
  onCraftSword: (swordId: string) => void;
  onCompleteQuest: (questId: string) => void;
  onTransferChest: (dir: "toChest" | "toBag", idx: number) => void;
  onSwapBagSlot: (a: number, b: number) => void;
  onSelectHotbar: (idx: number) => void;
  onEatSlot: (idx: number) => void;
  onRideBus: (dest: "halte" | "pesisir" | "lembah") => void;
  onBuyMount: () => void;
  onToggleMount: () => void;
  onSelectCaveFloor: (floor: number | "exit") => void;
  onManualSave: () => Promise<void>;
  onClaimAccount: (farmerName: string, villageName: string, pin: string) => Promise<string | null>;
  onSwitchAccount: (farmerName: string, pin: string) => Promise<string | null>;
  onSleepNow: () => void;
  onReturnToTitle: () => void;
}

export function GameModals({
  modal,
  state,
  profile,
  npcDialog,
  syncStatus,
  lastSavedAt,
  audioSettings,
  touchMode,
  pwa,
  onToggleTouchMode,
  onChangeAudio,
  onClose,
  onOpenModal,
  onBuy,
  onSell,
  onDepositShipping,
  onCook,
  onUpgradeTool,
  onCraftSword,
  onCompleteQuest,
  onTransferChest,
  onSwapBagSlot,
  onSelectHotbar,
  onEatSlot,
  onRideBus,
  onBuyMount,
  onToggleMount,
  onSelectCaveFloor,
  onManualSave,
  onClaimAccount,
  onSwitchAccount,
  onReturnToTitle,
}: GameModalsProps) {
  const [warungTab, setWarungTab] = useState<"beli" | "jual">("beli");
  const [forgeTab, setForgeTab] = useState<"alat" | "pedang">("alat");
  const [bagSelected, setBagSelected] = useState<number>(state.player.selectedSlot);
  const [mapFocus, setMapFocus] = useState<SceneId>(state.scene);
  const [installMsg, setInstallMsg] = useState<string | null>(null);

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
    if (modal === "leaderboard") void loadLeaderboard();
    if (modal === "map") setMapFocus(state.scene);
    if (modal === "settings") setInstallMsg(null);
    if (modal === "profile") {
      setFormMsg(null);
      setInputPin("");
      setInputName(profile?.isGuest ? "" : profile?.farmerName || "");
      setInputVillage(state.villageName || "Desa Embun");
      setProfileTab(profile?.isGuest ? "klaim" : "masuk");
    }
    if (modal === "bag") setBagSelected(state.player.selectedSlot);
  }, [modal, profile, state.villageName, state.player.selectedSlot, state.scene]);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, onClose]);

  if (!modal) return null;

  const activeEvent = getActiveEvent(state.day, state.season);

  const titleMap: Record<Exclude<ModalKind, null>, string> = {
    warung: "Warung Bu Sari (Kampung Warga)",
    coastal_shop: "Kios Pedagang Pesisir Selatan",
    forge: "Bengkel Pandai Besi Kang Asep",
    cooking: "Tungku Pawon Nusantara",
    chest: "Peti Kayu Jati",
    shipping: "Kotak Penjualan Panen (Auto-Jual Pagi)",
    quests: "Papan Misi Balai Desa",
    leaderboard: "Papan Panen Desa (Live)",
    profile: "Profil Petani & Simpan Awan",
    help: "Panduan Dunia Undak Embun",
    bag: "Kantong Petani (24 Slot)",
    npc: "Obrolan Warga Desa",
    map: "Peta Wilayah Nusantara — Undak Embun",
    settings: "Pengaturan & Menu Desa",
    bus: "Terminal Bus Desa Nusantara",
    stable: "Kandang Kuda Sumbawa",
    cave_elevator: "Lift Gua Tambang Nusantara",
    events: "Kalender Musim & Event Khusus",
  };

  const renderShopList = (stockIds: string[]) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
      {stockIds.map((id) => {
        const item = ITEMS[id];
        const price = getEffectiveShopPrice(state, id);
        const discounted = item.buyPrice && price < item.buyPrice;
        const canAfford = state.rupiah >= price;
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
                <div className="flex items-center gap-1.5">
                  <p className="font-bold text-[#231811] truncate">{item.name}</p>
                  {item.maxStaminaBoost && (
                    <span className="rounded bg-[#7C3AED] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                      +{item.maxStaminaBoost} Max
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#543E2D] line-clamp-2">{item.description}</p>
              </div>
            </div>
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onBuy(id)}
              className={`min-h-11 shrink-0 rounded-lg px-3 py-1.5 text-xs font-extrabold tabular-nums transition-colors ${
                canAfford
                  ? "bg-[#245A40] text-[#FBF6EC] hover:bg-[#1D4934]"
                  : "bg-[#D5C3A1] text-[#6B5744] cursor-not-allowed"
              }`}
            >
              {discounted && (
                <span className="block text-[9px] line-through opacity-75">{formatRupiah(item.buyPrice!)}</span>
              )}
              {formatRupiah(price)}
            </button>
          </div>
        );
      })}
    </div>
  );

  // Relative player dot position inside current region for the World Map
  const currentMap = getMap(state.scene);
  const relX = (state.player.x / (currentMap.width * TILE_SIZE) - 0.5) * 6;
  const relY = (state.player.y / (currentMap.height * TILE_SIZE) - 0.5) * 6;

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
          {/* === PENGATURAN RODA GERIGI (SETTINGS HUB) === */}
          {modal === "settings" && (
            <div className="space-y-4">
              {/* Audio Controls */}
              <div className="rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-[#231811]">Audio & Suara Responsif</h3>
                    <p className="text-xs text-[#543E2D]">
                      Musik dan efek suara otomatis menyesuaikan ruangan, cuaca, pesisir, dan gema Gua Tambang.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onChangeAudio({ muted: !audioSettings.muted })}
                    className={`min-h-10 rounded-lg px-3.5 text-xs font-extrabold transition-colors ${
                      audioSettings.muted
                        ? "bg-[#9C4327] text-[#FBF6EC]"
                        : "bg-[#245A40] text-[#FBF6EC]"
                    }`}
                  >
                    {audioSettings.muted ? "Suara: Bisu" : "Suara: Aktif"}
                  </button>
                </div>

                <div className="space-y-2 pt-1">
                  <label className="flex items-center justify-between gap-3 text-xs font-bold">
                    <span>Volume Musik & Suasana ({Math.round(audioSettings.bgmVolume * 100)}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(audioSettings.bgmVolume * 100)}
                      onChange={(e) => onChangeAudio({ bgmVolume: Number(e.target.value) / 100, muted: false })}
                      className="w-40 accent-[#245A40]"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-3 text-xs font-bold">
                    <span>Volume Efek & Aksi ({Math.round(audioSettings.sfxVolume * 100)}%)</span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(audioSettings.sfxVolume * 100)}
                      onChange={(e) => onChangeAudio({ sfxVolume: Number(e.target.value) / 100, muted: false })}
                      className="w-40 accent-[#245A40]"
                    />
                  </label>
                </div>
              </div>

              {/* Control & Quick Access Navigation */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={onToggleTouchMode}
                  className="min-h-12 rounded-lg border-2 border-[#B79462] bg-[#FBF4E4] px-3 py-2 text-xs font-extrabold hover:bg-[#EFE0C0] transition-colors"
                >
                  Kendali Sentuh: {touchMode ? "Aktif" : "Mati"}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal("profile")}
                  className="min-h-12 rounded-lg border-2 border-[#B79462] bg-[#FBF4E4] px-3 py-2 text-xs font-extrabold hover:bg-[#EFE0C0] transition-colors"
                >
                  Profil & Awan ({syncStatus === "saved" ? "Tersimpan" : syncStatus === "saving" ? "Menyimpan..." : "Lokal"})
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal("leaderboard")}
                  className="min-h-12 rounded-lg border-2 border-[#B79462] bg-[#FBF4E4] px-3 py-2 text-xs font-extrabold hover:bg-[#EFE0C0] transition-colors"
                >
                  Papan Panen Desa
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal("events")}
                  className="min-h-12 rounded-lg border-2 border-[#B79462] bg-[#FBF4E4] px-3 py-2 text-xs font-extrabold hover:bg-[#EFE0C0] transition-colors"
                >
                  Kalender Event
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal("map")}
                  className="min-h-12 rounded-lg border-2 border-[#B79462] bg-[#FBF4E4] px-3 py-2 text-xs font-extrabold hover:bg-[#EFE0C0] transition-colors"
                >
                  Peta Wilayah
                </button>
                <button
                  type="button"
                  onClick={() => onOpenModal("help")}
                  className="min-h-12 rounded-lg border-2 border-[#B79462] bg-[#FBF4E4] px-3 py-2 text-xs font-extrabold hover:bg-[#EFE0C0] transition-colors"
                >
                  Panduan Lengkap
                </button>
              </div>

              {/* PWA Install App Card inside Settings */}
              <div className="rounded-lg border-2 border-[#245A40] bg-[#E3F1E8] p-3.5 space-y-2">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-start gap-2.5">
                    <div className="rounded-lg bg-[#245A40] p-2 text-[#FBF6EC] shrink-0">
                      <InstallAppIcon size={18} />
                    </div>
                    <div>
                      <h3 className="font-extrabold text-[#163A29]">Pasang Undak Embun (Aplikasi PWA)</h3>
                      <p className="text-xs text-[#26503B]">
                        {pwa.isInstalled
                          ? "Aplikasi Undak Embun sudah terpasang dan berjalan layar penuh di perangkatmu!"
                          : pwa.isIos
                            ? "Di Safari iOS: ketuk tombol Bagikan (Share) di bawah lalu pilih 'Tambah ke Layar Utama'."
                            : "Pasang ke layar utama HP, Tablet, atau Desktop agar main lebih cepat, layar penuh, dan siap offline!"}
                      </p>
                    </div>
                  </div>
                  {!pwa.isInstalled && (
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await pwa.installNow();
                        if (res === "accepted") {
                          setInstallMsg("Undak Embun berhasil dipasang ke perangkatmu!");
                        } else if (res === "manual") {
                          setInstallMsg(
                            pwa.isIos
                              ? "Ketuk tombol Bagikan di Safari -> 'Tambah ke Layar Utama'."
                              : "Klik ikon Instal (Install) di bilah alamat browser Chrome/Edge untuk memasang aplikasi.",
                          );
                        }
                      }}
                      className="min-h-11 shrink-0 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC] hover:bg-[#1D4934] transition-colors"
                    >
                      Pasang Sekarang
                    </button>
                  )}
                </div>
                {installMsg && (
                  <p className="rounded bg-white/80 px-2.5 py-1.5 text-xs font-bold text-[#163A29]">{installMsg}</p>
                )}
              </div>

              {/* Save & Return to Scenic Title Menu */}
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={onReturnToTitle}
                  className="min-h-11 rounded-lg border-2 border-[#9C4327] bg-[#FDF1EC] px-4 text-xs font-extrabold text-[#82361E] hover:bg-[#F8D8CC] transition-colors"
                >
                  Simpan &amp; Kembali ke Menu Utama
                </button>
              </div>
            </div>
          )}

          {/* === PETA WILAYAH NUSANTARA (WORLD MAP WITH LIVE CHARACTER MARKER!) === */}
          {modal === "map" && (
            <div className="space-y-3">
              <p className="text-xs text-[#543E2D]">
                Posisi karaktermu ditandai ikon petani bercaping di peta. Ketuk wilayah mana saja untuk melihat panduan jalan dan fasilitasnya.
              </p>

              {/* Illustrated Interactive Regional Map */}
              <div className="relative h-72 sm:h-80 w-full rounded-xl border-2 border-[#6D4C33] overflow-hidden bg-gradient-to-b from-[#335C41] via-[#4D7B46] to-[#236B82]">
                {/* Map Roads, River & Dashed Bus Lines */}
                <svg className="absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none">
                  {/* Northern highland mountains & cave silhouette */}
                  <polygon points="0,0 100,0 100,24 72,30 46,20 20,28 0,20" fill="#2A4236" opacity="0.7" />
                  {/* Coastal Ocean south-east */}
                  <path d="M 65 100 Q 72 68 100 62 L 100 100 Z" fill="#176985" opacity="0.92" />
                  <path d="M 68 100 Q 75 72 100 66" stroke="#E9CE93" strokeWidth="3" fill="none" />

                  {/* Dirt walking paths: Ladang <-> Halte Bus <-> Kampung <-> Hutan <-> Gua */}
                  <line x1="20" y1="60" x2="43" y2="58" stroke="#D9B37C" strokeWidth="2.8" strokeLinecap="round" />
                  <line x1="43" y1="58" x2="65" y2="58" stroke="#D9B37C" strokeWidth="2.8" strokeLinecap="round" />
                  <line x1="20" y1="60" x2="45" y2="30" stroke="#D9B37C" strokeWidth="2.2" strokeLinecap="round" />
                  <line x1="65" y1="58" x2="45" y2="30" stroke="#D9B37C" strokeWidth="2.2" strokeLinecap="round" />
                  <line x1="45" y1="30" x2="46" y2="14" stroke="#94A3B8" strokeWidth="2.2" strokeLinecap="round" />

                  {/* Bus Desa dashed golden routes from dedicated Halte Bus -> Pesisir & Lembah Kabut */}
                  <line x1="43" y1="58" x2="85" y2="74" stroke="#FDE047" strokeWidth="1.6" strokeDasharray="3 2.5" />
                  <line x1="43" y1="58" x2="82" y2="26" stroke="#FDE047" strokeWidth="1.6" strokeDasharray="3 2.5" />
                </svg>

                {/* Region Nodes */}
                {(["ladang", "halte", "kampung", "hutan", "gua", "pesisir", "lembah"] as SceneId[]).map((rid) => {
                  const reg = REGIONS[rid];
                  const isHere = state.scene === rid || (rid === "ladang" && state.scene === "rumah");
                  const isSelected = mapFocus === rid;
                  return (
                    <button
                      key={rid}
                      type="button"
                      onClick={() => setMapFocus(rid)}
                      style={{ left: `${reg.mapX}%`, top: `${reg.mapY}%` }}
                      className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-[10px] sm:text-xs font-extrabold shadow-md border-2 transition-transform hover:scale-105 ${
                        isSelected
                          ? "border-[#FDE047] bg-[#231811] text-[#FDE047] z-20"
                          : isHere
                            ? "border-[#FDE047] bg-[#245A40] text-[#FBF6EC] z-10"
                            : "border-[#F4E7CF]/80 bg-[#2C1F17]/90 text-[#F4E7CF]"
                      }`}
                    >
                      <span className="whitespace-nowrap">
                        {reg.shortName}
                        {rid === "gua" && state.scene === "gua" ? ` Lt.${state.cave.currentFloor}` : ""}
                      </span>
                      {reg.viaBus && (
                        <span className="ml-1 rounded bg-[#C98A1A] px-1 text-[8px] text-[#1E130C]">BUS</span>
                      )}
                    </button>
                  );
                })}

                {/* Live Animated Custom Player Character Avatar Marker! */}
                {(() => {
                  const here = REGIONS[state.scene];
                  const leftPct = Math.max(8, Math.min(92, here.mapX + relX));
                  const topPct = Math.max(10, Math.min(88, here.mapY - 9 + relY));
                  return (
                    <div
                      style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center animate-bounce"
                    >
                      <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#FDE047] bg-[#245A40] shadow-md overflow-hidden">
                        <PlayerAvatarCanvas appearance={state.player.appearance} size={34} />
                      </div>
                      <span className="mt-0.5 rounded bg-[#231811]/95 px-1.5 py-0.5 text-[9px] font-extrabold text-[#FDE047] whitespace-nowrap border border-[#E8B44C]">
                        {state.farmerName.split(" ")[0]}
                      </span>
                    </div>
                  );
                })()}
              </div>

              {/* Selected Region Details Card */}
              <div className="rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="rounded px-2 py-0.5 text-[10px] font-extrabold text-white"
                      style={{ backgroundColor: REGIONS[mapFocus].badgeColor }}
                    >
                      {state.scene === mapFocus ? "Lokasimu Saat Ini" : REGIONS[mapFocus].viaBus ? "Jalur Bus Desa" : "Terhubung Jalan Kaki"}
                    </span>
                    <h3 className="font-extrabold text-[#231811]">{REGIONS[mapFocus].name}</h3>
                  </div>
                  <p className="text-xs text-[#543E2D] mt-1">{REGIONS[mapFocus].description}</p>
                </div>
                <div className="text-[11px] font-bold text-[#473223] shrink-0">
                  {state.scene === "gua" && <p>Gua Lt.{state.cave.currentFloor} (Rekor: Lt.{state.cave.maxFloorReached})</p>}
                  {state.player.mountOwned && <p className="text-[#1D4934]">Kuda: {state.player.mountName} [R]</p>}
                </div>
              </div>
            </div>
          )}

          {/* === TERMINAL BUS DESA === */}
          {modal === "bus" && (
            <div className="space-y-3">
              <div className="rounded-lg bg-[#E6D4B1] p-3 text-xs text-[#231811]">
                Naik <strong>Bus Desa Nusantara</strong> untuk bertamasya ke wilayah jauh! Ongkos sekali jalan{" "}
                <strong>{formatRupiah(BUS_TICKET_PRICE)}</strong>.
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                {(["halte", "pesisir", "lembah"] as const).map((dest) => {
                  const reg = REGIONS[dest];
                  const isCurrent = state.scene === dest;
                  return (
                    <div
                      key={dest}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3"
                    >
                      <div>
                        <p className="font-extrabold text-[#231811]">{reg.name}</p>
                        <p className="text-xs text-[#543E2D]">{reg.description}</p>
                      </div>
                      <button
                        type="button"
                        disabled={isCurrent || state.rupiah < BUS_TICKET_PRICE}
                        onClick={() => onRideBus(dest)}
                        className={`min-h-11 shrink-0 rounded-lg px-4 text-xs font-extrabold transition-colors ${
                          isCurrent
                            ? "bg-[#D5C3A1] text-[#6B5744] cursor-default"
                            : state.rupiah >= BUS_TICKET_PRICE
                              ? "bg-[#245A40] text-[#FBF6EC] hover:bg-[#1D4934]"
                              : "bg-[#D5C3A1] text-[#6B5744] cursor-not-allowed"
                        }`}
                      >
                        {isCurrent ? "Sedang Di Sini" : `Naik Bus (${formatRupiah(BUS_TICKET_PRICE)})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* === KANDANG KUDA SUMBAWA (MOUNT) === */}
          {modal === "stable" && (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-4">
                <div className="rounded-lg bg-[#8B4513] p-3 text-[#FDE68A] shrink-0">
                  <HorseIcon size={28} />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-extrabold">Kuda Sumbawa &ldquo;{state.player.mountName}&rdquo;</h3>
                  <p className="text-xs text-[#543E2D] leading-relaxed">
                    Kuda lokal Nusantara yang lincah dan tangguh. Menungganginya meningkatkan kecepatan jelajah hingga{" "}
                    <strong>+55%</strong> di seluruh wilayah terbuka (Lahan Sawah, Kampung Warga, Hutan Bambu, Pesisir, dan Lembah Kabut)!
                  </p>
                </div>
              </div>
              {state.player.mountOwned ? (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-lg bg-[#245A40]/15 p-3">
                  <p className="text-xs font-bold text-[#1D4934]">
                    {state.player.mountName} sudah menjadi milikmu! Tekan tombol <code>R</code> atau ikon Kuda di HUD kapan saja.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleMount();
                      onClose();
                    }}
                    className="min-h-11 shrink-0 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC]"
                  >
                    {state.player.mounted ? "Turun dari Kuda" : `Naiki ${state.player.mountName}`}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={state.rupiah < MOUNT_PRICE}
                  onClick={() => {
                    onBuyMount();
                    onClose();
                  }}
                  className={`min-h-12 w-full rounded-lg text-sm font-extrabold transition-colors ${
                    state.rupiah >= MOUNT_PRICE
                      ? "bg-[#245A40] text-[#FBF6EC] hover:bg-[#1D4934]"
                      : "bg-[#D5C3A1] text-[#6B5744] cursor-not-allowed"
                  }`}
                >
                  Adopsi Kuda Sumbawa — {formatRupiah(MOUNT_PRICE)}
                </button>
              )}
            </div>
          )}

          {/* === LIFT GUA TAMBANG (ELEVATOR CHECKPOINTS — NO ORE SPOILERS!) === */}
          {modal === "cave_elevator" && (
            <div className="space-y-4">
              <p className="text-xs text-[#543E2D]">
                Setiap kelipatan 5 lantai yang berhasil kamu capai akan membuka perhentian Lift Tambang. Rekor terdalammu saat ini:{" "}
                <strong>Lantai {state.cave.maxFloorReached}</strong>.
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {[1, 5, 10, 15, 20, 25].map((fl) => {
                  const unlocked = fl === 1 || fl <= state.cave.maxFloorReached;
                  return (
                    <button
                      key={fl}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => {
                        onSelectCaveFloor(fl);
                        onClose();
                      }}
                      className={`min-h-12 rounded-lg border-2 text-xs font-extrabold transition-colors ${
                        unlocked
                          ? "border-[#245A40] bg-[#245A40] text-[#FBF6EC] hover:bg-[#1D4934]"
                          : "border-[#C7A675] bg-[#E2CFA9] text-[#7D664E] cursor-not-allowed"
                      }`}
                    >
                      {unlocked ? `Lantai ${fl}` : `Lt.${fl} (Terkunci)`}
                    </button>
                  );
                })}
              </div>
              {state.scene === "gua" && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectCaveFloor("exit");
                    onClose();
                  }}
                  className="min-h-11 w-full rounded-lg border-2 border-[#6D4C33] bg-[#E8D7B5] text-xs font-extrabold text-[#231811] hover:bg-[#DFC79F]"
                >
                  Naik Keluar ke Hutan Bambu
                </button>
              )}
            </div>
          )}

          {/* === KALENDER EVENT KHUSUS === */}
          {modal === "events" && (
            <div className="space-y-3">
              {activeEvent && (
                <div className="rounded-lg border-2 border-[#D97706] bg-[#FEF3C7] p-3.5 space-y-1">
                  <div className="flex items-center gap-2 text-[#B45309] font-extrabold text-xs uppercase">
                    <EventStarIcon size={15} />
                    <span>Sedang Berlangsung Hari Ini!</span>
                  </div>
                  <h3 className="text-base font-extrabold text-[#231811]">{activeEvent.name}</h3>
                  <p className="text-xs text-[#473223]">{activeEvent.description}</p>
                  <p className="text-xs font-extrabold text-[#1D4934] pt-0.5">{activeEvent.bonusText}</p>
                </div>
              )}

              <p className="text-xs text-[#543E2D]">
                Setiap musim Pranata Mangsa berlangsung selama {DAYS_PER_SEASON} hari. Catat jadwal event khusus Nusantara berikut:
              </p>
              <div className="space-y-2">
                {SPECIAL_EVENTS.map((ev) => {
                  const isToday = activeEvent?.id === ev.id;
                  return (
                    <div
                      key={ev.id}
                      className={`rounded-lg border-2 p-3 flex items-start gap-3 ${
                        isToday ? "border-[#245A40] bg-[#E3F1E8]" : "border-[#C7A675] bg-[#FBF4E4]"
                      }`}
                    >
                      <div className="rounded-md bg-[#2C1F17] p-2 shrink-0">
                        <SeasonIcon season={ev.season} size={20} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-extrabold">{ev.name}</span>
                          <span className="rounded bg-[#E2CFA9] px-1.5 py-0.5 text-[10px] font-bold text-[#473223]">
                            {SEASONS[ev.season].name} — Hari ke-{ev.dayInSeason}
                          </span>
                        </div>
                        <p className="text-xs text-[#543E2D] mt-0.5">{ev.description}</p>
                        <p className="text-xs font-bold text-[#1D4934] mt-0.5">{ev.bonusText}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* === WARUNG BU SARI & PEDAGANG PESISIR === */}
          {(modal === "warung" || modal === "coastal_shop") && (
            <>
              {activeEvent?.shopDiscount && (
                <div className="rounded-lg bg-[#FEF3C7] border border-[#D97706] px-3 py-2 text-xs font-extrabold text-[#92400E]">
                  Event {activeEvent.name}: Diskon {Math.round(activeEvent.shopDiscount * 100)}% semua barang hari ini!
                </div>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setWarungTab("beli")}
                  className={`min-h-11 flex-1 rounded-lg font-bold transition-colors ${
                    warungTab === "beli" ? "bg-[#245A40] text-[#FBF6EC]" : "bg-[#E2CFA9] text-[#231811]"
                  }`}
                >
                  Beli Barang & Buah Stamina
                </button>
                <button
                  type="button"
                  onClick={() => setWarungTab("jual")}
                  className={`min-h-11 flex-1 rounded-lg font-bold transition-colors ${
                    warungTab === "jual" ? "bg-[#245A40] text-[#FBF6EC]" : "bg-[#E2CFA9] text-[#231811]"
                  }`}
                >
                  Jual Cepat dari Kantong
                </button>
              </div>

              {warungTab === "beli" ? (
                renderShopList(modal === "coastal_shop" ? COASTAL_MERCHANT_STOCK_IDS : WARUNG_STOCK_IDS)
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-[#543E2D]">
                    Jual cepat membayar tunai sekarang. Untuk bonus +10 persen setiap pagi, simpan hasil panen di Kotak Penjualan depan Rumah Limasan.
                  </p>
                  {state.inventory.every((s) => !s || ITEMS[s.itemId]?.category === "tool" || !ITEMS[s.itemId]?.sellPrice) ? (
                    <div className="rounded-lg border-2 border-dashed border-[#B79462] bg-[#FBF4E4] p-6 text-center text-[#543E2D]">
                      Belum ada hasil panen, ikan, atau mineral yang bisa dijual di kantongmu.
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
                              className="min-h-11 shrink-0 rounded-lg bg-[#C98A1A] px-3 text-xs font-extrabold text-[#1E130C] hover:bg-[#B47A14]"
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

          {/* === BENGKEL PANDAI BESI KANG ASEP (ORE TOOL UPGRADES + SWORD FORGING!) === */}
          {modal === "forge" && (
            <>
              {activeEvent?.forgeDiscount && (
                <div className="rounded-lg bg-[#EDE9FE] border border-[#7C3AED] px-3 py-2 text-xs font-extrabold text-[#5B21B6]">
                  Event {activeEvent.name}: Diskon {Math.round(activeEvent.forgeDiscount * 100)}% biaya Rupiah tempa hari ini!
                </div>
              )}

              {/* Live Ore Stock Strip */}
              <div className="flex flex-wrap gap-2 rounded-lg bg-[#E6D4B1] px-3 py-2 text-[11px] font-bold text-[#231811]">
                <span>Batu Bara: {countItem(state.inventory, "batu_bara")}</span>
                <span>• Tembaga: {countItem(state.inventory, "bijih_tembaga")}</span>
                <span>• Besi: {countItem(state.inventory, "bijih_besi")}</span>
                <span>• Emas: {countItem(state.inventory, "bijih_emas")}</span>
                <span>• Pamor: {countItem(state.inventory, "bijih_pamor")}</span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setForgeTab("alat")}
                  className={`min-h-11 flex-1 rounded-lg font-bold transition-colors ${
                    forgeTab === "alat" ? "bg-[#245A40] text-[#FBF6EC]" : "bg-[#E2CFA9] text-[#231811]"
                  }`}
                >
                  Tingkatkan Alat Tani (Lv.1-5)
                </button>
                <button
                  type="button"
                  onClick={() => setForgeTab("pedang")}
                  className={`min-h-11 flex-1 rounded-lg font-bold transition-colors ${
                    forgeTab === "pedang" ? "bg-[#245A40] text-[#FBF6EC]" : "bg-[#E2CFA9] text-[#231811]"
                  }`}
                >
                  Tempa Pedang & Senjata
                </button>
              </div>

              {forgeTab === "alat" ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {TOOL_UPGRADES.map((u) => {
                    const lv = state.toolLevels[u.tool];
                    const isMax = lv >= MAX_TOOL_LEVEL;
                    const tier = getToolNextTier(lv);
                    const rCost = tier ? getEffectiveForgeRupiah(state, tier.rupiahCost) : 0;
                    const haveOre = tier ? countItem(state.inventory, tier.ore.itemId) : 0;
                    const haveCoal = countItem(state.inventory, "batu_bara");
                    const ok =
                      !isMax &&
                      Boolean(tier) &&
                      state.rupiah >= rCost &&
                      haveOre >= tier!.ore.qty &&
                      haveCoal >= tier!.coalQty;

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
                                Lv.{lv}/{MAX_TOOL_LEVEL}
                              </span>
                            </div>
                            <p className="text-xs text-[#543E2D] mt-0.5">{u.benefit}</p>
                          </div>
                        </div>
                        {isMax || !tier ? (
                          <div className="rounded-md bg-[#245A40]/15 px-2.5 py-2 text-center text-xs font-bold text-[#1D4934]">
                            Tempaan Tertinggi (Pamor Meteor)
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#DFC79F]">
                            <div className="text-[11px] font-semibold text-[#473223] leading-snug">
                              <div className="font-extrabold text-[#245A40]">Ke Tingkat {tier.tierName}</div>
                              <div className="tabular-nums">
                                {formatRupiah(rCost)} | {tier.ore.qty} {ITEMS[tier.ore.itemId].name} | {tier.coalQty} Batu Bara
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={!ok}
                              onClick={() => onUpgradeTool(u.tool)}
                              className={`min-h-11 shrink-0 rounded-lg px-3 text-xs font-extrabold transition-colors ${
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
              ) : (
                <div className="space-y-2.5">
                  <p className="text-xs text-[#543E2D]">
                    Setiap pedang memiliki daya serang (ATK) dan peluang kritikal sesuai bahan logam pembuatnya.
                  </p>
                  {SWORD_RECIPES.map((rec) => {
                    const item = ITEMS[rec.itemId];
                    const ws = item.weaponStats!;
                    const rCost = getEffectiveForgeRupiah(state, rec.rupiahCost);
                    const hasMats = rec.materials.every((m) => countItem(state.inventory, m.itemId) >= m.qty);
                    const ok = state.rupiah >= rCost && hasMats;
                    return (
                      <div
                        key={rec.itemId}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="shrink-0 rounded-md bg-[#E8D7B5] p-1.5 border border-[#C7A675]">
                            <ItemIcon itemId={rec.itemId} size={32} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-extrabold">{item.name}</p>
                              <span className="rounded bg-[#9C4327] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                {ws.attack} ATK
                              </span>
                              <span className="rounded bg-[#2C1F17] px-1.5 py-0.5 text-[10px] font-bold text-[#FDE047]">
                                Crit {Math.round(ws.critChance * 100)}%
                              </span>
                              <span className="rounded bg-[#E2CFA9] px-1.5 py-0.5 text-[10px] font-bold text-[#473223]">
                                Bahan: {ws.material}
                              </span>
                            </div>
                            <p className="text-xs text-[#543E2D] mt-0.5">{item.description}</p>
                            <div className="mt-1 flex flex-wrap gap-1.5">
                              <span className="rounded bg-[#2C1F17]/10 px-2 py-0.5 text-[11px] font-bold">
                                {formatRupiah(rCost)}
                              </span>
                              {rec.materials.map((m) => {
                                const have = countItem(state.inventory, m.itemId);
                                return (
                                  <span
                                    key={m.itemId}
                                    className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                                      have >= m.qty ? "bg-[#245A40]/15 text-[#1D4934]" : "bg-[#9C4327]/15 text-[#82361E]"
                                    }`}
                                  >
                                    {ITEMS[m.itemId].name}: {have}/{m.qty}
                                  </span>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={!ok}
                          onClick={() => onCraftSword(rec.itemId)}
                          className={`min-h-11 shrink-0 rounded-lg px-4 text-xs font-extrabold transition-colors ${
                            ok
                              ? "bg-[#245A40] text-[#FBF6EC] hover:bg-[#1D4934]"
                              : "bg-[#D5C3A1] text-[#6B5744] cursor-not-allowed"
                          }`}
                        >
                          Tempa Pedang
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* === TUNGKU PAWON (COOKING) === */}
          {modal === "cooking" && (
            <div className="space-y-2.5">
              <p className="text-xs text-[#543E2D]">
                Olah hasil panen sawah, ikan empang, dan pucuk teh Lembah Kabut menjadi masakan Nusantara pemulih Tenaga & Darah.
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
                      className={`min-h-11 shrink-0 rounded-lg px-4 text-xs font-extrabold transition-colors ${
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

          {/* === PETI KAYU JATI (CHEST — 24 SLOTS) === */}
          {modal === "chest" && (
            <div className="space-y-4">
              <p className="text-xs text-[#543E2D]">
                Ketuk atau klik barang untuk memindahkan antara Peti Kayu Jati dan Kantong Petani.
              </p>
              <div>
                <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[#473223]">
                  Isi Peti Kayu Jati
                </h3>
                <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
                  {state.chest.map((slot, idx) => (
                    <button
                      key={`chest_${idx}`}
                      type="button"
                      disabled={!slot}
                      onClick={() => onTransferChest("toBag", idx)}
                      title={slot ? `${ITEMS[slot.itemId]?.name} (${slot.qty})` : "Slot kosong"}
                      className={`relative flex min-h-12 flex-col items-center justify-center rounded-lg border-2 p-1 transition-colors ${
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
                <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
                  {state.inventory.map((slot, idx) => {
                    const isTool = slot && ITEMS[slot.itemId]?.category === "tool";
                    return (
                      <button
                        key={`bag_${idx}`}
                        type="button"
                        disabled={!slot || Boolean(isTool)}
                        onClick={() => onTransferChest("toChest", idx)}
                        title={slot ? `${ITEMS[slot.itemId]?.name}` : "Slot kosong"}
                        className={`relative flex min-h-12 flex-col items-center justify-center rounded-lg border-2 p-1 transition-colors ${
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

          {/* === KOTAK PENJUALAN PANEN (SHIPPING BOX — AUTO-SELL EVERY MORNING) === */}
          {modal === "shipping" && (
            <div className="space-y-4">
              <div className="rounded-lg bg-[#E6D4B1] p-3 text-xs text-[#231811]">
                Masukkan hasil panen, ikan, telur, atau permata ke <strong>Kotak Penjualan</strong> ini. Setiap pagi saat kamu bangun tidur (06:00), seluruh isi kotak <strong>terjual otomatis</strong> dengan bonus koperasi <strong>+10%</strong>!
              </div>
              <div>
                <h3 className="mb-1.5 text-xs font-extrabold uppercase tracking-wide text-[#473223]">
                  Isi Kotak Penjualan (Terjual Otomatis Besok Pagi)
                </h3>
                {state.shippingBin.length === 0 ? (
                  <p className="rounded-lg border-2 border-dashed border-[#B79462] bg-[#FBF4E4] p-4 text-center text-xs text-[#543E2D]">
                    Kotak masih kosong. Masukkan barang dari kantong di bawah sebelum tidur malam ini.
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
                          <span className="font-extrabold text-[#1D4934] tabular-nums">{formatRupiah(est)}</span>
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
                          className="min-h-11 shrink-0 rounded-lg bg-[#245A40] px-3 text-xs font-extrabold text-[#FBF6EC] hover:bg-[#1D4934]"
                        >
                          Masukkan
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
                Pesanan warga Kampung Embun diperbarui setiap pagi.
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

          {/* === PAPAN PANEN DESA (LEADERBOARD) === */}
          {modal === "leaderboard" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-[#543E2D]">
                  Catatan petani aktif Nusantara yang tersimpan langsung di Neon Database.
                </p>
                <button
                  type="button"
                  onClick={() => void loadLeaderboard()}
                  className="min-h-11 shrink-0 rounded-lg border-2 border-[#6D4C33] bg-[#E8D7B5] px-3 text-xs font-bold text-[#231811]"
                >
                  Muat Ulang
                </button>
              </div>
              {lbState === "loading" && (
                <div className="rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-6 text-center text-sm font-semibold text-[#543E2D]">
                  Mengambil catatan panen desa...
                </div>
              )}
              {lbState === "error" && (
                <div className="rounded-lg border-2 border-[#9C4327] bg-[#FDF1EC] p-4 text-center space-y-2">
                  <p className="font-bold text-[#82361E]">{lbError}</p>
                </div>
              )}
              {lbState === "ready" && lbEntries.length === 0 && (
                <div className="rounded-lg border-2 border-dashed border-[#B79462] bg-[#FBF4E4] p-6 text-center text-[#543E2D]">
                  Belum ada catatan panen yang tersimpan.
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

          {/* === PROFIL & SIMPAN AWAN === */}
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
                        ? "Tersimpan lokal, coba simpan awan."
                        : lastSavedAt
                          ? `Tersimpan ${new Date(lastSavedAt).toLocaleTimeString("id-ID")}`
                          : "Tersambung ke Neon Cloud"}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={syncStatus === "saving"}
                  onClick={() => void onManualSave()}
                  className="min-h-11 shrink-0 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC]"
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
                  className={`min-h-11 flex-1 rounded-lg text-xs font-bold ${
                    profileTab === "klaim" ? "bg-[#2C1F17] text-[#F4E7CF]" : "bg-[#E2CFA9] text-[#231811]"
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
                  className={`min-h-11 flex-1 rounded-lg text-xs font-bold ${
                    profileTab === "masuk" ? "bg-[#2C1F17] text-[#F4E7CF]" : "bg-[#E2CFA9] text-[#231811]"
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
                  if (err) setFormMsg({ type: "err", text: err });
                  else {
                    setFormMsg({
                      type: "ok",
                      text:
                        profileTab === "klaim"
                          ? "Kode Petani dan PIN berhasil disimpan!"
                          : "Berhasil memuat desa milikmu dari Neon Cloud!",
                    });
                    setInputPin("");
                  }
                }}
              >
                <div>
                  <label htmlFor="farmer-name-input" className="block text-xs font-bold text-[#473223] mb-1">
                    Nama Petani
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
                    className="w-full min-h-11 rounded-lg border-2 border-[#B79462] bg-white px-3 text-sm text-[#231811]"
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
                      className="w-full min-h-11 rounded-lg border-2 border-[#B79462] bg-white px-3 text-sm text-[#231811]"
                    />
                  </div>
                )}
                <div>
                  <label htmlFor="pin-input" className="block text-xs font-bold text-[#473223] mb-1">
                    PIN 4 Angka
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
                    className="w-full min-h-11 rounded-lg border-2 border-[#B79462] bg-white px-3 text-sm text-[#231811] tracking-widest"
                  />
                </div>
                {formMsg && (
                  <p
                    className={`rounded-md px-3 py-2 text-xs font-bold ${
                      formMsg.type === "ok" ? "bg-[#245A40]/15 text-[#1D4934]" : "bg-[#9C4327]/15 text-[#82361E]"
                    }`}
                  >
                    {formMsg.text}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={formBusy}
                  className="min-h-11 w-full rounded-lg bg-[#245A40] px-4 text-sm font-extrabold text-[#FBF6EC]"
                >
                  {formBusy ? "Memproses..." : profileTab === "klaim" ? "Simpan Kode Petani & PIN" : "Masuk & Muat Desa"}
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
                    <p className="text-xs font-bold text-[#9C4327]">Keakraban: {Math.floor(npc.hearts)} / 5 Hati</p>
                    <p
                      onClick={() => setTypedChars(npcDialog.line.length)}
                      className="pt-1 text-sm leading-relaxed text-[#231811] cursor-pointer min-h-[2.6rem]"
                    >
                      {npcDialog.line.slice(0, typedChars)}
                      {typedChars < npcDialog.line.length && (
                        <span className="inline-block w-1.5 h-3.5 ml-0.5 bg-[#245A40] align-middle animate-pulse" />
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  {npc.id === "bu_sari" && (
                    <button type="button" onClick={() => onOpenModal("warung")} className="min-h-11 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC]">
                      Buka Warung Bu Sari
                    </button>
                  )}
                  {npc.id === "kang_asep" && (
                    <button type="button" onClick={() => onOpenModal("forge")} className="min-h-11 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC]">
                      Buka Bengkel Tempa
                    </button>
                  )}
                  {npc.id === "pak_lurah" && (
                    <button type="button" onClick={() => onOpenModal("quests")} className="min-h-11 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC]">
                      Lihat Papan Misi
                    </button>
                  )}
                  {npc.id === "mbah_karso" && (
                    <button type="button" onClick={() => onOpenModal("bus")} className="min-h-11 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC]">
                      Jadwal Bus Desa
                    </button>
                  )}
                </div>
              </div>
            );
          })()}

          {/* === KANTONG LENGKAP (24 SLOT) === */}
          {modal === "bag" && (() => {
            const slot = state.inventory[bagSelected];
            const def = slot ? ITEMS[slot.itemId] : null;
            return (
              <div className="space-y-4">
                <p className="text-xs text-[#543E2D]">
                  Slot 1 sampai 9 tampil di toolbar cepat. Pilih barang untuk melihat statistik pedang, konsumsi makanan/buah stamina, atau pindahkan ke slot cepat.
                </p>
                <div className="grid grid-cols-6 sm:grid-cols-8 gap-2">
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
                          {ITEMS[s.itemId]?.category !== "tool" && ITEMS[s.itemId]?.category !== "weapon" && (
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
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-extrabold">
                            {def.name} {def.category !== "tool" && def.category !== "weapon" ? `(${slot.qty}x)` : ""}
                          </p>
                          {def.weaponStats && (
                            <span className="rounded bg-[#9C4327] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                              {def.weaponStats.attack} ATK | {def.weaponStats.material}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#543E2D]">{def.description}</p>
                        {def.sellPrice && (
                          <p className="text-xs font-bold text-[#1D4934] mt-0.5">
                            Harga jual: {formatRupiah(def.sellPrice)} per buah
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(def.staminaRestore || def.maxStaminaBoost) && (
                        <button
                          type="button"
                          onClick={() => onEatSlot(bagSelected)}
                          className="min-h-11 rounded-lg bg-[#245A40] px-3 text-xs font-extrabold text-[#FBF6EC]"
                        >
                          {def.maxStaminaBoost
                            ? `Konsumsi (+${def.maxStaminaBoost} Max Tenaga)`
                            : `Santap (+${def.staminaRestore} Tenaga)`}
                        </button>
                      )}
                      {bagSelected >= 9 && (
                        <button
                          type="button"
                          onClick={() => {
                            const target = def.category === "weapon" ? 6 : 8;
                            onSwapBagSlot(bagSelected, target);
                            setBagSelected(target);
                            onSelectHotbar(target);
                          }}
                          className="min-h-11 rounded-lg bg-[#C98A1A] px-3 text-xs font-extrabold text-[#1E130C]"
                        >
                          Pasang ke Slot Cepat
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

          {/* === PANDUAN DUNIA UNDAK EMBUN === */}
          {modal === "help" && (
            <div className="space-y-3 text-xs sm:text-sm leading-relaxed">
              <div className="rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3 space-y-1.5">
                <h3 className="font-extrabold text-[#245A40]">Kontrol Permainan</h3>
                <p>
                  <strong>Laptop / PC:</strong> Gerak pakai <code>WASD</code>/Panah, <code>E</code>/<code>Spasi</code>/Klik untuk beraksi & menebas pedang, <code>1-9</code> pilih slot, <code>I</code> Kantong, <code>P</code> atau <code>Tab</code> Peta Wilayah, <code>R</code> naik/turun Kuda, <code>M</code> bisukan suara, <code>Esc</code> Pengaturan.
                </p>
                <p>
                  <strong>HP / Tablet (PWA):</strong> Gunakan joystick sentuh, tombol Aksi, atau ketuk langsung petak/objek di layar.
                </p>
              </div>
              <div className="rounded-lg border-2 border-[#C7A675] bg-[#FBF4E4] p-3 space-y-1.5">
                <h3 className="font-extrabold text-[#245A40]">Jelajah Wilayah & Petualangan</h3>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong>Lahan & Sawahmu:</strong> Rawat sawah berundak, ternak, dan masukkan hasil panen ke <strong>Kotak Penjualan</strong> di sebelah rumah agar terjual otomatis setiap pagi. Hanya Slime Sawah yang sesekali muncul di sekitar ladang.</li>
                  <li><strong>Kampung Warga (Jalan ke Timur):</strong> Berjalan ke kanan dari ladang untuk mengunjungi Warung Bu Sari, Bengkel Pandai Besi Kang Asep, Balai Desa, Kandang Kuda Sumbawa, dan Halte Bus Desa.</li>
                  <li><strong>Hutan Bambu & Gua Tambang (Jalan ke Utara):</strong> Masuk ke Gua Tambang bertingkat! Bawa Pedang untuk melawan monster gua dan Belencong untuk menambang beragam bijih logam. Semakin dalam kamu menjelajah, makin langka bijih yang dapat ditemukan!</li>
                  <li><strong>Bus Desa Nusantara:</strong> Berjalan ke timur dari ladang menuju wilayah khusus <strong>Halte Bus Nusantara</strong> (terpisah dari jalan tanah kampung). Klik Mesin Tiket atau Bus untuk menuju <strong>Pesisir Selatan</strong> atau <strong>Lembah Kabut</strong>.</li>
                  <li><strong>Peningkatan Alat, Pedang & Kapasitas Stamina:</strong> Bawa bijih logam ke Bengkel Kang Asep untuk menempa alat hingga tingkat Pamor Meteor dan pedang berdaya serang tinggi. Konsumsi Jamu Keraton atau Buah Dewata untuk menaikkan batas Tenaga Maksimal secara permanen!</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
