import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { buildTiledMapJson } from "../src/game/phaser/tiledMapBuilder";
import type { SceneId } from "../src/game/types";

const SCENES: SceneId[] = [
  "ladang",
  "halte",
  "kampung",
  "hutan",
  "pesisir",
  "lembah",
  "rumah",
  "gua",
];

const outDir = path.resolve(process.cwd(), "public", "maps");
mkdirSync(outDir, { recursive: true });

for (const scene of SCENES) {
  const json = buildTiledMapJson(scene);
  const outPath = path.join(outDir, `${scene}.json`);
  writeFileSync(outPath, JSON.stringify(json, null, 2), "utf8");
  console.log(`Exported Tiled 1.10 map: public/maps/${scene}.json (${json.width}x${json.height})`);
}
