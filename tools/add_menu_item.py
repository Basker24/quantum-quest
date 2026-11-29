#!/usr/bin/env python3
"""Новый предмет на столе меню: дорисовать его на картине стола в заданном прямоугольнике и вырезать RGBA-патч.

    python3 tools/add_menu_item.py wide ring "39.5,81,10,12" "a heavy gold signet ring lying on the papers"

Ориентация: wide → img/promo_menu_notes_wide.jpg (1536×1024), vert → img/promo_menu_notes_portrait.jpg (1024×1536).
Прямоугольник l,t,w,h — в процентах картины. Картина-фон НЕ меняется: результат идёт только в
game/img/menu_items/<ориентация>_<имя>.png (патч с мягким эллиптическим краем) и в <ориентация>.json.
Ключ OPENAI_API_KEY (не печатается).
"""
import base64
import io
import json
import os
import pathlib
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from gen_images import multipart, call, DEFAULT_MODEL  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = {"wide": "promo_menu_notes_wide.jpg", "vert": "promo_menu_notes_portrait.jpg"}
STYLE = ("Keep everything outside the masked area exactly as it is. Inside the mask paint ONLY this one small object, "
         "lying flat on the old handwritten paper sheets on the wooden table, lit by the warm desk lamp from the left, "
         "in the same rich oil painting style, same colours and brushwork as the rest of the still life; "
         "realistic scale relative to the wristwatch on the table; no text, no hands, no people. Object: ")


def main():
    orient, name, rect, what = sys.argv[1:5]
    key = os.environ.get("OPENAI_API_KEY") or sys.exit("нет OPENAI_API_KEY")
    img = Image.open(ROOT / "game" / "img" / BASE[orient]).convert("RGB")
    W, H = img.size
    l, t, w, h = (float(v) for v in rect.split(","))
    box = (round(l * W / 100), round(t * H / 100), round((l + w) * W / 100), round((t + h) * H / 100))
    mask = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    ImageDraw.Draw(mask).ellipse(box, fill=(0, 0, 0, 0))
    with tempfile.TemporaryDirectory() as d:
        ip, mp = pathlib.Path(d) / "image.png", pathlib.Path(d) / "mask.png"
        img.save(ip); mask.save(mp)
        body, ct = multipart([("model", DEFAULT_MODEL), ("prompt", STYLE + what), ("size", f"{W}x{H}"),
                              ("quality", "high"), ("n", "1")], [("image", ip), ("mask", mp)])
        res = call(key, "edits", body, ct, 300)
    out = Image.open(io.BytesIO(base64.b64decode(res["data"][0]["b64_json"]))).convert("RGB").resize((W, H), Image.LANCZOS)
    patch = out.crop(box).convert("RGBA")
    pw, ph = patch.size
    alpha = Image.new("L", (pw, ph), 0)
    ImageDraw.Draw(alpha).ellipse((pw * 0.06, ph * 0.06, pw * 0.94, ph * 0.94), fill=255)
    patch.putalpha(alpha.filter(ImageFilter.GaussianBlur(min(pw, ph) * 0.06)))
    dst = ROOT / "game" / "img" / "menu_items"
    patch.save(dst / f"{orient}_{name}.png")
    out.save(ROOT / "game" / "img" / "style-test" / f"menu_{orient}_{name}_full.jpg", quality=90)
    print(f"ok {orient}_{name}.png {patch.size} box={box}")


if __name__ == "__main__":
    main()
