#!/usr/bin/env python3
"""Точечная ретушь кадра: перерисовать только участок под маской (например, убрать шрам), остальное не трогать.

    python3 tools/retouch.py Ф-10 --poly "600,630 700,630 700,720 600,720" --prompt "..."

Маска — многоугольник в пикселях кадра (game/img/<ID>.jpg). Запрос идёт в /v1/images/edits с маской,
а результат вклеивается обратно ТОЛЬКО внутри маски (с мягким краем), так что остальной кадр байт в байт прежний.
Старый кадр сохраняется в game/img/style-test/<ID>_до_ретуши.jpg. Ключ OPENAI_API_KEY (не печатается).
"""
import argparse
import base64
import io
import os
import pathlib
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from gen_images import multipart, call, DEFAULT_MODEL  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("id")
    ap.add_argument("--poly", required=True, help="точки x,y через пробел")
    ap.add_argument("--prompt", required=True)
    ap.add_argument("--quality", default="medium")
    a = ap.parse_args()
    key = os.environ.get("OPENAI_API_KEY")
    if not key:
        sys.exit("нет OPENAI_API_KEY")
    src = ROOT / "game" / "img" / f"{a.id}.jpg"
    orig = Image.open(src).convert("RGB")
    W, H = orig.size
    pts = [tuple(int(v) for v in p.split(",")) for p in a.poly.split()]
    S = (1536, 1024)  # размер запроса
    sx, sy = S[0] / W, S[1] / H
    big = orig.resize(S, Image.LANCZOS)
    mask = Image.new("RGBA", S, (0, 0, 0, 255))
    ImageDraw.Draw(mask).polygon([(x * sx, y * sy) for x, y in pts], fill=(0, 0, 0, 0))
    with tempfile.TemporaryDirectory() as d:
        ip, mp = pathlib.Path(d) / "image.png", pathlib.Path(d) / "mask.png"
        big.save(ip)
        mask.save(mp)
        body, ct = multipart([("model", DEFAULT_MODEL), ("prompt", a.prompt), ("size", f"{S[0]}x{S[1]}"),
                              ("quality", a.quality), ("n", "1")], [("image", ip), ("mask", mp)])
        res = call(key, "edits", body, ct, 300)
    out = Image.open(io.BytesIO(base64.b64decode(res["data"][0]["b64_json"]))).convert("RGB").resize((W, H), Image.LANCZOS)
    soft = Image.new("L", (W, H), 0)
    ImageDraw.Draw(soft).polygon(pts, fill=255)
    soft = soft.filter(ImageFilter.GaussianBlur(4))
    backup = ROOT / "game" / "img" / "style-test" / f"{a.id}_до_ретуши.jpg"
    if not backup.exists():
        orig.save(backup, quality=92)
    Image.composite(out, orig, soft).save(src, quality=92)
    print(f"ok {a.id}: ретушь внутри маски, usage={res.get('usage', {}).get('total_tokens')}")


if __name__ == "__main__":
    main()
