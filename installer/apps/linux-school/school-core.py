#!/usr/bin/env python3

import gi
gi.require_version("Gtk", "4.0")
gi.require_version("Adw", "1")

from gi.repository import Gtk, Adw, Gio, Gdk
from pathlib import Path, PurePosixPath
import json
import shlex
import posixpath

STATE = Path.home() / ".local/share/teos/linux-school/progress.json"

LESSONS = [
    (
        "Знакомство с Linux",
        "Основы операционной системы",
        """Linux — семейство операционных систем на основе ядра Linux.

TeOS PC построена на базе Ubuntu. В Linux можно работать как через графический интерфейс, так и через терминал.

Дистрибутив объединяет ядро, системные программы, менеджер пакетов и другие компоненты.

GNOME — графическая среда рабочего стола.""",
        "На каком дистрибутиве основана TeOS PC?",
        ["Ubuntu", "Windows", "FreeBSD"],
        0
    ),
    (
        "Терминал",
        "Первые команды",
        """Терминал позволяет управлять системой с помощью команд.

pwd — показать текущий каталог.
ls — показать содержимое каталога.
cd — перейти в другой каталог.
clear — очистить экран.
whoami — показать имя пользователя.

Попробуй эти команды в тренировочном терминале.""",
        "Какая команда показывает текущий каталог?",
        ["cd", "pwd", "clear"],
        1
    ),
    (
        "Файлы и каталоги",
        "Работа с файловой системой",
        """mkdir — создать каталог.
touch — создать пустой файл.
cp — скопировать файл.
mv — переместить или переименовать файл.
rm — удалить файл.
cat — прочитать содержимое файла.

В реальном терминале удаление через rm обычно происходит без корзины.

Тренировочный терминал Linux School безопасен.""",
        "Какая команда создаёт каталог?",
        ["touch", "mkdir", "cat"],
        1
    ),
    (
        "Устройство системы",
        "Системные каталоги",
        """/ — корень файловой системы.
/home — домашние каталоги пользователей.
/etc — системные настройки.
/usr — программы и библиотеки.
/var — изменяемые данные и журналы.
/tmp — временные файлы.

Символ ~ обозначает домашний каталог текущего пользователя.

Linux различает регистр букв в именах файлов.""",
        "Где обычно находятся системные настройки?",
        ["/home", "/tmp", "/etc"],
        2
    ),
    (
        "Установка программ",
        "APT, Flatpak и Snap",
        """APT — менеджер пакетов Ubuntu.

sudo apt update — обновить список пакетов.
sudo apt upgrade — установить доступные обновления.
sudo apt install имя — установить пакет.
sudo apt remove имя — удалить пакет.

Flatpak и Snap — дополнительные форматы распространения приложений.

Устанавливай программы из доверенных источников.""",
        "Какая команда обновляет список пакетов?",
        ["sudo apt update", "sudo apt remove", "pwd"],
        0
    ),
    (
        "Права доступа",
        "Пользователи и безопасность",
        """Linux разделяет права обычных пользователей и администратора.

sudo позволяет выполнить разрешённую команду с повышенными привилегиями.

r — чтение.
w — запись.
x — выполнение.

ls -l показывает права доступа.
chmod изменяет права доступа.

Не запускай неизвестные команды с sudo.""",
        "Что означает право x?",
        ["Чтение", "Выполнение", "Запись"],
        1
    ),
    (
        "Процессы и службы",
        "Управление системой",
        """ps — информация о процессах.
top — наблюдение за нагрузкой.
free -h — информация об оперативной памяти.
df -h — свободное место на дисках.

systemctl status — состояние службы.
journalctl — просмотр системных журналов.

Перед остановкой системной службы выясни её назначение.""",
        "Какая команда показывает использование RAM?",
        ["free -h", "mkdir", "whoami"],
        0
    ),
    (
        "Диагностика Linux",
        "Поиск и решение проблем",
        """uname -a — информация о ядре.
lsblk — список блочных устройств.
lspci — устройства PCI.
lsusb — устройства USB.
ip addr — сетевые интерфейсы.

journalctl -b — журнал текущей загрузки.

При сообщении об ошибке сохраняй точный текст,
версию системы и последовательность действий.""",
        "Какая команда показывает USB-устройства?",
        ["lsblk", "lsusb", "uname"],
        1
    ),
    (
        "Графическая среда",
        "GNOME и TeOS",
        """GNOME предоставляет рабочий стол, настройки,
управление окнами и приложениями.

Wayland — протокол взаимодействия приложений
с графической системой.

TeOS позволяет изменять внешний вид рабочего стола
с помощью различных эпох оформления.

Не путай графическую оболочку с ядром Linux.""",
        "Что такое GNOME?",
        ["Ядро", "Файловая система", "Графическая среда"],
        2
    ),
    (
        "Безопасность",
        "Полезные привычки",
        """Регулярно обновляй систему.
Создавай резервные копии важных файлов.
Не передавай пароли и токены другим людям.
Проверяй команды перед выполнением.
Не отключай защитные механизмы без необходимости.

Экспериментируй с незнакомыми командами
в виртуальной машине или учебном терминале.""",
        "Что нужно сделать перед рискованным изменением системы?",
        ["Создать резервную копию", "Удалить журналы", "Отключить защиту"],
        0
    )
]


