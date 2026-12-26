"use client";

import React, { useEffect, useRef } from "react";
import { drawCustomFarmer } from "@/game/characterArt";
import type { Direction, PlayerAppearance } from "@/game/types";

interface PlayerAvatarCanvasProps {
  appearance: PlayerAppearance;
  dir?: Direction;
  animated?: boolean;
  size?: number;
  className?: string;
}

export function PlayerAvatarCanvas({
  appearance,
  dir = "down",
  animated = false,
  size = 64,
  className = "",
}: PlayerAvatarCanvasProps) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;
    let t = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (animated) t += dt * 7;

      const canvas = ref.current;
      if (canvas) {
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          ctx.imageSmoothingEnabled = false;
          const scale = canvas.width / 44;
          // Soft shadow under feet
          ctx.fillStyle = "rgba(24, 15, 9, 0.25)";
          ctx.beginPath();
          ctx.ellipse(canvas.width / 2, canvas.height * 0.86, 10 * scale, 3.5 * scale, 0, 0, Math.PI * 2);
          ctx.fill();
          drawCustomFarmer(ctx, canvas.width / 2, canvas.height * 0.85, dir, animated, t, appearance, scale);
        }
      }
      if (animated) raf = requestAnimationFrame(draw);
    };

    draw(performance.now());
    return () => {
      if (raf) cancelAnimationFrame(raf);
    };
  }, [appearance, dir, animated, size]);

  return (
    <canvas
      ref={ref}
      width={size * 2}
      height={size * 2}
      style={{ width: size, height: size }}
      className={`pixel-canvas block ${className}`}
      aria-hidden="true"
    />
  );
}
