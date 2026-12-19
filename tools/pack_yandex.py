#!/usr/bin/env python3
"""Сборка для Яндекс Игр: dist/yandex/ и dist/tot-kto-ostalsya-yandex.zip (index.html в корне).

Берёт чистую сборку itch (tools/pack_itch.py) и добавляет:
- SDK Яндекс Игр (/sdk.js) и yandex.js: init, LoadingAPI.ready(), язык из SDK;
- window.QQ_YANDEX — движок не показывает внешних ссылок (Telegram/VK, адрес сайта на надгробии);
- шрифты DLC-1 внутри архива вместо Google Fonts.

Запуск: python3 tools/pack_yandex.py
"""
import os, re, sys, urllib.request

sys.path.insert(0, os.path.dirname(__file__))
import pack_itch as P  # noqa: E402

P.OUT = os.path.join(P.ROOT, "dist", "yandex")
P.ZIP = os.path.join(P.ROOT, "dist", "tot-kto-ostalsya-yandex.zip")

UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
GF = "https://fonts.googleapis.com/css2?family=Unbounded:wght@400;600;800&family=Golos+Text:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap"

# Ранний загрузчик: язык нужно знать до движка, SDK отвечает асинхронно.
# Первый запуск (язык ещё не выбран): спросить SDK и, если язык другой, один раз перезагрузить с ?lang=.
# Ручной выбор игрока (кнопка языка) важнее SDK.
YANDEX_JS = r"""(function () {
  window.QQ_YANDEX = true;
  var RU = { ru: 1, be: 1, kk: 1, uk: 1, uz: 1 };
  document.addEventListener("click", function (e) {
    if (e.target && e.target.closest && e.target.closest("#btn-lang")) { try { localStorage.setItem("qqlang_user", "1"); } catch (x) {} }
  }, true);
  document.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  function ready(ysdk) {
    var go = function () { try { ysdk.features.LoadingAPI && ysdk.features.LoadingAPI.ready(); } catch (e) {} };
    if (document.readyState === "complete") go(); else window.addEventListener("load", go);
  }
  function start() {
    if (!window.YaGames) return;
    window.YaGames.init().then(function (ysdk) {
      window.ysdk = ysdk;
      var want = "ru";
      try { want = RU[ysdk.environment.i18n.lang] ? "ru" : "en"; } catch (e) {}
      var user = null, stored = null;
      try { user = localStorage.getItem("qqlang_user"); stored = localStorage.getItem("qqlang"); } catch (e) {}
      if (!user && !/[?&]lang=/.test(location.search) && (stored || "ru") !== want && (window.QQ_LANG || "ru") !== want) {
        try { localStorage.setItem("qqlang", want); } catch (e) {}
        location.replace(location.pathname + (location.search ? location.search + "&" : "?") + "lang=" + want + location.hash);
        return;
      }
      ready(ysdk);
    }).catch(function () {});
  }
  if (window.YaGames) start(); else window.addEventListener("load", start);
})();
"""

DLC_JS = r"""(function () {
  window.QQ_YANDEX = true;
  document.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  window.addEventListener("load", function () {
    if (!window.YaGames) return;
    window.YaGames.init().then(function (ysdk) { try { ysdk.features.LoadingAPI.ready(); } catch (e) {} }).catch(function () {});
  });
})();
"""


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read()


def local_fonts():
    """Скачать CSS Google Fonts и woff2 в obyasnenie/fonts/, вернуть путь CSS относительно obyasnenie/."""
    d = os.path.join(P.OUT, "obyasnenie", "fonts")
    os.makedirs(d, exist_ok=True)
    css = fetch(GF).decode("utf-8")
    n = 0

    def repl(m):
        nonlocal n
        url = m.group(1)
        name = "f%02d.woff2" % n
        n += 1
        open(os.path.join(d, name), "wb").write(fetch(url))
        return "url(%s)" % name

    css = re.sub(r"url\((https://fonts\.gstatic\.com/[^)]+)\)", repl, css)
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    open(os.path.join(d, "fonts.css"), "w", encoding="utf-8").write(css)
    print("шрифты DLC-1: %d файлов" % n)
    return "fonts/fonts.css"


def main():
    P.main()
    # ядро игры: никаких внешних ссылок даже в коде (шаринг — только картинка)
    P.sub(os.path.join(P.OUT, "graph.js"), [(r'share_url:"[^"]*"', 'share_url:""')], regex=True)
    P.sub(os.path.join(P.OUT, "engine.js"), [(r' ·\\n\s*<a class="link" target="_blank"[^`]*?>Telegram</a> ·\\n\s*<a class="link" target="_blank"[^`]*?>ВКонтакте</a>', "")], regex=True)
    for f in ["engine.js", "graph.js"]:
        t = open(os.path.join(P.OUT, f), encoding="utf-8").read()
        assert not re.search(r"t\.me/|vk\.com|zai-ai", t), f
    open(os.path.join(P.OUT, "yandex.js"), "w", encoding="utf-8").write(YANDEX_JS)
    idx = os.path.join(P.OUT, "index.html")
    s = open(idx, encoding="utf-8").read()
    s, k = re.subn(r"(<title>[^<]*</title>)", r'\1\n<script src="/sdk.js"></script>\n<script src="yandex.js"></script>', s, count=1)
    assert k == 1
    open(idx, "w", encoding="utf-8").write(s)
    # DLC-1: шрифты внутри архива + SDK
    css = local_fonts()
    open(os.path.join(P.OUT, "obyasnenie", "yandex.js"), "w", encoding="utf-8").write(DLC_JS)
    for f in ["obyasnenie.html", "obyasnenie_en.html"]:
        p = os.path.join(P.OUT, "obyasnenie", f)
        s = open(p, encoding="utf-8").read()
        s = re.sub(r'<link rel="preconnect"[^>]*>\s*', "", s)
        s, k = re.subn(r'<link rel="stylesheet" href="https://fonts\.googleapis\.com/[^"]*">',
                       '<link rel="stylesheet" href="%s">\n<script src="/sdk.js"></script>\n<script src="yandex.js"></script>' % css, s)
        assert k == 1, f
        open(p, "w", encoding="utf-8").write(s)
    # внешние ссылки, кроме разрешённых (Метрика и счётчики — с согласия игрока; ссылки шаринга выключены QQ_YANDEX)
    left = set()
    for dp, _, fs in os.walk(P.OUT):
        for f in fs:
            if f.endswith((".html", ".css")):
                left |= set(re.findall(r"https?://([a-z0-9.-]+)", open(os.path.join(dp, f), encoding="utf-8").read()))
    left -= {"www.w3.org"}
    assert not (left & {"fonts.googleapis.com", "fonts.gstatic.com"}), left
    print("внешние домены в html/css:", sorted(left) or "нет")
    P.pack()


if __name__ == "__main__":
    main()
