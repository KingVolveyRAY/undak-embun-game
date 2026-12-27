import type { GroundType, SceneId } from "../types";
import { getMap, type MapData, TILE_SIZE } from "../worldGen";

const TILESET_COLS = 16;
const TILESET_ROWS = 12;

export const TILESET_NAME = "nusantara_terrain";

const gid = (col: number, row: number) => row * TILESET_COLS + col + 1;

function getNeighbor(map: MapData, tx: number, ty: number): GroundType | null {
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return null;
  return map.ground[ty][tx];
}

function isGrassLike(g: GroundType | null): boolean {
  return g === "grass" || g === "grass_lush" || g === "tea_grass";
}

function isWaterLike(g: GroundType | null): boolean {
  return g === "water_pond" || g === "irrigation" || g === "bamboo_bridge" || g === "ocean" || g === "wood_pier";
}

export interface TiledLayerJson {
  id: number;
  name: string;
  type: "tilelayer";
  visible: boolean;
  opacity: number;
  x: number;
  y: number;
  width: number;
  height: number;
  data: number[];
}

export interface TiledMapJson {
  compressionlevel: number;
  height: number;
  width: number;
  infinite: boolean;
  orientation: "orthogonal";
  renderorder: "right-down";
  tiledversion: string;
  tileheight: number;
  tilewidth: number;
  type: "map";
  version: string;
  nextlayerid: number;
  nextobjectid: number;
  tilesets: Array<{
    columns: number;
    firstgid: number;
    image: string;
    imageheight: number;
    imagewidth: number;
    margin: number;
    name: string;
    spacing: number;
    tilecount: number;
    tileheight: number;
    tilewidth: number;
  }>;
  layers: TiledLayerJson[];
}

/**
 * Serializes any Undak Embun scene MapData into a genuine Tiled 1.10 JSON tilemap
 * with 3 orthogonal layers: `ground`, `transitions` (4-bit autotiled edges), and `decor`.
 * Compatible directly with both Phaser 4 `make.tilemap()` and Tiled Map Editor!
 */
