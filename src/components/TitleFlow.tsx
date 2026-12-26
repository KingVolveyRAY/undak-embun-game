"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  DEFAULT_APPEARANCE,
  HAIR_COLORS,
  HAIR_STYLE_OPTIONS,
  HAT_OPTIONS,
  PANTS_COLORS,
  SHIRT_COLORS,
  SKIN_PALETTES,
} from "@/game/characterArt";
import { SEASONS, formatRupiah } from "@/game/catalog";
import type { Direction, FarmerProfile, PlayerAppearance, SerializedSave } from "@/game/types";
import { SaveSlotSummary, deleteLocalSaveSlot, listLocalSaveSlots } from "@/lib/saveSlots";
import type { PwaInstallState } from "@/lib/usePwaInstall";
import { InstallAppIcon } from "./HudIcons";
import { PlayerAvatarCanvas } from "./PlayerAvatarCanvas";

export type AppScreenPhase = "boot_loading" | "title" | "new_game" | "load_game" | "entering" | "playing";

export interface NewFarmDraft {
  farmerName: string;
  farmName: string;
  favoriteThing: string;
  appearance: PlayerAppearance;
  cloudPin?: string;
}

interface TitleFlowProps {
  phase: Exclude<AppScreenPhase, "playing">;
  loadProgress: number; // 0..100
  loadMessage: string;
  enteringFarmName?: string;
  enteringAppearance?: PlayerAppearance;
  cloudProfile: FarmerProfile | null;
  cloudSave: SerializedSave | null;
  pwa: PwaInstallState;
  onChangePhase: (next: Exclude<AppScreenPhase, "playing">) => void;
  onStartNewGame: (draft: NewFarmDraft) => Promise<string | null>;
  onLoadLocalSlot: (saveId: string) => void;
  onLoadCloudSession: () => void;
  onCloudLogin: (farmerName: string, pin: string) => Promise<string | null>;
}

const LOADING_TIPS = [
  "Tips Mbah Karso: Petak sawah di tepi saluran irigasi Subak otomatis basah setiap pagi!",
  "Tips Kang Asep: Jelajahi kedalaman Gua Tambang untuk menemukan bijih logam langka.",
  "Tips Bu Sari: Masukkan panen ke Kotak Penjualan depan rumah agar terjual otomatis tiap pagi +10%.",
  "Tips Desa: Naik Bus Desa di selatan Kampung Warga untuk berwisata ke Pesisir Selatan & Lembah Kabut.",
];

/**
 * Full-screen Stardew-Valley-inspired Animated Scenic Nusantara Canvas Backdrop:
 * Morning sky, drifting layered clouds, distant misty volcanoes, emerald terraced hills,
 * soaring birds, and swaying coconut palm silhouettes — completely separate from the gameplay map!
 */
function ScenicTitleBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    const clouds = Array.from({ length: 9 }, (_, i) => ({
      x: (i * 190) % 1400,
      y: 38 + (i % 4) * 34,
      w: 76 + (i % 3) * 38,
      h: 22 + (i % 2) * 10,
      speed: 7 + (i % 4) * 4,
    }));
    const birds = Array.from({ length: 5 }, (_, i) => ({
      x: 120 + i * 240,
      y: 78 + (i % 3) * 28,
      speed: 24 + (i % 3) * 7,
      phase: i * 1.4,
    }));

    const render = (now: number) => {
      const t = now / 1000;
      const canvas = canvasRef.current;
      if (canvas) {
        // Low-res virtual pixel canvas scaled crisply for authentic 16-bit pixel-art charm!
        const vw = 480;
        const vh = 270;
        if (canvas.width !== vw || canvas.height !== vh) {
          canvas.width = vw;
          canvas.height = vh;
        }
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.imageSmoothingEnabled = false;

          // 1. Crisp 16-bit banded morning sky gradient (cerulean -> warm sunrise gold)
          const skyBands = [
            "#2B6CB0",
            "#3B82C4",
            "#549CD6",
            "#78BCE5",
            "#A7D9F0",
            "#D8EEF5",
            "#FBE8B8",
            "#F7D288",
          ];
          const bandH = Math.ceil((vh * 0.68) / skyBands.length);
          skyBands.forEach((col, i) => {
            ctx.fillStyle = col;
            ctx.fillRect(0, i * bandH, vw, bandH + 1);
          });

          // 2. Warm Nusantara Morning Sun with pixel halo
          ctx.fillStyle = "rgba(254, 240, 138, 0.28)";
          ctx.beginPath();
          ctx.arc(vw * 0.78, vh * 0.34, 34, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#FEF08A";
          ctx.beginPath();
          ctx.arc(vw * 0.78, vh * 0.34, 17, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#FFFBEB";
          ctx.beginPath();
          ctx.arc(vw * 0.78, vh * 0.34, 11, 0, Math.PI * 2);
          ctx.fill();

          // 3. Drifting fluffy layered pixel clouds
          for (const c of clouds) {
            const cx = ((c.x * 0.35 + t * c.speed * 0.35) % (vw + 120)) - 60;
            const cy = c.y * 0.62;
            const cw = Math.round(c.w * 0.42);
            const ch = Math.round(c.h * 0.42);
            ctx.fillStyle = "#DCEEF8";
            ctx.fillRect(Math.round(cx), Math.round(cy + 3), cw, ch);
            ctx.fillStyle = "#FFFFFF";
            ctx.fillRect(Math.round(cx + 4), Math.round(cy), cw - 8, ch);
            ctx.fillRect(Math.round(cx + 10), Math.round(cy - 4), Math.max(8, cw - 20), 6);
          }

          // 4. Distant Twin Misty Volcanic Mountains (Gunung Merapi / Bromo vibe!)
          const drawPeak = (px: number, baseY: number, halfW: number, peakH: number, fill: string, hi: string) => {
            ctx.fillStyle = fill;
            ctx.beginPath();
            ctx.moveTo(px - halfW, baseY);
            ctx.lineTo(px - halfW * 0.25, baseY - peakH * 0.78);
            ctx.lineTo(px, baseY - peakH);
            ctx.lineTo(px + halfW * 0.28, baseY - peakH * 0.75);
            ctx.lineTo(px + halfW, baseY);
            ctx.closePath();
            ctx.fill();
            // Sunlit right ridge highlight
            ctx.fillStyle = hi;
            ctx.beginPath();
            ctx.moveTo(px, baseY - peakH);
            ctx.lineTo(px + halfW * 0.28, baseY - peakH * 0.75);
            ctx.lineTo(px + halfW * 0.55, baseY);
            ctx.lineTo(px + halfW * 0.08, baseY);
            ctx.closePath();
            ctx.fill();
          };
          drawPeak(115, 190, 130, 88, "#4A6D8C", "#658BA8");
          drawPeak(335, 192, 150, 98, "#3E6280", "#5B84A3");
          drawPeak(228, 196, 115, 68, "#4F7A78", "#6C9991");

          // Soft valley morning mist ribbon
          ctx.fillStyle = "rgba(244, 249, 252, 0.38)";
          ctx.fillRect(0, 162, vw, 14);
          ctx.fillStyle = "rgba(244, 249, 252, 0.22)";
          ctx.fillRect(0, 152, vw, 10);

          // 5. Midground Cascading Emerald Rice Terrace Hills (Sawah Berundak!)
          ctx.fillStyle = "#3E7B42";
          ctx.beginPath();
          ctx.moveTo(0, vh);
          ctx.lineTo(0, 186);
          ctx.quadraticCurveTo(120, 162, 240, 184);
          ctx.quadraticCurveTo(360, 204, vw, 174);
          ctx.lineTo(vw, vh);
          ctx.closePath();
          ctx.fill();

          // Stepped rice-terrace water glint arcs
          ctx.fillStyle = "#5B9E4B";
          for (let row = 0; row < 4; row++) {
            const ry = 186 + row * 12;
            ctx.fillRect(0, ry, vw, 8);
            ctx.fillStyle = row % 2 === 0 ? "#78B85B" : "#4E8D43";
            ctx.fillRect(0, ry + 8, vw, 4);
            // Tiny sparkling Subak water rim
            ctx.fillStyle = "rgba(186, 230, 253, 0.35)";
            ctx.fillRect(28 + row * 16, ry + 1, 90, 1);
            ctx.fillRect(270 - row * 14, ry + 2, 110, 1);
            ctx.fillStyle = "#5B9E4B";
          }

          // Cozy tiny Rumah Limasan roof silhouettes nestled in the valley
          const drawMiniLimasan = (hx: number, hy: number) => {
            ctx.fillStyle = "#7D351E";
            ctx.fillRect(hx - 8, hy - 5, 16, 4);
            ctx.fillStyle = "#9C4327";
            ctx.fillRect(hx - 5, hy - 8, 10, 3);
            ctx.fillStyle = "#5C3A21";
            ctx.fillRect(hx - 6, hy - 1, 12, 6);
            ctx.fillStyle = "#FDE68A"; // warm glowing window
            ctx.fillRect(hx - 3, hy + 1, 2, 2);
            ctx.fillRect(hx + 2, hy + 1, 2, 2);
          };
          drawMiniLimasan(148, 198);
          drawMiniLimasan(174, 202);
          drawMiniLimasan(318, 194);

          // 6. Foreground Deep Pandan Meadow Framing & Swaying Palm / Bamboo Silhouettes
          ctx.fillStyle = "#265336";
          ctx.beginPath();
          ctx.moveTo(0, vh);
          ctx.lineTo(0, 224);
          ctx.quadraticCurveTo(150, 240, 260, 232);
          ctx.quadraticCurveTo(390, 222, vw, 236);
          ctx.lineTo(vw, vh);
          ctx.closePath();
          ctx.fill();

          const sway = Math.sin(t * 1.4) * 3;
          // Left foreground coconut palm silhouette
          ctx.fillStyle = "#1B3B26";
          ctx.fillRect(16, 152, 7, 118);
          ctx.fillRect(21, 142, 6, 26);
          for (const [dx, dy] of [[-26, -6], [-18, -18], [4, -20], [22, -12], [24, 2]]) {
            ctx.beginPath();
            ctx.moveTo(24, 144);
            ctx.quadraticCurveTo(24 + dx * 0.6 + sway, 140 + dy, 24 + dx + sway, 148 + dy + 8);
            ctx.lineTo(24 + dx * 0.8 + sway, 152 + dy + 6);
            ctx.closePath();
            ctx.fill();
          }

          // Right foreground bamboo grove silhouettes
          for (let b = 0; b < 4; b++) {
            const bx = vw - 14 - b * 11;
            ctx.fillStyle = b % 2 === 0 ? "#1B3B26" : "#224B30";
            ctx.fillRect(bx, 136 + b * 8, 4, 136);
            ctx.fillRect(bx - 6 + sway * 0.5, 142 + b * 8, 14, 4);
            ctx.fillRect(bx - 4 + sway * 0.5, 164 + b * 8, 12, 3);
          }

          // 7. Tiny white soaring valley birds in the upper sky
          ctx.fillStyle = "#FFFFFF";
          for (const b of birds) {
            const bx = Math.round(((b.x * 0.35 + t * b.speed * 0.35) % (vw + 60)) - 30);
            const by = Math.round(b.y * 0.62 + Math.sin(t * 2 + b.phase) * 3);
            const flap = Math.sin(t * 8 + b.phase) > 0 ? -2 : 1;
            ctx.fillRect(bx - 3, by + flap, 3, 1);
            ctx.fillRect(bx, by, 2, 1);
            ctx.fillRect(bx + 2, by + flap, 3, 1);
          }
        }
      }
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pixel-canvas fixed inset-0 h-full w-full object-cover"
      aria-hidden="true"
    />
  );
}

