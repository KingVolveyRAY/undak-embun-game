"""
Builds unified 32x32 seasonal autotiled terrain tilesets (512x384 px = 16x12 tiles)
for Phaser 4 WebGL Tilemaps & Tiled Map Editor (public/tilesets/terrain_<season>.png).
"""
from PIL import Image, ImageDraw
import math
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPRITES_DIR = os.path.join(ROOT, "public", "sprites")
OUT_DIR = os.path.join(ROOT, "public", "tilesets")
os.makedirs(OUT_DIR, exist_ok=True)

TILE = 32
COLS = 16
ROWS = 12


def paste_tile(atlas: Image.Image, col: int, row: int, tile_im: Image.Image):
    atlas.paste(tile_im.convert("RGBA"), (col * TILE, row * TILE))


def tint_image(im: Image.Image, r_mul: float, g_mul: float, b_mul: float, dark_overlay=(0, 0, 0, 0)):
    rgba = im.convert("RGBA")
    px = rgba.load()
    w, h = rgba.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            r = max(0, min(255, int(r * r_mul)))
            g = max(0, min(255, int(g * g_mul)))
            b = max(0, min(255, int(b * b_mul)))
            px[x, y] = (r, g, b, a)
    if dark_overlay[3] > 0:
        ov = Image.new("RGBA", (w, h), dark_overlay)
        rgba = Image.alpha_composite(rgba, ov)
    return rgba


def make_asphalt_tile(variant: str) -> Image.Image:
    im = Image.new("RGBA", (TILE, TILE), (82, 77, 69, 255))
    d = ImageDraw.Draw(im)
    # Subtle warm asphalt texture specs
    for i in range(9):
        sx = (i * 11 + 3) % 28
        sy = (i * 7 + 5) % 26
        c = (91, 86, 77, 255) if i % 2 == 0 else (72, 67, 60, 255)
        d.rectangle([sx, sy, sx + 2, sy + 1], fill=c)

    if variant in ("top", "stop_top"):
        d.rectangle([0, 0, 31, 1], fill=(56, 51, 45, 255))
        d.rectangle([0, 2, 31, 3], fill=(198, 186, 164, 255))
    if variant in ("bot", "stop_bot"):
        d.rectangle([0, 28, 31, 29], fill=(198, 186, 164, 255))
        d.rectangle([0, 30, 31, 31], fill=(56, 51, 45, 255))
    if variant == "dash":
        d.rectangle([6, 15, 22, 16], fill=(236, 232, 222, 210))
    if variant.startswith("stop_"):
        y0 = 4 if variant == "stop_top" else 0
        y1 = 27 if variant == "stop_bot" else 31
        d.rectangle([10, y0, 11, y1], fill=(232, 226, 214, 220))
        d.rectangle([18, y0, 19, y1], fill=(232, 226, 214, 220))
    return im


def make_sidewalk_tile() -> Image.Image:
    im = Image.new("RGBA", (TILE, TILE), (212, 192, 160, 255))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 31, 3], fill=(230, 214, 188, 255))
    d.rectangle([0, 0, 1, 31], fill=(173, 151, 120, 255))
    d.rectangle([16, 0, 16, 31], fill=(173, 151, 120, 255))
    d.rectangle([6, 13, 9, 14], fill=(196, 176, 144, 255))
    d.rectangle([21, 20, 24, 21], fill=(224, 208, 180, 255))
    d.rectangle([0, 29, 31, 30], fill=(125, 107, 84, 255))
    d.rectangle([0, 31, 31, 31], fill=(78, 65, 51, 255))
    return im


def make_water_tile(kind: str) -> Image.Image:
    colors = {
        "pond": (37, 120, 133, 255),
        "irrigation": (45, 136, 151, 255),
        "ocean": (22, 110, 140, 255),
        "ocean_foam": (22, 110, 140, 255),
        "hot_spring": (46, 182, 201, 255),
    }
    im = Image.new("RGBA", (TILE, TILE), colors[kind])
    d = ImageDraw.Draw(im)
    if kind == "ocean_foam":
        d.rectangle([0, 0, 31, 9], fill=(42, 147, 178, 255))
        d.rectangle([0, 2, 31, 5], fill=(236, 248, 255, 220))
        for x in range(0, 32, 8):
            d.rectangle([x + 1, 6, x + 5, 7], fill=(208, 238, 252, 160))
    if kind == "hot_spring":
        d.rectangle([5, 9, 15, 10], fill=(224, 242, 254, 130))
        d.rectangle([14, 21, 25, 22], fill=(224, 242, 254, 130))
    else:
        d.rectangle([6, 11, 14, 12], fill=(186, 230, 253, 110))
        d.rectangle([17, 22, 24, 23], fill=(186, 230, 253, 110))
    return im


