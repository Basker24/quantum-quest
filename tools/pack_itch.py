#!/usr/bin/env python3
"""Чистая сборка для itch.io: dist/itch/ и dist/tot-kto-ostalsya-itch.zip (index.html в корне).

Берётся только то, что нужно для запуска игры и DLC-1:
- с dev.js: режим автора работает, вход только по коду «регент»;
- без play.html (страница артефакта), music.html, эталонов и проб стиля,
  архивных кадров, черновиков музыки и DLC-2 (закрыт, «в разработке»);
- из JS/CSS/HTML вырезаны комментарии (рабочие пометки), из страниц DLC — служебные хуки песочницы.
Запуск: python3 tools/pack_itch.py   (нужен Node: комментарии JS снимает terser через npx).
"""
import os, re, shutil, subprocess, sys, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
G = os.path.join(ROOT, "game")
OUT = os.path.join(ROOT, "dist", "itch")
ZIP = os.path.join(ROOT, "dist", "tot-kto-ostalsya-itch.zip")
BROWSER_LANG = True  # itch: без выбора игрока — язык браузера (английский в приоритете); Яндекс выключает, там язык из SDK
TERSER = ["npx", "--yes", "terser@5.31.0"]


def cp(rel, dst_rel=None):
    d = os.path.join(OUT, dst_rel or rel)
    os.makedirs(os.path.dirname(d), exist_ok=True)
    shutil.copy2(os.path.join(G, rel), d)
    return d


def strip_js(path):
    """Снять комментарии, код не трогать (без сжатия и переименований)."""
    subprocess.run(TERSER + [path, "--comments", "false", "--beautify", "--output", path], check=True,
                   stdout=subprocess.DEVNULL)


def sub(path, pairs, regex=False):
    s = open(path, encoding="utf-8").read()
    for a, b in pairs:
        n = len(re.findall(a, s)) if regex else s.count(a)
        assert n >= 1, (path, a)
        s = re.sub(a, b, s) if regex else s.replace(a, b)
    open(path, "w", encoding="utf-8").write(s)


def strip_css(path):
    s = open(path, encoding="utf-8").read()
    s = re.sub(r"/\*.*?\*/", "", s, flags=re.S)
    s = re.sub(r"\n\s*\n+", "\n", s)
    open(path, "w", encoding="utf-8").write(s)


def strip_html(path, dlc=False):
    s = open(path, encoding="utf-8").read()
    s = re.sub(r"<!--.*?-->", "", s, flags=re.S)
    s = re.sub(r'<meta name="claude:[^"]*"[^>]*>\s*', "", s)
    if dlc:  # хуки песочницы артефакта: в обычном браузере просто старт
        s = s.replace("window.claude?.hot?.snapshot?.(()=>({S}));\n", "")
        s = s.replace("window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? {});", "start({});")
        if not s.lstrip().lower().startswith("<!doctype"):
            lang = "en" if path.endswith("_en.html") else "ru"
            s = ('<!doctype html>\n<html lang="%s">\n<head>\n<meta charset="utf-8">\n'
                 '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n</head>\n<body>\n'
                 % lang) + s + "\n</body>\n</html>\n"
    # однострочные /* … */ во встроенных скриптах
    s = re.sub(r"[ \t]*/\*[^\n]*?\*/", "", s)
    s = re.sub(r"\n\s*\n+", "\n", s)
    assert "claude" not in s.lower(), path
    open(path, "w", encoding="utf-8").write(s)


