<div align="center">

# TeOS Mod Pack

### That's Evolution OS

**Version 1.0 (X) · Beta**

![Status](https://img.shields.io/badge/Status-Beta-FF8800?style=flat-square)
![Platform](https://img.shields.io/badge/Platform-Linux-FF8800?style=flat-square)
![Ubuntu](https://img.shields.io/badge/Ubuntu-24.04-555555?style=flat-square)
![Architecture](https://img.shields.io/badge/Architecture-ARM64-555555?style=flat-square)
![GNOME](https://img.shields.io/badge/GNOME-46-555555?style=flat-square)

[Скачать](https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases) · [Установка](#установка) · [Issues](https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/issues)

</div>

---

## О проекте

**TeOS Mod Pack** — пакет системных модификаций для Ubuntu 24.04 ARM64, разработанный для планшетов Lenovo Tab M11.

Модпак изменяет внешний вид GNOME, добавляет собственные элементы интерфейса, встроенные приложения и возможность переключения между различными эпохами дизайна операционных систем.

TeOS не является самостоятельным дистрибутивом Linux и устанавливается поверх существующей Ubuntu.

> [!NOTE]
> Проект находится на стадии бета-тестирования. Некоторые функции могут работать нестабильно, а внешний вид и функциональность могут изменяться в следующих обновлениях.

## Поддерживаемые устройства

| Характеристика | Значение |
| :--- | :--- |
| Устройство | Lenovo Tab M11 |
| Модели | TB330XU / TB330FU |
| Архитектура | ARM64 |
| Базовая система | Ubuntu 24.04 LTS |
| Окружение | GNOME 46 |
| Графический протокол | Wayland |

Модпак разработан на базе порта [tb330xu-ubuntu](https://github.com/teemofoxters/tb330xu-ubuntu).

Работа на других устройствах не гарантируется.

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

### TeOS Shell

- Переключение системных тем.
- Кастомизация панелей, доков и меню приложений.
- Собственные меню Start, Launchpad и App Drawer.
- Сенсорная прокрутка и поиск приложений.
- Поддержка GTK3, GTK4 и libadwaita.
- Различные наборы системных иконок.
- Metro Start Screen с четырьмя размерами плиток.
- Синхронизация тёмного оформления.

Для интеграции с GNOME используется расширение `teos-theme-engine@teos`.

### Центр управления

- Регулировка яркости экрана.
- Управление громкостью и звуком.
- Управление Wi-Fi.
- Информация о состоянии аккумулятора.
- Экранная клавиатура.
- Мониторинг оперативной памяти.
- Отображение времени работы системы.

### Персонализация

- Импорт и экспорт профилей `.teosprofile`.
- Изменение системного оформления.
- Переключение между эпохами.
- Возможность сброса оформления GNOME.

## Встроенные приложения

| Приложение | Версия | Назначение |
| :--- | :--- | :--- |
| TeOS Shell | 1.0 (X) | Управление оформлением |
| TeOS Browser | 1.0 X Remake | Веб-браузер |
| TeOS Notepad | 1.0 (X) | Текстовый редактор |

Приложения используют общий Electron 45.3.3 ARM64 Runtime через жёсткие ссылки.

Общий размер пакета составляет около 282 МБ.

## Системный брендинг

Модпак изменяет визуальную идентификацию Ubuntu:

- Название системы — `TeOS 1.0 (X)`.
- Логотип TeOS в разделе «О системе».
- Светлый и тёмный варианты логотипа.
- ASCII-логотип для Fastfetch и Neofetch.
- Изменение `/etc/os-release` с сохранением идентификаторов Ubuntu.

Исходные файлы брендинга сохраняются с суффиксом `*.ubuntu-backup`.

## Установка

> [!WARNING]
> Перед установкой рекомендуется создать резервную копию системы. TeOS Mod Pack находится на стадии бета-тестирования.

Для установки необходима Ubuntu 24.04 ARM64 с GNOME 46.

Скачайте архив модпака и установочный скрипт из [последнего релиза](https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/latest).

```bash
curl -fSLO https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/latest/download/teos-1.0-arm64.tar.gz

curl -fSLO https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/releases/latest/download/install-teos.sh

bash install-teos.sh teos-1.0-arm64.tar.gz
```

После завершения установки перезагрузите устройство или повторно войдите в графическую сессию.

Затем откройте TeOS Shell и выберите необходимое оформление.

## Сборка из исходников

```bash
npm install
CSC_IDENTITY_AUTO_DISCOVERY=false npm run dist:linux-arm64
```

## Обратная связь

Обнаруженные ошибки можно отправлять в раздел [Issues](https://github.com/teemofoxters/TeOS-TB330XU-TB330FU/issues).

При создании обращения укажите:

- Модель устройства.
- Версию модпака.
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
- Сообщество GNOME и разработчики открытого программного обеспечения.
- Участники бета-тестирования TeOS Mod Pack.

---

<div align="center">

**TeOS Mod Pack 1.0 (X)**

That's Evolution OS

*Currently in Beta.*

</div>
