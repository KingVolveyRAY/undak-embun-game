"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { gameAudio } from "@/game/audio";
import { ITEMS, SEASONS, formatGameTime, formatRupiah } from "@/game/catalog";
import {
  EngineEvent,
  ModalKind,
  TargetPrompt,
  buyFromWarung,
  completeQuest,
  cookRecipe,
  createInitialGameState,
  depositShippingBin,
  eatSelectedItem,
  getInteractionPrompt,
  hydrateState,
  performPrimaryAction,
  sellToWarung,
  serializeState,
  swapInventorySlots,
  tickGame,
  transferSlotBetween,
  triggerSleep,
  upgradeTool,
} from "@/game/engine";
import { computeCamera, renderGame } from "@/game/renderer";
import { preloadSprites } from "@/game/spriteLoader";
import { FarmerProfile, FloatingText, GameState, Particle, SerializedSave, ToolKind } from "@/game/types";
import { TILE_SIZE } from "@/game/worldGen";
import { GameModals } from "./GameModals";
import { ItemIcon } from "./ItemIcon";
import { TouchControls } from "./TouchControls";

const LOCAL_BACKUP_KEY = "undak_embun_backup_v1";

export default function UndakEmbunGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<GameState>(createInitialGameState());
  const particlesRef = useRef<Particle[]>([]);
  const floatsRef = useRef<FloatingText[]>([]);
  const nextFloatId = useRef(1);
  const keysRef = useRef<Set<string>>(new Set());
  const touchVecRef = useRef<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const camRef = useRef({ camX: 0, camY: 0, zoom: 2 });
  const startedRef = useRef(false);
  const modalRef = useRef<ModalKind>(null);

  // React HUD snapshot synced cleanly at ~12Hz or on explicit action (zero 60fps React thrashing!)
  const [, setHudTick] = useState(0);
  const [prompt, setPrompt] = useState<TargetPrompt | null>(null);
  const [activeModal, setActiveModal] = useState<ModalKind>(null);
  const [npcDialog, setNpcDialog] = useState<{ npcId: string; line: string } | null>(null);
  const [started, setStarted] = useState(false);
  const [bootLoading, setBootLoading] = useState(true);
  const [profile, setProfile] = useState<FarmerProfile | null>(null);
  const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [touchMode, setTouchMode] = useState(false);

  // Title login form
  const [showTitleLogin, setShowTitleLogin] = useState(false);
  const [titleName, setTitleName] = useState("");
  const [titlePin, setTitlePin] = useState("");
  const [titleBusy, setTitleBusy] = useState(false);
  const [titleErr, setTitleErr] = useState<string | null>(null);

  const forceHud = useCallback(() => setHudTick((t) => (t + 1) % 100000), []);

  useEffect(() => {
    startedRef.current = started;
  }, [started]);

  useEffect(() => {
    modalRef.current = activeModal;
    gameAudio.setDucked(Boolean(activeModal));
    if (!activeModal) gameAudio.stopVoiceChatter();
  }, [activeModal]);

  // Detect touch-capable device or narrow mobile viewport automatically (and update on resize!)
  useEffect(() => {
    preloadSprites();
    if (typeof window === "undefined") return;
    const syncTouch = () => {
      const hasTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0 || window.innerWidth < 900;
      setTouchMode(hasTouch);
    };
    syncTouch();
    window.addEventListener("resize", syncTouch);
    return () => window.removeEventListener("resize", syncTouch);
  }, []);

  const saveToCloud = useCallback(async () => {
    const serialized = serializeState(stateRef.current);
    try {
      localStorage.setItem(LOCAL_BACKUP_KEY, JSON.stringify(serialized));
    } catch {
      // Ignore storage quota issues
    }
    setSyncStatus("saving");
    try {
      const res = await fetch("/api/save", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state: serialized }),
      });
      if (!res.ok) throw new Error("Save failed");
      const data = (await res.json()) as { savedAt?: string };
      setSyncStatus("saved");
      setLastSavedAt(data.savedAt ?? new Date().toISOString());
    } catch {
      setSyncStatus("error");
    }
  }, []);

  // Check existing Neon session cookie on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/session", { cache: "no-store" });
        if (res.ok && !cancelled) {
          const data = (await res.json()) as {
            authenticated: boolean;
            profile: FarmerProfile | null;
            save: SerializedSave | null;
          };
          if (data.authenticated && data.profile) {
            setProfile(data.profile);
            if (data.save) {
              stateRef.current = hydrateState(data.save);
            } else {
              stateRef.current = createInitialGameState(data.profile.farmerName, data.profile.villageName);
            }
            setSyncStatus("saved");
          }
        }
      } catch {
        // Fallback smoothly to local backup if offline
        try {
          const raw = localStorage.getItem(LOCAL_BACKUP_KEY);
          if (raw && !cancelled) {
            stateRef.current = hydrateState(JSON.parse(raw) as Partial<SerializedSave>);
          }
        } catch {
          // Ignore corrupted backup
        }
      } finally {
        if (!cancelled) {
          setBootLoading(false);
          forceHud();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [forceHud]);

  // Periodic background cloud auto-save every 45 seconds while playing
  useEffect(() => {
    if (!started || !profile) return;
    const id = window.setInterval(() => {
      void saveToCloud();
    }, 45000);
    return () => window.clearInterval(id);
  }, [started, profile, saveToCloud]);

  const spawnParticles = useCallback((x: number, y: number, kind: NonNullable<EngineEvent["particleKind"]>) => {
    const colorMap: Record<NonNullable<EngineEvent["particleKind"]>, string[]> = {
      soil: ["#5F4329", "#7E6743", "#432F1D"],
      water: ["#38BDF8", "#7DD3FC", "#E0F2FE"],
      leaf: ["#4ADE80", "#86EFAC", "#FDE047"],
      spark: ["#FACC15", "#FB923C", "#FEF08A"],
      heart: ["#F43F5E", "#FDA4AF"],
      wood: ["#9A6338", "#C79E6B", "#6B4223"],
      stone: ["#94A3B8", "#CBD5E1", "#64748B"],
    };
    const colors = colorMap[kind];
    const count = kind === "heart" ? 5 : 9;
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 65,
        vy: -30 - Math.random() * 55,
        size: kind === "heart" ? 4 : 3,
        color: colors[i % colors.length],
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        gravity: kind === "heart" ? -18 : 130,
      });
    }
  }, []);

  const handleEngineEvents = useCallback(
    (events: EngineEvent[]) => {
      for (const ev of events) {
        if (ev.type === "sound" && ev.sound) {
          gameAudio.play(ev.sound);
        } else if (ev.type === "voice" && ev.voice && ev.voiceText) {
          gameAudio.playVoicePhrase(ev.voice, ev.voiceText);
        } else if (ev.type === "float" && ev.text && ev.x !== undefined && ev.y !== undefined) {
          floatsRef.current.push({
            id: nextFloatId.current++,
            x: ev.x,
            y: ev.y,
            text: ev.text,
            color: ev.color || "#F4E7CF",
            life: 1.15,
            maxLife: 1.15,
          });
        } else if (ev.type === "particle" && ev.particleKind && ev.x !== undefined && ev.y !== undefined) {
          spawnParticles(ev.x, ev.y, ev.particleKind);
        } else if (ev.type === "modal" && ev.modal) {
          setActiveModal(ev.modal);
        } else if (ev.type === "npc_dialog" && ev.npcId && ev.npcLine) {
          setNpcDialog({ npcId: ev.npcId, line: ev.npcLine });
          setActiveModal("npc");
        } else if (ev.type === "save") {
          void saveToCloud();
        }
      }
    },
    [saveToCloud, spawnParticles],
  );

  const runAction = useCallback(() => {
    if (!startedRef.current || modalRef.current) return;
    gameAudio.unlockAndStart();
    const events: EngineEvent[] = [];
    performPrimaryAction(stateRef.current, events);
    handleEngineEvents(events);
    setPrompt(getInteractionPrompt(stateRef.current));
    forceHud();
  }, [forceHud, handleEngineEvents]);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!startedRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const k = e.key.toLowerCase();
      if (k === "m") {
        const next = !gameAudio.isMuted();
        gameAudio.setMuted(next);
        setMuted(next);
        return;
      }
      if (k === "i" || k === "b") {
        e.preventDefault();
        setActiveModal((prev) => (prev === "bag" ? null : "bag"));
        return;
      }
      if (modalRef.current) return;

      if (k >= "1" && k <= "9") {
        stateRef.current.player.selectedSlot = Number(k) - 1;
        setPrompt(getInteractionPrompt(stateRef.current));
        forceHud();
        return;
      }

      if (k === "e" || k === " ") {
        e.preventDefault();
        if (stateRef.current.fishing.active && stateRef.current.fishing.phase === "reeling") {
          stateRef.current.fishing.holding = true;
        } else if (!e.repeat) {
          runAction();
        }
        return;
      }

      keysRef.current.add(k);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.delete(k);
      if (k === "e" || k === " ") {
        stateRef.current.fishing.holding = false;
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [forceHud, runAction]);

  // Main Canvas Animation Loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let hudAccum = 0;

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const timeSec = now / 1000;

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const cssW = canvas.clientWidth;
        const cssH = canvas.clientHeight;
        const targetW = Math.max(1, Math.floor(cssW * dpr));
        const targetH = Math.max(1, Math.floor(cssH * dpr));
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }

        const state = stateRef.current;
        const events: EngineEvent[] = [];

        if (startedRef.current && !modalRef.current) {
          let dx = touchVecRef.current.dx;
          let dy = touchVecRef.current.dy;
          const keys = keysRef.current;
          if (keys.has("w") || keys.has("arrowup")) dy -= 1;
          if (keys.has("s") || keys.has("arrowdown")) dy += 1;
          if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
          if (keys.has("d") || keys.has("arrowright")) dx += 1;
          tickGame(state, dt, { dx, dy }, events);
        } else {
          // Gentle alive village preview behind title overlay!
          tickGame(state, dt * 0.35, { dx: 0, dy: 0 }, events);
        }

        if (events.length > 0) handleEngineEvents(events);

        // Update particles & floating text
        particlesRef.current = particlesRef.current.filter((p) => {
          p.life -= dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          if (p.gravity) p.vy += p.gravity * dt;
          return p.life > 0;
        });
        floatsRef.current = floatsRef.current.filter((ft) => {
          ft.life -= dt;
          ft.y -= 18 * dt;
          return ft.life > 0;
        });

        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          const cam = computeCamera(state, cssW, cssH);
          camRef.current = cam;
          const livePrompt = startedRef.current && !modalRef.current ? getInteractionPrompt(state) : null;
          renderGame(ctx, cssW, cssH, {
            state,
            prompt: livePrompt,
            particles: particlesRef.current,
            floatingTexts: floatsRef.current,
            timeSec,
            zoom: cam.zoom,
            camX: cam.camX,
            camY: cam.camY,
          });
          ctx.restore();

          hudAccum += dt;
          if (hudAccum >= 0.12) {
            hudAccum = 0;
            setPrompt(livePrompt);
            forceHud();
          }
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => {
      window.cancelAnimationFrame(rafId);
      gameAudio.stopAmbient();
    };
  }, [forceHud, handleEngineEvents]);

  // Direct Canvas Click / Tap-to-Move & Interact (seamless for Mouse, Tablet & Mobile!)
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!started || activeModal) return;
    gameAudio.unlockAndStart();
    const state = stateRef.current;

    if (state.fishing.active) {
      if (state.fishing.phase === "reeling") {
        state.fishing.holding = true;
      } else {
        runAction();
      }
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const { camX, camY, zoom } = camRef.current;
    const wx = sx / zoom + camX;
    const wy = sy / zoom + camY;

    const dx = wx - state.player.x;
    const dy = wy - state.player.y;
    const dist = Math.hypot(dx, dy);

    // Face towards clicked spot
    if (Math.abs(dx) > Math.abs(dy)) {
      state.player.dir = dx >= 0 ? "right" : "left";
    } else {
      state.player.dir = dy >= 0 ? "down" : "up";
    }

    if (dist <= TILE_SIZE * 1.9) {
      state.moveTarget = null;
      runAction();
    } else {
      state.moveTarget = { x: wx, y: wy };
    }
  };

  const handleCanvasPointerUp = () => {
    stateRef.current.fishing.holding = false;
  };

  // Start / Resume Actions
  const handleInstantStart = async () => {
    setTitleBusy(true);
    setTitleErr(null);
    gameAudio.unlockAndStart();
    try {
      if (profile) {
        setStarted(true);
        return;
      }
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "guest" }),
      });
      if (!res.ok) throw new Error("Gagal membuat sesi.");
      const data = (await res.json()) as { profile: FarmerProfile; save: SerializedSave };
      setProfile(data.profile);
      stateRef.current = hydrateState(data.save);
      setSyncStatus("saved");
      setStarted(true);
    } catch {
      // Allow playing offline seamlessly with local backup if Neon fails temporarily
      setSyncStatus("error");
      setStarted(true);
    } finally {
      setTitleBusy(false);
      forceHud();
    }
  };

  const handleTitleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setTitleBusy(true);
    setTitleErr(null);
    gameAudio.unlockAndStart();
    try {
      const res = await fetch("/api/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "login", farmerName: titleName, pin: titlePin }),
      });
      const data = (await res.json()) as {
        error?: string;
        profile?: FarmerProfile;
        save?: SerializedSave | null;
      };
      if (!res.ok || !data.profile) {
        setTitleErr(data.error || "Gagal masuk dengan Kode Petani.");
        return;
      }
      setProfile(data.profile);
      stateRef.current = data.save
        ? hydrateState(data.save)
        : createInitialGameState(data.profile.farmerName, data.profile.villageName);
      setSyncStatus("saved");
      setStarted(true);
      forceHud();
    } catch {
      setTitleErr("Tidak dapat menghubungi server Neon saat ini.");
    } finally {
      setTitleBusy(false);
    }
  };

  const state = stateRef.current;
  const seasonMeta = SEASONS[state.season];
  const staminaPct = Math.round((state.player.stamina / state.player.maxStamina) * 100);
  const waterPct = Math.round((state.player.waterCharge / state.player.maxWaterCharge) * 100);
  const weatherLabel: Record<GameState["weather"], string> = {
    cerah: "Cerah",
    berawan: "Berawan",
    gerimis: "Gerimis",
    hujan: "Hujan Deras",
  };

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-[#1A120D]">
      {/* Full-Viewport Interactive Pixel-Art Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        className="pixel-canvas block h-full w-full cursor-crosshair"
        aria-label="Dunia interaktif Desa Undak Embun"
      />

      {/* === LIVE TITLE OVERLAY (Shows Living Desa Embun Behind!) === */}
      {!started && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18100B]/60 p-4">
          <div className="nusantara-panel w-full max-w-md rounded-xl p-5 sm:p-6 space-y-4">
            <div className="space-y-1.5 text-center">
              <p className="text-xs font-extrabold uppercase tracking-widest text-[#245A40]">
                Simulasi Pedesaan Nusantara
              </p>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#231811]">
                Undak Embun
              </h1>
              <p className="text-xs sm:text-sm text-[#4F3B2B] leading-relaxed">
                Kelola sawah berundak, pancing ikan di empang desa, rawat ayam dan bebek, masak di tungku pawon, dan hidupkan desa tropis Indonesia.
              </p>
            </div>

            {bootLoading ? (
              <div className="rounded-lg bg-[#E6D4B1] py-4 text-center text-sm font-bold text-[#473223]">
                Menyiapkan sawah dan memuat data awan...
              </div>
            ) : !showTitleLogin ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={titleBusy}
                  onClick={() => void handleInstantStart()}
                  className="min-h-12 w-full rounded-lg bg-[#245A40] px-4 text-sm sm:text-base font-extrabold text-[#FBF6EC] hover:bg-[#1D4934] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C]"
                >
                  {titleBusy
                    ? "Membuka Desa..."
                    : profile
                      ? `Lanjutkan Desa ${profile.farmerName} (Hari ${state.day})`
                      : "Mulai Bertani Sekarang"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowTitleLogin(true);
                    setTitleErr(null);
                  }}
                  className="min-h-11 w-full rounded-lg border-2 border-[#6D4C33] bg-[#EAD7B7] px-4 text-xs sm:text-sm font-bold text-[#231811] hover:bg-[#DFC79F] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245A40]"
                >
                  Masuk / Buat Kode Petani (Simpan Lintas Perangkat)
                </button>
              </div>
            ) : (
              <form onSubmit={handleTitleLogin} className="space-y-3">
                <div>
                  <label htmlFor="title-name" className="block text-xs font-bold text-[#473223] mb-1">
                    Nama Petani
                  </label>
                  <input
                    id="title-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={24}
                    value={titleName}
                    onChange={(e) => setTitleName(e.target.value)}
                    placeholder="Contoh: Bima Sawah"
                    className="w-full min-h-11 rounded-lg border-2 border-[#B79462] bg-white px-3 text-sm text-[#231811] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245A40]"
                  />
                </div>
                <div>
                  <label htmlFor="title-pin" className="block text-xs font-bold text-[#473223] mb-1">
                    PIN 4 Angka (Baru atau Lama)
                  </label>
                  <input
                    id="title-pin"
                    type="password"
                    inputMode="numeric"
                    pattern="\d{4}"
                    required
                    maxLength={4}
                    value={titlePin}
                    onChange={(e) => setTitlePin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                    placeholder="4 angka"
                    className="w-full min-h-11 rounded-lg border-2 border-[#B79462] bg-white px-3 text-sm text-[#231811] tracking-widest focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245A40]"
                  />
                </div>
                {titleErr && (
                  <p className="rounded-md bg-[#9C4327]/15 px-3 py-2 text-xs font-bold text-[#82361E]">
                    {titleErr}
                  </p>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTitleLogin(false)}
                    className="min-h-11 rounded-lg border-2 border-[#6D4C33] bg-[#EAD7B7] px-3 text-xs font-bold text-[#231811]"
                  >
                    Kembali
                  </button>
                  <button
                    type="submit"
                    disabled={titleBusy}
                    className="min-h-11 flex-1 rounded-lg bg-[#245A40] px-4 text-sm font-extrabold text-[#FBF6EC] hover:bg-[#1D4934] transition-colors"
                  >
                    {titleBusy ? "Memuat..." : "Masuk ke Desa"}
                  </button>
                </div>
              </form>
            )}

            <p className="text-center text-[11px] font-medium text-[#5C4533]">
              Adaptif untuk PC, Laptop, Tablet, dan HP. Progres tersimpan otomatis di Neon Database.
            </p>
          </div>
        </div>
      )}

      {/* === IN-GAME HUD === */}
      {started && (
        <>
          {/* Top Bar: Left Controls + Right Kalender Pranata Mangsa */}
          <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2 sm:p-3 safe-top safe-x">
            {/* Top-Left Compact Village Actions */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2 max-w-[56%]">
              <button
                type="button"
                onClick={() => setActiveModal("profile")}
                className="nusantara-hud min-h-11 rounded-lg px-2.5 sm:px-3 py-1.5 text-left hover:border-[#E8B44C] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C]"
              >
                <div className="text-xs font-extrabold leading-tight truncate max-w-[120px] sm:max-w-[160px]">
                  {state.farmerName}
                </div>
                <div className="text-[10px] text-[#E6D4B1] leading-tight">
                  {syncStatus === "saving"
                    ? "Menyimpan..."
                    : syncStatus === "error"
                      ? "Simpan Lokal"
                      : profile?.isGuest
                        ? "Klaim PIN"
                        : "Awan Aktif"}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveModal("leaderboard")}
                className="nusantara-hud min-h-11 rounded-lg px-2.5 sm:px-3 text-xs font-bold hover:border-[#E8B44C] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C]"
              >
                Papan Desa
              </button>

              <button
                type="button"
                onClick={() => setActiveModal("help")}
                className="nusantara-hud min-h-11 rounded-lg px-2.5 sm:px-3 text-xs font-bold hover:border-[#E8B44C] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C]"
              >
                Panduan
              </button>

              <button
                type="button"
                onClick={() => {
                  const next = !muted;
                  gameAudio.setMuted(next);
                  setMuted(next);
                }}
                aria-label={muted ? "Aktifkan suara" : "Bisukan suara"}
                className="nusantara-hud min-h-11 rounded-lg px-2.5 text-xs font-bold hover:border-[#E8B44C] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C]"
              >
                {muted ? "Suara: Off" : "Suara: On"}
              </button>

              <button
                type="button"
                onClick={() => setTouchMode((t) => !t)}
                aria-label="Ubah tampilan kendali sentuh"
                className="nusantara-hud hidden sm:inline-flex items-center min-h-11 rounded-lg px-2.5 text-xs font-bold hover:border-[#E8B44C] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C]"
              >
                {touchMode ? "Sentuh: On" : "Sentuh: Off"}
              </button>
            </div>

            {/* Top-Right Kalender Pranata Mangsa & Rupiah */}
            <div className="pointer-events-auto nusantara-hud rounded-xl px-3 py-2 min-w-[146px] sm:min-w-[186px] space-y-1">
              <div className="flex items-center justify-between gap-2 border-b border-[#6D4C33] pb-1">
                <span
                  className="rounded px-1.5 py-0.5 text-[10px] font-extrabold text-[#FBF6EC]"
                  style={{ backgroundColor: seasonMeta.badgeColor }}
                >
                  {seasonMeta.name}
                </span>
                <span className="text-xs font-extrabold tabular-nums">Hari {state.day}</span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#FDE68A] tabular-nums">{formatGameTime(state.timeMinutes)}</span>
                <span className="text-[11px] text-[#E6D4B1]">{weatherLabel[state.weather]}</span>
              </div>
              <div className="flex items-center justify-between pt-0.5 border-t border-[#6D4C33]/70">
                <span className="text-[10px] text-[#D4BE96]">
                  {state.scene === "rumah" ? "Dalam Rumah" : state.villageName}
                </span>
                <span className="text-xs sm:text-sm font-extrabold text-[#FDE047] tabular-nums">
                  {formatRupiah(state.rupiah)}
                </span>
              </div>
            </div>
          </header>

          {/* Late Night Warning or Toast Notification */}
          {(state.toast || state.timeMinutes >= 1380) && !activeModal && (
            <div className="pointer-events-none fixed top-24 sm:top-20 inset-x-0 z-20 flex justify-center px-4">
              <div className="nusantara-hud rounded-lg px-3.5 py-1.5 text-xs sm:text-sm font-bold text-[#FDE68A] text-center max-w-md">
                {state.toast
                  ? state.toast.text
                  : "Sudah larut malam! Pulang ke Dipan Rumah Limasan sebelum jam 02:00."}
              </div>
            </div>
          )}

          {/* Interactive Fishing Mini-Game Bar */}
          {state.fishing.active && state.fishing.phase === "reeling" && (
            <div className="fixed right-5 sm:right-12 top-1/2 -translate-y-1/2 z-30 flex items-center gap-2.5 nusantara-hud rounded-xl p-3">
              {/* Vertical Water Column */}
              <div
                className="relative h-48 w-9 rounded-lg border-2 border-[#C7A675] bg-[#164E63] overflow-hidden"
                onPointerDown={() => {
                  stateRef.current.fishing.holding = true;
                }}
                onPointerUp={() => {
                  stateRef.current.fishing.holding = false;
                }}
              >
                {/* Green Catch Zone */}
                <div
                  className="absolute inset-x-0.5 rounded bg-[#4ADE80]/80 border border-[#DCFCE7]"
                  style={{
                    height: `${state.fishing.barHeight * 100}%`,
                    bottom: `${(state.fishing.barPos - state.fishing.barHeight / 2) * 100}%`,
                  }}
                />
                {/* Fish Marker */}
                <div
                  className="absolute left-1/2 -translate-x-1/2 h-4 w-6 rounded-sm bg-[#FACC15] border border-[#231811]"
                  style={{ bottom: `calc(${state.fishing.fishPos * 100}% - 8px)` }}
                />
              </div>
              {/* Progress Meter */}
              <div className="relative h-48 w-3 rounded bg-[#231811] border border-[#6D4C33] overflow-hidden">
                <div
                  className="absolute inset-x-0 bottom-0 bg-[#E8B44C]"
                  style={{ height: `${state.fishing.progress * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Adaptive Touch Controls (Mobile / Tablet / Toggleable) */}
          <TouchControls
            visible={touchMode && !activeModal && !state.sleepTransition.active}
            actionLabel={prompt?.actionHint || "Aksi"}
            isFishingReeling={state.fishing.active && state.fishing.phase === "reeling"}
            onMoveVector={(dx, dy) => {
              touchVecRef.current = { dx, dy };
            }}
            onPrimaryPress={runAction}
            onFishHoldChange={(h) => {
              stateRef.current.fishing.holding = h;
            }}
            onOpenBag={() => setActiveModal("bag")}
          />

          {/* Bottom HUD: Contextual Prompt + Stamina/Air Bars + 9-Slot Hotbar */}
          <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-1.5 px-2 pb-2 safe-bottom safe-x">
            {/* Contextual Action Prompt */}
            {prompt && !activeModal && (
              <button
                type="button"
                onClick={runAction}
                className="pointer-events-auto rounded-md bg-[#231811]/90 border border-[#C7A675] px-3 py-1 text-[11px] sm:text-xs font-bold text-[#F4E7CF] hover:border-[#E8B44C] transition-colors max-w-[92vw] truncate"
              >
                {touchMode ? `Ketuk: ${prompt.label}` : `[E / Klik] ${prompt.label}`}
              </button>
            )}

            {/* Compact Meter Strip: Tenaga (Stamina) + Air Gembor */}
            <div className="pointer-events-auto flex items-center gap-3 nusantara-hud rounded-lg px-3 py-1 text-[10px] sm:text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-[#FDE68A]">Tenaga</span>
                <div className="h-2.5 w-20 sm:w-28 rounded-sm bg-[#1A120D] border border-[#6D4C33] overflow-hidden">
                  <div
                    className={`h-full ${staminaPct > 30 ? "bg-[#4ADE80]" : "bg-[#EF4444]"}`}
                    style={{ width: `${staminaPct}%` }}
                  />
                </div>
                <span className="font-bold tabular-nums">{state.player.stamina}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-[#7DD3FC]">Air</span>
                <div className="h-2.5 w-14 sm:w-20 rounded-sm bg-[#1A120D] border border-[#6D4C33] overflow-hidden">
                  <div className="h-full bg-[#38BDF8]" style={{ width: `${waterPct}%` }} />
                </div>
                <span className="font-bold tabular-nums">{state.player.waterCharge}</span>
              </div>
            </div>

            {/* 9-Slot Nusantara Timber Hotbar + Bag Button */}
            <div className="pointer-events-auto nusantara-hud no-scrollbar flex items-center gap-1 sm:gap-1.5 rounded-xl p-1 sm:p-1.5 max-w-[96vw] overflow-x-auto">
              {state.inventory.slice(0, 9).map((slot, idx) => {
                const active = state.player.selectedSlot === idx;
                const def = slot ? ITEMS[slot.itemId] : null;
                return (
                  <button
                    key={`hot_${idx}`}
                    type="button"
                    onClick={() => {
                      stateRef.current.player.selectedSlot = idx;
                      setPrompt(getInteractionPrompt(stateRef.current));
                      forceHud();
                    }}
                    title={def ? `${def.name} (Tombol ${idx + 1})` : `Slot ${idx + 1}`}
                    aria-label={def ? `Pilih ${def.name}` : `Slot kosong ${idx + 1}`}
                    className={`relative flex h-11 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-lg border-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C] ${
                      active
                        ? "border-[#E8B44C] bg-[#F4E7CF] text-[#231811]"
                        : "border-[#6D4C33] bg-[#3B291E] text-[#F4E7CF] hover:bg-[#4B3527]"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-1 text-[9px] font-extrabold ${
                        active ? "text-[#473223]" : "text-[#C7A675]"
                      }`}
                    >
                      {idx + 1}
                    </span>
                    {slot && (
                      <>
                        <ItemIcon itemId={slot.itemId} size={24} />
                        {def?.category !== "tool" && (
                          <span
                            className={`absolute bottom-0 right-1 text-[10px] font-extrabold tabular-nums ${
                              active ? "text-[#231811]" : "text-[#FDE68A]"
                            }`}
                          >
                            {slot.qty}
                          </span>
                        )}
                      </>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setActiveModal("bag")}
                aria-label="Buka seluruh kantong"
                className="flex h-11 min-w-11 sm:h-12 sm:min-w-12 shrink-0 items-center justify-center rounded-lg border-2 border-[#C98A1A] bg-[#245A40] px-2 text-xs font-extrabold text-[#FBF6EC] hover:bg-[#1D4934] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C]"
              >
                Tas
              </button>
            </div>
          </footer>
        </>
      )}

      {/* === STARRY NIGHT SLEEP TRANSITION & MORNING SUMMARY === */}
      {state.sleepTransition.active && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1326] p-4 text-[#F4E7CF]">
          {state.sleepTransition.phase !== "summary" ? (
            <div className="text-center space-y-3">
              <div className="mx-auto h-10 w-10 rounded-full border-4 border-[#E8B44C] border-t-transparent animate-spin" />
              <p className="text-base sm:text-lg font-extrabold">
                {state.sleepTransition.exhausted
                  ? "Sudah lewat jam 02:00 pagi! Warga membawamu pulang..."
                  : "Malam hening di Desa Embun..."}
              </p>
              <p className="text-xs text-[#C7A675]">Menyimpan progres sawah ke Neon Database...</p>
            </div>
          ) : (
            state.lastSummary && (
              <div className="nusantara-panel w-full max-w-md rounded-xl p-5 space-y-4">
                <div className="text-center space-y-1">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#245A40]">
                    Pagi Cerah 06:00 | Hari {state.day} ({SEASONS[state.season].name})
                  </p>
                  <h2 className="text-xl font-extrabold text-[#231811]">
                    Laporan Koperasi Hari {state.lastSummary.dayFinished}
                  </h2>
                  {state.lastSummary.newSeason && (
                    <p className="rounded-md bg-[#245A40]/15 px-3 py-1.5 text-xs font-bold text-[#1D4934]">
                      Musim berganti menjadi {SEASONS[state.lastSummary.newSeason].name} ({SEASONS[state.lastSummary.newSeason].subtitle})!
                    </p>
                  )}
                </div>

                {state.lastSummary.soldItems.length === 0 ? (
                  <p className="rounded-lg border border-[#C7A675] bg-[#FBF4E4] p-3 text-center text-xs text-[#543E2D]">
                    Keranjang Koperasi kosong malam tadi. Titipkan hasil panenmu dekat Leuit untuk bonus +10 persen!
                  </p>
                ) : (
                  <div className="space-y-1.5 rounded-lg border border-[#C7A675] bg-[#FBF4E4] p-3 text-xs">
                    {state.lastSummary.soldItems.map((it) => (
                      <div key={it.itemId} className="flex justify-between font-semibold">
                        <span>
                          {it.name} ({it.qty}x)
                        </span>
                        <span className="font-extrabold text-[#1D4934] tabular-nums">
                          +{formatRupiah(it.subtotal)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between border-t border-[#DFC79F] pt-2 text-sm font-extrabold">
                      <span>Total Diterima</span>
                      <span className="text-[#1D4934] tabular-nums">
                        +{formatRupiah(state.lastSummary.totalEarned)}
                      </span>
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => {
                    stateRef.current.sleepTransition.active = false;
                    forceHud();
                  }}
                  className="min-h-12 w-full rounded-lg bg-[#245A40] text-sm font-extrabold text-[#FBF6EC] hover:bg-[#1D4934] transition-colors"
                >
                  Mulai Hari Baru
                </button>
              </div>
            )
          )}
        </div>
      )}

      {/* === ALL INTERACTIVE VILLAGE MODALS === */}
      <GameModals
        modal={activeModal}
        state={state}
        profile={profile}
        npcDialog={npcDialog}
        syncStatus={syncStatus}
        lastSavedAt={lastSavedAt}
        onClose={() => setActiveModal(null)}
        onOpenModal={(m) => setActiveModal(m)}
        onBuy={(id) => {
          const evs: EngineEvent[] = [];
          if (buyFromWarung(stateRef.current, id, 1, evs)) {
            gameAudio.playVoicePhrase("bu_sari", "terima kasih nak", 5);
          }
          handleEngineEvents(evs);
          forceHud();
        }}
        onSell={(idx) => {
          const evs: EngineEvent[] = [];
          if (sellToWarung(stateRef.current, idx, evs)) {
            gameAudio.playVoicePhrase("bu_sari", "laris manis", 4);
          }
          handleEngineEvents(evs);
          forceHud();
        }}
        onDepositShipping={(idx) => {
          const evs: EngineEvent[] = [];
          if (depositShippingBin(stateRef.current, idx, evs)) {
            gameAudio.playVoicePhrase("narrator", "siap jual besok", 4);
          }
          handleEngineEvents(evs);
          forceHud();
        }}
        onCook={(recipeId) => {
          const evs: EngineEvent[] = [];
          if (cookRecipe(stateRef.current, recipeId, evs)) {
            gameAudio.playVoicePhrase("narrator", "masakan matang harum", 5);
          }
          handleEngineEvents(evs);
          forceHud();
        }}
        onUpgradeTool={(tool: ToolKind) => {
          const evs: EngineEvent[] = [];
          if (upgradeTool(stateRef.current, tool, evs)) {
            gameAudio.playVoicePhrase("kang_asep", "mantap alat barumu", 5);
          }
          handleEngineEvents(evs);
          forceHud();
        }}
        onCompleteQuest={(qid) => {
          const evs: EngineEvent[] = [];
          if (completeQuest(stateRef.current, qid, evs)) {
            gameAudio.playVoicePhrase("pak_lurah", "bagus sekali warga senang", 6);
          }
          handleEngineEvents(evs);
          forceHud();
        }}
        onTransferChest={(dir, idx) => {
          const st = stateRef.current;
          if (dir === "toBag") {
            transferSlotBetween(st.chest, st.inventory, idx);
          } else {
            transferSlotBetween(st.inventory, st.chest, idx);
          }
          gameAudio.play("dig");
          forceHud();
        }}
        onSwapBagSlot={(a, b) => {
          swapInventorySlots(stateRef.current, a, b);
          forceHud();
        }}
        onSelectHotbar={(idx) => {
          stateRef.current.player.selectedSlot = idx;
          forceHud();
        }}
        onEatSlot={(idx) => {
          stateRef.current.player.selectedSlot = idx;
          const evs: EngineEvent[] = [];
          eatSelectedItem(stateRef.current, evs);
          handleEngineEvents(evs);
          forceHud();
        }}
        onManualSave={saveToCloud}
        onClaimAccount={async (farmerName, villageName, pin) => {
          try {
            const res = await fetch("/api/session", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                mode: "claim",
                farmerName,
                villageName,
                pin,
                currentState: serializeState(stateRef.current),
              }),
            });
            const data = (await res.json()) as { error?: string; profile?: FarmerProfile };
            if (!res.ok || !data.profile) return data.error || "Gagal menyimpan Kode Petani.";
            setProfile(data.profile);
            stateRef.current.farmerName = data.profile.farmerName;
            stateRef.current.villageName = data.profile.villageName;
            setSyncStatus("saved");
            forceHud();
            return null;
          } catch {
            return "Koneksi ke server terganggu.";
          }
        }}
        onSwitchAccount={async (farmerName, pin) => {
          try {
            const res = await fetch("/api/session", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ mode: "login", farmerName, pin }),
            });
            const data = (await res.json()) as {
              error?: string;
              profile?: FarmerProfile;
              save?: SerializedSave | null;
            };
            if (!res.ok || !data.profile) return data.error || "Gagal masuk ke desa tersebut.";
            setProfile(data.profile);
            stateRef.current = data.save
              ? hydrateState(data.save)
              : createInitialGameState(data.profile.farmerName, data.profile.villageName);
            setSyncStatus("saved");
            forceHud();
            return null;
          } catch {
            return "Koneksi ke server terganggu.";
          }
        }}
        onSleepNow={() => {
          const evs: EngineEvent[] = [];
          triggerSleep(stateRef.current, false, evs);
          handleEngineEvents(evs);
          setActiveModal(null);
          forceHud();
        }}
      />
    </main>
  );
}
