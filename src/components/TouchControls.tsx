"use client";

import React, { useRef, useState } from "react";
import { HorseIcon } from "./HudIcons";

interface TouchControlsProps {
  visible: boolean;
  actionLabel: string;
  isFishingReeling: boolean;
  mountOwned: boolean;
  mounted: boolean;
  onMoveVector: (dx: number, dy: number) => void;
  onPrimaryPress: () => void;
  onFishHoldChange: (holding: boolean) => void;
  onOpenBag: () => void;
  onToggleMount: () => void;
}

export function TouchControls({
  visible,
  actionLabel,
  isFishingReeling,
  mountOwned,
  mounted,
  onMoveVector,
  onPrimaryPress,
  onFishHoldChange,
  onOpenBag,
  onToggleMount,
}: TouchControlsProps) {
  const padRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  if (!visible) return null;

  const maxRadius = 38;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const rawX = clientX - cx;
    const rawY = clientY - cy;
    const dist = Math.hypot(rawX, rawY);
    const clamped = Math.min(dist, maxRadius);
    const angle = Math.atan2(rawY, rawX);
    const kx = dist > 4 ? Math.cos(angle) * clamped : 0;
    const ky = dist > 4 ? Math.sin(angle) * clamped : 0;
    setKnob({ x: kx, y: ky });
    onMoveVector(kx / maxRadius, ky / maxRadius);
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    onMoveVector(0, 0);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-36 sm:bottom-32 z-20 flex items-end justify-between px-4 safe-x">
      {/* Left Virtual Joystick */}
      <div
        ref={padRef}
        role="group"
        aria-label="Kendali arah sentuh"
        className="pointer-events-auto relative h-28 w-28 rounded-full border-2 border-[#C7A675]/80 bg-[#231811]/70 touch-none flex items-center justify-center shadow-lg"
        onPointerDown={(e) => {
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          resetStick();
        }}
        onPointerCancel={resetStick}
      >
        <div className="h-2 w-2 rounded-full bg-[#C7A675]/40" />
        <div
          className="absolute h-12 w-12 rounded-full border-2 border-[#F4E7CF] bg-[#245A40]/95 shadow-md"
          style={{ transform: `translate(${knob.x}px, ${knob.y}px)` }}
        />
      </div>

      {/* Right Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        <div className="flex items-center gap-2">
          {mountOwned && (
            <button
              type="button"
              onClick={onToggleMount}
              aria-label={mounted ? "Turun dari Kuda" : "Naik Kuda"}
              className={`h-11 min-w-11 px-2.5 rounded-lg border-2 text-xs font-bold flex items-center justify-center gap-1 active:scale-95 transition-transform ${
                mounted
                  ? "border-[#E8B44C] bg-[#C98A1A] text-[#1E130C]"
                  : "border-[#C7A675] bg-[#2C1F17]/95 text-[#F4E7CF]"
              }`}
            >
              <HorseIcon size={16} />
            </button>
          )}
          <button
            type="button"
            onClick={onOpenBag}
            aria-label="Buka kantong barang"
            className="h-11 min-w-12 px-3 rounded-lg border-2 border-[#C7A675] bg-[#2C1F17]/95 text-[#F4E7CF] text-xs font-bold active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C]"
          >
            Tas
          </button>
        </div>

        <button
          type="button"
          aria-label={isFishingReeling ? "Tahan untuk menarik ikan" : `Aksi: ${actionLabel}`}
          onPointerDown={(e) => {
            e.preventDefault();
            if (isFishingReeling) {
              onFishHoldChange(true);
            } else {
              onPrimaryPress();
            }
          }}
          onPointerUp={() => {
            if (isFishingReeling) onFishHoldChange(false);
          }}
          onPointerLeave={() => {
            if (isFishingReeling) onFishHoldChange(false);
          }}
          onPointerCancel={() => {
            if (isFishingReeling) onFishHoldChange(false);
          }}
          className="h-16 min-w-16 px-4 rounded-xl border-2 border-[#E8B44C] bg-[#245A40] text-[#FBF6EC] text-sm font-extrabold shadow-lg active:scale-95 transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8B44C]"
        >
          {isFishingReeling ? "Tahan" : actionLabel}
        </button>
      </div>
    </div>
  );
}
