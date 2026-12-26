import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createInitialGameState, serializeState } from "@/game/engine";
import { SerializedSave } from "@/game/types";
import {
  SESSION_COOKIE,
  buildSessionCookieHeader,
  getAuthenticatedFarmerId,
  hashPin,
  normalizeFarmerName,
  verifyPin,
} from "@/lib/auth";
import { getSql } from "@/lib/db";

export async function GET() {
  try {
    const farmerId = await getAuthenticatedFarmerId();
    if (!farmerId) {
      return NextResponse.json({ authenticated: false, profile: null, save: null });
    }

    const sql = getSql();
    const rows = await sql`
      SELECT f.id, f.farmer_name, f.village_name, f.pin_salt, s.state_json
      FROM farmers f
      LEFT JOIN farm_saves s ON s.farmer_id = f.id
      WHERE f.id = ${farmerId}
      LIMIT 1
    `;

    if (rows.length === 0) {
      return NextResponse.json({ authenticated: false, profile: null, save: null });
    }

    const row = rows[0];
    return NextResponse.json({
      authenticated: true,
      profile: {
        id: row.id as string,
        farmerName: row.farmer_name as string,
        villageName: row.village_name as string,
        isGuest: row.pin_salt === "guest",
      },
      save: (row.state_json as SerializedSave | null) ?? null,
    });
  } catch (err) {
    console.error("GET /api/session error:", err);
    return NextResponse.json({ error: "Gagal memuat sesi petani dari server." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      mode?: "guest" | "login" | "claim";
      farmerName?: string;
      pin?: string;
      villageName?: string;
      currentState?: SerializedSave;
    };

    const sql = getSql();
    const mode = body.mode;

    if (mode === "guest") {
      const id = `frm_${crypto.randomBytes(8).toString("hex")}`;
      const suffix = crypto.randomInt(100, 999);
      const farmerName = `Petani ${suffix}`;
      const nameNormalized = `guest_${id}`;
      const villageName = "Desa Embun";
      const initial = serializeState(createInitialGameState(farmerName, villageName));

      await sql`
        INSERT INTO farmers (id, farmer_name, name_normalized, pin_hash, pin_salt, village_name)
        VALUES (${id}, ${farmerName}, ${nameNormalized}, 'guest', 'guest', ${villageName})
      `;

      await sql`
        INSERT INTO farm_saves (farmer_id, day_number, season, rupiah, total_earned, crops_harvested, fish_caught, quests_completed, state_json)
        VALUES (${id}, ${initial.day}, ${initial.season}, ${initial.rupiah}, 0, 0, 0, 0, ${JSON.stringify(initial)}::jsonb)
      `;

      const res = NextResponse.json({
        authenticated: true,
        created: true,
        profile: { id, farmerName, villageName, isGuest: true },
        save: initial,
      });
      res.cookies.set(buildSessionCookieHeader(id));
      return res;
    }

    const rawName = (body.farmerName || "").trim();
    const rawPin = (body.pin || "").trim();
    const rawVillage = (body.villageName || "Desa Embun").trim().slice(0, 28) || "Desa Embun";

    if (rawName.length < 2 || rawName.length > 24) {
      return NextResponse.json({ error: "Nama Petani harus 2 sampai 24 karakter." }, { status: 400 });
    }
    if (!/^\d{4}$/.test(rawPin)) {
      return NextResponse.json({ error: "PIN harus berupa tepat 4 angka (contoh: 1234)." }, { status: 400 });
    }

    const nameNorm = normalizeFarmerName(rawName);

    if (mode === "claim") {
      const currentId = await getAuthenticatedFarmerId();
      if (!currentId) {
        return NextResponse.json({ error: "Sesi aktif tidak ditemukan." }, { status: 401 });
      }
      const existing = await sql`
        SELECT id FROM farmers WHERE name_normalized = ${nameNorm} AND id <> ${currentId} LIMIT 1
      `;
      if (existing.length > 0) {
        return NextResponse.json(
          { error: "Nama Petani sudah dipakai warga lain. Pilih nama lain atau masuk lewat tab Masuk." },
          { status: 409 },
        );
      }

      const { hash, salt } = hashPin(rawPin);
      await sql`
        UPDATE farmers
        SET farmer_name = ${rawName},
            name_normalized = ${nameNorm},
            pin_hash = ${hash},
            pin_salt = ${salt},
            village_name = ${rawVillage},
            updated_at = NOW()
        WHERE id = ${currentId}
      `;

      if (body.currentState) {
        const st: SerializedSave = {
          ...body.currentState,
          farmerName: rawName,
          villageName: rawVillage,
        };
        await sql`
          UPDATE farm_saves
          SET state_json = ${JSON.stringify(st)}::jsonb,
              day_number = ${st.day},
              season = ${st.season},
              rupiah = ${st.rupiah},
              total_earned = ${st.stats?.totalEarned ?? 0},
              crops_harvested = ${st.stats?.cropsHarvested ?? 0},
              fish_caught = ${st.stats?.fishCaught ?? 0},
              quests_completed = ${st.stats?.questsCompleted ?? 0},
              updated_at = NOW()
          WHERE farmer_id = ${currentId}
        `;
      }

      const res = NextResponse.json({
        authenticated: true,
        profile: { id: currentId, farmerName: rawName, villageName: rawVillage, isGuest: false },
      });
      res.cookies.set(buildSessionCookieHeader(currentId));
      return res;
    }

    if (mode === "login") {
      const existing = await sql`
        SELECT f.id, f.farmer_name, f.village_name, f.pin_hash, f.pin_salt, s.state_json
        FROM farmers f
        LEFT JOIN farm_saves s ON s.farmer_id = f.id
        WHERE f.name_normalized = ${nameNorm}
        LIMIT 1
      `;

      if (existing.length > 0) {
        const row = existing[0];
        const valid = verifyPin(rawPin, row.pin_hash as string, row.pin_salt as string);
        if (!valid) {
          return NextResponse.json({ error: "PIN 4 digit salah untuk Nama Petani ini." }, { status: 401 });
        }
        const res = NextResponse.json({
          authenticated: true,
          created: false,
          profile: {
            id: row.id as string,
            farmerName: row.farmer_name as string,
            villageName: row.village_name as string,
            isGuest: false,
          },
          save: (row.state_json as SerializedSave | null) ?? null,
        });
        res.cookies.set(buildSessionCookieHeader(row.id as string));
        return res;
      }

      // Create new named farmer!
      const id = `frm_${crypto.randomBytes(8).toString("hex")}`;
      const { hash, salt } = hashPin(rawPin);
      const initial = serializeState(createInitialGameState(rawName, rawVillage));

      await sql`
        INSERT INTO farmers (id, farmer_name, name_normalized, pin_hash, pin_salt, village_name)
        VALUES (${id}, ${rawName}, ${nameNorm}, ${hash}, ${salt}, ${rawVillage})
      `;
      await sql`
        INSERT INTO farm_saves (farmer_id, day_number, season, rupiah, total_earned, crops_harvested, fish_caught, quests_completed, state_json)
        VALUES (${id}, ${initial.day}, ${initial.season}, ${initial.rupiah}, 0, 0, 0, 0, ${JSON.stringify(initial)}::jsonb)
      `;

      const res = NextResponse.json({
        authenticated: true,
        created: true,
        profile: { id, farmerName: rawName, villageName: rawVillage, isGuest: false },
        save: initial,
      });
      res.cookies.set(buildSessionCookieHeader(id));
      return res;
    }

    return NextResponse.json({ error: "Mode sesi tidak valid." }, { status: 400 });
  } catch (err) {
    console.error("POST /api/session error:", err);
    return NextResponse.json({ error: "Terjadi gangguan saat menyimpan sesi petani." }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return res;
}
