"use client";

import React from "react";

interface ItemIconProps {
  itemId: string;
  size?: number;
  className?: string;
}

/**
 * Handcrafted bespoke 16x16 pixel-grid SVG icons for every Nusantara tool, sword, ore, elixir, crop, fish, and dish.
 */
export function ItemIcon({ itemId, size = 28, className = "" }: ItemIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={className}
    >
      {renderGlyph(itemId)}
    </svg>
  );
}

function renderSword(blade: string, edge: string, guard: string, hilt: string): React.ReactNode {
  return (
    <>
      <rect x="2" y="12" width="2" height="2" fill={hilt} />
      <rect x="4" y="10" width="2" height="2" fill={hilt} />
      <rect x="4" y="8" width="5" height="2" fill={guard} />
      <rect x="6" y="10" width="2" height="2" fill={guard} />
      <rect x="7" y="7" width="3" height="2" fill={blade} />
      <rect x="9" y="5" width="3" height="3" fill={blade} />
      <rect x="11" y="3" width="3" height="3" fill={blade} />
      <rect x="12" y="2" width="2" height="2" fill={edge} />
      <rect x="8" y="6" width="2" height="1" fill={edge} />
      <rect x="10" y="4" width="2" height="1" fill={edge} />
    </>
  );
}

function renderOre(rock: string, nugget: string, shine: string): React.ReactNode {
  return (
    <>
      <rect x="3" y="5" width="10" height="8" fill={rock} />
      <rect x="5" y="3" width="6" height="11" fill={rock} />
      <rect x="4" y="6" width="3" height="3" fill={nugget} />
      <rect x="9" y="5" width="3" height="3" fill={nugget} />
      <rect x="6" y="9" width="4" height="3" fill={nugget} />
      <rect x="5" y="6" width="1" height="1" fill={shine} />
      <rect x="10" y="5" width="1" height="1" fill={shine} />
      <rect x="7" y="9" width="2" height="1" fill={shine} />
    </>
  );
}

