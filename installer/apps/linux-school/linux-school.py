#!/usr/bin/python3

from pathlib import Path
import runpy
import random
import json

core = runpy.run_path(
    str(Path(__file__).with_name("school-core.py"))
)

Gtk = core["Gtk"]
Adw = core["Adw"]
Gio = core["Gio"]
Gdk = core["Gdk"]
LESSONS = core["LESSONS"]
Simulator = core["Simulator"]

STATE = Path.home() / ".local/share/teos/linux-school/progress-v2.json"

EXAM = [
    ("Как вывести абсолютный путь текущего каталога?",
     ["pwd", "ls", "cd", "whoami"], 0),
    ("Как перейти в родительский каталог?",
     ["cd /", "cd ..", "cd ~", "cd ."], 1),
    ("Как создать пустой файл?",
     ["mkdir", "cat", "touch", "pwd"], 2),
    ("Как переименовать файл?",
     ["cp", "ls", "rm", "mv"], 3),
    ("Как показать скрытые файлы?",
     ["ls -a", "ls -h", "ls -d", "ls -t"], 0),
    ("Как узнать имя текущего пользователя?",
     ["uname", "whoami", "hostname", "pwd"], 1),
    ("Где находятся основные системные настройки?",
     ["/var", "/home", "/etc", "/tmp"], 2),
    ("Как обновить список пакетов APT?",
     ["apt upgrade", "apt remove", "apt search", "apt update"], 3),
    ("Что означает право доступа r?",
     ["Чтение", "Запись", "Выполнение", "Владение"], 0),
    ("Как посмотреть использование оперативной памяти?",
     ["df -h", "free -h", "lsblk", "pwd"], 1),
    ("Как вывести список блочных устройств?",
     ["lsusb", "lspci", "lsblk", "whoami"], 2),
    ("Как посмотреть журнал текущей загрузки?",
     ["journalctl -f", "uname -a", "apt list", "journalctl -b"], 3),
    ("Как посмотреть свободное место файловых систем?",
     ["df -h", "free -h", "top", "ps"], 0),
    ("Как проверить состояние службы?",
     ["systemctl stop", "systemctl status", "systemctl disable", "systemctl mask"], 1),
    ("Как скопировать файл?",
     ["mv", "rm", "cp", "cd"], 2),
    ("Что обозначает символ ~?",
     ["Корень системы", "Текущий каталог", "Временный каталог", "Домашний каталог"], 3),
    ("Что представляет собой Wayland?",
     ["Графический протокол", "Менеджер пакетов", "Ядро", "Файловая система"], 0),
    ("Как вывести содержимое текстового файла?",
     ["touch", "cat", "mkdir", "cd"], 1),
    ("Как посмотреть USB-устройства?",
     ["lspci", "lsblk", "lsusb", "free"], 2),
    ("Как безопаснее проверить неизвестный скрипт?",
     ["Запустить с sudo", "Отключить защиту", "Запустить при загрузке", "Изучить код и проверить в изоляции"], 3),
]

TASKS = [
    ("Создание каталога",
     "Создай каталог projects в домашней папке.",
     lambda s: s.home + "/projects" in s.dirs),
    ("Создание файла",
     "Создай файл notes.txt в домашней папке.",
     lambda s: s.home + "/notes.txt" in s.files),
    ("Копирование",
     "Создай копию README.txt с именем backup.txt в домашней папке.",
     lambda s: s.files.get(s.home + "/backup.txt") ==
               s.files.get(s.home + "/README.txt")
               and s.home + "/backup.txt" in s.files),
    ("Навигация",
     "Перейди в каталог Documents.",
     lambda s: s.cwd == s.home + "/Documents"),
]

CSS = b"""
.school-sidebar {
    background: alpha(@window_fg_color, 0.045);
    padding: 16px;
}
.school-nav {
    padding: 12px 16px;
    border-radius: 10px;
}
.school-nav:checked {
    background: alpha(#e88a20, 0.18);
    color: #e88a20;
}
.school-card {
    background: alpha(@window_fg_color, 0.045);
    border: 1px solid alpha(@window_fg_color, 0.09);
    border-radius: 18px;
    padding: 22px;
}
.school-hero {
    background: linear-gradient(125deg, #3d2718, #201c19);
    color: #ffffff;
    border-radius: 22px;
    padding: 30px;
}
.school-primary {
    background: #d97706;
    color: white;
    border-radius: 10px;
    padding: 12px 20px;
}
.school-orange { color: #e88a20; }
.school-terminal, .school-terminal text {
    background: #111111;
    color: #eeeeee;
    font-family: monospace;
    font-size: 14px;
}
.school-terminal {
    border-radius: 12px;
    padding: 14px;
}
.school-answer {
    padding: 16px;
    border-radius: 12px;
}
progressbar progress {
    background: #e88a20;
}
"""

