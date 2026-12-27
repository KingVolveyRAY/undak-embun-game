import type Phaser from "phaser";
import type React from "react";
import { ITEMS } from "../catalog";
import {
  buildFarmerSpriteSheetCanvas,
  DEFAULT_APPEARANCE,
  FARMER_FRAME_H,
  FARMER_FRAME_W,
} from "../characterArt";
import { getActiveProps } from "../engine";
import type {
  AnimalEntity,
  Direction,
  GameState,
  MonsterEntity,
  NpcEntity,
  PlayerAppearance,
  SceneId,
  SeasonId,
  WorldProp,
} from "../types";
import { getMap, TILE_SIZE } from "../worldGen";
import type { PhaserSimulationBridge } from "./PhaserGameHost";
import { registerProceduralTextures } from "./proceduralTextures";
import { TILESET_NAME } from "./tiledMapBuilder";

const SEASONS_LIST: SeasonId[] = ["rendeng", "gadu", "pancaroba", "labuh"];
const SCENES_LIST: SceneId[] = [
  "ladang",
  "halte",
  "kampung",
  "hutan",
  "pesisir",
  "lembah",
  "rumah",
  "gua",
];

const SPRITE_ASSETS: string[] = [
  "rumah_limasan",
  "warung",
  "forge",
  "pos_ronda",
  "saung",
  "leuit",
  "well",
  "notice_board",
  "shipping_basket",
  "shipping_box",
  "stable",
  "bus_vehicle",
  "bus_ticket_machine",
  "bus_sign",
  "bus_bench",
  "cave_entrance",
  "coastal_merchant",
  "horse_side",
  "lantern_lit",
  "lantern_off",
  "tree_kelapa",
  "tree_kelapa_fruit",
  "tree_pisang",
  "tree_pisang_fruit",
  "tree_mangga",
  "tree_mangga_fruit",
  "tree_bambu",
  "tree_beringin",
  "rock",
  "stump",
  "weed",
  "wild_flower",
  "interior_bed",
  "interior_tungku",
  "interior_chest",
  "interior_tea_table",
  "interior_rug",
  "npc_pak_lurah",
  "npc_bu_sari",
  "npc_kang_asep",
  "npc_mbah_karso",
  "animal_ayam",
  "animal_bebek",
];

const RAIN_SEEDS = Array.from({ length: 75 }, (_, i) => ({
  x: (i * 97) % 1400,
  y: (i * 61) % 900,
  len: 10 + (i % 6) * 2,
  speed: 360 + (i % 5) * 45,
}));

const AMBIENT_SEEDS = Array.from({ length: 24 }, (_, i) => ({
  x: ((i * 157 + 40) % 1080) + 20,
  y: ((i * 113 + 60) % 720) + 20,
  phase: i * 1.17,
  speed: 0.65 + (i % 4) * 0.22,
}));

interface PropVisual {
  main: Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite;
  shadow?: Phaser.GameObjects.Image;
  sparkle?: Phaser.GameObjects.Arc;
}

interface PlotVisual {
  soil: Phaser.GameObjects.Image;
  crop?: Phaser.GameObjects.Image;
}

interface EntityVisual {
  sprite: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
  badge?: Phaser.GameObjects.Text;
}

function appearanceHash(a: PlayerAppearance): string {
  return `${a.skinColor}|${a.hairStyle}|${a.hairColor}|${a.hatStyle}|${a.shirtColor}|${a.pantsColor}`;
}

