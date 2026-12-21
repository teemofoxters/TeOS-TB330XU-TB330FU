# TeOS Mod Pack — Lenovo Tab M11 (TB330XU / TB330FU)

**TeOS 1.0 Beta** — полная трансформация Ubuntu 24.04 ARM64 (GNOME 46 Wayland) на планшетах **Lenovo Tab M11 (`TB330XU` / `TB330FU`)** в **TeOS 1.0 (X)** с переключением 14 эпох ОС на лету!

> Построено поверх [tb330xu-ubuntu](https://github.com/teemofoxters/tb330xu-ubuntu) — работает безопасно поверх GNOME 46, не ломая загрузчик, тачскрин, Wi-Fi, звук, USB-сеть или `apt`.

---

## ✨ Что входит в TeOS Mod Pack

1. **TeOS 1.0 Shell & GNOME Theme Engine** (нативный ARM64 Electron + расширение GNOME Shell 46 `teos-theme-engine@teos`):
   - **14 полноценных эпох**, которые меняют **весь GNOME целиком** (обои, верхняя панель, Windows Taskbar / macOS Dock, шторка Quick Settings, окна GTK3/GTK4/libadwaita, светофоры/3D-кнопки окон, 14 наборов системных иконок, и **собственное меню Пуск / Launchpad / App Drawer** с тач-скроллом и живым поиском):
     - **Windows 8 Classic (8.1)** — жёлто-оранжевые 3D-обои, янтарный таскбар, плоские окна с красной кнопкой закрытия и 4-размерный Metro Start Screen с группами и горизонтальным свайпом.
     - **Windows 8 Reborn** — эволюция Metro со скруглёнными плитками и 4-размерным Start Screen.
     - **Windows Fluent** — переключатель **`Windows 11 (Fluent)`** (обои Bloom + Mica меню Пуск) ↔ **`Windows 10 (Fluent + Metro)`** (обои Hero + тёмный таскбар + меню Пуск с живыми плитками *Life at a glance*).
     - **Windows Aero (Windows 7)** — синие обои с 4-цветным окном, глянцевый таскбар и двухколоночное стеклянное меню Пуск.
     - **Windows Classic (2000 Pro)** & **SerenityOS** — 3D-окна, рельефные кнопки, классическое меню Пуск с вертикальным баннером.
     - **Mac OS 9 (9.2)** — узор Happy Mac, полосатые Platinum-заголовки и меню `` сверху-слева.
     - **OS X Mavericks** & **OS X Yosemite** — волна Mavericks / закатный Half Dome, док и светофоры слева.
     - **Material Design 3 (Pixel Tablet)** — туманный пейзаж Pixel Tablet, 6 цветовых палитр, круглые пастельные иконки.
     - **iOS 7** & **iOS 26 · Liquid Glass** — боке-обои iOS 7 и текучие волны iOS 26 с 4 режимами иконок (`Default` / `Clear` / `Dark` / `Tinted`).
     - **Light Design** & **TeOS Legacy (`linOS 1.0`)** — пасхалка с откатом брендинга на `linOS` (*One System. Every Era*).
   - **Живой Центр управления планшетом**: яркость экрана, громкость/mute (`wpctl`), Wi-Fi (`nmcli`), батарея, экранная клавиатура (OSK), мониторинг ОЗУ/аптайма.
   - **Синхронизация Dark Style**: переключение тёмной темы в шторке GNOME автоматически обновляет контраст всех окон GTK3/GTK4.
   - **Экспорт / импорт `.teosprofile`** (общий формат с TeOS Browser и TeOS Notepad).
   - **Кнопка «↩️ Сбросить GNOME»** — безопасный возврат к стоковому Ubuntu GNOME в один тап.
2. **TeOS Browser 1.0 X Remake** (ARM64) и **TeOS Notepad 1.0 (X)** (ARM64) — встроены в пакет и закреплены на панели (делят один Electron 45.3.3 ARM64 runtime через жёсткие ссылки — весь пакет из 3 приложений занимает ~282 МБ).
3. **Ребрендинг системы в `TeOS 1.0 (X)`**:
   - Логотип **TeOS Beta** в **Настройках GNOME → О системе (About)** (светлый и тёмный варианты).
   - Цветной ASCII-логотип **TeOS** для `neofetch` и `fastfetch`.
   - Безопасный `/etc/os-release` (`PRETTY_NAME="TeOS 1.0 (X)"`) с сохранением `ID=ubuntu` и `UBUNTU_CODENAME=noble` (полная совместимость с `apt` и `snap`, оригиналы бэкапятся в `*.ubuntu-backup`).

---

## 🚀 Установка на Lenovo Tab M11 (Ubuntu 24.04 ARM64)

Скачай `teos-1.0-arm64.tar.gz` и `install-teos.sh` из [последнего релиза](https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/latest) прямо на планшете и запусти:

```bash
curl -fSLO https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/latest/download/teos-1.0-arm64.tar.gz
curl -fSLO https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/latest/download/install-teos.sh
bash install-teos.sh teos-1.0-arm64.tar.gz
```

После установки **1 раз перезайди в сессию или перезагрузи планшет**, чтобы GNOME Shell 46 подхватил расширение `teos-theme-engine@teos`, затем открой **TeOS 1.0 Shell** на панели и выбирай любую эпоху!

---

## 🛠️ Сборка из исходников (ARM64)

```bash
npm install
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:linux-arm64
```

## 👤 Авторы
- **Teemo Foxters** (TG: `@TeemoFoxters`)
- **0xdead** (TG: `@Oxdeadian`)
- 
- Вдохновение и база для Lenovo Tab M11: [tb330xu-ubuntu](https://github.com/teemofoxters/tb330xu-ubuntu)