def make_sand_tile(variant: int) -> Image.Image:
    im = Image.new("RGBA", (TILE, TILE), (233, 206, 147, 255))
    d = ImageDraw.Draw(im)
    pts = [(4, 6), (18, 12), (9, 22), (24, 26), (14, 4), (26, 16)]
    for i, (sx, sy) in enumerate(pts):
        ox = (sx + variant * 7) % 27
        oy = (sy + variant * 5) % 27
        c = (223, 192, 125, 255) if (i + variant) % 2 == 0 else (243, 220, 176, 255)
        d.rectangle([ox, oy, ox + 3, oy + 1], fill=c)
    return im


def make_bridge_tile(is_pier: bool) -> Image.Image:
    bg = (22, 110, 140, 255) if is_pier else (41, 125, 138, 255)
    im = Image.new("RGBA", (TILE, TILE), bg)
    d = ImageDraw.Draw(im)
    c_a = (156, 107, 59, 255) if is_pier else (184, 142, 80, 255)
    c_b = (135, 89, 46, 255) if is_pier else (162, 122, 64, 255)
    c_hi = (184, 134, 82, 255) if is_pier else (209, 170, 106, 255)
    c_rail = (92, 58, 30, 255) if is_pier else (107, 76, 35, 255)
    for i in range(6):
        y0 = i * 5 + 1
        d.rectangle([2, y0, 29, y0 + 3], fill=c_a if i % 2 == 0 else c_b)
        d.rectangle([3, y0, 28, y0], fill=c_hi)
    d.rectangle([0, 0, 2, 31], fill=c_rail)
    d.rectangle([29, 0, 31, 31], fill=c_rail)
    return im


def make_cave_tile(kind: str) -> Image.Image:
    if kind.startswith("floor"):
        base = (46, 43, 54, 255) if kind == "floor_a" else (39, 36, 46, 255)
        im = Image.new("RGBA", (TILE, TILE), base)
        d = ImageDraw.Draw(im)
        off = 0 if kind == "floor_a" else 5
        ax, ay = (6 + off) % 24, (8 + off) % 24
        bx, by = (18 + off) % 24, (20 + off) % 24
        d.rectangle([ax, ay, ax + 4, ay + 2], fill=(58, 54, 69, 255))
        d.rectangle([bx, by, bx + 3, by + 2], fill=(30, 27, 36, 255))
        return im
    im = Image.new("RGBA", (TILE, TILE), (20, 18, 26, 255))
    d = ImageDraw.Draw(im)
    if kind == "wall_face":
        d.rectangle([0, 4, 31, 31], fill=(59, 55, 69, 255))
        d.rectangle([2, 6, 14, 16], fill=(77, 72, 89, 255))
        d.rectangle([16, 9, 29, 21], fill=(77, 72, 89, 255))
        d.rectangle([4, 18, 15, 25], fill=(66, 61, 77, 255))
        d.rectangle([0, 27, 31, 31], fill=(34, 30, 42, 255))
    else:
        d.rectangle([3, 3, 28, 28], fill=(30, 27, 38, 255))
    return im


def make_house_wall_tile(is_back: bool) -> Image.Image:
    im = Image.new("RGBA", (TILE, TILE), (74, 48, 29, 255) if is_back else (38, 24, 16, 255))
    d = ImageDraw.Draw(im)
    if is_back:
        d.rectangle([2, 2, 29, 26], fill=(214, 178, 126, 255))
        for wy in range(4, 26, 4):
            d.rectangle([2, wy, 29, wy], fill=(188, 148, 94, 255))
        d.rectangle([0, 0, 1, 31], fill=(92, 58, 33, 255))
        d.rectangle([30, 0, 31, 31], fill=(92, 58, 33, 255))
    return im


def make_lily_tile() -> Image.Image:
    im = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([7, 13, 21, 23], fill=(30, 94, 54, 255))
    d.rectangle([8, 12, 20, 21], fill=(62, 150, 84, 255))
    d.rectangle([11, 11, 17, 16], fill=(244, 114, 182, 255))
    d.rectangle([13, 12, 15, 14], fill=(253, 224, 71, 255))
    return im


