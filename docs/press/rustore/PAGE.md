# RuStore — сборка и карточка

## Сборка APK
1. `python3 tools/pack_rustore.py` — веб-сборка (как для itch, язык телефона) → `android/app/src/main/assets/www`.
2. Gradle 8.7 + Android SDK (platform 34, build-tools 34), JDK 17+, локаль UTF-8 (кириллица в именах кадров):
   `LC_ALL=C.UTF-8 JAVA_TOOL_OPTIONS="-Dsun.jnu.encoding=UTF-8" gradle -p android assembleRelease`
3. APK: `android/app/build/outputs/apk/release/app-release.apk`.
- Пакет: `ru.basker24.theonewhostayed` (менять нельзя после первой загрузки). Версия: `versionCode`/`versionName` в `android/app/build.gradle` — **каждое обновление +1 к versionCode**.
- Подпись: `android/theonewhostayed-release.jks` + `android/keystore.properties` (пароли) — **в репозитории их нет**, хранит автор. Потеряешь ключ — обновлять игру в RuStore будет нельзя.
- Приложение: полноэкранный WebView, игра из assets (офлайн), «Назад» → `window.QQ_BACK` (панель/сцена → меню, из меню — свернуть), сворачивание → `window.QQ_SUSPEND` (пауза музыки), внешние ссылки — в браузер телефона.

## Карточка
| Поле | Значение |
|---|---|
| Название | Тот, кто остался |
| Категория | Игры → Приключения (или Ролевые/Головоломки — что ближе в списке) |
| Возраст | 16+ |
| Краткое описание (до 80 зн.) | Кемерово, 1996. Мне семь, я утонул и вернулся. Теперь я помню каждую смерть. |
| Полное описание | русский текст из `../itch/PAGE.md` (Description RU) |
| Иконка 512×512 | `../yandex/icon-512.png` |
| Скриншоты | вертикальные `../yandex/screens/v_ru_1…5.jpg` (1080×1920) |
| Видео | `../yandex/gameplay_ru.mp4` или ролики `../yandex/promo/*_v_ru.mp4` (если просит ссылку — YouTube/RuTube/VK Видео) |
| Политика конфиденциальности | нужна ссылка: игра с согласия игрока шлёт анонимную статистику (Яндекс Метрика, свой счётчик). Текст — из «Об игре и помощь» → раздел про аналитику |
| Контакты | почта разработчика |