export function createWorldSceneClass(
  PhaserNS: typeof Phaser,
  bridgeRef: React.MutableRefObject<PhaserSimulationBridge>,
) {
  return class WorldScene extends PhaserNS.Scene {
    private tilemap: Phaser.Tilemaps.Tilemap | null = null;
    private groundLayer: Phaser.Tilemaps.TilemapLayer | Phaser.Tilemaps.TilemapGPULayer | null = null;
    private transLayer: Phaser.Tilemaps.TilemapLayer | Phaser.Tilemaps.TilemapGPULayer | null = null;
    private decorLayer: Phaser.Tilemaps.TilemapLayer | Phaser.Tilemaps.TilemapGPULayer | null = null;
    private interiorRug: Phaser.GameObjects.Image | null = null;
    private exitHints: Phaser.GameObjects.GameObject[] = [];

    private activeSceneId: SceneId | null = null;
    private activeSeason: SeasonId | null = null;
    private lastAppearanceHash = "";

    private propVisuals = new Map<string, PropVisual>();
    private plotVisuals = new Map<string, PlotVisual>();
    private npcVisuals = new Map<string, EntityVisual>();
    private animalVisuals = new Map<string, EntityVisual>();
    private monsterVisuals = new Map<string, EntityVisual>();

    private playerShadow!: Phaser.GameObjects.Image;
    private horseSprite!: Phaser.GameObjects.Image;
    private playerSprite!: Phaser.GameObjects.Sprite;

    private worldOverlayGfx!: Phaser.GameObjects.Graphics;
    private ambientGfx!: Phaser.GameObjects.Graphics;
    private screenRainGfx!: Phaser.GameObjects.Graphics;
    private lightingRT!: Phaser.GameObjects.RenderTexture;
    private lightStamp!: Phaser.GameObjects.Image;
    private glowPool: Phaser.GameObjects.Image[] = [];
    private floatTextPool: Phaser.GameObjects.Text[] = [];

    private transitionBg!: Phaser.GameObjects.Rectangle;
    private transitionLabel!: Phaser.GameObjects.Text;

    private camX = 0;
    private camY = 0;
    private camInitialized = false;

    constructor() {
      super({ key: "WorldScene" });
    }

    preload(): void {
      for (const s of SEASONS_LIST) {
        this.load.image(`terrain_${s}`, `/tilesets/terrain_${s}.png`);
      }
      for (const sc of SCENES_LIST) {
        this.load.tilemapTiledJSON(`map_${sc}`, `/maps/${sc}.json`);
      }
      for (const key of SPRITE_ASSETS) {
        this.load.image(key, `/sprites/${key}.png`);
      }
    }

    create(): void {
      registerProceduralTextures(this);

      const state = bridgeRef.current.getState();
      this.ensurePlayerTexture(state.player.appearance || DEFAULT_APPEARANCE);

      // Player, horse & shadow sprites
      this.playerShadow = this.add.image(state.player.x, state.player.y + 3, "fx_shadow").setOrigin(0.5, 0.5);
      this.playerShadow.setDisplaySize(22, 8);

      this.horseSprite = this.add.image(state.player.x, state.player.y, "horse_side").setOrigin(0.5, 0.92);
      this.horseSprite.setDisplaySize(54, 40).setVisible(false);

      this.playerSprite = this.add
        .sprite(state.player.x, state.player.y, "player_custom", "0")
        .setOrigin(0.5, 0.94);

      // World-space dynamic FX graphics (brackets, fishing, sword slash, particles, monster HP)
      this.worldOverlayGfx = this.add.graphics().setDepth(9000);
      this.ambientGfx = this.add.graphics().setDepth(9100);

      // Screen-space tropical rain overlay (centered & inverse-zoomed to fill viewport 1:1!)
      this.screenRainGfx = this.add.graphics().setScrollFactor(0).setDepth(9400);

      // Phaser 4 WebGL Dynamic Lighting RenderTexture (centered & inverse-zoomed 1:1 over viewport!)
      const vw = Math.max(2, this.scale.width);
      const vh = Math.max(2, this.scale.height);
      this.lightingRT = this.add
        .renderTexture(vw / 2, vh / 2, vw, vh)
        .setOrigin(0.5, 0.5)
        .setScrollFactor(0)
        .setDepth(9500);
      this.lightStamp = this.make.image({ key: "fx_light_cutout", add: false }).setOrigin(0.5, 0.5);

      // Warm additive glow halos pool (for torches & lanterns)
      for (let i = 0; i < 16; i++) {
        const g = this.add
          .image(0, 0, "fx_light_glow")
          .setOrigin(0.5, 0.5)
          .setBlendMode(PhaserNS.BlendModes.ADD)
          .setDepth(9510)
          .setVisible(false);
        this.glowPool.push(g);
      }

      // Floating feedback text pool
      for (let i = 0; i < 16; i++) {
        const txt = this.add
          .text(0, 0, "", {
            fontFamily: "system-ui, -apple-system, sans-serif",
            fontSize: "11px",
            fontStyle: "bold",
            color: "#FFFFFF",
            stroke: "#180F09",
            strokeThickness: 3,
          })
          .setOrigin(0.5, 0.5)
          .setDepth(9600)
          .setResolution(2)
          .setVisible(false);
        this.floatTextPool.push(txt);
      }

      // Smooth Fade-Out / Fade-In Zone Transition Overlay
      this.transitionBg = this.add
        .rectangle(vw / 2, vh / 2, vw, vh, 0x0c0907, 0)
        .setOrigin(0.5, 0.5)
        .setScrollFactor(0)
        .setDepth(10000);
      this.transitionLabel = this.add
        .text(vw / 2, vh / 2, "", {
          fontFamily: "system-ui, -apple-system, sans-serif",
          fontSize: "20px",
          fontStyle: "800",
          color: "#F4E7CF",
          stroke: "#1B120C",
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0.5)
        .setScrollFactor(0)
        .setDepth(10001)
        .setResolution(2)
        .setAlpha(0);

      // Build initial Tiled map
      this.rebuildTilemap(state.scene, state.season);

      // Pointer input -> clean world coordinate click bridge!
      this.input.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
        bridgeRef.current.onWorldPointerDown(pointer.worldX, pointer.worldY, pointer.button);
      });

      // Keep RenderTexture & screen overlays crisp on window/mobile orientation resize
      this.scale.on("resize", (gameSize: Phaser.Structs.Size) => {
        const nw = Math.max(2, Math.floor(gameSize.width));
        const nh = Math.max(2, Math.floor(gameSize.height));
        this.lightingRT.resize(nw, nh);
        this.lightingRT.setPosition(nw / 2, nh / 2);
        this.transitionBg.setSize(nw, nh).setPosition(nw / 2, nh / 2);
        this.transitionLabel.setPosition(nw / 2, nh / 2);
      });

      bridgeRef.current.onEngineReady?.();
    }

    private ensurePlayerTexture(appearance: PlayerAppearance): void {
      const h = appearanceHash(appearance);
      if (h === this.lastAppearanceHash && this.textures.exists("player_custom")) return;
      this.lastAppearanceHash = h;

      if (this.textures.exists("player_custom")) {
        this.textures.remove("player_custom");
      }
      const sheet = buildFarmerSpriteSheetCanvas(appearance);
      const tex = this.textures.addCanvas("player_custom", sheet);
      if (tex) {
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 4; col++) {
            const idx = row * 4 + col;
            tex.add(String(idx), 0, col * FARMER_FRAME_W, row * FARMER_FRAME_H, FARMER_FRAME_W, FARMER_FRAME_H);
          }
        }
      }
      if (this.playerSprite) {
        this.playerSprite.setTexture("player_custom", "0");
      }
    }

    private clearMapPools(): void {
      for (const pv of this.propVisuals.values()) {
        pv.main.destroy();
        pv.shadow?.destroy();
        pv.sparkle?.destroy();
      }
      this.propVisuals.clear();

      for (const pl of this.plotVisuals.values()) {
        pl.soil.destroy();
        pl.crop?.destroy();
      }
      this.plotVisuals.clear();

      for (const v of this.npcVisuals.values()) {
        v.sprite.destroy();
        v.shadow.destroy();
        v.badge?.destroy();
      }
      this.npcVisuals.clear();

      for (const v of this.animalVisuals.values()) {
        v.sprite.destroy();
        v.shadow.destroy();
      }
      this.animalVisuals.clear();

      for (const v of this.monsterVisuals.values()) {
        v.sprite.destroy();
        v.shadow.destroy();
      }
      this.monsterVisuals.clear();
    }

    private rebuildTilemap(sceneId: SceneId, season: SeasonId): void {
      const sceneChanged = this.activeSceneId !== sceneId;
      this.activeSceneId = sceneId;
      this.activeSeason = season;

      this.groundLayer?.destroy();
      this.transLayer?.destroy();
      this.decorLayer?.destroy();
      this.tilemap?.destroy();
      this.interiorRug?.destroy();
      this.interiorRug = null;
      for (const h of this.exitHints) h.destroy();
      this.exitHints = [];

      if (sceneChanged) {
        this.clearMapPools();
        this.camInitialized = false;
      }

      const map = this.make.tilemap({ key: `map_${sceneId}` });
      const tileset = map.addTilesetImage(TILESET_NAME, `terrain_${season}`, TILE_SIZE, TILE_SIZE, 0, 0);
      if (tileset) {
        this.groundLayer = map.createLayer("ground", tileset, 0, 0);
        this.transLayer = map.createLayer("transitions", tileset, 0, 0);
        this.decorLayer = map.createLayer("decor", tileset, 0, 0);
        this.groundLayer?.setDepth(0);
        this.transLayer?.setDepth(1);
        this.decorLayer?.setDepth(2);
      }
      this.tilemap = map;

      // Interior woven rug inside Rumah Limasan
      if (sceneId === "rumah") {
        this.interiorRug = this.add
          .image(6.5 * TILE_SIZE, 5.5 * TILE_SIZE, "interior_rug")
          .setDisplaySize(5 * TILE_SIZE, 3 * TILE_SIZE)
          .setDepth(3);
      }

      // World-space road exit guide pills
      const addHint = (tx: number, ty: number, label: string) => {
        const bg = this.add
          .text(tx * TILE_SIZE, ty * TILE_SIZE, label, {
            fontFamily: "system-ui, -apple-system, sans-serif",
            fontSize: "9px",
            fontStyle: "bold",
            color: "#FDE68A",
            backgroundColor: "rgba(35, 24, 17, 0.88)",
            padding: { left: 5, right: 5, top: 2, bottom: 2 },
          })
          .setOrigin(0.5, 0.5)
          .setDepth(12)
          .setResolution(2);
        this.exitHints.push(bg);
      };
      if (sceneId === "ladang") {
        addHint(34.1, 10.5, "Halte Bus ->");
        addHint(19.5, 1.3, "^ Hutan & Gua");
      } else if (sceneId === "halte") {
        addHint(2.1, 16.5, "<- Sawahku");
        addHint(31.9, 16.5, "Kampung ->");
      } else if (sceneId === "kampung") {
        addHint(2.1, 10.5, "<- Halte Bus");
        addHint(18.5, 1.3, "^ Hutan & Gua");
      } else if (sceneId === "hutan") {
        addHint(9.5, 20.8, "v Sawahku");
        addHint(24.5, 20.8, "v Kampung");
      }
    }

    update(time: number, delta: number): void {
      const dt = Math.min(0.05, delta / 1000);
      const timeSec = time / 1000;
      const bridge = bridgeRef.current;

      // 1. Advance pure TypeScript game simulation
      bridge.stepSimulation(dt);
      const state = bridge.getState();

      // 2. Rebuild Tiled map on scene or season change & sync custom appearance
      if (state.scene !== this.activeSceneId || state.season !== this.activeSeason) {
        this.rebuildTilemap(state.scene, state.season);
      }
      this.ensurePlayerTexture(state.player.appearance || DEFAULT_APPEARANCE);

      // 3. Crisp Integer-Friendly Camera Follow + Zoom
      this.updateCamera(state, dt);

      // 4. Sync Crops, Props, Entities, Horse & Player with true Y-Sorting!
      this.syncPlots(state, timeSec);
      this.syncProps(state, timeSec);
      this.syncNpcs(state, timeSec);
      this.syncAnimals(state, timeSec);
      this.syncMonsters(state, timeSec);
      this.syncPlayer(state, timeSec);

      // 5. Draw interactive overlays, particles, rain, floating texts & WebGL dynamic lighting!
      this.drawWorldOverlays(state, timeSec);
      this.drawAmbientAndRain(state, timeSec);
      this.syncFloatingTexts(bridge.getFloatingTexts());
      this.updateWebGLLighting(state, timeSec);
      this.updateTransitionOverlay(state);
    }

    private updateCamera(state: GameState, dt: number): void {
      const cam = this.cameras.main;
      const vw = this.scale.width;
      const vh = this.scale.height;
      const mapData = getMap(state.scene);
      const worldW = mapData.width * TILE_SIZE;
      const worldH = mapData.height * TILE_SIZE;

      // Crisp pixel-art zoom: clean integer 2x on desktop (zero shimmer with roundPixels!), adaptive on small mobile
      let zoom: number;
      if (state.scene === "rumah") {
        zoom = Math.max(1.5, Math.min(3, Math.floor(Math.min(vw / (worldW + 24), vh / (worldH + 24)) * 2) / 2));
      } else if (vw >= 1024) {
        zoom = 2;
      } else if (vw >= 640) {
        zoom = 1.75;
      } else {
        zoom = 1.5;
      }

      cam.setZoom(zoom);
      cam.setRoundPixels(true);

      const viewWorldW = vw / zoom;
      const viewWorldH = vh / zoom;
      const halfW = viewWorldW / 2;
      const halfH = viewWorldH / 2;

      let targetCx = state.player.x;
      let targetCy = state.player.y;

      if (worldW <= viewWorldW) {
        targetCx = worldW / 2;
      } else {
        targetCx = Math.max(halfW, Math.min(worldW - halfW, targetCx));
      }
      if (worldH <= viewWorldH) {
        targetCy = worldH / 2;
      } else {
        targetCy = Math.max(halfH, Math.min(worldH - halfH, targetCy));
      }

      if (!this.camInitialized) {
        this.camX = targetCx;
        this.camY = targetCy;
        this.camInitialized = true;
      } else {
        const lerp = 1 - Math.exp(-10 * dt);
        this.camX += (targetCx - this.camX) * lerp;
        this.camY += (targetCy - this.camY) * lerp;
      }

      cam.centerOn(Math.round(this.camX), Math.round(this.camY));

      // Keep screen-space overlays pinned 1:1 to viewport regardless of camera zoom
      const inv = 1 / zoom;
      this.screenRainGfx.setPosition(vw / 2, vh / 2).setScale(inv);
      this.lightingRT.setPosition(vw / 2, vh / 2).setScale(inv);
      this.transitionBg.setPosition(vw / 2, vh / 2).setScale(inv);
      this.transitionLabel.setPosition(vw / 2, vh / 2).setScale(inv);
    }

    private syncPlots(state: GameState, timeSec: number): void {
      if (state.scene !== "ladang") {
        if (this.plotVisuals.size > 0) {
          for (const pl of this.plotVisuals.values()) {
            pl.soil.destroy();
            pl.crop?.destroy();
          }
          this.plotVisuals.clear();
        }
        return;
      }

      const seen = new Set<string>();
      for (const [key, plot] of Object.entries(state.plots)) {
        if (!plot.tilled) continue;
        seen.add(key);
        const [txStr, tyStr] = key.split(",");
        const tx = Number(txStr);
        const ty = Number(tyStr);
        const cx = tx * TILE_SIZE + TILE_SIZE / 2;
        const cy = ty * TILE_SIZE + TILE_SIZE / 2;
        const soilKey = plot.watered ? "soil_tilled_wet" : "soil_tilled_dry";

        let vis = this.plotVisuals.get(key);
        if (!vis) {
          const soil = this.add.image(cx, cy, soilKey).setDepth(20);
          vis = { soil };
          this.plotVisuals.set(key, vis);
        } else if (vis.soil.texture.key !== soilKey) {
          vis.soil.setTexture(soilKey);
        }

        if (plot.cropId) {
          const stage = Math.max(0, Math.min(3, plot.stage));
          const cropKey = `crop_${plot.cropId}_${stage}`;
          if (!vis.crop) {
            vis.crop = this.add.image(cx, (ty + 1) * TILE_SIZE - 2, cropKey).setOrigin(0.5, 0.94);
          } else if (vis.crop.texture.key !== cropKey) {
            vis.crop.setTexture(cropKey);
          }
          const sway = Math.sin(timeSec * 2.4 + tx * 0.7 + ty * 0.5) * (stage >= 2 ? 0.04 : 0.02);
          vis.crop.setRotation(sway);
          vis.crop.setDepth(100 + (ty + 1) * TILE_SIZE - 6);
          if (stage >= 3) {
            const pulse = 1 + Math.sin(timeSec * 4.5 + tx) * 0.03;
            vis.crop.setScale(pulse, pulse);
          } else {
            vis.crop.setScale(1, 1);
          }
        } else if (vis.crop) {
          vis.crop.destroy();
          vis.crop = undefined;
        }
      }

      for (const [k, vis] of this.plotVisuals.entries()) {
        if (!seen.has(k)) {
          vis.soil.destroy();
          vis.crop?.destroy();
          this.plotVisuals.delete(k);
        }
      }
    }

    private resolvePropSpec(prop: WorldProp): {
      key: string;
      dw: number;
      dh: number;
      offsetY: number;
      shadow?: [number, number];
      flat?: boolean;
      tileRepeat?: boolean;
    } | null {
      const w = prop.w * TILE_SIZE;
      const h = prop.h * TILE_SIZE;
      switch (prop.kind) {
        case "house_door":
          return { key: "rumah_limasan", dw: 174, dh: 146, offsetY: 2, shadow: [w * 0.95, 22] };
        case "village_house":
          return { key: "rumah_limasan", dw: w + 12, dh: h + 16, offsetY: 2, shadow: [w * 0.92, 20] };
        case "warung":
          return { key: "warung", dw: 142, dh: 134, offsetY: 4, shadow: [w * 0.95, 22] };
        case "forge":
          return { key: "forge", dw: 142, dh: 134, offsetY: 4, shadow: [w * 0.95, 22] };
        case "pos_ronda":
          return { key: "pos_ronda", dw: 104, dh: 100, offsetY: 3, shadow: [w * 0.9, 18] };
        case "saung":
          return { key: "saung", dw: 104, dh: 100, offsetY: 3, shadow: [w * 0.9, 18] };
        case "leuit":
          return { key: "leuit", dw: 76, dh: 88, offsetY: 2, shadow: [w * 0.85, 16] };
        case "well":
          return { key: "well", dw: 68, dh: 76, offsetY: 2, shadow: [w * 0.84, 16] };
        case "notice_board":
          return { key: "notice_board", dw: 64, dh: 64, offsetY: 2, shadow: [48, 12] };
        case "shipping_box":
          return { key: "shipping_box", dw: 62, dh: 48, offsetY: 3, shadow: [w * 0.9, 14] };
        case "shipping_basket":
          return { key: "shipping_basket", dw: 36, dh: 36, offsetY: 1, shadow: [28, 10] };
        case "stable":
          return { key: "stable", dw: 164, dh: 102, offsetY: 4, shadow: [w * 1.02, 22] };
        case "bus_vehicle":
        case "bus_stop":
          return { key: "bus_vehicle", dw: 168, dh: 78, offsetY: 12 };
        case "bus_ticket_machine":
          return { key: "bus_ticket_machine", dw: 26, dh: 40, offsetY: 2 };
        case "bus_sign":
          return { key: "bus_sign", dw: 32, dh: 56, offsetY: 3 };
        case "bus_bench":
          return { key: "bus_bench", dw: 54, dh: 27, offsetY: 2 };
        case "wood_fence":
          return { key: "prop_wood_fence_seg", dw: w, dh: TILE_SIZE, offsetY: 0, tileRepeat: true };
        case "coastal_merchant":
          return { key: "coastal_merchant", dw: 138, dh: 130, offsetY: 4, shadow: [w * 0.95, 22] };
        case "cave_entrance":
          return { key: "cave_entrance", dw: 160, dh: 122, offsetY: 4, shadow: [w * 1.02, 22] };
        case "cave_ladder_up":
          return { key: "prop_cave_ladder_up", dw: 32, dh: 32, offsetY: 0 };
        case "cave_ladder_down":
          return { key: "prop_cave_ladder_down", dw: 32, dh: 32, offsetY: 0, flat: true };
        case "cave_elevator":
          return { key: "prop_cave_elevator", dw: 32, dh: 32, offsetY: 0 };
        case "cave_chest":
          return {
            key: prop.opened ? "prop_cave_chest_open" : "prop_cave_chest_closed",
            dw: 32,
            dh: 32,
            offsetY: 0,
            shadow: [26, 8],
          };
        case "cave_torch":
          return { key: "prop_cave_torch", dw: 32, dh: 32, offsetY: 0 };
        case "signpost":
          return { key: "prop_signpost", dw: 32, dh: 34, offsetY: 0, shadow: [18, 6] };
        case "lantern":
          return { key: prop.lit !== false ? "lantern_lit" : "lantern_off", dw: 28, dh: 40, offsetY: 2, shadow: [16, 6] };
        case "tree_kelapa":
          return { key: prop.hasFruit ? "tree_kelapa_fruit" : "tree_kelapa", dw: 66, dh: 82, offsetY: 2, shadow: [36, 12] };
        case "tree_pisang":
          return { key: prop.hasFruit ? "tree_pisang_fruit" : "tree_pisang", dw: 54, dh: 62, offsetY: 2, shadow: [32, 11] };
        case "tree_mangga":
          return { key: prop.hasFruit ? "tree_mangga_fruit" : "tree_mangga", dw: 62, dh: 74, offsetY: 2, shadow: [38, 12] };
        case "tree_bambu":
          return { key: "tree_bambu", dw: 54, dh: 76, offsetY: 2, shadow: [30, 10] };
        case "tree_beringin":
          return { key: "tree_beringin", dw: 102, dh: 102, offsetY: 4, shadow: [68, 20] };
        case "tree_cemara":
          return { key: "prop_tree_cemara", dw: 50, dh: 68, offsetY: 2, shadow: [34, 11] };
        case "tea_bush":
          return { key: prop.hasFruit ? "prop_tea_bush_ripe" : "prop_tea_bush", dw: 34, dh: 34, offsetY: 1, shadow: [26, 8] };
        case "rock":
          return { key: "rock", dw: 34, dh: 34, offsetY: 1, shadow: [26, 8] };
        case "stump":
          return { key: "stump", dw: 36, dh: 34, offsetY: 1, shadow: [28, 9] };
        case "weed":
          return { key: "weed", dw: 32, dh: 32, offsetY: 0, flat: true };
        case "wild_flower":
          return { key: "wild_flower", dw: 30, dh: 30, offsetY: 0, flat: true };
        case "seashell":
          return { key: "prop_seashell", dw: 24, dh: 24, offsetY: 0, flat: true };
        case "mushroom":
          return { key: "prop_mushroom", dw: 24, dh: 24, offsetY: 0, flat: true };
        case "egg_ayam":
          return { key: "prop_egg_ayam", dw: 22, dh: 22, offsetY: 0, flat: true };
        case "egg_bebek":
          return { key: "prop_egg_bebek", dw: 22, dh: 22, offsetY: 0, flat: true };
        case "ore_coal":
        case "ore_copper":
        case "ore_iron":
        case "ore_gold":
        case "ore_pamor":
        case "ore_gem":
          return { key: `prop_${prop.kind}`, dw: 32, dh: 32, offsetY: 0, shadow: [24, 8] };
        case "bed":
          return { key: "interior_bed", dw: 66, dh: 96, offsetY: 2 };
        case "tungku":
          return { key: "interior_tungku", dw: 98, dh: 66, offsetY: 2 };
        case "storage_chest":
          return { key: "interior_chest", dw: 38, dh: 62, offsetY: 2 };
        case "tea_table":
          return { key: "interior_tea_table", dw: 66, dh: 62, offsetY: 2 };
        case "house_exit":
        case "window":
          return null;
      }
    }

    private syncProps(state: GameState, timeSec: number): void {
      const active = getActiveProps(state).filter((p) => p.scene === state.scene);
      const seen = new Set<string>();

      for (const prop of active) {
        const spec = this.resolvePropSpec(prop);
        if (!spec) continue;
        seen.add(prop.id);

        const cx = (prop.tx + prop.w / 2) * TILE_SIZE;
        const bottomY = (prop.ty + prop.h) * TILE_SIZE + spec.offsetY;
        const depth = spec.flat ? 70 + bottomY : 100 + (prop.ty + prop.h) * TILE_SIZE;

        let pv = this.propVisuals.get(prop.id);
        if (!pv) {
          let shadow: Phaser.GameObjects.Image | undefined;
          if (spec.shadow) {
            shadow = this.add
              .image(cx, (prop.ty + prop.h) * TILE_SIZE - 3, "fx_shadow")
              .setDisplaySize(spec.shadow[0], spec.shadow[1])
              .setDepth(depth - 1);
          }

          let main: Phaser.GameObjects.Image | Phaser.GameObjects.TileSprite;
          if (spec.tileRepeat) {
            main = this.add
              .tileSprite(cx, bottomY, spec.dw, spec.dh, spec.key)
              .setOrigin(0.5, 1)
              .setDepth(depth);
          } else {
            main = this.add
              .image(cx, bottomY, spec.key)
              .setOrigin(0.5, 1)
              .setDisplaySize(spec.dw, spec.dh)
              .setDepth(depth);
          }

          let sparkle: Phaser.GameObjects.Arc | undefined;
          if (prop.kind === "shipping_box") {
            sparkle = this.add
              .circle(cx + 22, bottomY - 40, 4, 0xfde047, 0.9)
              .setDepth(depth + 2)
              .setVisible(false);
          }

          pv = { main, shadow, sparkle };
          this.propVisuals.set(prop.id, pv);
        } else {
          if (pv.main instanceof PhaserNS.GameObjects.Image && pv.main.texture.key !== spec.key) {
            pv.main.setTexture(spec.key).setDisplaySize(spec.dw, spec.dh);
          }
          pv.main.setDepth(depth);
        }

        // Gentle tropical breeze sway on trees
        if (
          prop.kind === "tree_kelapa" ||
          prop.kind === "tree_pisang" ||
          prop.kind === "tree_mangga" ||
          prop.kind === "tree_bambu"
        ) {
          pv.main.setRotation(Math.sin(timeSec * 1.4 + prop.tx * 0.8 + prop.ty) * 0.022);
        }

        if (pv.sparkle && prop.kind === "shipping_box") {
          const hasItems = state.shippingBin.length > 0;
          pv.sparkle.setVisible(hasItems);
          if (hasItems) {
            pv.sparkle.setAlpha(0.5 + 0.5 * Math.sin(timeSec * 5));
          }
        }
      }

      for (const [id, pv] of this.propVisuals.entries()) {
        if (!seen.has(id)) {
          pv.main.destroy();
          pv.shadow?.destroy();
          pv.sparkle?.destroy();
          this.propVisuals.delete(id);
        }
      }
    }

    private syncNpcs(state: GameState, timeSec: number): void {
      const seen = new Set<string>();
      for (const npc of state.npcs) {
        if (npc.scene !== state.scene) continue;
        seen.add(npc.id);
        const key = this.getNpcTextureKey(npc);
        let vis = this.npcVisuals.get(npc.id);
        if (!vis) {
          const shadow = this.add.image(npc.x, npc.y + 4, "fx_shadow").setDisplaySize(22, 8);
          const sprite = this.add.image(npc.x, npc.y + 4, key).setOrigin(0.5, 0.94).setDisplaySize(30, 40);
          const badge = this.add
            .text(npc.x, npc.y - 36, npc.name, {
              fontFamily: "system-ui, sans-serif",
              fontSize: "8px",
              fontStyle: "bold",
              color: "#FEF3C7",
              backgroundColor: "rgba(35,24,17,0.75)",
              padding: { left: 4, right: 4, top: 1, bottom: 1 },
            })
            .setOrigin(0.5, 0.5)
            .setResolution(2);
          vis = { sprite, shadow, badge };
          this.npcVisuals.set(npc.id, vis);
        }
        const bob = Math.sin(timeSec * 3.2 + npc.x * 0.05) * 1.2;
        const depth = 100 + npc.y + 6;
        vis.shadow.setPosition(npc.x, npc.y + 4).setDepth(depth - 1);
        vis.sprite
          .setPosition(Math.round(npc.x), Math.round(npc.y + 4 + bob))
          .setFlipX(npc.dir === "left")
          .setDepth(depth);
        vis.badge?.setPosition(Math.round(npc.x), Math.round(npc.y - 37 + bob)).setDepth(depth + 1);
      }

      for (const [id, vis] of this.npcVisuals.entries()) {
        if (!seen.has(id)) {
          vis.sprite.destroy();
          vis.shadow.destroy();
          vis.badge?.destroy();
          this.npcVisuals.delete(id);
        }
      }
    }

    private getNpcTextureKey(npc: NpcEntity): string {
      if (npc.id === "bu_sari") return "npc_bu_sari";
      if (npc.id === "kang_asep") return "npc_kang_asep";
      if (npc.id === "mbah_karso") return "npc_mbah_karso";
      return "npc_pak_lurah";
    }

    private syncAnimals(state: GameState, timeSec: number): void {
      const seen = new Set<string>();
      for (const a of state.animals) {
        if (a.scene !== state.scene) continue;
        seen.add(a.id);
        const key = a.kind === "bebek" ? "animal_bebek" : "animal_ayam";
        let vis = this.animalVisuals.get(a.id);
        if (!vis) {
          const shadow = this.add.image(a.x, a.y + 4, "fx_shadow").setDisplaySize(18, 7);
          const sprite = this.add.image(a.x, a.y + 4, key).setOrigin(0.5, 0.9);
          vis = { sprite, shadow };
          this.animalVisuals.set(a.id, vis);
        }
        const hop = Math.abs(Math.sin(timeSec * 5 + a.x * 0.1)) * 1.8;
        const depth = 100 + a.y + 4;
        vis.shadow.setPosition(a.x, a.y + 4).setDepth(depth - 1);
        vis.sprite
          .setPosition(Math.round(a.x), Math.round(a.y + 4 - hop))
          .setFlipX(a.dir === "left")
          .setDepth(depth);
      }

      for (const [id, vis] of this.animalVisuals.entries()) {
        if (!seen.has(id)) {
          vis.sprite.destroy();
          vis.shadow.destroy();
          this.animalVisuals.delete(id);
        }
      }
    }

    private syncMonsters(state: GameState, timeSec: number): void {
      const seen = new Set<string>();
      for (const m of state.monsters) {
        if (m.scene !== state.scene) continue;
        seen.add(m.id);
        const key = `mon_${m.kind}`;
        let vis = this.monsterVisuals.get(m.id);
        if (!vis) {
          const shadow = this.add.image(m.x, m.y + 4, "fx_shadow").setDisplaySize(22, 8);
          const sprite = this.add.image(m.x, m.y + 4, key).setOrigin(0.5, 0.9);
          vis = { sprite, shadow };
          this.monsterVisuals.set(m.id, vis);
        }
        const phase = m.x * 0.07 + m.y * 0.05;
        const bounce = m.kind === "kelelawar"
          ? -8 + Math.sin(timeSec * 9 + phase) * 4
          : -Math.abs(Math.sin(timeSec * 5 + phase)) * 3.5;
        const depth = 100 + m.y + 5;
        vis.shadow.setPosition(m.x, m.y + 5).setDepth(depth - 1);
        vis.sprite
          .setPosition(Math.round(m.x), Math.round(m.y + 5 + bounce))
          .setDepth(depth);
        if (m.hitFlash > 0) {
          vis.sprite.setTint(0xffffff);
          vis.sprite.setTintFill();
        } else {
          vis.sprite.clearTint();
        }
      }

      for (const [id, vis] of this.monsterVisuals.entries()) {
        if (!seen.has(id)) {
          vis.sprite.destroy();
          vis.shadow.destroy();
          this.monsterVisuals.delete(id);
        }
      }
    }

    private syncPlayer(state: GameState, timeSec: number): void {
      const p = state.player;
      const dirRow: Record<Direction, number> = { down: 0, up: 1, left: 2, right: 3 };
      const row = dirRow[p.dir] ?? 0;
      const col = p.moving ? Math.floor(p.animTime * 2.2) % 4 : 0;
      const frame = String(row * 4 + col);

      if (this.playerSprite.frame.name !== frame) {
        this.playerSprite.setFrame(frame);
      }

      const depth = 100 + p.y + 6;
      const blink = p.invulnTimer > 0 && Math.floor(timeSec * 18) % 2 === 0;

      if (p.mounted) {
        const gallopBob = p.moving ? Math.sin(timeSec * 16) * 1.8 : Math.sin(timeSec * 2.5) * 0.6;
        const facingLeft = p.dir === "left";
        this.playerShadow.setPosition(p.x, p.y + 6).setDisplaySize(44, 12).setDepth(depth - 2);
        this.horseSprite
          .setVisible(true)
          .setPosition(Math.round(p.x), Math.round(p.y + 6 + gallopBob))
          .setFlipX(facingLeft)
          .setDepth(depth - 1);
        const riderX = Math.round(p.x + (facingLeft ? 4 : -4));
        const riderY = Math.round(p.y - 10 + gallopBob);
        this.playerSprite.setPosition(riderX, riderY).setDepth(depth).setAlpha(blink ? 0.45 : 1);
      } else {
        this.horseSprite.setVisible(false);
        this.playerShadow.setPosition(p.x, p.y + 4).setDisplaySize(22, 8).setDepth(depth - 1);
        this.playerSprite
          .setPosition(Math.round(p.x), Math.round(p.y + 4))
          .setDepth(depth)
          .setAlpha(blink ? 0.45 : 1);
      }
    }

    private drawWorldOverlays(state: GameState, timeSec: number): void {
      const g = this.worldOverlayGfx;
      g.clear();
      const prompt = bridgeRef.current.getPrompt();

      // 1. Target Tile Corner Brackets
      if (prompt && !state.fishing.active) {
        const px = prompt.tx * TILE_SIZE;
        const py = prompt.ty * TILE_SIZE;
        const col = prompt.monster ? 0xf87171 : 0xfef08a;
        const c = 7;
        g.lineStyle(2, col, 0.92);
        g.beginPath();
        g.moveTo(px + 2, py + c); g.lineTo(px + 2, py + 2); g.lineTo(px + c, py + 2);
        g.moveTo(px + TILE_SIZE - c, py + 2); g.lineTo(px + TILE_SIZE - 2, py + 2); g.lineTo(px + TILE_SIZE - 2, py + c);
        g.moveTo(px + 2, py + TILE_SIZE - c); g.lineTo(px + 2, py + TILE_SIZE - 2); g.lineTo(px + c, py + TILE_SIZE - 2);
        g.moveTo(px + TILE_SIZE - c, py + TILE_SIZE - 2); g.lineTo(px + TILE_SIZE - 2, py + TILE_SIZE - 2); g.lineTo(px + TILE_SIZE - 2, py + TILE_SIZE - c);
        g.strokePath();
      }

      // 2. Tap-to-move target ring
      if (state.moveTarget) {
        const pulse = 0.5 + 0.5 * Math.sin(timeSec * 8);
        g.lineStyle(1.5, 0xfde047, 0.45 + pulse * 0.45);
        g.strokeCircle(state.moveTarget.x, state.moveTarget.y, 4 + pulse * 3);
      }

      // 3. Monster HP bars (when damaged)
      for (const m of state.monsters) {
        if (m.scene !== state.scene || m.hp >= m.maxHp) continue;
        const bw = 24;
        const bx = m.x - bw / 2;
        const by = m.y - 26;
        g.fillStyle(0x140d0a, 0.85);
        g.fillRect(bx - 1, by - 1, bw + 2, 5);
        g.fillStyle(0xef4444, 1);
        g.fillRect(bx, by, Math.max(2, (bw * m.hp) / m.maxHp), 3);
      }

      // 4. Active Sword Slash / Tool Swing Arc FX
      if (state.player.actionTimer > 0) {
        const p = state.player;
        const progress = 1 - Math.min(1, p.actionTimer / 0.24);
        const dirAngle: Record<Direction, number> = {
          right: 0,
          down: Math.PI / 2,
          left: Math.PI,
          up: -Math.PI / 2,
        };
        const base = dirAngle[p.dir];
        if (p.actionTool === "pedang") {
          const weapon = p.activeWeaponId ? ITEMS[p.activeWeaponId]?.weaponStats : null;
          const colorNum = weapon ? parseInt(weapon.glowColor.replace("#", ""), 16) : 0xfde047;
          const bladeNum = weapon ? parseInt(weapon.bladeColor.replace("#", ""), 16) : 0xe2e8f0;
          const radius = Math.min(34, (weapon?.range || 40) * 0.65);
          g.lineStyle(5, colorNum, 0.55 * (1 - progress * 0.5));
          g.beginPath();
          g.arc(p.x, p.y - 10, radius, base - 1.1, base - 1.1 + progress * 2.2, false);
          g.strokePath();
          g.lineStyle(2, bladeNum, 0.95);
          g.beginPath();
          g.arc(p.x, p.y - 10, radius - 2, base - 1.0, base - 1.0 + progress * 2.0, false);
          g.strokePath();
        } else {
          // Farming tool swing flash
          const reach = 18;
          const sx = p.x + Math.cos(base) * reach;
          const sy = p.y - 8 + Math.sin(base) * reach;
          g.lineStyle(3, 0xfef3c7, 0.8 * (1 - progress));
          g.strokeCircle(sx, sy, 5 + progress * 8);
        }
      }

      // 5. Active Fishing Line & Bobber
      if (state.fishing.active) {
        const bx = state.fishing.waterTx * TILE_SIZE + 16;
        const by = state.fishing.waterTy * TILE_SIZE + 16 + Math.sin(timeSec * 6) * 2;
        const rx = state.player.x + (state.player.dir === "left" ? -10 : 10);
        const ry = state.player.y - 12;
        g.lineStyle(1, 0xf4e7cf, 0.9);
        g.lineBetween(rx, ry, bx, by);
        g.lineStyle(1, 0xffffff, 0.65);
        g.strokeEllipse(bx, by + 2, 10 + Math.sin(timeSec * 5) * 4, 5);
        g.fillStyle(0xdc2626, 1);
        g.fillRect(bx - 2, by - 3, 4, 3);
        g.fillStyle(0xf8fafc, 1);
        g.fillRect(bx - 2, by, 4, 2);
      }

      // 6. World Particles
      const particles = bridgeRef.current.getParticles();
      for (const pt of particles) {
        const alpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
        const col = parseInt(pt.color.replace("#", ""), 16) || 0xffffff;
        g.fillStyle(col, alpha);
        g.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
    }

    private drawAmbientAndRain(state: GameState, timeSec: number): void {
      const ag = this.ambientGfx;
      ag.clear();

      if (state.scene !== "rumah" && state.scene !== "gua") {
        const mapData = getMap(state.scene);
        const worldW = mapData.width * TILE_SIZE;
        const worldH = mapData.height * TILE_SIZE;
        const isNight = state.timeMinutes >= 1110;
        const seasonPetal: Record<SeasonId, number> = {
          rendeng: 0xd9f99d,
          gadu: 0xfef08a,
          pancaroba: 0xfdba74,
          labuh: 0xbae6fd,
        };

        for (const fly of AMBIENT_SEEDS) {
          const fx = (fly.x + Math.sin(timeSec * fly.speed + fly.phase) * 24) % worldW;
          const fy = (fly.y + Math.cos(timeSec * fly.speed * 0.8 + fly.phase) * 14) % worldH;
          if (isNight) {
            const glow = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 2.6 + fly.phase));
            ag.fillStyle(0xfde047, glow * 0.35);
            ag.fillCircle(fx, fy, 6);
            ag.fillStyle(0xfef9c3, glow);
            ag.fillRect(fx - 1, fy - 1, 2, 2);
          } else if (state.scene === "lembah") {
            const mx = (fly.x + timeSec * 10 * fly.speed) % worldW;
            ag.fillStyle(0xe2e8f0, 0.16);
            ag.fillEllipse(mx, fy, 52, 16);
          } else if (state.weather !== "hujan") {
            const dx = (fly.x + timeSec * 14 * fly.speed) % worldW;
            const dy = (fly.y + Math.sin(timeSec * 1.4 + fly.phase) * 12) % worldH;
            ag.fillStyle(seasonPetal[state.season], 0.72);
            ag.fillRect(dx, dy, 3, 2);
          }
        }
      }

      // Screen-space tropical rain (centered around origin to match inv-zoomed viewport)
      const rg = this.screenRainGfx;
      rg.clear();
      if (
        state.scene !== "rumah" &&
        state.scene !== "gua" &&
        (state.weather === "hujan" || state.weather === "gerimis")
      ) {
        const vw = this.scale.width;
        const vh = this.scale.height;
        const count = state.weather === "hujan" ? RAIN_SEEDS.length : Math.floor(RAIN_SEEDS.length * 0.45);
        rg.lineStyle(
          state.weather === "hujan" ? 1.5 : 1,
          state.weather === "hujan" ? 0xbfdbfe : 0xdbeafe,
          state.weather === "hujan" ? 0.55 : 0.35,
        );
        for (let i = 0; i < count; i++) {
          const r = RAIN_SEEDS[i];
          const rx = ((((r.x - timeSec * 90) % vw) + vw) % vw) - vw / 2;
          const ry = ((r.y + timeSec * r.speed) % vh) - vh / 2;
          rg.lineBetween(rx, ry, rx - 3, ry + r.len);
        }
      }
    }

    private syncFloatingTexts(floats: Array<{ x: number; y: number; text: string; color: string; life: number; maxLife: number }>): void {
      for (let i = 0; i < this.floatTextPool.length; i++) {
        const node = this.floatTextPool[i];
        const ft = floats[i];
        if (!ft) {
          node.setVisible(false);
          continue;
        }
        const alpha = Math.max(0, Math.min(1, (ft.life / ft.maxLife) * 1.4));
        node.setVisible(true).setPosition(Math.round(ft.x), Math.round(ft.y)).setText(ft.text).setColor(ft.color).setAlpha(alpha);
      }
    }

    private updateWebGLLighting(state: GameState, timeSec: number): void {
      const rt = this.lightingRT;
      const cam = this.cameras.main;
      const zoom = cam.zoom;

      // Reset additive glow pool
      for (const g of this.glowPool) g.setVisible(false);

      // Compute ambient darkness color & alpha
      let darkColor = 0x0b1430;
      let darkAlpha = 0;

      if (state.scene === "gua") {
        darkColor = 0x070812;
        darkAlpha = Math.min(0.84, 0.68 + state.cave.currentFloor * 0.012);
      } else if (state.scene === "rumah") {
        darkAlpha = 0;
      } else {
        const m = state.timeMinutes;
        if (m < 420) {
          // Crisp early morning dew blue-gold tint
          darkColor = 0x1e2c4a;
          darkAlpha = 0.14 * (1 - (m - 360) / 60);
        } else if (m >= 990 && m < 1140) {
          // Warm Nusantara golden sunset dusk
          const t = (m - 990) / 150;
          darkColor = 0x5c2612;
          darkAlpha = 0.28 * t;
        } else if (m >= 1140) {
          // Deep indigo moonlight night
          const t = Math.min(1, (m - 1140) / 90);
          darkColor = 0x0b1432;
          darkAlpha = 0.28 + 0.34 * t;
        }
        if (state.weather === "hujan") {
          darkAlpha = Math.max(darkAlpha, 0.18);
        } else if (state.weather === "berawan") {
          darkAlpha = Math.max(darkAlpha, 0.08);
        }
      }

      if (darkAlpha <= 0.02) {
        rt.setVisible(false);
        return;
      }

      rt.setVisible(true);
      rt.clear();
      rt.fill(darkColor, darkAlpha);

      // Helper to convert world coords -> screen coords & punch smooth radial light hole via ERASE!
      const lights: Array<{ wx: number; wy: number; radius: number; warmGlow: boolean }> = [];
      const flick = 1 + Math.sin(timeSec * 9) * 0.04;

      if (state.scene === "gua") {
        lights.push({ wx: state.player.x, wy: state.player.y - 10, radius: 135 * flick, warmGlow: true });
      } else if (darkAlpha >= 0.22) {
        lights.push({ wx: state.player.x, wy: state.player.y - 10, radius: 95, warmGlow: false });
      }

      const activeProps = getActiveProps(state);
      for (const prop of activeProps) {
        if (prop.scene !== state.scene) continue;
        if (prop.kind === "cave_torch" || (prop.kind === "lantern" && prop.lit !== false && darkAlpha >= 0.16)) {
          lights.push({
            wx: (prop.tx + 0.5) * TILE_SIZE,
            wy: (prop.ty + 0.35) * TILE_SIZE,
            radius: (prop.kind === "cave_torch" ? 120 : 105) * flick,
            warmGlow: true,
          });
        } else if ((prop.kind === "house_door" || prop.kind === "village_house") && darkAlpha >= 0.25) {
          lights.push({
            wx: (prop.tx + prop.w * 0.5) * TILE_SIZE,
            wy: (prop.ty + prop.h * 0.65) * TILE_SIZE,
            radius: 125,
            warmGlow: true,
          });
        }
      }

      let glowIdx = 0;
      const wvX = cam.worldView.x;
      const wvY = cam.worldView.y;
      for (const l of lights) {
        const sx = (l.wx - wvX) * zoom;
        const sy = (l.wy - wvY) * zoom;
        const diam = l.radius * 2 * zoom;
        this.lightStamp.setDisplaySize(diam, diam);
        rt.erase(this.lightStamp, sx, sy);

        if (l.warmGlow && glowIdx < this.glowPool.length) {
          const halo = this.glowPool[glowIdx++];
          halo
            .setVisible(true)
            .setPosition(l.wx, l.wy)
            .setDisplaySize(l.radius * 1.5, l.radius * 1.5)
            .setAlpha(state.scene === "gua" ? 0.55 : 0.38);
        }
      }

      // CRITICAL in Phaser 4: flush queued RenderTexture commands to GPU!
      rt.render();
    }

    private updateTransitionOverlay(state: GameState): void {
      const tr = state.sceneTransition;
      if (!tr?.active || tr.alpha <= 0.01) {
        this.transitionBg.setAlpha(0);
        this.transitionLabel.setAlpha(0);
        return;
      }
      this.transitionBg.setAlpha(tr.alpha);
      if (tr.alpha > 0.55 && tr.bannerText) {
        const a = Math.min(1, (tr.alpha - 0.55) / 0.35);
        this.transitionLabel
          .setText(tr.isBusRide ? `Bus Desa -> ${tr.bannerText}` : tr.bannerText)
          .setAlpha(a);
      } else {
        this.transitionLabel.setAlpha(0);
      }
    }
  };
}