function renderGlyph(id: string): React.ReactNode {
  switch (id) {
    // === TOOLS ===
    case "cangkul":
      return (
        <>
          <rect x="3" y="11" width="2" height="2" fill="#7D4E24" />
          <rect x="5" y="9" width="2" height="2" fill="#8C592B" />
          <rect x="7" y="7" width="2" height="2" fill="#7D4E24" />
          <rect x="9" y="5" width="2" height="2" fill="#8C592B" />
          <rect x="8" y="2" width="5" height="2" fill="#CBD5E1" />
          <rect x="11" y="4" width="3" height="4" fill="#94A3B8" />
          <rect x="12" y="7" width="2" height="2" fill="#E2E8F0" />
        </>
      );
    case "gembor":
      return (
        <>
          <rect x="5" y="6" width="7" height="6" fill="#2A7B88" />
          <rect x="6" y="7" width="5" height="2" fill="#5EEAD4" />
          <rect x="6" y="4" width="5" height="2" fill="#1F5F6A" />
          <rect x="12" y="7" width="2" height="4" fill="#1F5F6A" />
          <rect x="2" y="7" width="3" height="2" fill="#2A7B88" />
          <rect x="1" y="6" width="2" height="4" fill="#7DD3FC" />
        </>
      );
    case "arit":
      return (
        <>
          <rect x="3" y="11" width="2" height="3" fill="#7D4E24" />
          <rect x="5" y="9" width="2" height="2" fill="#8C592B" />
          <rect x="6" y="5" width="2" height="4" fill="#CBD5E1" />
          <rect x="7" y="3" width="5" height="2" fill="#E2E8F0" />
          <rect x="11" y="4" width="2" height="4" fill="#94A3B8" />
        </>
      );
    case "golok":
      return (
        <>
          <rect x="3" y="11" width="3" height="3" fill="#6B3E20" />
          <rect x="5" y="9" width="2" height="2" fill="#D99B26" />
          <rect x="7" y="6" width="3" height="4" fill="#94A3B8" />
          <rect x="9" y="3" width="4" height="5" fill="#E2E8F0" />
          <rect x="11" y="2" width="2" height="2" fill="#CBD5E1" />
        </>
      );
    case "belencong":
      return (
        <>
          <rect x="4" y="10" width="2" height="4" fill="#7D4E24" />
          <rect x="6" y="8" width="2" height="2" fill="#8C592B" />
          <rect x="8" y="6" width="2" height="2" fill="#7D4E24" />
          <rect x="4" y="3" width="8" height="2" fill="#94A3B8" />
          <rect x="11" y="4" width="2" height="4" fill="#CBD5E1" />
          <rect x="3" y="4" width="2" height="2" fill="#E2E8F0" />
        </>
      );
    case "pancing":
      return (
        <>
          <rect x="2" y="12" width="2" height="2" fill="#8C6239" />
          <rect x="4" y="10" width="2" height="2" fill="#A67A44" />
          <rect x="6" y="8" width="2" height="2" fill="#8C6239" />
          <rect x="8" y="6" width="2" height="2" fill="#C99A52" />
          <rect x="10" y="3" width="2" height="3" fill="#C99A52" />
          <rect x="12" y="4" width="1" height="7" fill="#E2E8F0" />
          <rect x="11" y="11" width="3" height="2" fill="#DC2626" />
        </>
      );

    // === MATERIAL-SCALED SWORDS ===
    case "pedang_kayu":
      return renderSword("#B07A46", "#E6C296", "#6B4223", "#4A2E1A");
    case "pedang_tembaga":
      return renderSword("#D97706", "#FDBA74", "#92400E", "#5C3A21");
    case "pedang_besi":
      return renderSword("#94A3B8", "#F8FAFC", "#475569", "#3B2314");
    case "pedang_emas":
      return renderSword("#EAB308", "#FEF08A", "#B45309", "#7C2D12");
    case "pedang_pamor":
      return renderSword("#9333EA", "#67E8F9", "#FACC15", "#312E81");

    // === MAX STAMINA UPGRADERS ===
    case "jamu_sakti":
      return (
        <>
          <rect x="6" y="2" width="4" height="2" fill="#92400E" />
          <rect x="5" y="4" width="6" height="2" fill="#FDE68A" />
          <rect x="4" y="6" width="8" height="7" fill="#D97706" />
          <rect x="5" y="7" width="6" height="5" fill="#F59E0B" />
          <rect x="6" y="8" width="2" height="3" fill="#FEF08A" />
        </>
      );
    case "buah_dewata":
      return (
        <>
          <rect x="7" y="1" width="2" height="3" fill="#16A34A" />
          <rect x="5" y="3" width="6" height="2" fill="#4ADE80" />
          <rect x="4" y="5" width="8" height="7" fill="#A855F7" />
          <rect x="3" y="7" width="10" height="4" fill="#C084FC" />
          <rect x="6" y="6" width="4" height="5" fill="#FDE047" />
          <rect x="7" y="7" width="2" height="2" fill="#FFFFFF" />
        </>
      );

    // === ORES, GEMS & MONSTER DROPS ===
    case "batu_bara":
      return renderOre("#1F2937", "#111827", "#6B7280");
    case "bijih_tembaga":
      return renderOre("#57534E", "#EA580C", "#FDBA74");
    case "bijih_besi":
      return renderOre("#475569", "#CBD5E1", "#FFFFFF");
    case "bijih_emas":
      return renderOre("#52525B", "#EAB308", "#FEF08A");
    case "bijih_pamor":
      return renderOre("#312E81", "#A855F7", "#67E8F9");
    case "kristal_kuarsa":
      return (
        <>
          <rect x="7" y="2" width="2" height="12" fill="#E0F2FE" />
          <rect x="5" y="5" width="6" height="8" fill="#BAE6FD" />
          <rect x="4" y="8" width="8" height="4" fill="#7DD3FC" />
          <rect x="7" y="4" width="1" height="5" fill="#FFFFFF" />
        </>
      );
    case "permata_zamrud":
      return (
        <>
          <rect x="5" y="2" width="6" height="12" fill="#059669" />
          <rect x="3" y="4" width="10" height="8" fill="#10B981" />
          <rect x="5" y="4" width="4" height="4" fill="#6EE7B7" />
          <rect x="6" y="5" width="2" height="2" fill="#ECFDF5" />
        </>
      );
    case "lendir_slime":
      return (
        <>
          <rect x="4" y="6" width="8" height="7" fill="#16A34A" />
          <rect x="5" y="4" width="6" height="8" fill="#4ADE80" />
          <rect x="6" y="6" width="2" height="2" fill="#DCFCE7" />
        </>
      );
    case "sayap_kelelawar":
      return (
        <>
          <rect x="2" y="5" width="5" height="6" fill="#4C1D95" />
          <rect x="9" y="5" width="5" height="6" fill="#4C1D95" />
          <rect x="6" y="7" width="4" height="4" fill="#1E1B4B" />
          <rect x="3" y="6" width="2" height="2" fill="#7C3AED" />
        </>
      );

    // === SEEDS ===
    case "benih_padi":
    case "benih_kangkung":
    case "benih_cabai":
    case "benih_jagung":
    case "benih_singkong":
    case "benih_bawang":
    case "benih_terong": {
      const seedTint: Record<string, string> = {
        benih_padi: "#EAB308",
        benih_kangkung: "#22C55E",
        benih_cabai: "#EF4444",
        benih_jagung: "#FACC15",
        benih_singkong: "#A9754F",
        benih_bawang: "#C04B72",
        benih_terong: "#7E22CE",
      };
      return (
        <>
          <rect x="3" y="4" width="10" height="10" fill="#C69C6D" />
          <rect x="4" y="3" width="8" height="2" fill="#9E7344" />
          <rect x="5" y="6" width="6" height="6" fill="#F4E7CF" />
          <rect x="6" y="7" width="4" height="4" fill={seedTint[id] || "#22C55E"} />
        </>
      );
    }

    // === CROPS & FORAGE ===
    case "gabah_padi":
      return (
        <>
          <rect x="7" y="8" width="2" height="6" fill="#65A30D" />
          <rect x="5" y="3" width="6" height="6" fill="#EAB308" />
          <rect x="4" y="5" width="3" height="4" fill="#FDE047" />
          <rect x="9" y="4" width="3" height="4" fill="#FACC15" />
        </>
      );
    case "kangkung":
      return (
        <>
          <rect x="6" y="9" width="4" height="5" fill="#4ADE80" />
          <rect x="3" y="4" width="5" height="6" fill="#16A34A" />
          <rect x="8" y="3" width="5" height="6" fill="#22C55E" />
        </>
      );
    case "cabai_rawit":
      return (
        <>
          <rect x="6" y="3" width="3" height="2" fill="#16A34A" />
          <rect x="5" y="5" width="5" height="5" fill="#DC2626" />
          <rect x="7" y="9" width="4" height="4" fill="#EF4444" />
          <rect x="9" y="12" width="2" height="2" fill="#B91C1C" />
        </>
      );
    case "jagung_manis":
      return (
        <>
          <rect x="5" y="3" width="6" height="9" fill="#FACC15" />
          <rect x="6" y="4" width="2" height="7" fill="#FEF08A" />
          <rect x="4" y="9" width="3" height="5" fill="#22C55E" />
          <rect x="9" y="9" width="3" height="5" fill="#16A34A" />
        </>
      );
    case "singkong":
      return (
        <>
          <rect x="3" y="7" width="10" height="5" fill="#8C5A34" />
          <rect x="5" y="6" width="6" height="6" fill="#B07D52" />
          <rect x="11" y="8" width="2" height="3" fill="#F4E7CF" />
        </>
      );
    case "bawang_merah":
      return (
        <>
          <rect x="7" y="2" width="2" height="4" fill="#4ADE80" />
          <rect x="4" y="6" width="8" height="7" fill="#9D2E55" />
          <rect x="6" y="7" width="4" height="5" fill="#D15880" />
        </>
      );
    case "terong_ungu":
      return (
        <>
          <rect x="6" y="2" width="4" height="3" fill="#16A34A" />
          <rect x="5" y="5" width="6" height="8" fill="#6B21A8" />
          <rect x="6" y="6" width="2" height="5" fill="#9333EA" />
        </>
      );
    case "kelapa_muda":
      return (
        <>
          <rect x="4" y="4" width="8" height="9" fill="#3F7D20" />
          <rect x="5" y="5" width="5" height="6" fill="#65A30D" />
          <rect x="6" y="3" width="4" height="2" fill="#8C6239" />
        </>
      );
    case "pisang_raja":
      return (
        <>
          <rect x="4" y="3" width="3" height="3" fill="#65A30D" />
          <rect x="4" y="6" width="8" height="4" fill="#FACC15" />
          <rect x="6" y="9" width="7" height="4" fill="#EAB308" />
        </>
      );
    case "mangga_harum":
      return (
        <>
          <rect x="7" y="2" width="3" height="2" fill="#16A34A" />
          <rect x="4" y="4" width="8" height="9" fill="#F59E0B" />
          <rect x="5" y="5" width="4" height="5" fill="#FDE047" />
        </>
      );
    case "bunga_melati":
      return (
        <>
          <rect x="7" y="10" width="2" height="4" fill="#16A34A" />
          <rect x="4" y="5" width="8" height="6" fill="#FFFFFF" />
          <rect x="6" y="3" width="4" height="9" fill="#F8FAFC" />
          <rect x="7" y="7" width="2" height="2" fill="#FACC15" />
        </>
      );
    case "jamur_hutan":
      return (
        <>
          <rect x="6" y="9" width="4" height="5" fill="#F4E7CF" />
          <rect x="3" y="4" width="10" height="5" fill="#B45309" />
          <rect x="5" y="5" width="2" height="2" fill="#FEF3C7" />
          <rect x="9" y="6" width="2" height="2" fill="#FEF3C7" />
        </>
      );
    case "daun_teh":
      return (
        <>
          <rect x="4" y="5" width="5" height="7" fill="#16A34A" />
          <rect x="8" y="4" width="5" height="6" fill="#4ADE80" />
          <rect x="7" y="10" width="2" height="4" fill="#15803D" />
        </>
      );
    case "kerang_mutiara":
      return (
        <>
          <rect x="3" y="6" width="10" height="6" fill="#F472B6" />
          <rect x="5" y="4" width="6" height="8" fill="#FBCFE8" />
          <rect x="7" y="7" width="2" height="2" fill="#FFFFFF" />
        </>
      );

    // === FISH (FRESHWATER & COASTAL) ===
    case "ikan_lele":
    case "ikan_nila":
    case "ikan_gurame":
    case "belut_sawah":
    case "udang_kali":
    case "ikan_kakap":
    case "cumi_cumi":
    case "kepiting_bakau":
    case "ikan_tuna": {
      const fishColor: Record<string, [string, string]> = {
        ikan_lele: ["#475569", "#94A3B8"],
        ikan_nila: ["#EA580C", "#FDBA74"],
        ikan_gurame: ["#0F766E", "#5EEAD4"],
        belut_sawah: ["#78350F", "#B45309"],
        udang_kali: ["#DC2626", "#FCA5A5"],
        ikan_kakap: ["#E11D48", "#FDA4AF"],
        cumi_cumi: ["#7C3AED", "#DDD6FE"],
        kepiting_bakau: ["#B91C1C", "#F87171"],
        ikan_tuna: ["#1D4ED8", "#93C5FD"],
      };
      const [c1, c2] = fishColor[id] || ["#2563EB", "#93C5FD"];
      return (
        <>
          <rect x="2" y="6" width="3" height="4" fill={c1} />
          <rect x="5" y="5" width="8" height="6" fill={c1} />
          <rect x="6" y="6" width="5" height="3" fill={c2} />
          <rect x="11" y="7" width="1" height="1" fill="#0F172A" />
        </>
      );
    }

    // === ANIMAL PRODUCTS ===
    case "telur_ayam":
    case "telur_bebek":
      return (
        <>
          <rect x="5" y="4" width="6" height="9" fill={id === "telur_ayam" ? "#F5E2C4" : "#BAE6FD"} />
          <rect x="6" y="3" width="4" height="11" fill={id === "telur_ayam" ? "#FBF2E3" : "#E0F2FE"} />
          <rect x="6" y="5" width="2" height="3" fill="#FFFFFF" />
        </>
      );

    // === MATERIALS ===
    case "kayu_jati":
      return (
        <>
          <rect x="2" y="6" width="12" height="6" fill="#7D4C29" />
          <rect x="3" y="7" width="10" height="2" fill="#A0673B" />
          <rect x="11" y="7" width="2" height="4" fill="#D9B282" />
        </>
      );
    case "bambu":
      return (
        <>
          <rect x="5" y="2" width="3" height="12" fill="#4D7C0F" />
          <rect x="9" y="3" width="3" height="11" fill="#65A30D" />
          <rect x="5" y="6" width="7" height="1" fill="#365314" />
          <rect x="5" y="10" width="7" height="1" fill="#365314" />
        </>
      );
    case "batu_kali":
      return (
        <>
          <rect x="3" y="6" width="10" height="7" fill="#64748B" />
          <rect x="5" y="4" width="6" height="7" fill="#94A3B8" />
          <rect x="6" y="5" width="3" height="2" fill="#CBD5E1" />
        </>
      );
    case "serat_rumput":
      return (
        <>
          <rect x="4" y="6" width="2" height="7" fill="#16A34A" />
          <rect x="7" y="4" width="2" height="9" fill="#22C55E" />
          <rect x="10" y="6" width="2" height="7" fill="#15803D" />
          <rect x="4" y="10" width="8" height="2" fill="#A16207" />
        </>
      );
    case "pupuk_alami":
      return (
        <>
          <rect x="4" y="5" width="8" height="8" fill="#6B4423" />
          <rect x="5" y="3" width="6" height="3" fill="#92400E" />
          <rect x="6" y="7" width="4" height="4" fill="#84CC16" />
        </>
      );

    // === NUSANTARA FOOD ===
    case "kopi_tubruk":
    case "teh_kabut":
      return (
        <>
          <rect x="4" y="6" width="7" height="7" fill="#F4E7CF" />
          <rect x="11" y="7" width="2" height="4" fill="#D4B483" />
          <rect x="5" y="7" width="5" height="2" fill={id === "teh_kabut" ? "#16A34A" : "#3B2314"} />
          <rect x="6" y="3" width="1" height="2" fill="#CBD5E1" />
          <rect x="9" y="2" width="1" height="3" fill="#CBD5E1" />
        </>
      );
    case "nasi_uduk":
      return (
        <>
          <rect x="2" y="9" width="12" height="4" fill="#15803D" />
          <rect x="4" y="5" width="8" height="5" fill="#F8FAFC" />
          <rect x="6" y="4" width="4" height="2" fill="#F59E0B" />
          <rect x="10" y="7" width="3" height="3" fill="#DC2626" />
        </>
      );
    case "pecel_lele":
      return (
        <>
          <rect x="2" y="9" width="12" height="4" fill="#8C5A32" />
          <rect x="3" y="6" width="8" height="4" fill="#B45309" />
          <rect x="10" y="7" width="3" height="3" fill="#DC2626" />
          <rect x="4" y="4" width="4" height="2" fill="#22C55E" />
        </>
      );
    case "pisang_goreng":
      return (
        <>
          <rect x="3" y="9" width="10" height="4" fill="#F4E7CF" />
          <rect x="4" y="6" width="4" height="5" fill="#D97706" />
          <rect x="8" y="5" width="4" height="6" fill="#F59E0B" />
        </>
      );
    case "tumis_kangkung":
      return (
        <>
          <rect x="3" y="8" width="10" height="5" fill="#F4E7CF" />
          <rect x="4" y="5" width="8" height="5" fill="#15803D" />
          <rect x="6" y="6" width="2" height="2" fill="#EF4444" />
          <rect x="9" y="6" width="2" height="2" fill="#C04B72" />
        </>
      );
    case "es_kelapa":
      return (
        <>
          <rect x="4" y="6" width="8" height="7" fill="#3F7D20" />
          <rect x="5" y="5" width="6" height="3" fill="#E0F2FE" />
          <rect x="9" y="2" width="2" height="5" fill="#F97316" />
        </>
      );
    default:
      return <rect x="4" y="4" width="8" height="8" fill="#D99B26" />;
  }
}