class School(Adw.Application):
    def __init__(self):
        super().__init__(
            application_id="asia.teos.LinuxSchool",
            flags=Gio.ApplicationFlags.DEFAULT_FLAGS
        )
        self.sim = Simulator()
        self.data = {
            "lessons": [],
            "tasks": [],
            "best": 0
        }

        try:
            loaded = json.loads(STATE.read_text())
            if isinstance(loaded, dict):
                self.data.update(loaded)
        except (OSError, ValueError):
            pass

        self.lesson_index = 0
        self.task_index = 0
        self.exam_running = False

    def save(self):
        STATE.parent.mkdir(parents=True, exist_ok=True)
        tmp = STATE.with_suffix(".tmp")
        tmp.write_text(json.dumps(self.data))
        tmp.replace(STATE)

    def label(self, text, style=None):
        w = Gtk.Label(label=text)
        w.set_xalign(0)
        w.set_wrap(True)
        if style:
            w.add_css_class(style)
        return w

    def box(self, spacing=12):
        return Gtk.Box(
            orientation=Gtk.Orientation.VERTICAL,
            spacing=spacing
        )

    def button(self, text, callback, style=None):
        b = Gtk.Button(label=text)
        b.connect("clicked", callback)
        if style:
            b.add_css_class(style)
        return b

    def card(self):
        b = self.box()
        b.add_css_class("school-card")
        return b

    def page(self):
        scroll = Gtk.ScrolledWindow()
        b = self.box(20)
        for side in ("top", "bottom", "start", "end"):
            getattr(b, "set_margin_" + side)(28)
        scroll.set_child(b)
        return scroll, b

    def do_activate(self):
        if self.get_active_window():
            self.get_active_window().present()
            return

        self.win = Adw.ApplicationWindow(application=self)
        self.win.set_title("TeOS Linux School")
        self.win.set_default_size(1120, 760)

        css = Gtk.CssProvider()
        css.load_from_data(CSS)
        Gtk.StyleContext.add_provider_for_display(
            Gdk.Display.get_default(),
            css,
            Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION
        )

        root = self.box(0)
        header = Adw.HeaderBar()
        header.set_title_widget(
            Adw.WindowTitle(
                title="Linux School",
                subtitle="TeOS Education"
            )
        )
        root.append(header)

        content = Gtk.Box()
        content.set_vexpand(True)
        root.append(content)

        sidebar = self.box(8)
        sidebar.set_size_request(220, -1)
        sidebar.add_css_class("school-sidebar")
        content.append(sidebar)

        sidebar.append(self.label("LINUX SCHOOL", "school-orange"))
        sidebar.append(self.label("Learning Center", "title-2"))

        self.stack = Gtk.Stack()
        self.stack.set_hexpand(True)
        self.stack.set_vexpand(True)
        self.stack.set_transition_type(
            Gtk.StackTransitionType.CROSSFADE
        )
        self.stack.set_transition_duration(180)

        self.nav = {}
        group = None

        for name, title, icon in [
            ("home", "Обзор", "view-grid-symbolic"),
            ("courses", "Курсы", "folder-documents-symbolic"),
            ("practice", "Практика", "utilities-terminal-symbolic"),
            ("exam", "Экзамен", "document-edit-symbolic"),
            ("progress", "Достижения", "emblem-ok-symbolic"),
        ]:
            btn = Gtk.ToggleButton()
            if group:
                btn.set_group(group)
            else:
                group = btn

            row = Gtk.Box(spacing=12)
            row.append(Gtk.Image.new_from_icon_name(icon))
            row.append(self.label(title))
            btn.set_child(row)
            btn.add_css_class("school-nav")

            btn.connect(
                "clicked",
                lambda _, n=name: self.navigate(n)
            )
            sidebar.append(btn)
            self.nav[name] = btn

        spacer = self.box()
        spacer.set_vexpand(True)
        sidebar.append(spacer)
        sidebar.append(self.label("TeOS Linux School 2.0"))
        sidebar.append(self.label("That's Evolution", "dim-label"))

        content.append(self.stack)

        self.build_home()
        self.build_courses()
        self.build_practice()
        self.build_exam()
        self.build_progress()

        self.win.set_content(root)
        self.navigate("home")
        self.win.present()

    def navigate(self, name):
        self.stack.set_visible_child_name(name)
        self.nav[name].set_active(True)

        if name in ("home", "progress"):
            self.refresh()

    def build_home(self):
        scroll, b = self.page()

        hero = self.box(14)
        hero.add_css_class("school-hero")
        hero.append(self.label("TEOS EDUCATION", "school-orange"))
        hero.append(self.label("Освой Linux", "title-1"))
        hero.append(self.label(
            "Изучай систему, выполняй практические задания "
            "и проверяй свои знания."
        ))

        hero.append(self.button(
            "Продолжить обучение",
            lambda *_: self.navigate("courses"),
            "school-primary"
        ))
        b.append(hero)

        self.home_progress = self.label("", "title-2")
        b.append(self.home_progress)

        self.home_bar = Gtk.ProgressBar()
        b.append(self.home_bar)

        for title, desc, target in [
            ("Теория", "Основы Linux и системного администрирования.", "courses"),
            ("Практические задания", "Работа в безопасном виртуальном терминале.", "practice"),
            ("Итоговый экзамен", "20 вопросов без подсказок.", "exam")
        ]:
            card = self.card()
            card.append(self.label(title, "title-3"))
            card.append(self.label(desc, "dim-label"))
            card.append(self.button(
                "Открыть",
                lambda _, n=target: self.navigate(n)
            ))
            b.append(card)

        self.stack.add_named(scroll, "home")

    def build_courses(self):
        scroll, b = self.page()
        b.append(self.label("Учебные курсы", "title-1"))

        self.selector = Gtk.DropDown.new_from_strings([
            f"{i+1:02d} · {lesson[0]}"
            for i, lesson in enumerate(LESSONS)
        ])
        b.append(self.selector)

        card = self.card()
        self.lesson_title = self.label("", "title-1")
        self.lesson_subtitle = self.label("", "school-orange")
        self.lesson_body = self.label("")

        self.lesson_body.set_selectable(True)

        for widget in (
            self.lesson_title,
            self.lesson_subtitle,
            Gtk.Separator(),
            self.lesson_body
        ):
            card.append(widget)

        b.append(card)

        self.lesson_status = self.label("")
        b.append(self.lesson_status)

        b.append(self.button(
            "Завершить занятие",
            self.complete_lesson,
            "school-primary"
        ))

        self.selector.connect(
            "notify::selected",
            lambda *_: self.show_lesson()
        )

        self.stack.add_named(scroll, "courses")
        self.show_lesson()

    def show_lesson(self):
        self.lesson_index = self.selector.get_selected()
        lesson = LESSONS[self.lesson_index]
        self.lesson_title.set_text(lesson[0])
        self.lesson_subtitle.set_text(lesson[1])
        self.lesson_body.set_text(lesson[2])
        self.lesson_status.set_text(
            "Занятие завершено"
            if self.lesson_index in self.data["lessons"]
            else ""
        )

    def complete_lesson(self, *_):
        if self.lesson_index not in self.data["lessons"]:
            self.data["lessons"].append(self.lesson_index)
            self.save()

        if self.lesson_index + 1 < len(LESSONS):
            self.selector.set_selected(self.lesson_index + 1)
        else:
            self.navigate("practice")

    def build_practice(self):
        b = self.box(14)

        for side in ("top", "bottom", "start", "end"):
            getattr(b, "set_margin_" + side)(24)

        b.append(self.label("Лаборатория Linux", "title-1"))

        self.task_select = Gtk.DropDown.new_from_strings([
            t[0] for t in TASKS
        ])
        b.append(self.task_select)

        self.task_text = self.label("")
        b.append(self.task_text)

        self.task_result = self.label("")
        b.append(self.task_result)

        scroll = Gtk.ScrolledWindow()
        scroll.set_vexpand(True)

        self.output = Gtk.TextView()
        self.output.set_editable(False)
        self.output.set_cursor_visible(False)
        self.output.set_wrap_mode(Gtk.WrapMode.WORD_CHAR)
        self.output.add_css_class("school-terminal")
        scroll.set_child(self.output)
        b.append(scroll)

        self.entry = Gtk.Entry()
        self.entry.set_placeholder_text("student@teos:~$")
        self.entry.connect("activate", self.execute)
        b.append(self.entry)

        actions = Gtk.Box(spacing=10)
        actions.append(self.button(
            "Проверить задание",
            self.check_task,
            "school-primary"
        ))
        actions.append(self.button(
            "Сбросить среду",
            self.reset_terminal
        ))
        b.append(actions)

        self.task_select.connect(
            "notify::selected",
            lambda *_: self.show_task()
        )

        self.history = []
        self.history_pos = 0

        keys = Gtk.EventControllerKey()
        keys.connect("key-pressed", self.history_key)
        self.entry.add_controller(keys)

        self.stack.add_named(b, "practice")
        self.show_task()
        self.reset_terminal()

    def history_key(self, controller, key, code, state):
        if key == Gdk.KEY_Up and self.history:
            self.history_pos = max(0, self.history_pos - 1)
        elif key == Gdk.KEY_Down and self.history:
            self.history_pos = min(
                len(self.history), self.history_pos + 1
            )
        else:
            return False

        text = (
            self.history[self.history_pos]
            if self.history_pos < len(self.history)
            else ""
        )
        self.entry.set_text(text)
        self.entry.set_position(-1)
        return True

    def show_task(self):
        self.task_index = self.task_select.get_selected()
        self.task_text.set_text(TASKS[self.task_index][1])
        self.task_result.set_text("")

    def check_task(self, *_):
        if TASKS[self.task_index][2](self.sim):
            if self.task_index not in self.data["tasks"]:
                self.data["tasks"].append(self.task_index)
                self.save()
            self.task_result.set_text("Задание выполнено.")
        else:
            self.task_result.set_text("Задание пока не выполнено.")

    def reset_terminal(self, *_):
        self.sim.reset()
        self.output.get_buffer().set_text(
            "TeOS Linux Laboratory\n"
            "Изолированная учебная среда.\n\n"
        )

    def execute(self, entry):
        line = entry.get_text()
        entry.set_text("")

        if not line.strip():
            return

        self.history.append(line)
        self.history_pos = len(self.history)

        cwd = self.sim.cwd
        result = self.sim.run(line)
        buf = self.output.get_buffer()

        if result == "__CLEAR__":
            buf.set_text("")
            return

        buf.insert(
            buf.get_end_iter(),
            f"student@teos:{cwd}$ {line}\n"
        )

        if result:
            buf.insert(buf.get_end_iter(), result + "\n")

        mark = buf.create_mark(None, buf.get_end_iter(), False)
        self.output.scroll_to_mark(mark, 0, False, 0, 0)
        buf.delete_mark(mark)

    def build_exam(self):
        scroll, self.exam_box = self.page()
        self.stack.add_named(scroll, "exam")
        self.exam_intro()

    def clear_exam(self):
        while self.exam_box.get_first_child():
            self.exam_box.remove(
                self.exam_box.get_first_child()
            )

    def exam_intro(self):
        self.clear_exam()
        self.exam_box.append(self.label("Итоговый экзамен", "title-1"))
        self.exam_box.append(self.label(
            "20 вопросов. Порядок вопросов и ответов случайный. "
            "Результат будет показан только после завершения."
        ))
        self.exam_box.append(self.button(
            "Начать экзамен",
            self.start_exam,
            "school-primary"
        ))

    def start_exam(self, *_):
        self.questions = random.sample(EXAM, len(EXAM))
        self.exam_index = 0
        self.score = 0
        self.exam_running = True
        self.show_question()

    def show_question(self):
        self.clear_exam()

        self.exam_box.append(self.label(
            f"Вопрос {self.exam_index + 1} из {len(self.questions)}",
            "school-orange"
        ))

        progress = Gtk.ProgressBar()
        progress.set_fraction(
            self.exam_index / len(self.questions)
        )
        self.exam_box.append(progress)

        q, answers, correct = self.questions[self.exam_index]

        card = self.card()
        card.append(self.label(q, "title-2"))

        choices = list(enumerate(answers))
        random.shuffle(choices)

        for index, answer in choices:
            card.append(self.button(
                answer,
                lambda _, i=index, c=correct: self.answer(i, c),
                "school-answer"
            ))

        self.exam_box.append(card)

    def answer(self, index, correct):
        self.score += int(index == correct)
        self.exam_index += 1

        if self.exam_index < len(self.questions):
            self.show_question()
            return

        self.exam_running = False
        result = round(self.score / len(self.questions) * 100)
        self.data["best"] = max(self.data["best"], result)
        self.save()

        self.clear_exam()
        self.exam_box.append(self.label("Экзамен завершён", "title-1"))
        self.exam_box.append(self.label(f"{result}%", "title-1"))
        self.exam_box.append(self.label(
            f"Правильных ответов: {self.score} из {len(self.questions)}"
        ))
        self.exam_box.append(self.label(
            "Экзамен сдан." if result >= 80 else "Экзамен не сдан."
        ))
        self.exam_box.append(self.button(
            "Пройти заново",
            self.start_exam,
            "school-primary"
        ))

    def build_progress(self):
        scroll, b = self.page()
        b.append(self.label("Достижения", "title-1"))
        card = self.card()
        self.stats = self.label("", "title-2")
        card.append(self.stats)
        b.append(card)
        self.stack.add_named(scroll, "progress")

    def refresh(self):
        count = len(self.data["lessons"])
        total = len(LESSONS)
        tasks = len(self.data["tasks"])

        self.home_progress.set_text(
            f"Пройдено занятий: {count} / {total}"
        )
        self.home_bar.set_fraction(min(1, count / total))

        self.stats.set_text(
            f"Теория: {count} / {total}\n\n"
            f"Практика: {tasks} / {len(TASKS)}\n\n"
            f"Лучший результат экзамена: {self.data['best']}%"
        )

School().run()