def main():
    shutil.rmtree(OUT, ignore_errors=True)
    os.makedirs(OUT)
    # страница игры и код
    strip_html(cp("index.html"))
    for f in ["engine.js", "music.js", "stats.js", "i18n_en.js", "graph.js", "graph_en.js"]:
        strip_js(cp(f))
    # графу не нужна подгрузка кадров с GitHub: всё лежит в архиве
    sub(os.path.join(OUT, "graph.js"), [(r'"?img_remote"?\s*:\s*"[^"]*"', 'img_remote:""')], regex=True)
    # панели режима автора: без путей к рабочим инструментам
    sub(os.path.join(OUT, "index.html"), [
        (" Схема — <code>tools/stats_schema.sql</code>.", ""),
        (" Собирает <code>tools/build.py</code>.", ""),
        (" (<code>tools/dev_presets.py</code>)", ""),
    ])
    sub(os.path.join(OUT, "engine.js"), [
        ("Пресеты грузятся… (game/dev.js; собери: python3 tools/build.py)", "Пресеты грузятся…"),
        ("Нет game/dev.js. Собери: <code>python3 tools/build.py</code>.", "Недоступно."),
    ])
    # язык: без ?lang и без сохранённого выбора — по языку браузера (ru/be/uk/kk/uz → русский, иначе английский)
    if BROWSER_LANG: sub(os.path.join(OUT, "index.html"), [('window.QQ_LANG = l === "en" ? "en" : "ru";',
        'if (!l) { var nl = (navigator.languages && navigator.languages[0]) || navigator.language || ""; l = /^(ru|be|uk|kk|uz)/i.test(nl) ? "ru" : "en"; }\n  window.QQ_LANG = l === "en" ? "en" : "ru";')])
    cp("dev.js")  # режим автора (вход по коду «регент»): прыжок в сцену и справка по статам — автор, 19.12
    strip_css(cp("style.css"))
    for f in os.listdir(os.path.join(G, "fonts")):
        if f.endswith((".woff2", ".css", ".txt")):
            p = cp(os.path.join("fonts", f))
            if f.endswith(".css"):
                strip_css(p)
    # картинки: кадры сцен и стол меню (без архива, эталонов, проб стиля и неиспользуемого промо)
    for f in sorted(os.listdir(os.path.join(G, "img"))):
        p = os.path.join(G, "img", f)
        if os.path.isfile(p) and f.lower().endswith((".jpg", ".png", ".webp")) and "архив" not in f and f != "promo_menu_main_wide.jpg":
            cp(os.path.join("img", f))
    for f in os.listdir(os.path.join(G, "img", "menu_items")):
        if f.endswith(".png"):
            cp(os.path.join("img", "menu_items", f))
    # музыка: только треки, которые реально вызываются
    src = "".join(open(os.path.join(G, f), encoding="utf-8").read() for f in
                  ["music.js", "obyasnenie/core.js", "obyasnenie/core_en.js", "obyasnenie/obyasnenie.html", "obyasnenie/obyasnenie_en.html"])
    for f in sorted(set(re.findall(r"[a-z0-9_]+\.mp3", src))):
        if os.path.exists(os.path.join(G, "music", f)):
            cp(os.path.join("music", f))
    # DLC-1 «Трое до рассвета»
    for f in ["core.js", "core_en.js"]:
        strip_js(cp(os.path.join("obyasnenie", f)))
    for f in ["obyasnenie.html", "obyasnenie_en.html"]:
        strip_html(cp(os.path.join("obyasnenie", f)), dlc=True)
    for f in os.listdir(os.path.join(G, "obyasnenie")):
        if f.endswith(".jpg"):
            cp(os.path.join("obyasnenie", f))


def pack():
    # архив: имена в UTF-8 (кириллица в именах кадров)
    if os.path.exists(ZIP):
        os.remove(ZIP)
    n = 0
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as z:
        for dp, _, fs in os.walk(OUT):
            for f in sorted(fs):
                full = os.path.join(dp, f)
                z.write(full, os.path.relpath(full, OUT))
                n += 1
    bad = []
    for dp, _, fs in os.walk(OUT):
        for f in fs:
            if f.endswith((".js", ".html", ".css")):
                t = open(os.path.join(dp, f), encoding="utf-8").read()
                bad += [(f, w) for w in ("tools/", "github", "claude") if w in t.lower()]
    assert not bad, bad
    print("готово: %s — %d файлов, %.1f МБ" % (os.path.relpath(ZIP, ROOT), n, os.path.getsize(ZIP) / 1e6))


if __name__ == "__main__":
    main()
    pack()