def make_grass_autotile_mask(grass_sample: Image.Image, mask: int) -> Image.Image:
    """
    4-bit organic grass overhang mask (N=1, E=2, S=4, W=8) painted directly from the
    season's painterly grass texture so dirt paths & sandy shores get soft curved edges!
    """
    im = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
    if mask == 0:
        return im
    gpx = grass_sample.convert("RGBA").load()
    px = im.load()

    has_n = bool(mask & 1)
    has_e = bool(mask & 2)
    has_s = bool(mask & 4)
    has_w = bool(mask & 8)

    for y in range(TILE):
        for x in range(TILE):
            wave_x = int(round(math.sin(x * 0.45) * 1.6 + math.cos(x * 0.9) * 0.8))
            wave_y = int(round(math.sin(y * 0.45) * 1.6 + math.cos(y * 0.9) * 0.8))
            cover = False
            rim_shadow = False

            if has_n:
                depth = 4 + wave_x
                if y < depth:
                    cover = True
                elif y == depth:
                    rim_shadow = True
            if has_s:
                depth = 4 - wave_x
                if y >= TILE - depth:
                    cover = True
                elif y == TILE - depth - 1:
                    rim_shadow = True
            if has_w:
                depth = 4 + wave_y
                if x < depth:
                    cover = True
                elif x == depth:
                    rim_shadow = True
            if has_e:
                depth = 4 - wave_y
                if x >= TILE - depth:
                    cover = True
                elif x == TILE - depth - 1:
                    rim_shadow = True

            # Extra rounded organic inner corners where two adjacent grass edges meet!
            if has_n and has_w and (x + y) < 11:
                cover = True
            if has_n and has_e and ((TILE - 1 - x) + y) < 11:
                cover = True
            if has_s and has_w and (x + (TILE - 1 - y)) < 11:
                cover = True
            if has_s and has_e and ((TILE - 1 - x) + (TILE - 1 - y)) < 11:
                cover = True

            if cover:
                r, g, b, _ = gpx[x, y]
                px[x, y] = (r, g, b, 255)
            elif rim_shadow:
                px[x, y] = (46, 34, 20, 68)
    return im


def make_water_bank_mask(mask: int) -> Image.Image:
    """
    4-bit water shoreline bank overlay (N=1, E=2, S=4, W=8 where neighbor is LAND).
    """
    im = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
    if mask == 0:
        return im
    d = ImageDraw.Draw(im)
    has_n = bool(mask & 1)
    has_e = bool(mask & 2)
    has_s = bool(mask & 4)
    has_w = bool(mask & 8)

    if has_n:
        d.rectangle([0, 0, 31, 2], fill=(82, 64, 44, 255))
        d.rectangle([0, 3, 31, 6], fill=(20, 74, 86, 185))
    if has_s:
        d.rectangle([0, 29, 31, 31], fill=(94, 76, 54, 255))
    if has_w:
        d.rectangle([0, 0, 2, 31], fill=(88, 70, 50, 255))
        d.rectangle([3, 0, 4, 31], fill=(20, 74, 86, 110))
    if has_e:
        d.rectangle([29, 0, 31, 31], fill=(88, 70, 50, 255))
    return im


def make_terrace_shadow_mask(mask: int) -> Image.Image:
    """
    4-bit subtle shadow rim on sawah soil edges bordering non-soil tiles.
    """
    im = Image.new("RGBA", (TILE, TILE), (0, 0, 0, 0))
    if mask == 0:
        return im
    d = ImageDraw.Draw(im)
    if mask & 1:
        d.rectangle([0, 0, 31, 3], fill=(42, 26, 14, 92))
    if mask & 4:
        d.rectangle([0, 29, 31, 31], fill=(42, 26, 14, 60))
    if mask & 8:
        d.rectangle([0, 0, 2, 31], fill=(42, 26, 14, 72))
    if mask & 2:
        d.rectangle([29, 0, 31, 31], fill=(42, 26, 14, 72))
    return im


