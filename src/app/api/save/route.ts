import { NextRequest, NextResponse } from "next/server";
import { SerializedSave } from "@/game/types";
import { getAuthenticatedFarmerId } from "@/lib/auth";
import { getSql } from "@/lib/db";

const VALID_SEASONS = new Set(["rendeng", "gadu", "pancaroba", "labuh"]);

export async function PUT(req: NextRequest) {
  try {
    const farmerId = await getAuthenticatedFarmerId();
    if (!farmerId) {
      return NextResponse.json({ error: "Belum ada sesi petani aktif." }, { status: 401 });
    }

    const body = (await req.json()) as { state?: SerializedSave };
    const st = body.state;
    if (!st || typeof st !== "object" || typeof st.day !== "number" || !VALID_SEASONS.has(st.season)) {
      return NextResponse.json({ error: "Format data simpanan tidak valid." }, { status: 400 });
    }

    const dayNumber = Math.max(1, Math.min(99999, Math.floor(st.day)));
    const rupiah = Math.max(0, Math.min(999999999, Math.floor(st.rupiah || 0)));
    const totalEarned = Math.max(0, Math.min(999999999, Math.floor(st.stats?.totalEarned || 0)));
    const cropsHarvested = Math.max(0, Math.floor(st.stats?.cropsHarvested || 0));
    const fishCaught = Math.max(0, Math.floor(st.stats?.fishCaught || 0));
    const questsCompleted = Math.max(0, Math.floor(st.stats?.questsCompleted || 0));

    const sql = getSql();
    await sql`
      INSERT INTO farm_saves (
        farmer_id, day_number, season, rupiah, total_earned,
        crops_harvested, fish_caught, quests_completed, state_json, updated_at
      )
      VALUES (
        ${farmerId}, ${dayNumber}, ${st.season}, ${rupiah}, ${totalEarned},
        ${cropsHarvested}, ${fishCaught}, ${questsCompleted}, ${JSON.stringify(st)}::jsonb, NOW()
      )
      ON CONFLICT (farmer_id) DO UPDATE SET
        day_number = EXCLUDED.day_number,
        season = EXCLUDED.season,
        rupiah = EXCLUDED.rupiah,
        total_earned = EXCLUDED.total_earned,
        crops_harvested = EXCLUDED.crops_harvested,
        fish_caught = EXCLUDED.fish_caught,
        quests_completed = EXCLUDED.quests_completed,
        state_json = EXCLUDED.state_json,
        updated_at = NOW()
    `;

    return NextResponse.json({ ok: true, savedAt: new Date().toISOString() });
  } catch (err) {
    console.error("PUT /api/save error:", err);
    return NextResponse.json({ error: "Gagal menyimpan data ke Neon Cloud." }, { status: 500 });
  }
}
