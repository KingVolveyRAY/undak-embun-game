import { NextResponse } from "next/server";
import { getSql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sql = getSql();
    const rows = await sql`
      SELECT
        f.farmer_name,
        f.village_name,
        s.day_number,
        s.season,
        s.rupiah,
        s.total_earned,
        s.crops_harvested,
        s.fish_caught,
        s.quests_completed,
        s.updated_at
      FROM farm_saves s
      INNER JOIN farmers f ON f.id = s.farmer_id
      ORDER BY s.total_earned DESC, s.day_number DESC
      LIMIT 20
    `;

    const entries = rows.map((r) => ({
      farmerName: r.farmer_name as string,
      villageName: r.village_name as string,
      dayNumber: Number(r.day_number),
      season: r.season as string,
      rupiah: Number(r.rupiah),
      totalEarned: Number(r.total_earned),
      cropsHarvested: Number(r.crops_harvested),
      fishCaught: Number(r.fish_caught),
      questsCompleted: Number(r.quests_completed),
      updatedAt: String(r.updated_at),
    }));

    return NextResponse.json({ entries });
  } catch (err) {
    console.error("GET /api/leaderboard error:", err);
    return NextResponse.json({ error: "Gagal memuat Papan Panen Desa." }, { status: 500 });
  }
}