def build_season_tileset(season: str):
    atlas = Image.new("RGBA", (COLS * TILE, ROWS * TILE), (0, 0, 0, 0))

    grass_sheet = Image.open(os.path.join(SPRITES_DIR, f"tile_grass_{season}.png")).convert("RGBA")
    lush_sheet = tint_image(grass_sheet, 0.88, 0.94, 0.88, (16, 42, 18, 36))
    dirt_sheet = Image.open(os.path.join(SPRITES_DIR, "tile_dirt.png")).convert("RGBA")
    sawah_sheet = Image.open(os.path.join(SPRITES_DIR, "tile_sawah.png")).convert("RGBA")
    sawah_wet_sheet = Image.open(os.path.join(SPRITES_DIR, "tile_sawah_wet.png")).convert("RGBA")
    wood_sheet = Image.open(os.path.join(SPRITES_DIR, "tile_wood_interior.png")).convert("RGBA")
    stone_img = Image.open(os.path.join(SPRITES_DIR, "tile_stone_path.png")).convert("RGBA").resize((TILE, TILE), Image.Resampling.NEAREST)
    wall_img = Image.open(os.path.join(SPRITES_DIR, "tile_terrace_wall.png")).convert("RGBA").resize((TILE, TILE), Image.Resampling.NEAREST)

    # Rows 0..3: 4x4 seamless painterly grids (cols 0..3 grass, 4..7 lush, 8..11 dirt, 12..15 sawah)
    for r in range(4):
        for c in range(4):
            box = (c * TILE, r * TILE, (c + 1) * TILE, (r + 1) * TILE)
            paste_tile(atlas, c, r, grass_sheet.crop(box))
            paste_tile(atlas, 4 + c, r, lush_sheet.crop(box))
            paste_tile(atlas, 8 + c, r, dirt_sheet.crop(box))
            paste_tile(atlas, 12 + c, r, sawah_sheet.crop(box))

    # Rows 4..7, cols 0..3: wood interior floor 4x4
    for r in range(4):
        for c in range(4):
            box = (c * TILE, r * TILE, (c + 1) * TILE, (r + 1) * TILE)
            paste_tile(atlas, c, 4 + r, wood_sheet.crop(box))

    # Row 4..5, cols 4..7: stone_path & terrace_wall
    paste_tile(atlas, 4, 4, stone_img)
    paste_tile(atlas, 5, 4, wall_img)
    paste_tile(atlas, 6, 4, tint_image(grass_sheet.crop((0, 0, TILE, TILE)), 0.78, 0.96, 0.80, (16, 86, 44, 48))) # tea_grass
    paste_tile(atlas, 7, 4, sawah_wet_sheet.crop((0, 0, TILE, TILE)))

    # Row 4, cols 8..15: Asphalt highway & concrete sidewalk
    paste_tile(atlas, 8, 4, make_asphalt_tile("mid"))
    paste_tile(atlas, 9, 4, make_asphalt_tile("top"))
    paste_tile(atlas, 10, 4, make_asphalt_tile("bot"))
    paste_tile(atlas, 11, 4, make_asphalt_tile("dash"))
    paste_tile(atlas, 12, 4, make_asphalt_tile("stop_top"))
    paste_tile(atlas, 13, 4, make_asphalt_tile("stop_mid"))
    paste_tile(atlas, 14, 4, make_asphalt_tile("stop_bot"))
    paste_tile(atlas, 15, 4, make_sidewalk_tile())

    # Row 5, cols 4..15: Water, ocean, beach, hot spring, bridges, interior & cave
    paste_tile(atlas, 4, 5, make_water_tile("pond"))
    paste_tile(atlas, 5, 5, make_water_tile("irrigation"))
    paste_tile(atlas, 6, 5, make_water_tile("ocean"))
    paste_tile(atlas, 7, 5, make_water_tile("ocean_foam"))
    paste_tile(atlas, 8, 5, make_water_tile("hot_spring"))
    paste_tile(atlas, 9, 5, make_sand_tile(0))
    paste_tile(atlas, 10, 5, make_sand_tile(1))
    paste_tile(atlas, 11, 5, make_bridge_tile(False))
    paste_tile(atlas, 12, 5, make_bridge_tile(True))
    paste_tile(atlas, 13, 5, make_house_wall_tile(True))
    paste_tile(atlas, 14, 5, make_house_wall_tile(False))
    paste_tile(atlas, 15, 5, make_lily_tile())

    # Row 6, cols 4..8: Cave tiles
    paste_tile(atlas, 4, 6, make_cave_tile("floor_a"))
    paste_tile(atlas, 5, 6, make_cave_tile("floor_b"))
    paste_tile(atlas, 6, 6, make_cave_tile("wall_solid"))
    paste_tile(atlas, 7, 6, make_cave_tile("wall_face"))

    # Row 8 (cols 0..15): 4-bit Organic Grass-Over-Dirt/Sand Autotile Transitions (16 masks!)
    grass_sample = grass_sheet.crop((0, 0, TILE, TILE))
    for mask in range(16):
        paste_tile(atlas, mask, 8, make_grass_autotile_mask(grass_sample, mask))

    # Row 9 (cols 0..15): 4-bit Water Bank Shoreline Autotile Transitions (16 masks!)
    for mask in range(16):
        paste_tile(atlas, mask, 9, make_water_bank_mask(mask))

    # Row 10 (cols 0..15): 4-bit Sawah Terrace Soil Shadow Rim Autotile Transitions (16 masks!)
    for mask in range(16):
        paste_tile(atlas, mask, 10, make_terrace_shadow_mask(mask))

    out_path = os.path.join(OUT_DIR, f"terrain_{season}.png")
    atlas.save(out_path)
    print(f"Saved {out_path} ({atlas.size})")


if __name__ == "__main__":
    for s in ("rendeng", "gadu", "pancaroba", "labuh"):
        build_season_tileset(s)