export function TitleFlow({
  phase,
  loadProgress,
  loadMessage,
  enteringFarmName,
  enteringAppearance,
  cloudProfile,
  cloudSave,
  pwa,
  onChangePhase,
  onStartNewGame,
  onLoadLocalSlot,
  onLoadCloudSession,
  onCloudLogin,
}: TitleFlowProps) {
  // Character Creator Form State
  const [farmerName, setFarmerName] = useState("Raka");
  const [farmName, setFarmName] = useState("Embun");
  const [favoriteThing, setFavoriteThing] = useState("Kopi Tubruk");
  const [appearance, setAppearance] = useState<PlayerAppearance>(DEFAULT_APPEARANCE);
  const [previewDirIdx, setPreviewDirIdx] = useState(0);
  const [useCloudPin, setUseCloudPin] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [createBusy, setCreateBusy] = useState(false);
  const [createErr, setCreateErr] = useState<string | null>(null);

  // Load Game Screen State
  const [loadTab, setLoadTab] = useState<"slots" | "cloud">("slots");
  const [localSlots, setLocalSlots] = useState<SaveSlotSummary[]>([]);
  const [loginName, setLoginName] = useState("");
  const [loginPin, setLoginPin] = useState("");
  const [loginBusy, setLoginBusy] = useState(false);
  const [loginErr, setLoginErr] = useState<string | null>(null);
  const [tipIndex, setTipIndex] = useState(0);

  const previewDirs: Direction[] = ["down", "right", "up", "left"];

  useEffect(() => {
    if (phase === "load_game") {
      setLocalSlots(listLocalSaveSlots());
      setLoginErr(null);
    }
    if (phase === "boot_loading" || phase === "entering") {
      setTipIndex(Math.floor(Math.random() * LOADING_TIPS.length));
    }
  }, [phase]);

  const randomizeAppearance = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    setAppearance({
      skinColor: pick(SKIN_PALETTES).hex,
      hairStyle: pick(HAIR_STYLE_OPTIONS).id,
      hairColor: pick(HAIR_COLORS).hex,
      hatStyle: pick(HAT_OPTIONS).id,
      shirtColor: pick(SHIRT_COLORS).hex,
      pantsColor: pick(PANTS_COLORS).hex,
    });
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col overflow-hidden select-none">
      {/* Scenic Animated 16-bit Nusantara Title Canvas (NEVER the live gameplay farm!) */}
      <ScenicTitleBackdrop />

      {/* ===================================================================== */}
      {/* 1. DEDICATED LOADING SCREEN (BOOT & ENTERING WORLD!)                  */}
      {/* ===================================================================== */}
      {(phase === "boot_loading" || phase === "entering") && (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-center bg-[#18100B]/70 backdrop-blur-[2px] p-6 text-[#F4E7CF]">
          <div className="nusantara-panel w-full max-w-md rounded-2xl p-6 text-center space-y-5">
            <div className="space-y-1">
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-[#245A40]">
                Simulasi Pedesaan Nusantara • v2.1
              </p>
              <h1 className="text-3xl font-extrabold tracking-tight text-[#231811]">Undak Embun</h1>
            </div>

            {/* Animated walking pixel farmer mascot on loading screen! */}
            <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-2xl border-2 border-[#C7A675] bg-gradient-to-b from-[#78BCE5] via-[#A7D9F0] to-[#5B9E4B]">
              <PlayerAvatarCanvas
                appearance={enteringAppearance || DEFAULT_APPEARANCE}
                dir="right"
                animated
                size={76}
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-extrabold text-[#231811]">
                {phase === "entering"
                  ? `Menuju Ladang ${enteringFarmName || "Embun"}...`
                  : loadMessage}
              </p>
              <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#6D4C33] bg-[#2C1F17]">
                <div
                  className="h-full bg-gradient-to-r from-[#245A40] via-[#4ADE80] to-[#E8B44C] transition-[width] duration-200"
                  style={{ width: `${Math.max(12, Math.min(100, loadProgress))}%` }}
                />
              </div>
              <p className="text-[11px] font-semibold text-[#5C4533] leading-relaxed">
                {LOADING_TIPS[tipIndex]}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 2. DEDICATED STARDEW-STYLE SCENIC TITLE SCREEN                        */}
      {/* ===================================================================== */}
      {phase === "title" && (
        <div className="relative z-10 flex flex-1 flex-col items-center justify-between px-4 py-8 sm:py-12 safe-top safe-bottom">
          {/* Top-right compact PWA Install recommendation pill */}
          <div className="w-full max-w-4xl flex items-center justify-between">
            <span className="rounded-lg border-2 border-[#6D4C33] bg-[#2C1F17]/90 px-3 py-1 text-[11px] font-extrabold text-[#FDE68A] shadow">
              v2.1 Nusantara
            </span>
            {!pwa.isInstalled && (
              <button
                type="button"
                onClick={() => void pwa.installNow()}
                className="flex items-center gap-1.5 rounded-lg border-2 border-[#E8B44C] bg-[#245A40]/95 px-3 py-1.5 text-xs font-extrabold text-[#FBF6EC] shadow-md hover:bg-[#1D4934] transition-colors"
              >
                <InstallAppIcon size={15} />
                <span>{pwa.isIos ? "Cara Pasang iOS" : "Pasang Aplikasi PWA"}</span>
              </button>
            )}
          </div>

          {/* Center Wooden Carved Title Signboard floating over the open morning sky */}
          <div className="flex flex-col items-center text-center space-y-3 my-auto">
            <div className="relative rounded-2xl border-4 border-[#4A2E1A] bg-gradient-to-b from-[#8C5A32] via-[#754825] to-[#5C361A] px-8 py-5 sm:px-14 sm:py-7 shadow-[0_12px_28px_rgba(18,10,5,0.55),inset_0_2px_0_#C99252]">
              {/* Decorative corner rivets */}
              <span className="absolute top-2 left-2 h-2.5 w-2.5 rounded-full bg-[#3B2314] border border-[#E8B44C]/60" />
              <span className="absolute top-2 right-2 h-2.5 w-2.5 rounded-full bg-[#3B2314] border border-[#E8B44C]/60" />
              <span className="absolute bottom-2 left-2 h-2.5 w-2.5 rounded-full bg-[#3B2314] border border-[#E8B44C]/60" />
              <span className="absolute bottom-2 right-2 h-2.5 w-2.5 rounded-full bg-[#3B2314] border border-[#E8B44C]/60" />

              <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.22em] text-[#FDE68A] drop-shadow">
                Simulasi Bertani &amp; Petualangan Nusantara
              </p>
              <h1 className="mt-1 text-4xl sm:text-6xl font-extrabold tracking-tight text-[#FFF5DC] drop-shadow-[0_4px_0_#3B2314]">
                UNDAK EMBUN
              </h1>
              <p className="mt-1.5 text-xs sm:text-sm font-semibold text-[#F4E7CF]/95">
                Sawah Berundak • Kampung Warga • Gua Tambang • Bus Desa
              </p>
            </div>
          </div>

          {/* Bottom Classic Stardew-Style Wooden Menu Plaques: BARU & MUAT */}
          <div className="w-full max-w-xl space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:gap-5">
              <button
                type="button"
                onClick={() => {
                  setCreateErr(null);
                  onChangePhase("new_game");
                }}
                className="group relative flex flex-col items-center justify-center rounded-xl border-4 border-[#4A2E1A] bg-gradient-to-b from-[#F8ECD4] to-[#E6D1AA] px-4 py-4 sm:py-5 text-[#231811] shadow-[0_8px_18px_rgba(14,9,6,0.48)] hover:-translate-y-0.5 hover:border-[#E8B44C] active:translate-y-0 transition-transform"
              >
                <span className="text-lg sm:text-2xl font-extrabold tracking-tight text-[#245A40]">
                  Baru
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-[#5C4533] mt-0.5">
                  Buat Karakter &amp; Ladang
                </span>
              </button>

              <button
                type="button"
                onClick={() => onChangePhase("load_game")}
                className="group relative flex flex-col items-center justify-center rounded-xl border-4 border-[#4A2E1A] bg-gradient-to-b from-[#F8ECD4] to-[#E6D1AA] px-4 py-4 sm:py-5 text-[#231811] shadow-[0_8px_18px_rgba(14,9,6,0.48)] hover:-translate-y-0.5 hover:border-[#E8B44C] active:translate-y-0 transition-transform"
              >
                <span className="text-lg sm:text-2xl font-extrabold tracking-tight text-[#8C5226]">
                  Muat
                </span>
                <span className="text-[11px] sm:text-xs font-bold text-[#5C4533] mt-0.5">
                  Lanjutkan Simpanan
                </span>
              </button>
            </div>

            <p className="text-center text-[11px] font-bold text-[#FFF5DC] drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
              Adaptif PC, Laptop, Tablet &amp; HP • Simpan Lokal Multi-Slot &amp; Neon Postgres Cloud
            </p>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3A. NEW GAME — CHARACTER CUSTOMIZATION & FARM SETUP (STARDEW STYLE!)  */}
      {/* ===================================================================== */}
      {phase === "new_game" && (
        <div className="relative z-10 flex flex-1 items-center justify-center bg-[#18100B]/50 p-3 sm:p-5 overflow-hidden">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setCreateBusy(true);
              setCreateErr(null);
              const err = await onStartNewGame({
                farmerName: farmerName.trim() || "Raka",
                farmName: farmName.trim() || "Embun",
                favoriteThing: favoriteThing.trim() || "Kopi Tubruk",
                appearance,
                cloudPin: useCloudPin ? newPin : undefined,
              });
              setCreateBusy(false);
              if (err) setCreateErr(err);
            }}
            className="nusantara-panel flex w-full max-w-4xl max-h-[92dvh] flex-col rounded-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-[#2C1F17] px-4 py-2.5 text-[#F6ECDA] border-b-2 border-[#6D4C33]">
              <div>
                <h2 className="text-base font-extrabold">Buat Karakter &amp; Ladang Baru</h2>
                <p className="text-[11px] text-[#D4BE96]">
                  Atur penampilan petanimu, beri nama ladang, dan mulai babak baru di Undak Embun.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChangePhase("title")}
                className="min-h-9 rounded-lg border-2 border-[#6D4C33] bg-[#473223] px-3 text-xs font-extrabold text-[#F4E7CF] hover:bg-[#5A402D]"
              >
                ← Kembali
              </button>
            </div>

            {/* Body */}
            <div className="scroll-lontar flex-1 overflow-y-auto p-3.5 sm:p-4 grid grid-cols-1 md:grid-cols-12 gap-3.5 text-[#231811]">
              {/* Left Column: Live Animated Character Studio */}
              <div className="md:col-span-5 flex flex-col items-center justify-between rounded-xl border-2 border-[#C7A675] bg-[#FBF4E4] p-3.5 space-y-2.5">
                <div className="text-center">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[#245A40]">
                    Pratinjau Karakter
                  </p>
                  <p className="text-sm font-extrabold text-[#231811] truncate max-w-[220px]">
                    {farmerName.trim() || "Petani"}
                  </p>
                  <p className="text-[11px] font-bold text-[#6B4E37]">
                    Ladang {farmName.trim() || "Embun"}
                  </p>
                </div>

                {/* Live Pixel Character Pedestal */}
                <div className="relative flex h-32 w-32 items-center justify-center rounded-2xl border-2 border-[#8C6239] bg-gradient-to-b from-[#87CEEB] via-[#BBE3F4] to-[#68994B] shadow-inner">
                  <PlayerAvatarCanvas
                    appearance={appearance}
                    dir={previewDirs[previewDirIdx]}
                    animated
                    size={104}
                  />
                </div>

                {/* Rotate & Randomize Controls */}
                <div className="flex w-full items-center justify-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPreviewDirIdx((d) => (d + 3) % 4)}
                    className="min-h-8 flex-1 rounded-lg border-2 border-[#B79462] bg-[#EAD7B7] px-2 text-xs font-extrabold hover:bg-[#DFC79F]"
                  >
                    ◀ Putar
                  </button>
                  <button
                    type="button"
                    onClick={randomizeAppearance}
                    className="min-h-8 flex-1 rounded-lg bg-[#C98A1A] px-2 text-xs font-extrabold text-[#1E130C] hover:bg-[#B47A14]"
                  >
                    Acak
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewDirIdx((d) => (d + 1) % 4)}
                    className="min-h-8 flex-1 rounded-lg border-2 border-[#B79462] bg-[#EAD7B7] px-2 text-xs font-extrabold hover:bg-[#DFC79F]"
                  >
                    Putar ▶
                  </button>
                </div>

                {/* Identity Text Fields */}
                <div className="w-full space-y-2 pt-2 border-t border-[#DFC79F]">
                  <div>
                    <label htmlFor="cc-farmer-name" className="block text-[11px] font-extrabold text-[#473223] mb-0.5">
                      Nama Karakter
                    </label>
                    <input
                      id="cc-farmer-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={24}
                      value={farmerName}
                      onChange={(e) => setFarmerName(e.target.value)}
                      placeholder="Contoh: Raka"
                      className="w-full min-h-9 rounded-lg border-2 border-[#B79462] bg-white px-2.5 text-sm font-semibold text-[#231811]"
                    />
                  </div>
                  <div>
                    <label htmlFor="cc-farm-name" className="block text-[11px] font-extrabold text-[#473223] mb-0.5">
                      Nama Ladang (Farm)
                    </label>
                    <div className="flex items-center rounded-lg border-2 border-[#B79462] bg-white overflow-hidden">
                      <span className="bg-[#EAD7B7] px-2.5 py-1.5 text-xs font-extrabold text-[#473223] border-r border-[#C7A675]">
                        Ladang
                      </span>
                      <input
                        id="cc-farm-name"
                        type="text"
                        required
                        minLength={2}
                        maxLength={20}
                        value={farmName}
                        onChange={(e) => setFarmName(e.target.value)}
                        placeholder="Embun"
                        className="w-full min-h-9 px-2.5 text-sm font-semibold text-[#231811] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="cc-fav-thing" className="block text-[11px] font-extrabold text-[#473223] mb-0.5">
                      Hal Favorit
                    </label>
                    <input
                      id="cc-fav-thing"
                      type="text"
                      maxLength={24}
                      value={favoriteThing}
                      onChange={(e) => setFavoriteThing(e.target.value)}
                      placeholder="Contoh: Kopi Tubruk"
                      className="w-full min-h-9 rounded-lg border-2 border-[#B79462] bg-white px-2.5 text-sm font-semibold text-[#231811]"
                    />
                  </div>
                </div>
              </div>

              {/* Right Column: Appearance Customization Palettes */}
              <div className="md:col-span-7 flex flex-col justify-between space-y-3">
                <div className="space-y-2.5 rounded-xl border-2 border-[#C7A675] bg-[#FBF4E4] p-3.5">
                  {/* Skin Tone */}
                  <div>
                    <p className="text-[11px] font-extrabold text-[#473223] mb-1">Warna Kulit</p>
                    <div className="flex flex-wrap gap-2">
                      {SKIN_PALETTES.map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          title={s.label}
                          onClick={() => setAppearance((a) => ({ ...a, skinColor: s.hex }))}
                          className={`h-8 w-8 rounded-lg border-2 transition-transform ${
                            appearance.skinColor === s.hex
                              ? "border-[#245A40] scale-110 ring-2 ring-[#245A40]"
                              : "border-[#6D4C33]"
                          }`}
                          style={{ backgroundColor: s.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Nusantara Headgear */}
                  <div>
                    <p className="text-[11px] font-extrabold text-[#473223] mb-1">Penutup Kepala Nusantara</p>
                    <div className="flex flex-wrap gap-1.5">
                      {HAT_OPTIONS.map((h) => (
                        <button
                          key={h.id}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, hatStyle: h.id }))}
                          className={`min-h-8 rounded-lg border-2 px-2.5 text-xs font-bold transition-colors ${
                            appearance.hatStyle === h.id
                              ? "border-[#245A40] bg-[#245A40] text-[#FBF6EC]"
                              : "border-[#C7A675] bg-[#F4E7CF] text-[#231811] hover:bg-[#E8D7B5]"
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hair Style + Hair Color */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-extrabold text-[#473223]">Gaya &amp; Warna Rambut</p>
                    <div className="flex flex-wrap gap-1.5">
                      {HAIR_STYLE_OPTIONS.map((hs) => (
                        <button
                          key={hs.id}
                          type="button"
                          onClick={() => setAppearance((a) => ({ ...a, hairStyle: hs.id }))}
                          className={`min-h-8 rounded-lg border-2 px-2.5 text-xs font-bold transition-colors ${
                            appearance.hairStyle === hs.id
                              ? "border-[#2C1F17] bg-[#2C1F17] text-[#FDE68A]"
                              : "border-[#C7A675] bg-[#F4E7CF] text-[#231811] hover:bg-[#E8D7B5]"
                          }`}
                        >
                          {hs.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {HAIR_COLORS.map((hc) => (
                        <button
                          key={hc.hex}
                          type="button"
                          title={hc.label}
                          onClick={() => setAppearance((a) => ({ ...a, hairColor: hc.hex }))}
                          className={`h-7 w-7 rounded-full border-2 transition-transform ${
                            appearance.hairColor === hc.hex
                              ? "border-[#245A40] scale-110 ring-2 ring-[#245A40]"
                              : "border-[#6D4C33]"
                          }`}
                          style={{ backgroundColor: hc.hex }}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Shirt & Pants Color Side by Side on Desktop */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div>
                      <p className="text-[11px] font-extrabold text-[#473223] mb-1">Warna Baju</p>
                      <div className="flex flex-wrap gap-1.5">
                        {SHIRT_COLORS.map((sc) => (
                          <button
                            key={sc.hex}
                            type="button"
                            title={sc.label}
                            onClick={() => setAppearance((a) => ({ ...a, shirtColor: sc.hex }))}
                            className={`h-7 w-7 rounded-lg border-2 transition-transform ${
                              appearance.shirtColor === sc.hex
                                ? "border-[#245A40] scale-110 ring-2 ring-[#E8B44C]"
                                : "border-[#6D4C33]"
                            }`}
                            style={{ backgroundColor: sc.hex }}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <p className="text-[11px] font-extrabold text-[#473223] mb-1">Warna Celana</p>
                      <div className="flex flex-wrap gap-1.5">
                        {PANTS_COLORS.map((pc) => (
                          <button
                            key={pc.hex}
                            type="button"
                            title={pc.label}
                            onClick={() => setAppearance((a) => ({ ...a, pantsColor: pc.hex }))}
                            className={`h-7 w-7 rounded-lg border-2 transition-transform ${
                              appearance.pantsColor === pc.hex
                                ? "border-[#245A40] scale-110 ring-2 ring-[#E8B44C]"
                                : "border-[#6D4C33]"
                            }`}
                            style={{ backgroundColor: pc.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Optional Cloud PIN Registration */}
                  <div className="pt-1.5 border-t border-[#DFC79F] space-y-1.5">
                    <label className="flex items-center gap-2 text-xs font-bold text-[#473223] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={useCloudPin}
                        onChange={(e) => setUseCloudPin(e.target.checked)}
                        className="h-4 w-4 accent-[#245A40]"
                      />
                      <span>Buat PIN 4 Angka sekarang (opsional, untuk Simpan Awan lintas HP &amp; PC)</span>
                    </label>
                    {useCloudPin && (
                      <input
                        type="password"
                        inputMode="numeric"
                        pattern="\d{4}"
                        required={useCloudPin}
                        maxLength={4}
                        value={newPin}
                        onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                        placeholder="Masukkan 4 angka PIN rahasia"
                        className="w-full min-h-9 rounded-lg border-2 border-[#B79462] bg-white px-3 text-sm tracking-widest text-[#231811]"
                      />
                    )}
                  </div>
                </div>

                {createErr && (
                  <p className="rounded-lg bg-[#9C4327]/15 px-3 py-2 text-xs font-bold text-[#82361E]">
                    {createErr}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={createBusy}
                  className="min-h-11 w-full rounded-xl bg-[#245A40] px-4 text-sm sm:text-base font-extrabold text-[#FBF6EC] shadow-md hover:bg-[#1D4934] transition-colors"
                >
                  {createBusy
                    ? "Menyiapkan Ladang..."
                    : `Mulai Bertani di Ladang ${farmName.trim() || "Embun"}`}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3B. LOAD GAME — MULTI-SLOT SAVES & NEON CLOUD LOGIN                   */}
      {/* ===================================================================== */}
      {phase === "load_game" && (
        <div className="relative z-10 flex flex-1 items-center justify-center bg-[#18100B]/55 p-3 sm:p-5 overflow-hidden">
          <div className="nusantara-panel flex w-full max-w-2xl max-h-[88dvh] flex-col rounded-2xl overflow-hidden">
            <div className="flex items-center justify-between bg-[#2C1F17] px-4 py-3 text-[#F6ECDA] border-b-2 border-[#6D4C33]">
              <div>
                <h2 className="text-base sm:text-lg font-extrabold">Muat Permainan (Load Save)</h2>
                <p className="text-[11px] text-[#D4BE96]">
                  Pilih ladang tersimpan di perangkat ini atau muat dari akun awan Neon.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onChangePhase("title")}
                className="min-h-10 rounded-lg border-2 border-[#6D4C33] bg-[#473223] px-3 text-xs font-extrabold text-[#F4E7CF] hover:bg-[#5A402D]"
              >
                ← Kembali
              </button>
            </div>

            <div className="scroll-lontar flex-1 overflow-y-auto p-4 space-y-4 text-[#231811]">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setLoadTab("slots")}
                  className={`min-h-11 flex-1 rounded-lg text-xs sm:text-sm font-extrabold transition-colors ${
                    loadTab === "slots" ? "bg-[#245A40] text-[#FBF6EC]" : "bg-[#E2CFA9] text-[#231811]"
                  }`}
                >
                  Daftar Simpanan Ladang
                </button>
                <button
                  type="button"
                  onClick={() => setLoadTab("cloud")}
                  className={`min-h-11 flex-1 rounded-lg text-xs sm:text-sm font-extrabold transition-colors ${
                    loadTab === "cloud" ? "bg-[#245A40] text-[#FBF6EC]" : "bg-[#E2CFA9] text-[#231811]"
                  }`}
                >
                  Masuk Akun Awan (Nama + PIN)
                </button>
              </div>

              {loadTab === "slots" ? (
                <div className="space-y-3">
                  {/* Active Neon Cloud Session Card if present */}
                  {cloudProfile && cloudSave && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border-2 border-[#245A40] bg-[#E3F1E8] p-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="shrink-0 rounded-xl border-2 border-[#245A40] bg-gradient-to-b from-[#A7D9F0] to-[#68994B] p-1">
                          <PlayerAvatarCanvas
                            appearance={cloudSave.player?.appearance || DEFAULT_APPEARANCE}
                            size={54}
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="inline-block rounded bg-[#245A40] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                            Sesi Awan Aktif (Neon)
                          </span>
                          <p className="font-extrabold text-sm sm:text-base truncate mt-0.5">
                            {cloudSave.farmerName} — {cloudSave.farmName ? `Ladang ${cloudSave.farmName}` : cloudSave.villageName}
                          </p>
                          <p className="text-xs font-semibold text-[#26503B] tabular-nums">
                            Hari {cloudSave.day} ({SEASONS[cloudSave.season]?.name}) • {formatRupiah(cloudSave.rupiah)}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={onLoadCloudSession}
                        className="min-h-11 shrink-0 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC] hover:bg-[#1D4934]"
                      >
                        Muat Ladang
                      </button>
                    </div>
                  )}

                  {/* Multi-Slot Local Saves */}
                  {localSlots.length === 0 && !cloudSave ? (
                    <div className="rounded-xl border-2 border-dashed border-[#B79462] bg-[#FBF4E4] p-6 text-center space-y-3">
                      <p className="text-sm font-bold text-[#543E2D]">
                        Belum ada ladang tersimpan di perangkat ini.
                      </p>
                      <button
                        type="button"
                        onClick={() => onChangePhase("new_game")}
                        className="min-h-11 rounded-lg bg-[#245A40] px-5 text-xs font-extrabold text-[#FBF6EC]"
                      >
                        Buat Karakter &amp; Ladang Baru
                      </button>
                    </div>
                  ) : (
                    localSlots.map((slot) => (
                      <div
                        key={slot.saveId}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border-2 border-[#C7A675] bg-[#FBF4E4] p-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="shrink-0 rounded-xl border-2 border-[#8C6239] bg-gradient-to-b from-[#A7D9F0] to-[#68994B] p-1">
                            <PlayerAvatarCanvas appearance={slot.appearance} size={52} />
                          </div>
                          <div className="min-w-0">
                            <p className="font-extrabold text-sm sm:text-base truncate">
                              {slot.farmerName} — Ladang {slot.farmName}
                            </p>
                            <p className="text-xs font-semibold text-[#543E2D] tabular-nums">
                              Hari {slot.day} ({SEASONS[slot.season]?.name || slot.season}) • {formatRupiah(slot.rupiah)}
                            </p>
                            <p className="text-[10px] text-[#7D664E]">
                              Terakhir dimainkan: {new Date(slot.updatedAt).toLocaleString("id-ID")}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              deleteLocalSaveSlot(slot.saveId);
                              setLocalSlots(listLocalSaveSlots());
                            }}
                            className="min-h-10 rounded-lg border-2 border-[#9C4327]/50 bg-[#FDF1EC] px-3 text-xs font-bold text-[#82361E] hover:bg-[#F9DDD2]"
                          >
                            Hapus
                          </button>
                          <button
                            type="button"
                            onClick={() => onLoadLocalSlot(slot.saveId)}
                            className="min-h-10 rounded-lg bg-[#245A40] px-4 text-xs font-extrabold text-[#FBF6EC] hover:bg-[#1D4934]"
                          >
                            Muat
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <form
                  className="space-y-3 rounded-xl border-2 border-[#C7A675] bg-[#FBF4E4] p-4"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setLoginBusy(true);
                    setLoginErr(null);
                    const err = await onCloudLogin(loginName, loginPin);
                    setLoginBusy(false);
                    if (err) setLoginErr(err);
                  }}
                >
                  <p className="text-xs text-[#543E2D]">
                    Masukkan <strong>Nama Petani</strong> dan <strong>PIN 4 Angka</strong> untuk mengambil progres ladangmu dari Neon Postgres Cloud.
                  </p>
                  <div>
                    <label htmlFor="load-cloud-name" className="block text-xs font-bold text-[#473223] mb-1">
                      Nama Petani
                    </label>
                    <input
                      id="load-cloud-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={24}
                      value={loginName}
                      onChange={(e) => setLoginName(e.target.value)}
                      placeholder="Contoh: Bima Sawah"
                      className="w-full min-h-11 rounded-lg border-2 border-[#B79462] bg-white px-3 text-sm text-[#231811]"
                    />
                  </div>
                  <div>
                    <label htmlFor="load-cloud-pin" className="block text-xs font-bold text-[#473223] mb-1">
                      PIN 4 Angka
                    </label>
                    <input
                      id="load-cloud-pin"
                      type="password"
                      inputMode="numeric"
                      pattern="\d{4}"
                      required
                      maxLength={4}
                      value={loginPin}
                      onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                      placeholder="4 digit angka"
                      className="w-full min-h-11 rounded-lg border-2 border-[#B79462] bg-white px-3 text-sm tracking-widest text-[#231811]"
                    />
                  </div>
                  {loginErr && (
                    <p className="rounded-md bg-[#9C4327]/15 px-3 py-2 text-xs font-bold text-[#82361E]">
                      {loginErr}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={loginBusy}
                    className="min-h-11 w-full rounded-lg bg-[#245A40] px-4 text-sm font-extrabold text-[#FBF6EC] hover:bg-[#1D4934]"
                  >
                    {loginBusy ? "Memuat dari Awan..." : "Muat Ladang dari Neon Cloud"}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