export function buildTiledMapJson(scene: SceneId): TiledMapJson {
  const map = getMap(scene);
  const w = map.width;
  const h = map.height;
  const groundData = new Array<number>(w * h).fill(0);
  const transData = new Array<number>(w * h).fill(0);
  const decorData = new Array<number>(w * h).fill(0);

  for (let ty = 0; ty < h; ty++) {
    for (let tx = 0; tx < w; tx++) {
      const idx = ty * w + tx;
      const g = map.ground[ty][tx];
      const nTop = getNeighbor(map, tx, ty - 1);
      const nRight = getNeighbor(map, tx + 1, ty);
      const nBot = getNeighbor(map, tx, ty + 1);
      const nLeft = getNeighbor(map, tx - 1, ty);

      // 1. Base ground GID
      switch (g) {
        case "grass":
          groundData[idx] = gid(tx % 4, ty % 4);
          break;
        case "grass_lush":
          groundData[idx] = gid(4 + (tx % 4), ty % 4);
          break;
        case "dirt_path": {
          groundData[idx] = gid(8 + (tx % 4), ty % 4);
          const mask =
            (isGrassLike(nTop) ? 1 : 0) |
            (isGrassLike(nRight) ? 2 : 0) |
            (isGrassLike(nBot) ? 4 : 0) |
            (isGrassLike(nLeft) ? 8 : 0);
          if (mask > 0) transData[idx] = gid(mask, 8);
          break;
        }
        case "terrace_soil": {
          groundData[idx] = gid(12 + (tx % 4), ty % 4);
          const mask =
            (nTop !== "terrace_soil" ? 1 : 0) |
            (nRight !== "terrace_soil" ? 2 : 0) |
            (nBot !== "terrace_soil" ? 4 : 0) |
            (nLeft !== "terrace_soil" ? 8 : 0);
          if (mask > 0) transData[idx] = gid(mask, 10);
          break;
        }
        case "wood_floor":
        case "woven_mat":
          groundData[idx] = gid(tx % 4, 4 + (ty % 4));
          break;
        case "stone_path":
          groundData[idx] = gid(4, 4);
          break;
        case "terrace_wall":
          groundData[idx] = gid(5, 4);
          break;
        case "tea_grass":
          groundData[idx] = gid(6, 4);
          break;
        case "bus_asphalt": {
          const isStopCol =
            (scene === "halte" && tx === 10 && ty >= 4 && ty <= 6) ||
            ((scene === "pesisir" || scene === "lembah") && tx === 5);
          if (isStopCol) {
            if (nTop !== "bus_asphalt") groundData[idx] = gid(12, 4);
            else if (nBot !== "bus_asphalt") groundData[idx] = gid(14, 4);
            else groundData[idx] = gid(13, 4);
          } else if (nTop !== "bus_asphalt") {
            groundData[idx] = gid(9, 4);
          } else if (nBot !== "bus_asphalt") {
            groundData[idx] = gid(10, 4);
          } else if (tx % 2 === 0) {
            groundData[idx] = gid(11, 4);
          } else {
            groundData[idx] = gid(8, 4);
          }
          break;
        }
        case "bus_sidewalk":
          groundData[idx] = gid(15, 4);
          break;
        case "water_pond":
        case "irrigation": {
          groundData[idx] = g === "water_pond" ? gid(4, 5) : gid(5, 5);
          const mask =
            (!isWaterLike(nTop) ? 1 : 0) |
            (!isWaterLike(nRight) ? 2 : 0) |
            (!isWaterLike(nBot) ? 4 : 0) |
            (!isWaterLike(nLeft) ? 8 : 0);
          if (mask > 0) transData[idx] = gid(mask, 9);
          if (
            g === "water_pond" &&
            ((tx === 4 && ty === 14) || (tx === 6 && ty === 16) || (tx === 5 && ty === 15))
          ) {
            decorData[idx] = gid(15, 5); // blooming lotus lily pad!
          }
          break;
        }
        case "ocean":
          groundData[idx] = nTop === "sand" ? gid(7, 5) : gid(6, 5);
          break;
        case "hot_spring":
          groundData[idx] = gid(8, 5);
          break;
        case "sand": {
          groundData[idx] = (tx + ty) % 2 === 0 ? gid(9, 5) : gid(10, 5);
          const mask =
            (isGrassLike(nTop) ? 1 : 0) |
            (isGrassLike(nRight) ? 2 : 0) |
            (isGrassLike(nBot) ? 4 : 0) |
            (isGrassLike(nLeft) ? 8 : 0);
          if (mask > 0) transData[idx] = gid(mask, 8);
          break;
        }
        case "bamboo_bridge":
          groundData[idx] = gid(11, 5);
          break;
        case "wood_pier":
          groundData[idx] = gid(12, 5);
          break;
        case "house_wall": {
          const isBack = ty === 1 && tx > 0 && tx < w - 1;
          groundData[idx] = isBack ? gid(13, 5) : gid(14, 5);
          break;
        }
        case "cave_floor":
          groundData[idx] = (tx * 37 + ty * 17) % 3 === 0 ? gid(4, 6) : gid(5, 6);
          break;
        case "cave_wall":
          groundData[idx] = nBot === "cave_floor" ? gid(7, 6) : gid(6, 6);
          break;
      }
    }
  }

  return {
    compressionlevel: -1,
    height: h,
    width: w,
    infinite: false,
    orientation: "orthogonal",
    renderorder: "right-down",
    tiledversion: "1.10.2",
    tileheight: TILE_SIZE,
    tilewidth: TILE_SIZE,
    type: "map",
    version: "1.10",
    nextlayerid: 4,
    nextobjectid: 1,
    tilesets: [
      {
        columns: TILESET_COLS,
        firstgid: 1,
        image: "../tilesets/terrain_rendeng.png",
        imageheight: TILESET_ROWS * TILE_SIZE,
        imagewidth: TILESET_COLS * TILE_SIZE,
        margin: 0,
        name: TILESET_NAME,
        spacing: 0,
        tilecount: TILESET_COLS * TILESET_ROWS,
        tileheight: TILE_SIZE,
        tilewidth: TILE_SIZE,
      },
    ],
    layers: [
      {
        id: 1,
        name: "ground",
        type: "tilelayer",
        visible: true,
        opacity: 1,
        x: 0,
        y: 0,
        width: w,
        height: h,
        data: groundData,
      },
      {
        id: 2,
        name: "transitions",
        type: "tilelayer",
        visible: true,
        opacity: 1,
        x: 0,
        y: 0,
        width: w,
        height: h,
        data: transData,
      },
      {
        id: 3,
        name: "decor",
        type: "tilelayer",
        visible: true,
        opacity: 1,
        x: 0,
        y: 0,
        width: w,
        height: h,
        data: decorData,
      },
    ],
  };
}
