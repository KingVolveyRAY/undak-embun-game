"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AudioSettings, gameAudio } from "@/game/audio";
import {
  ITEMS,
  REGIONS,
  SEASONS,
  formatGameTime,
  formatRupiah,
  getActiveEvent,
  getTimeOfDayLabel,
} from "@/game/catalog";
import {
  EngineEvent,
  ModalKind,
  TargetPrompt,
  buyFromWarung,
  buyMount,
  completeQuest,
  cookRecipe,
  craftSword,
  createInitialGameState,
  depositShippingBin,
  eatSelectedItem,
  getInteractionPrompt,
  hydrateState,
  performPrimaryAction,
  rideBusTo,
  sellToWarung,
  serializeState,
  startSceneTransition,
  swapInventorySlots,
  tickGame,
  toggleMount,
  transferSlotBetween,
  triggerSleep,
  upgradeTool,
} from "@/game/engine";
import { computeCamera, renderGame } from "@/game/renderer";
import { preloadSprites } from "@/game/spriteLoader";
import { FarmerProfile, FloatingText, GameState, Particle, SerializedSave, ToolKind } from "@/game/types";
import { TILE_SIZE } from "@/game/worldGen";
import { loadLocalSaveSlot, saveToLocalSlot } from "@/lib/saveSlots";
import { usePwaInstall } from "@/lib/usePwaInstall";
import { GameModals } from "./GameModals";
import {
  ClockIcon,
  EventStarIcon,
  GearIcon,
  HorseIcon,
  InstallAppIcon,
  MapIcon,
  SeasonIcon,
  WeatherTimeIcon,
} from "./HudIcons";
import { ItemIcon } from "./ItemIcon";
import { AppScreenPhase, NewFarmDraft, TitleFlow } from "./TitleFlow";
import { TouchControls } from "./TouchControls";

