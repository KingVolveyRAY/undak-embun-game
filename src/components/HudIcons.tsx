"use client";

import React from "react";
import { getTimeOfDayLabel } from "@/game/catalog";
import type { SceneId, SeasonId, WeatherId } from "@/game/types";

export function GearIcon({ size = 20, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M12 8.75a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5Z"
        stroke="currentColor"
        strokeWidth="2.1"
      />
      <path
        d="M19.4 13.5a7.7 7.7 0 0 0 .06-3l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.5 7.5 0 0 0-2.6-1.5l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54a7.5 7.5 0 0 0-2.6 1.5l-2.39-.96a.5.5 0 0 0-.61.22L1.39 8.28a.5.5 0 0 0 .12.64L3.54 10.5a7.7 7.7 0 0 0 .06 3l-2.09 1.58a.5.5 0 0 0-.12.64l1.92 3.32a.5.5 0 0 0 .61.22l2.39-.96a7.5 7.5 0 0 0 2.6 1.5l.36 2.54a.5.5 0 0 0 .5.42h3.84a.5.5 0 0 0 .5-.42l.36-2.54a7.5 7.5 0 0 0 2.6-1.5l2.39.96a.5.5 0 0 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64L19.4 13.5Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MapIcon({ size = 20, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20V6.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M9 4v13.5M15 6.5V20" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

export function HorseIcon({ size = 20, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path
        d="M5 17v-5a4 4 0 0 1 4-4h4l3-4 2 1-1 3 3 2-1.5 2.5-2.5-.5v5M7 17v3M16 17v3M9 13h6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ClockIcon({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2.1" />
      <path d="M12 7v5l3.2 2" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function EventStarIcon({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="m12 2 2.7 6.3 6.8.6-5.2 4.5 1.6 6.6L12 16.5 6.1 20l1.6-6.6L2.5 8.9l6.8-.6L12 2Z" />
    </svg>
  );
}

export function InstallAppIcon({ size = 18, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
      <path d="M12 3v12m0 0-4-4m4 4 4-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Dynamic Weather + Time-of-Day Icon:
 * Adapts to Cerah Pagi / Siang / Sore / Malam, Berawan, Gerimis, Hujan Deras, and Gua Tambang!
 */
export function WeatherTimeIcon({
  weather,
  timeMinutes,
  scene,
  size = 24,
}: {
  weather: WeatherId;
  timeMinutes: number;
  scene: SceneId;
  size?: number;
}) {
  if (scene === "gua") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="Suasana Gua Tambang">
        <rect x="4" y="3" width="16" height="18" rx="4" fill="#1E1B2E" stroke="#64748B" strokeWidth="1.5" />
        <path d="M12 6c2 2.4 3.5 4.2 3.5 6.3a3.5 3.5 0 1 1-7 0C8.5 10.2 10 8.4 12 6Z" fill="#F97316" />
        <circle cx="12" cy="13" r="1.8" fill="#FEF08A" />
      </svg>
    );
  }

  const tod = getTimeOfDayLabel(timeMinutes);
  const isNight = tod === "Malam" || tod === "Larut";
  const isSunset = tod === "Sore";
  const isMorning = tod === "Pagi";

  if (weather === "hujan" || weather === "gerimis") {
    const heavy = weather === "hujan";
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label={heavy ? "Hujan Deras" : "Gerimis"}>
        <path
          d="M7 14.5h10.5a3.5 3.5 0 0 0 .4-6.98A5 5 0 0 0 8.2 6.5a4 4 0 0 0-1.2 8Z"
          fill={heavy ? "#64748B" : "#94A3B8"}
        />
        <path
          d={heavy ? "M8 17l-1.5 4M12 17l-1.5 4M16 17l-1.5 4" : "M9 17l-1 3M15 17l-1 3"}
          stroke={heavy ? "#38BDF8" : "#BAE6FD"}
          strokeWidth="2"
          strokeLinecap="round"
        />
        {heavy && <path d="M13 13l-1.5 3h2l-1 2.5" stroke="#FDE047" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
    );
  }

  if (weather === "berawan") {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="Berawan">
        {isNight ? (
          <path d="M16 4.5A4.8 4.8 0 1 0 20.5 11a4 4 0 0 1-4.5-6.5Z" fill="#FEF08A" />
        ) : (
          <circle cx="16.5" cy="8" r="3.8" fill={isSunset ? "#FB923C" : "#FACC15"} />
        )}
        <path
          d="M6.5 18h10a3.5 3.5 0 0 0 .4-6.98 4.8 4.8 0 0 0-9.2-1.1A3.8 3.8 0 0 0 6.5 18Z"
          fill="#E2E8F0"
        />
      </svg>
    );
  }

  // Cerah — adapts cleanly to Pagi (sunrise), Siang (bright sun), Sore (golden sunset), Malam (moon & stars)!
  if (isNight) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="Cerah Malam">
        <path d="M15.5 4.2A7 7 0 1 0 20 15.6a5.6 5.6 0 0 1-4.5-11.4Z" fill="#FEF08A" />
        <circle cx="17.5" cy="7" r="1.2" fill="#E0F2FE" />
        <circle cx="20" cy="10.5" r="0.9" fill="#FDE68A" />
      </svg>
    );
  }

  if (isSunset) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="Cerah Sore">
        <path d="M4 17h16" stroke="#EA580C" strokeWidth="2" strokeLinecap="round" />
        <path d="M7 17a5 5 0 0 1 10 0" fill="#FB923C" />
        <path d="M12 5v3M6.5 8.5l2 2M17.5 8.5l-2 2" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (isMorning) {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="Cerah Pagi">
        <path d="M4 17.5h16" stroke="#86EFAC" strokeWidth="2" strokeLinecap="round" />
        <path d="M7.5 17a4.5 4.5 0 0 1 9 0" fill="#FDE047" />
        <path d="M12 5v3M7 8l1.8 1.8M17 8l-1.8 1.8" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="Cerah Siang">
      <circle cx="12" cy="12" r="4.8" fill="#FACC15" />
      <path
        d="M12 2.5v2.3M12 19.2v2.3M2.5 12h2.3M19.2 12h2.3M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"
        stroke="#FDE047"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Distinct Nusantara Season Emblem (Pranata Mangsa):
 * Rendeng (Tunas & Embun), Gadu (Padi Emas), Pancaroba (Angin & Daun Senja), Labuh (Hujan Tropis)
 */
export function SeasonIcon({ season, size = 18 }: { season: SeasonId; size?: number }) {
  switch (season) {
    case "rendeng":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="Musim Rendeng">
          <path d="M12 20v-9" stroke="#86EFAC" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M12 13C7 13 5 9.5 5 6c3.8 0 7 2.2 7 7Z" fill="#4ADE80" />
          <path d="M12 11c4.5 0 7-2.8 7-6-3.8 0-7 1.8-7 6Z" fill="#22C55E" />
          <circle cx="18" cy="17" r="2.2" fill="#7DD3FC" />
        </svg>
      );
    case "gadu":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="Musim Gadu">
          <circle cx="12" cy="12" r="5" fill="#FDE047" />
          <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" stroke="#F59E0B" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
    case "pancaroba":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="Musim Pancaroba">
          <path d="M4 9h10a2.5 2.5 0 1 0-2.5-2.5M3 14h14a2.5 2.5 0 1 1-2.5 2.5" stroke="#FDBA74" strokeWidth="2.1" strokeLinecap="round" />
          <path d="M17 5c3 .6 4 2.8 3.2 5.2-2.2-.2-3.8-1.8-3.2-5.2Z" fill="#EA580C" />
        </svg>
      );
    case "labuh":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="Musim Labuh">
          <path d="M6.5 14h11a3.2 3.2 0 0 0 .4-6.4 4.7 4.7 0 0 0-8.9-1A3.6 3.6 0 0 0 6.5 14Z" fill="#BAE6FD" />
          <path d="M8.5 16.5l-1 3.5M12.5 16.5l-1 3.5M16.5 16.5l-1 3.5" stroke="#38BDF8" strokeWidth="2.1" strokeLinecap="round" />
        </svg>
      );
  }
}

/**
 * Miniature Player Character Avatar with Nusantara Caping Hat for the World Map Marker!
 */
export function PlayerMapMarker({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-label="Posisi Karaktermu" shapeRendering="crispEdges">
      <circle cx="12" cy="12" r="11" fill="#245A40" stroke="#FDE047" strokeWidth="2" />
      {/* Caping bamboo hat */}
      <polygon points="12,3 20,10 4,10" fill="#E8B44C" />
      <rect x="6" y="9" width="12" height="2" fill="#B47A14" />
      {/* Face & eyes */}
      <rect x="8" y="11" width="8" height="6" fill="#F4C79B" />
      <rect x="10" y="13" width="1.5" height="1.5" fill="#231811" />
      <rect x="13" y="13" width="1.5" height="1.5" fill="#231811" />
      {/* Shirt */}
      <rect x="7" y="17" width="10" height="4" fill="#9C4327" />
    </svg>
  );
}
