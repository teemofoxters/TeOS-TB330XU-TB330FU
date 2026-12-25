<div align="center">

# TeOS Mod Pack

### That's Evolution OS

**Version 1.0 (X) · Beta 3 ARM64 SP1**

![Status](https://img.shields.io/badge/Status-Beta-FF8800?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-Linux-FF8800?style=flat-square)
![ARM](https://img.shields.io/badge/Architecture-ARM64-555555?style=flat-square)
![PC](https://img.shields.io/badge/Architecture-x86__64-555555?style=flat-square)
![Ubuntu](https://img.shields.io/badge/Ubuntu-24.04%20%7C%2026.04-555555?style=flat-square)
![GNOME](https://img.shields.io/badge/GNOME-46%20%7C%2050-555555?style=flat-square)

[Скачать](https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases) · [Установка](#установка) · [Issues](https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/issues) · [Telegram](https://t.me/linosdevelopment)

</div>

---

## О проекте

**TeOS Mod Pack** — пакет системных модификаций для Ubuntu, разработанный для планшетов Lenovo Tab M11, персональных компьютеров и ноутбуков.

Модпак изменяет внешний вид GNOME, добавляет собственные элементы интерфейса, встроенные приложения и возможность переключения между различными эпохами дизайна операционных систем.

TeOS не является самостоятельным дистрибутивом Linux и устанавливается поверх существующей Ubuntu.

> [!NOTE]
> Проект находится на стадии бета-тестирования. Некоторые функции могут работать нестабильно, а внешний вид и функциональность могут изменяться в следующих обновлениях.

## Редакции TeOS

TeOS развивается в двух редакциях, адаптированных под разные архитектуры и устройства.

| | ARM Edition | PC Edition |
| :--- | :--- | :--- |
| Статус | Beta 3 ARM64 SP1 | Beta 3 (Build 02) |
| Устройства | Lenovo Tab M11 | ПК и ноутбуки |
| Архитектура | ARM64 | x86_64 |
| Базовая система | Ubuntu 24.04 LTS | Ubuntu 26.04 LTS |
| Окружение | GNOME 46 | GNOME 50 |
| Графический протокол | Wayland | Wayland |
| Формат | Mod Pack | Mod Pack |
| Скачать | [ARM Edition](https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/tag/v1.0-beta3-update01) | [PC Edition](https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/tag/v1.0-pc-beta.3-build02) |

## Поддерживаемые устройства

### ARM Edition

| Характеристика | Значение |
| :--- | :--- |
| Устройство | Lenovo Tab M11 |
| Модели | TB330XU / TB330FU |
| Архитектура | ARM64 |
| Базовая система | Ubuntu 24.04 LTS |
| Окружение | GNOME 46 |
| Графический протокол | Wayland |

ARM Edition разработана на базе порта [tb330xu-ubuntu](https://github.com/teemofoxters/tb330xu-ubuntu).

### PC Edition

| Характеристика | Значение |
| :--- | :--- |
| Устройства | ПК и ноутбуки |
| Архитектура | x86_64 |
| Базовая система | Ubuntu 26.04 LTS |
| Окружение | GNOME 50 |
| Графический протокол | Wayland |

PC Edition представляет собой адаптацию TeOS для настольных компьютеров с поддержкой нативного Electron x86_64 Runtime и автоматическим установщиком.

Работа на других устройствах и конфигурациях не гарантируется.

## Эпохи оформления

TeOS Mod Pack включает 14 вариантов оформления, между которыми можно переключаться без переустановки системы.

| Эпоха | Описание |
| :--- | :--- |
| Windows 8 Classic | Классический Metro и плиточный экран Start |
| Windows 8 Reborn | Обновлённая интерпретация Metro |
| Windows Fluent | Оформление Windows 10 и Windows 11 |
| Windows Aero | Стеклянный интерфейс Windows 7 |
| Windows Classic | Классическое оформление Windows 2000 |
| SerenityOS | Рельефные элементы и ретроинтерфейс |
| Mac OS 9 | Классический интерфейс Platinum |
| OS X Mavericks | Оформление OS X Mavericks |
| OS X Yosemite | Плоский дизайн и классический Dock |
| Material Design 3 | Интерфейс Pixel Tablet с шестью цветовыми палитрами |
| iOS 7 | Оформление в стиле iOS 7 |
| iOS 26 | Liquid Glass с четырьмя режимами иконок |
| Light Design | Минималистичное светлое оформление |
| TeOS Legacy | Оригинальный брендинг linOS 1.0 |

## Возможности

### TeOS Shell 2.0

- Новый интерфейс **TeOS Shell 2.0** (портирован из PC Beta 3 Build 02) с сохранением доступа к **Classic Shell**.
- **Интерактивные плитки Windows 8 Metro** (`✎ Настроить`, долгий тап или ПКМ): изменение размера (`S`/`M`/`W`/`L`), перестановка `◀`/`▶` и обмен местами, 8 цветов Metro + `Авто`, скрытие/восстановление и сброс.
- **Плавный скролл пальцем** в GNOME Shell 46 (`seq.get_slot()` + GPU-вьюпорт для Metro без артефактов и обрезания).
- **Системный акцентный цвет** — выбор в Shell 2.0 и Classic Shell (применяется к GTK, GNOME Shell и слайдерам `teos-metro-controls@teos`).
- **Аутентичные кнопки Пуск и Launchpad в доке** (Windows 8/10, Windows 11, Aero, Classic `9x`/`2000`/`XP`/`7`, OS X Mavericks, OS X Yosemite / iOS 7, iOS 26).
- **Theme Studio** — создание собственных тем с выбором палитры цветов.
- **Pride Collection** и живые обои (`live-pride`).
- Переключение системных тем и 14 эпох оформления.
- Кастомизация панелей, доков и меню приложений.
- Собственные меню Start, Launchpad и App Drawer.
- Сенсорная прокрутка и поиск приложений.
- Поддержка GTK3, GTK4 и libadwaita.
- Различные наборы системных иконок, включая **TeOS-Windows81**.
- Metro Start Screen с четырьмя размерами плиток.
- Синхронизация тёмного оформления.

Для интеграции с GNOME 46 используются 4 расширения: `teos-theme-engine@teos`, `teos-blur-glass@teos`, `teos-desktop-chrome@teos` и **`teos-metro-controls@teos`** (нативные прямоугольные Metro-слайдеры для Quick Settings, GPU-блюр `Shell.BlurEffect`, встроенная кнопка Start внутри `ubuntu-dock`, рабочая глобальная строка меню macOS и темы сообщества).

### Центр управления

- Регулировка яркости экрана.
- Управление громкостью и звуком.
- Управление Wi-Fi.
- Информация о состоянии аккумулятора.
- Экранная клавиатура.
- Мониторинг оперативной памяти.
- Отображение времени работы системы.

Доступность отдельных функций зависит от оборудования и редакции TeOS.

### Персонализация

- Импорт и экспорт профилей `.teosprofile`.
- Изменение системного оформления.
- Переключение между эпохами.
- Возможность сброса оформления GNOME.

### TeOS Store

Встроенный магазин приложений, представленный в PC Edition.

- Поддержка Flatpak.
- Установка приложений из Flathub.
- Нативный интерфейс GTK.
- Интеграция с окружением рабочего стола.

## Встроенные приложения

| Приложение | Версия | Назначение |
| :--- | :--- | :--- |
| TeOS Shell | 2.0 (Beta 3 Build 02) | Управление оформлением, Theme Studio и живые обои |
| TeOS Browser | 1.0 X Remake | Веб-браузер |
| TeOS Notepad | 1.0 (X) | Текстовый редактор |
| TeOS Update Center | 2.0 | Проверка и установка обновлений (ARM64 / PC) |
| TeOS Linux School | Beta | Интерактивное обучение Linux |
| TeOS Store | Beta | Магазин приложений (PC Edition) |

Приложения TeOS Shell, Browser и Notepad используют Electron 45.3.3 Runtime.

В ARM Edition используется общий ARM64 Runtime через жёсткие ссылки. Общий размер пакета составляет около 282 МБ.

В PC Edition нативный x86_64 Runtime загружается автоматически во время установки.

## Системный брендинг

Модпак изменяет визуальную идентификацию Ubuntu:

- Название системы — `TeOS 1.0 (X)` или `TeOS 1.0 PC Beta`.
- Логотип TeOS в разделе «О системе».
- Светлый и тёмный варианты логотипа.
- ASCII-логотип для Fastfetch и Neofetch в ARM Edition.
- Изменение `/etc/os-release` с сохранением идентификаторов Ubuntu.

В ARM Edition исходные файлы брендинга сохраняются с суффиксом `*.ubuntu-backup`.

В PC Edition установщик создаёт резервные копии основных изменяемых компонентов.

## Установка

> [!WARNING]
> Перед установкой рекомендуется создать резервную копию системы. TeOS Mod Pack находится на стадии бета-тестирования.

### ARM Edition

Для установки необходима Ubuntu 24.04 ARM64 с GNOME 46.

Скачайте архив модпака и установочный скрипт из [последнего пререлиза ARM64](https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/tag/v1.0-beta3-update01).

```bash
curl -fSLO https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/download/v1.0-beta3-update01/teos-1.0-arm64.tar.gz

curl -fSLO https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/download/v1.0-beta3-update01/install-teos.sh

bash install-teos.sh teos-1.0-arm64.tar.gz
```

После завершения установки перезагрузите устройство или повторно войдите в графическую сессию.

Затем откройте TeOS Shell и выберите необходимое оформление.

### PC Edition

Для установки необходима Ubuntu 26.04 x86_64 с GNOME 50.

```bash
curl -fSLO https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/download/v1.0-pc-beta.1/install-teos-pc.sh

bash install-teos-pc.sh
```

Автоматический установщик загрузит архив модпака, установит необходимые зависимости, Electron Runtime, встроенные приложения и применит системный брендинг.

После завершения установки повторно войдите в графическую сессию и откройте TeOS Shell.

> [!IMPORTANT]
> PC Edition находится на ранней стадии бета-тестирования. Автоматический установщик и совместимость отдельных компонентов ещё проходят проверку.

## Сборка из исходников

### ARM Edition

```bash
npm install
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:linux-arm64
```

### PC Edition

На текущем этапе PC Edition распространяется в виде готового модпака с автоматическим установщиком.

## Планы развития

- Дальнейшее развитие ARM Edition.
- Улучшение совместимости PC Edition.
- Оптимизация производительности.
- Улучшение системного оформления.
- Подготовка самостоятельного ISO-образа TeOS для ПК.

## Обратная связь

Обнаруженные ошибки можно отправлять в раздел [Issues](https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/issues).
Новости и обсуждение разработки — в Telegram-канале [@linosdevelopment](https://t.me/linosdevelopment).

При создании обращения укажите:

- Редакцию TeOS (ARM / PC).
- Модель устройства или характеристики компьютера.
- Версию модпака.
- Версию Ubuntu и GNOME.
- Используемую тему.
- Описание ошибки.
- Шаги для воспроизведения.
- Скриншоты или системные логи при наличии.

## Разработчики

| Разработчик | Telegram |
| :--- | :--- |
| **Teemo Foxters** | [@TeemoFoxters](https://t.me/TeemoFoxters) |
| **0xdead** | [@Oxdeadian](https://t.me/Oxdeadian) |

## Благодарности

- [tb330xu-ubuntu](https://github.com/teemofoxters/tb330xu-ubuntu) — базовый порт Ubuntu для Lenovo Tab M11.
- Темы оформления и иконки сообщества: [vinceliuice](https://github.com/vinceliuice) (`WhiteSur`, `Fluent`, `MacTahoe`, `Tela-circle`), [grassmunk/Chicago95](https://github.com/grassmunk/Chicago95), [B00merang-Project](https://github.com/B00merang-Project) (`Windows-7`, `Windows-8.1`).
- Сообщество GNOME и разработчики открытого программного обеспечения.
- Разработчики Electron, GTK и Flatpak.
- Участники бета-тестирования TeOS Mod Pack.

---

<div align="center">

**TeOS Mod Pack 1.0 (X)**

**ARM Edition · PC Edition**

That's Evolution OS

*Currently in Beta.*

</div>