class Simulator:
    def __init__(self):
        self.reset()

    def reset(self):
        self.home = "/home/student"
        self.cwd = self.home
        self.dirs = {
            "/", "/home", self.home,
            self.home + "/Documents",
            self.home + "/Downloads",
            self.home + "/Desktop",
            "/etc", "/tmp", "/usr", "/var"
        }
        self.files = {
            self.home + "/README.txt":
                "Welcome to TeOS Linux School!\n"
                "This is a safe virtual terminal.",
            "/etc/os-release":
                'NAME="TeOS Training Environment"'
        }

    def path(self, value):
        if value == "~":
            value = self.home
        elif value.startswith("~/"):
            value = self.home + value[1:]

        return posixpath.normpath(
            posixpath.join(self.cwd, value)
        )

    def writable(self, path):
        return (
            path.startswith(self.home + "/")
            or path.startswith("/tmp/")
        )

    def run(self, line):
        try:
            args = shlex.split(line)
        except ValueError:
            return "Ошибка синтаксиса."

        if not args:
            return ""

        cmd, *a = args

        if cmd == "help":
            return (
                "Доступные команды:\n"
                "pwd, ls, cd, mkdir, touch, cat,\n"
                "cp, mv, rm, echo, whoami, clear,\n"
                "uname, free, df, apt, sudo, reset"
            )

        if cmd == "pwd":
            return self.cwd

        if cmd == "whoami":
            return "student"

        if cmd == "clear":
            return "__CLEAR__"

        if cmd == "reset":
            self.reset()
            return "Учебная среда восстановлена."

        if cmd == "echo":
            return " ".join(a)

        if cmd == "uname":
            return "Linux teos-training x86_64 (simulation)"

        if cmd == "free":
            return "RAM: 8 GiB total, 2 GiB used (simulation)"

        if cmd == "df":
            return "Virtual disk: 32 GiB, 8 GiB used"

        if cmd == "cd":
            if len(a) > 1:
                return "cd: слишком много аргументов"
            p = self.path(a[0] if a else "~")
            if p not in self.dirs:
                return "cd: каталог не найден"
            self.cwd = p
            return ""

        if cmd == "ls":
            targets = [x for x in a if not x.startswith("-")]
            p = self.path(targets[0]) if targets else self.cwd
            if p not in self.dirs:
                return "ls: каталог не найден"

            names = [
                PurePosixPath(x).name
                + ("/" if x in self.dirs else "")
                for x in self.dirs | set(self.files)
                if x != p and posixpath.dirname(x) == p
            ]
            return "    ".join(sorted(names))

        if cmd in ("mkdir", "touch"):
            if len(a) != 1 or a[0].startswith("-"):
                return f"Использование: {cmd} имя"

            p = self.path(a[0])

            if not self.writable(p):
                return "Permission denied"

            if posixpath.dirname(p) not in self.dirs:
                return "Родительский каталог не найден."

            if cmd == "mkdir":
                if p in self.files or p in self.dirs:
                    return "Объект уже существует."
                self.dirs.add(p)
            else:
                if p in self.dirs:
                    return "Это каталог."
                self.files.setdefault(p, "")
            return ""

        if cmd == "cat":
            if len(a) != 1:
                return "Использование: cat файл"
            return self.files.get(
                self.path(a[0]), "Файл не найден."
            )

        if cmd in ("cp", "mv"):
            if len(a) != 2:
                return f"Использование: {cmd} источник назначение"

            src, dst = map(self.path, a)

            if src not in self.files:
                return "Исходный файл не найден."

            if dst in self.dirs:
                dst = posixpath.join(
                    dst, posixpath.basename(src)
                )

            if not self.writable(dst):
                return "Permission denied"

            if cmd == "mv" and not self.writable(src):
                return "Permission denied"

            if posixpath.dirname(dst) not in self.dirs:
                return "Каталог назначения не найден."

            if src == dst:
                return "Источник и назначение совпадают."

            self.files[dst] = self.files[src]

            if cmd == "mv":
                del self.files[src]

            return ""

        if cmd == "rm":
            if len(a) != 1 or a[0].startswith("-"):
                return "В учебной среде: rm имя_файла"

            p = self.path(a[0])

            if not self.writable(p):
                return "Permission denied"

            if p not in self.files:
                return "Файл не найден."

            del self.files[p]
            return ""

        if cmd == "sudo":
            if a and a[0] == "apt":
                return self.run(" ".join(a))

            return (
                "sudo: учебная симуляция.\n"
                "Повышение реальных привилегий отключено."
            )

        if cmd == "apt":
            if a == ["update"]:
                return (
                    "Reading package lists... Done\n"
                    "[Симуляция] Список пакетов обновлён."
                )

            if a == ["upgrade"]:
                return "[Симуляция] Проверка обновлений завершена."

            if len(a) == 2 and a[0] in ("install", "remove"):
                return f"[Симуляция] apt {a[0]} {a[1]} — выполнено."

            return "Попробуй: sudo apt update"

        return f"{cmd}: команда не поддерживается симулятором"



import random
