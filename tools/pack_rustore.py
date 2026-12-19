#!/usr/bin/env python3
"""Сборка для RuStore (Android): чистая веб-сборка (как для itch) → android/app/src/main/assets/www, затем Gradle.

Запуск: python3 tools/pack_rustore.py [--apk]   (--apk: ещё и собрать подписанный APK через Gradle)
Язык — язык телефона (ru/be/uk/kk/uz → русский, иначе английский), выбор игрока важнее.
"""
import os, shutil, subprocess, sys

sys.path.insert(0, os.path.dirname(__file__))
import pack_itch as P  # noqa: E402

P.OUT = os.path.join(P.ROOT, "dist", "rustore-web")
P.ZIP = os.path.join(P.ROOT, "dist", "tot-kto-ostalsya-rustore-web.zip")
P.BROWSER_LANG = True
ASSETS = os.path.join(P.ROOT, "android", "app", "src", "main", "assets", "www")


def main():
    P.main()
    shutil.rmtree(ASSETS, ignore_errors=True)
    shutil.copytree(P.OUT, ASSETS)
    n = sum(len(fs) for _, _, fs in os.walk(ASSETS))
    print("assets/www: %d файлов" % n)
    if "--apk" in sys.argv:
        gradle = os.environ.get("GRADLE", "gradle")
        subprocess.run([gradle, "-p", os.path.join(P.ROOT, "android"), "assembleRelease", "--no-daemon", "-q"], check=True)
        apk = os.path.join(P.ROOT, "android", "app", "build", "outputs", "apk", "release", "app-release.apk")
        print("APK:", apk, "%.1f МБ" % (os.path.getsize(apk) / 1e6))


if __name__ == "__main__":
    main()