const LOCAL_BACKUP_KEY = "undak_embun_backup_v2";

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

  const [, setHudTick] = useState(0);
  const [screenPhase, setScreenPhase] = useState<AppScreenPhase>("boot_loading");
  const [loadProgress, setLoadProgress] = useState(12);
  const [loadMessage, setLoadMessage] = useState("Memuat tekstur & aset pedesaan...");

  const [prompt, setPrompt] = useState<TargetPrompt | null>(null);
  const [activeModal, setActiveModal] = useState<ModalKind>(null);
  const [npcDialog, setNpcDialog] = useState<{ npcId: string; line: string } | null>(null);
  const [profile, setProfile] = useState<FarmerProfile | null>(null);
  const [cloudSaveCache, setCloudSaveCache] = useState<SerializedSave | null>(null);
  const [syncStatus, setSyncStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => gameAudio.getSettings());
  const [touchMode, setTouchMode] = useState(false);

  const pwa = usePwaInstall();
  const isPlaying = screenPhase === "playing";

  const forceHud = useCallback(() => setHudTick((t) => (t + 1) % 100000), []);

  useEffect(() => {
    startedRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    modalRef.current = activeModal;
    gameAudio.setDucked(Boolean(activeModal));
    if (!activeModal) gameAudio.stopVoiceChatter();
  }, [activeModal]);

  // Detect touch-capable device or narrow mobile viewport automatically
  useEffect(() => {
    if (typeof window === "undefined") return;
    const syncTouch = () => {
      const hasTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0 || window.innerWidth < 900;
      setTouchMode(hasTouch);
    };
    syncTouch();
    window.addEventListener("resize", syncTouch);
    return () => window.removeEventListener("resize", syncTouch);
  }, []);

  // Boot Loading Screen sequence: preload sprites + check Neon cloud session -> smoothly reveal Scenic Title Screen!
  useEffect(() => {
    let cancelled = false;
    let spritePct = 0;
    let sessionDone = false;

    const updateBar = (msg?: string) => {
      if (cancelled) return;
      if (msg) setLoadMessage(msg);
      const totalPct = Math.round(spritePct * 0.7 + (sessionDone ? 30 : 8));
      setLoadProgress(Math.min(100, Math.max(14, totalPct)));
    };

    preloadSprites((loaded, total) => {
      spritePct = total > 0 ? Math.round((loaded / total) * 100) : 100;
      updateBar(loaded < total ? `Memuat tekstur desa (${loaded}/${total})...` : "Menyiapkan ladang & data awan...");
    });

    const minBootTimer = new Promise((r) => window.setTimeout(r, 750));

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
              setCloudSaveCache(data.save);
              saveToLocalSlot(data.save);
            }
            setSyncStatus("saved");
          }
        }
      } catch {
        // Offline mode still works smoothly with local save slots
      } finally {
        sessionDone = true;
        spritePct = Math.max(spritePct, 95);
        updateBar("Siap menjelajah Undak Embun!");
        await minBootTimer;
        if (!cancelled) {
          setLoadProgress(100);
          window.setTimeout(() => {
            if (!cancelled) setScreenPhase("title");
          }, 220);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const updateAudioSettings = useCallback((next: Partial<AudioSettings>) => {
    if (typeof next.muted === "boolean") gameAudio.setMuted(next.muted);
    if (typeof next.bgmVolume === "number") gameAudio.setBgmVolume(next.bgmVolume);
    if (typeof next.sfxVolume === "number") gameAudio.setSfxVolume(next.sfxVolume);
    setAudioSettings(gameAudio.getSettings());
  }, []);

  const saveToCloud = useCallback(async () => {
    const serialized = serializeState(stateRef.current);
    saveToLocalSlot(serialized);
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
      setCloudSaveCache(serialized);
      setSyncStatus("saved");
      setLastSavedAt(data.savedAt ?? new Date().toISOString());
    } catch {
      setSyncStatus("error");
    }
  }, []);

  // Periodic background cloud + local slot auto-save every 45 seconds while playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      void saveToCloud();
    }, 45000);
    return () => window.clearInterval(id);
  }, [isPlaying, saveToCloud]);

  const enterPlayingWithLoadingScreen = useCallback(
    (nextState: GameState) => {
      stateRef.current = nextState;
      particlesRef.current = [];
      floatsRef.current = [];
      setActiveModal(null);
      setLoadProgress(25);
      setScreenPhase("entering");
      gameAudio.unlockAndStart();

      window.setTimeout(() => setLoadProgress(72), 260);
      window.setTimeout(() => setLoadProgress(100), 650);
      window.setTimeout(() => {
        setScreenPhase("playing");
        forceHud();
      }, 950);
    },
    [forceHud],
  );

  // Start New Game from Character Creator!
  const handleStartNewGame = useCallback(
    async (draft: NewFarmDraft): Promise<string | null> => {
      const newState = createInitialGameState({
        farmerName: draft.farmerName,
        farmName: draft.farmName,
        villageName: `Ladang ${draft.farmName}`,
        favoriteThing: draft.favoriteThing,
        appearance: draft.appearance,
      });
      const serialized = serializeState(newState);
      saveToLocalSlot(serialized);

      try {
        if (draft.cloudPin && /^\d{4}$/.test(draft.cloudPin)) {
          // Register / claim with Neon Cloud using chosen Name + Farm + PIN
          const res = await fetch("/api/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: "login",
              farmerName: draft.farmerName,
              villageName: `Ladang ${draft.farmName}`,
              pin: draft.cloudPin,
            }),
          });
          const data = (await res.json()) as { error?: string; profile?: FarmerProfile };
          if (!res.ok || !data.profile) {
            return data.error || "Nama Petani sudah dipakai dengan PIN berbeda. Gunakan nama lain atau kosongkan PIN.";
          }
          setProfile(data.profile);
          await fetch("/api/save", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ state: serialized }),
          });
          setCloudSaveCache(serialized);
          setSyncStatus("saved");
        } else {
          // Create or reuse guest cloud session and store the newly created customized farm
          if (!profile) {
            const res = await fetch("/api/session", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ mode: "guest" }),
            });
            if (res.ok) {
              const data = (await res.json()) as { profile: FarmerProfile };
              setProfile(data.profile);
            }
          }
          void fetch("/api/save", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ state: serialized }),
          }).catch(() => {});
          setCloudSaveCache(serialized);
          setSyncStatus("saved");
        }
      } catch {
        // Play seamlessly offline with local slot saved!
        setSyncStatus("error");
      }

      enterPlayingWithLoadingScreen(newState);
      return null;
    },
    [enterPlayingWithLoadingScreen, profile],
  );

  const handleLoadLocalSlot = useCallback(
    (saveId: string) => {
      const saved = loadLocalSaveSlot(saveId);
      if (!saved) return;
      enterPlayingWithLoadingScreen(hydrateState(saved));
    },
    [enterPlayingWithLoadingScreen],
  );

  const handleLoadCloudSession = useCallback(() => {
    if (!cloudSaveCache) return;
    enterPlayingWithLoadingScreen(hydrateState(cloudSaveCache));
  }, [cloudSaveCache, enterPlayingWithLoadingScreen]);

  const handleCloudLogin = useCallback(
    async (farmerName: string, pin: string): Promise<string | null> => {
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
        if (!res.ok || !data.profile) {
          return data.error || "Gagal masuk dengan Nama Petani dan PIN tersebut.";
        }
        setProfile(data.profile);
        const loaded = data.save
          ? hydrateState(data.save)
          : createInitialGameState(data.profile.farmerName, data.profile.villageName);
        const serialized = serializeState(loaded);
        setCloudSaveCache(serialized);
        saveToLocalSlot(serialized);
        setSyncStatus("saved");
        enterPlayingWithLoadingScreen(loaded);
        return null;
      } catch {
        return "Tidak dapat menghubungi server Neon saat ini.";
      }
    },
    [enterPlayingWithLoadingScreen],
  );

  const spawnParticles = useCallback((x: number, y: number, kind: NonNullable<EngineEvent["particleKind"]>) => {
    const colorMap: Record<NonNullable<EngineEvent["particleKind"]>, string[]> = {
      soil: ["#5F4329", "#7E6743", "#432F1D"],
      water: ["#38BDF8", "#7DD3FC", "#E0F2FE"],
      leaf: ["#4ADE80", "#86EFAC", "#FDE047"],
      spark: ["#FACC15", "#FB923C", "#FEF08A"],
      heart: ["#F43F5E", "#FDA4AF"],
      wood: ["#9A6338", "#C79E6B", "#6B4223"],
      stone: ["#94A3B8", "#CBD5E1", "#64748B"],
      gold: ["#FACC15", "#FEF08A", "#C084FC"],
      slash: ["#F8FAFC", "#FDE047", "#38BDF8"],
      steam: ["#E0F2FE", "#FFFFFF", "#BAE6FD"],
    };
    const colors = colorMap[kind];
    const count = kind === "heart" || kind === "steam" ? 6 : 9;
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        x: x + (Math.random() - 0.5) * 12,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 70,
        vy: -30 - Math.random() * 55,
        size: kind === "heart" || kind === "gold" ? 4 : 3,
        color: colors[i % colors.length],
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
        gravity: kind === "heart" || kind === "steam" ? -24 : 130,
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
            life: 1.2,
            maxLife: 1.2,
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

  const handleToggleMount = useCallback(() => {
    if (!startedRef.current || modalRef.current) return;
    const evs: EngineEvent[] = [];
    toggleMount(stateRef.current, evs);
    handleEngineEvents(evs);
    forceHud();
  }, [forceHud, handleEngineEvents]);

  // Keyboard bindings (active only when playing!)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!startedRef.current) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      const k = e.key.toLowerCase();
      if (k === "m") {
        updateAudioSettings({ muted: !gameAudio.isMuted() });
        return;
      }
      if (k === "i" || k === "b") {
        e.preventDefault();
        setActiveModal((prev) => (prev === "bag" ? null : "bag"));
        return;
      }
      if (k === "p" || k === "tab") {
        e.preventDefault();
        setActiveModal((prev) => (prev === "map" ? null : "map"));
        return;
      }
      if (k === "escape" && !modalRef.current) {
        e.preventDefault();
        setActiveModal("settings");
        return;
      }
      if (modalRef.current) return;

      if (k === "r" && !e.repeat) {
        e.preventDefault();
        handleToggleMount();
        return;
      }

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
  }, [forceHud, handleToggleMount, runAction, updateAudioSettings]);

  // Main Canvas Animation Loop (runs ONLY when playing!)
  useEffect(() => {
    if (!isPlaying) return;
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

        if (!modalRef.current) {
          let dx = touchVecRef.current.dx;
          let dy = touchVecRef.current.dy;
          const keys = keysRef.current;
          if (keys.has("w") || keys.has("arrowup")) dy -= 1;
          if (keys.has("s") || keys.has("arrowdown")) dy += 1;
          if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
          if (keys.has("d") || keys.has("arrowright")) dx += 1;
          tickGame(state, dt, { dx, dy }, events);

          gameAudio.setEnvironment(state.scene, state.weather, state.timeMinutes, state.cave.currentFloor);
        }

        if (events.length > 0) handleEngineEvents(events);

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
          const livePrompt = !modalRef.current ? getInteractionPrompt(state) : null;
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
    };
  }, [isPlaying, forceHud, handleEngineEvents]);

  useEffect(() => {
    return () => {
      gameAudio.stopAmbient();
    };
  }, []);

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPlaying || activeModal) return;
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

    if (Math.abs(dx) > Math.abs(dy)) {
      state.player.dir = dx >= 0 ? "right" : "left";
    } else {
      state.player.dir = dy >= 0 ? "down" : "up";
    }

    const selected = state.inventory[state.player.selectedSlot];
    const isWeapon = selected && ITEMS[selected.itemId]?.category === "weapon";

    if (dist <= TILE_SIZE * 2.1 || isWeapon) {
      state.moveTarget = null;
      runAction();
    } else {
      state.moveTarget = { x: wx, y: wy };
    }
  };

  const handleCanvasPointerUp = () => {
    stateRef.current.fishing.holding = false;
  };

  const state = stateRef.current;
  const seasonMeta = SEASONS[state.season];
  const activeEvent = getActiveEvent(state.day, state.season);
  const todLabel = getTimeOfDayLabel(state.timeMinutes);
  const staminaPct = Math.round((state.player.stamina / state.player.maxStamina) * 100);
  const hpPct = Math.round((state.player.hp / state.player.maxHp) * 100);
  const waterPct = Math.round((state.player.waterCharge / state.player.maxWaterCharge) * 100);
  const weatherLabel: Record<GameState["weather"], string> = {
    cerah: `Cerah (${todLabel})`,
    berawan: "Berawan",
    gerimis: "Gerimis",
    hujan: "Hujan Deras",
  };
  const locationLabel =
    state.scene === "gua"
      ? `Gua Tambang Lt.${state.cave.currentFloor}`
      : state.scene === "ladang"
        ? `Ladang ${state.farmName}`
        : REGIONS[state.scene].shortName;

  const showInstallBanner =
    isPlaying && !activeModal && !pwa.isInstalled && !pwa.installDismissed && (pwa.canPromptNative || pwa.isIos);

  return (
    <main className="relative h-[100dvh] w-screen overflow-hidden bg-[#1A120D]">
      {/* === DEDICATED LOADING / SCENIC TITLE / CHARACTER CREATOR / LOAD GAME FLOW === */}
      {screenPhase !== "playing" && (
        <TitleFlow
          phase={screenPhase}
          loadProgress={loadProgress}
          loadMessage={loadMessage}
          enteringFarmName={state.farmName}
          enteringAppearance={state.player.appearance}
          cloudProfile={profile}
          cloudSave={cloudSaveCache}
          pwa={pwa}
          onChangePhase={(next) => setScreenPhase(next)}
          onStartNewGame={handleStartNewGame}
          onLoadLocalSlot={handleLoadLocalSlot}
          onLoadCloudSession={handleLoadCloudSession}
          onCloudLogin={handleCloudLogin}
        />
      )}

      {/* === LIVE WORLD CANVAS & IN-GAME HUD (Mounted cleanly ONLY when playing!) === */}
      {isPlaying && (
        <>
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerUp={handleCanvasPointerUp}
            onPointerCancel={handleCanvasPointerUp}
            className="pixel-canvas block h-full w-full cursor-crosshair"
            aria-label="Dunia interaktif Undak Embun"
          />

          <header className="pointer-events-none fixed inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-2 sm:p-3 safe-top safe-x">
            {/* Top-Left: Gear Settings Hub + World Map + Mount Toggle */}
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setActiveModal("settings")}
                aria-label="Pengaturan & Menu Desa"
                title="Pengaturan (Esc)"
                className="nusantara-hud flex h-11 w-11 items-center justify-center rounded-xl text-[#FDE68A] hover:border-[#E8B44C] hover:text-[#FDE047] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C]"
              >
                <GearIcon size={21} />
              </button>

              <button
                type="button"
                onClick={() => setActiveModal("map")}
                aria-label="Buka Peta Wilayah"
                title="Peta Wilayah (P / Tab)"
                className="nusantara-hud flex h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-extrabold text-[#F6ECDA] hover:border-[#E8B44C] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C]"
              >
                <MapIcon size={18} className="text-[#E8B44C]" />
                <span className="hidden xs:inline sm:inline">Peta</span>
              </button>

              {state.player.mountOwned && (
                <button
                  type="button"
                  onClick={handleToggleMount}
                  aria-label={state.player.mounted ? "Turun dari Kuda" : "Naik Kuda"}
                  title="Naik / Turun Kuda (R)"
                  className={`flex h-11 items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-extrabold transition-colors ${
                    state.player.mounted
                      ? "border-[#E8B44C] bg-[#C98A1A] text-[#1E130C]"
                      : "nusantara-hud text-[#F6ECDA] hover:border-[#E8B44C]"
                  }`}
                >
                  <HorseIcon size={18} />
                  <span className="hidden sm:inline">{state.player.mounted ? "Turun" : "Kuda"}</span>
                </button>
              )}
            </div>

            {/* Top-Right: Season Logo + Day + Clock + Weather/Time Logo + Farm Name + Rupiah + Event Pill */}
            <div className="pointer-events-auto flex flex-col items-end gap-1.5">
              <div className="nusantara-hud rounded-xl px-3 py-2 min-w-[168px] sm:min-w-[208px] space-y-1">
                <div className="flex items-center justify-between gap-2 border-b border-[#6D4C33] pb-1">
                  <button
                    type="button"
                    onClick={() => setActiveModal("events")}
                    title="Lihat Kalender Musim & Event Khusus"
                    className="flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[10px] font-extrabold text-[#FBF6EC] hover:brightness-110 transition-all"
                    style={{ backgroundColor: seasonMeta.badgeColor }}
                  >
                    <SeasonIcon season={state.season} size={14} />
                    <span>{seasonMeta.name}</span>
                  </button>
                  <span className="text-xs font-extrabold tabular-nums">Hari {state.day}</span>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <ClockIcon size={14} className="text-[#E8B44C]" />
                    <span className="font-extrabold text-[#FDE68A] tabular-nums">
                      {formatGameTime(state.timeMinutes)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <WeatherTimeIcon weather={state.weather} timeMinutes={state.timeMinutes} scene={state.scene} size={20} />
                    <span className="text-[11px] font-semibold text-[#E6D4B1] truncate max-w-[92px]">
                      {state.scene === "gua" ? "Dalam Gua" : weatherLabel[state.weather]}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5 border-t border-[#6D4C33]/70 gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveModal("map")}
                    className="text-[10px] font-bold text-[#D4BE96] hover:text-[#FDE68A] truncate max-w-[112px]"
                  >
                    {locationLabel}
                  </button>
                  <span className="text-xs sm:text-sm font-extrabold text-[#FDE047] tabular-nums">
                    {formatRupiah(state.rupiah)}
                  </span>
                </div>
              </div>

              {activeEvent && (
                <button
                  type="button"
                  onClick={() => setActiveModal("events")}
                  className="flex items-center gap-1.5 rounded-lg border border-[#FDE047] bg-[#2C1F17]/95 px-2.5 py-1 text-[10px] sm:text-xs font-extrabold text-[#FDE047] shadow-md hover:bg-[#3E2B1E] transition-colors"
                >
                  <EventStarIcon size={13} />
                  <span>{activeEvent.shortLabel}</span>
                </button>
              )}
            </div>
          </header>

          {/* Proactive In-Game PWA Install Recommendation Banner */}
          {showInstallBanner && (
            <div className="fixed top-20 left-2 sm:left-3 z-20 max-w-xs nusantara-hud rounded-xl p-2.5 flex items-center gap-2.5 border-[#E8B44C]">
              <InstallAppIcon size={18} className="text-[#FDE047] shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-extrabold text-[#FBF6EC] leading-tight">
                  Pasang Undak Embun di perangkatmu
                </p>
                <p className="text-[10px] text-[#D4BE96] leading-tight">
                  {pwa.isIos ? "Bagikan -> Tambah ke Layar Utama" : "Layar penuh, cepat, siap offline."}
                </p>
              </div>
              {pwa.canPromptNative && (
                <button
                  type="button"
                  onClick={() => void pwa.installNow()}
                  className="rounded-md bg-[#245A40] px-2.5 py-1.5 text-[10px] font-extrabold text-[#FBF6EC] shrink-0"
                >
                  Pasang
                </button>
              )}
              <button
                type="button"
                onClick={pwa.dismissBanner}
                aria-label="Tutup rekomendasi instal"
                className="text-xs font-bold text-[#C7A675] hover:text-white px-1"
              >
                ✕
              </button>
            </div>
          )}

          {/* Toast Notification or Late-Night Warning */}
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
              <div
                className="relative h-48 w-9 rounded-lg border-2 border-[#C7A675] bg-[#164E63] overflow-hidden"
                onPointerDown={() => {
                  stateRef.current.fishing.holding = true;
                }}
                onPointerUp={() => {
                  stateRef.current.fishing.holding = false;
                }}
              >
                <div
                  className="absolute inset-x-0.5 rounded bg-[#4ADE80]/80 border border-[#DCFCE7]"
                  style={{
                    height: `${state.fishing.barHeight * 100}%`,
                    bottom: `${(state.fishing.barPos - state.fishing.barHeight / 2) * 100}%`,
                  }}
                />
                <div
                  className="absolute left-1/2 -translate-x-1/2 h-4 w-6 rounded-sm bg-[#FACC15] border border-[#231811]"
                  style={{ bottom: `calc(${state.fishing.fishPos * 100}% - 8px)` }}
                />
              </div>
              <div className="relative h-48 w-3 rounded bg-[#231811] border border-[#6D4C33] overflow-hidden">
                <div
                  className="absolute inset-x-0 bottom-0 bg-[#E8B44C]"
                  style={{ height: `${state.fishing.progress * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Adaptive Touch Controls */}
          <TouchControls
            visible={touchMode && !activeModal && !state.sleepTransition.active}
            actionLabel={prompt?.actionHint || "Aksi"}
            isFishingReeling={state.fishing.active && state.fishing.phase === "reeling"}
            mountOwned={state.player.mountOwned}
            mounted={state.player.mounted}
            onMoveVector={(dx, dy) => {
              touchVecRef.current = { dx, dy };
            }}
            onPrimaryPress={runAction}
            onFishHoldChange={(h) => {
              stateRef.current.fishing.holding = h;
            }}
            onOpenBag={() => setActiveModal("bag")}
            onToggleMount={handleToggleMount}
          />

          {/* Bottom HUD: Contextual Prompt + HP/Tenaga/Air + 9-Slot Hotbar */}
          <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center gap-1.5 px-2 pb-2 safe-bottom safe-x">
            {prompt && !activeModal && (
              <button
                type="button"
                onClick={runAction}
                className="pointer-events-auto rounded-md bg-[#231811]/90 border border-[#C7A675] px-3 py-1 text-[11px] sm:text-xs font-bold text-[#F4E7CF] hover:border-[#E8B44C] transition-colors max-w-[92vw] truncate"
              >
                {touchMode ? `Ketuk: ${prompt.label}` : `[E / Klik] ${prompt.label}`}
              </button>
            )}

            <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 nusantara-hud rounded-lg px-3 py-1 text-[10px] sm:text-xs">
              {(state.scene === "gua" || state.player.hp < state.player.maxHp) && (
                <div className="flex items-center gap-1.5">
                  <span className="font-bold text-[#FCA5A5]">Darah</span>
                  <div className="h-2.5 w-16 sm:w-20 rounded-sm bg-[#1A120D] border border-[#6D4C33] overflow-hidden">
                    <div className="h-full bg-[#EF4444]" style={{ width: `${hpPct}%` }} />
                  </div>
                  <span className="font-bold tabular-nums">{state.player.hp}</span>
                </div>
              )}

              <div className="flex items-center gap-1.5">
                <span className="font-bold text-[#FDE68A]">Tenaga</span>
                <div className="h-2.5 w-20 sm:w-28 rounded-sm bg-[#1A120D] border border-[#6D4C33] overflow-hidden">
                  <div
                    className={`h-full ${staminaPct > 30 ? "bg-[#4ADE80]" : "bg-[#EF4444]"}`}
                    style={{ width: `${staminaPct}%` }}
                  />
                </div>
                <span className="font-bold tabular-nums">
                  {state.player.stamina}/{state.player.maxStamina}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-bold text-[#7DD3FC]">Air</span>
                <div className="h-2.5 w-12 sm:w-16 rounded-sm bg-[#1A120D] border border-[#6D4C33] overflow-hidden">
                  <div className="h-full bg-[#38BDF8]" style={{ width: `${waterPct}%` }} />
                </div>
                <span className="font-bold tabular-nums">{state.player.waterCharge}</span>
              </div>
            </div>

            <div className="pointer-events-auto nusantara-hud no-scrollbar flex items-center gap-1 sm:gap-1.5 rounded-xl p-1 sm:p-1.5 max-w-[96vw] overflow-x-auto">
              {state.inventory.slice(0, 9).map((slot, idx) => {
                const active = state.player.selectedSlot === idx;
                const def = slot ? ITEMS[slot.itemId] : null;
                const toolLv = def?.toolKind ? state.toolLevels[def.toolKind] : null;
                return (
                  <button
                    key={`hot_${idx}`}
                    type="button"
                    onClick={() => {
                      stateRef.current.player.selectedSlot = idx;
                      setPrompt(getInteractionPrompt(stateRef.current));
                      forceHud();
                    }}
                    title={
                      def
                        ? def.weaponStats
                          ? `${def.name} (${def.weaponStats.attack} ATK) — Tombol ${idx + 1}`
                          : `${def.name} (Tombol ${idx + 1})`
                        : `Slot ${idx + 1}`
                    }
                    aria-label={def ? `Pilih ${def.name}` : `Slot kosong ${idx + 1}`}
                    className={`relative flex h-11 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-lg border-2 transition-colors ${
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
                        {def?.category === "weapon" && def.weaponStats ? (
                          <span className="absolute bottom-0 right-0.5 text-[8px] font-extrabold text-[#DC2626] bg-white/85 rounded px-0.5">
                            {def.weaponStats.attack}
                          </span>
                        ) : toolLv && toolLv > 1 ? (
                          <span className="absolute bottom-0 right-0.5 text-[8px] font-extrabold text-[#1D4934] bg-[#FDE68A] rounded px-0.5">
                            L{toolLv}
                          </span>
                        ) : def?.category !== "tool" ? (
                          <span
                            className={`absolute bottom-0 right-1 text-[10px] font-extrabold tabular-nums ${
                              active ? "text-[#231811]" : "text-[#FDE68A]"
                            }`}
                          >
                            {slot.qty}
                          </span>
                        ) : null}
                      </>
                    )}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setActiveModal("bag")}
                aria-label="Buka seluruh kantong"
                className="flex h-11 min-w-11 sm:h-12 sm:min-w-12 shrink-0 items-center justify-center rounded-lg border-2 border-[#C98A1A] bg-[#245A40] px-2 text-xs font-extrabold text-[#FBF6EC] hover:bg-[#1D4934] transition-colors"
              >
                Tas
              </button>
            </div>
          </footer>

          {/* === STARRY NIGHT SLEEP TRANSITION & AUTO-SALE MORNING REPORT === */}
          {state.sleepTransition.active && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D1326] p-4 text-[#F4E7CF]">
              {state.sleepTransition.phase !== "summary" ? (
                <div className="text-center space-y-3">
                  <div className="mx-auto h-10 w-10 rounded-full border-4 border-[#E8B44C] border-t-transparent animate-spin" />
                  <p className="text-base sm:text-lg font-extrabold">
                    {state.sleepTransition.exhausted
                      ? "Sudah lewat jam 02:00 pagi! Warga membawamu pulang..."
                      : `Malam hening di Ladang ${state.farmName}...`}
                  </p>
                  <p className="text-xs text-[#C7A675]">Menghitung hasil Kotak Penjualan &amp; menyimpan...</p>
                </div>
              ) : (
                state.lastSummary && (
                  <div className="nusantara-panel w-full max-w-md rounded-xl p-5 space-y-4">
                    <div className="text-center space-y-1">
                      <p className="text-xs font-extrabold uppercase tracking-wider text-[#245A40]">
                        Pagi Cerah 06:00 | Hari {state.day} ({SEASONS[state.season].name})
                      </p>
                      <h2 className="text-xl font-extrabold text-[#231811]">
                        Laporan Kotak Penjualan Hari {state.lastSummary.dayFinished}
                      </h2>
                      {state.lastSummary.newSeason && (
                        <p className="rounded-md bg-[#245A40]/15 px-3 py-1.5 text-xs font-bold text-[#1D4934]">
                          Musim berganti menjadi {SEASONS[state.lastSummary.newSeason].name}!
                        </p>
                      )}
                      {state.lastSummary.eventBonusApplied && (
                        <p className="rounded-md bg-[#FEF3C7] px-3 py-1 text-xs font-bold text-[#92400E]">
                          Termasuk bonus Event {state.lastSummary.eventBonusApplied}!
                        </p>
                      )}
                    </div>

                    {state.lastSummary.soldItems.length === 0 ? (
                      <p className="rounded-lg border border-[#C7A675] bg-[#FBF4E4] p-3 text-center text-xs text-[#543E2D]">
                        Kotak Penjualan kosong malam tadi. Masukkan hasil panen ke kotak di samping Rumah Limasan agar terjual otomatis tiap pagi (+10% bonus)!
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
                          <span className="text-[#1D4934] tabular-nums">+{formatRupiah(state.lastSummary.totalEarned)}</span>
                        </div>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        stateRef.current.sleepTransition.active = false;
                        forceHud();
                      }}
                      className="min-h-12 w-full rounded-lg bg-[#245A40] text-sm font-extrabold text-[#FBF6EC] hover:bg-[#1D4934]"
                    >
                      Bangun &amp; Mulai Hari Baru
                    </button>
                  </div>
                )
              )}
            </div>
          )}

          {/* === ALL INTERACTIVE MODALS === */}
          <GameModals
            modal={activeModal}
            state={state}
            profile={profile}
            npcDialog={npcDialog}
            syncStatus={syncStatus}
            lastSavedAt={lastSavedAt}
            audioSettings={audioSettings}
            touchMode={touchMode}
            pwa={pwa}
            onToggleTouchMode={() => setTouchMode((t) => !t)}
            onChangeAudio={updateAudioSettings}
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
              depositShippingBin(stateRef.current, idx, evs);
              handleEngineEvents(evs);
              forceHud();
            }}
            onCook={(recipeId) => {
              const evs: EngineEvent[] = [];
              cookRecipe(stateRef.current, recipeId, evs);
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
            onCraftSword={(swordId: string) => {
              const evs: EngineEvent[] = [];
              if (craftSword(stateRef.current, swordId, evs)) {
                gameAudio.playVoicePhrase("kang_asep", "pedang siap digunakan", 5);
              }
              handleEngineEvents(evs);
              forceHud();
            }}
            onCompleteQuest={(qid) => {
              const evs: EngineEvent[] = [];
              completeQuest(stateRef.current, qid, evs);
              handleEngineEvents(evs);
              forceHud();
            }}
            onTransferChest={(dir, idx) => {
              const st = stateRef.current;
              if (dir === "toBag") transferSlotBetween(st.chest, st.inventory, idx);
              else transferSlotBetween(st.inventory, st.chest, idx);
              gameAudio.play("pickup");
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
            onRideBus={(dest) => {
              const evs: EngineEvent[] = [];
              if (rideBusTo(stateRef.current, dest, evs)) {
                setActiveModal(null);
              }
              handleEngineEvents(evs);
              forceHud();
            }}
            onBuyMount={() => {
              const evs: EngineEvent[] = [];
              buyMount(stateRef.current, evs);
              handleEngineEvents(evs);
              forceHud();
            }}
            onToggleMount={handleToggleMount}
            onSelectCaveFloor={(target) => {
              const evs: EngineEvent[] = [];
              if (target === "exit") {
                startSceneTransition(stateRef.current, "hutan", 16.5 * TILE_SIZE, 5.2 * TILE_SIZE, "down", evs, {
                  bannerText: "Hutan Bambu & Bukit Gua",
                });
              } else {
                startSceneTransition(stateRef.current, "gua", 3.5 * TILE_SIZE, 3.6 * TILE_SIZE, "down", evs, {
                  targetCaveFloor: target,
                  bannerText: `Gua Tambang — Lantai ${target}`,
                });
              }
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
                saveToLocalSlot(serializeState(stateRef.current));
                setSyncStatus("saved");
                forceHud();
                return null;
              } catch {
                return "Koneksi ke server terganggu.";
              }
            }}
            onSwitchAccount={async (farmerName, pin) => {
              const err = await handleCloudLogin(farmerName, pin);
              if (!err) setActiveModal(null);
              return err;
            }}
            onSleepNow={() => {
              const evs: EngineEvent[] = [];
              triggerSleep(stateRef.current, false, evs);
              handleEngineEvents(evs);
              setActiveModal(null);
              forceHud();
            }}
            onReturnToTitle={() => {
              void saveToCloud();
              setActiveModal(null);
              gameAudio.stopAmbient();
              setScreenPhase("title");
            }}
          />
        </>
      )}
    </main>
  );
}
