"use client";

import React, { useEffect, useRef } from "react";
import type { TargetPrompt } from "../engine";
import type { FloatingText, GameState, Particle } from "../types";

export interface PhaserSimulationBridge {
  getState: () => GameState;
  getPrompt: () => TargetPrompt | null;
  getParticles: () => Particle[];
  getFloatingTexts: () => FloatingText[];
  stepSimulation: (dt: number) => void;
  onWorldPointerDown: (worldX: number, worldY: number, button: number) => void;
  onEngineReady?: () => void;
}

interface PhaserGameHostProps {
  bridgeRef: React.MutableRefObject<PhaserSimulationBridge>;
}

/**
 * SSR-safe Next.js client host mounting a Phaser 4 WebGL pixel-art game instance.
 * Automatically handles dynamic import, crisp pixelArt nearest-neighbor WebGL scaling,
 * window resizing, and clean GPU resource teardown on unmount.
 */
export function PhaserGameHost({ bridgeRef }: PhaserGameHostProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    let disposed = false;
    let gameInstance: { destroy: (removeCanvas: boolean) => void } | null = null;

    async function mountPhaser() {
      const container = containerRef.current;
      if (!container || disposed) return;

      const [PhaserMod, { createWorldSceneClass }] = await Promise.all([
        import("phaser"),
        import("./WorldScene"),
      ]);
      if (disposed || !containerRef.current) return;

      const Phaser = PhaserMod.default ?? PhaserMod;
      const WorldScene = createWorldSceneClass(Phaser, bridgeRef);

      const game = new Phaser.Game({
        type: Phaser.AUTO,
        parent: containerRef.current,
        width: containerRef.current.clientWidth || window.innerWidth,
        height: containerRef.current.clientHeight || window.innerHeight,
        backgroundColor: "#1A120D",
        pixelArt: true,
        antialias: false,
        roundPixels: true,
        scale: {
          mode: Phaser.Scale.RESIZE,
          autoCenter: Phaser.Scale.CENTER_BOTH,
        },
        scene: [WorldScene],
      });

      gameInstance = game;
    }

    void mountPhaser();

    return () => {
      disposed = true;
      if (gameInstance) {
        gameInstance.destroy(true);
        gameInstance = null;
      }
    };
  }, [bridgeRef]);

  return (
    <div
      ref={containerRef}
      role="application"
      aria-label="Dunia interaktif Undak Embun (Phaser WebGL)"
      className="h-full w-full touch-none select-none overflow-hidden"
    />
  );
}
