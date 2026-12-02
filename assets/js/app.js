/* SchedSlate — bootstrap, toolbar, inline title editing and shortcuts */
(function (global) {
    'use strict';

    var U = global.SSUtil;
    var S = global.SSStore;
    var I = global.SSI18n;
    var Grid = global.SSGrid;
    var Modals = global.SSModals;

    var dom = {};
    var lastLang = null;
    var DEFAULT_TITLES = ['My Schedule', 'Mein Zeitplan'];

    function hydrateIcons(root) {
        U.each('[data-icon]', root || document).forEach(function (node) {
            if (node.dataset.hydrated === 'true') {
                return;
            }
            node.innerHTML = global.SchedIcons.svg(node.getAttribute('data-icon'));
            node.dataset.hydrated = 'true';
        });
    }

    /* --------------------------------------------------------------- chrome */

    function renderEyebrow() {
        var now = new Date();
        if (!dom.eyebrow) {
            return;
        }
        dom.eyebrow.textContent = I.t('todayLabel') + ' · ' + I.t('dateEyebrow', {
            weekday: I.dayShort(now.getDay()),
            month: I.monthShort(now.getMonth()),
            day: now.getDate()
        });
    }

    function renderStats() {
        var blocks = S.countBlocks();
        var minutes = S.totalPlannedMinutes();
        var hours = Math.round((minutes / 60) * 10) / 10;
        var hoursLabel = I.t('hoursShort', { n: hours });

        dom.stats.innerHTML = '' +
            '<div class="stat">' +
            '<span class="stat-value">' + blocks + '</span>' +
            '<span class="stat-label">' + U.esc(I.t('statBlocks')) + '</span>' +
            '</div>' +
            '<div class="stat">' +
            '<span class="stat-value">' + U.esc(hoursLabel) + '</span>' +
            '<span class="stat-label">' + U.esc(I.t('statPlanned')) + '</span>' +
            '</div>';
    }

    function renderTitle() {
        var title = S.state.title;
        if (dom.title && dom.title.textContent !== title) {
            dom.title.textContent = title;
        }
    }

    function renderHint() {
        if (!dom.emptyHint) {
            return;
        }
        dom.emptyHint.hidden = S.state.tasks.length > 0;
    }

    function renderAll() {
        renderTitle();
        renderEyebrow();
        renderStats();
        renderHint();
        Grid.render();
    }

    /* ----------------------------------------------------------- title edit */

    function setupTitle() {
        var el = dom.title;
        var before = '';

        el.addEventListener('focus', function () {
            before = S.state.title;
            if (dom.titleHint) {
                dom.titleHint.classList.add('is-hidden');
            }
        });

        el.addEventListener('keydown', function (event) {
            if (event.key === 'Enter') {
                event.preventDefault();
                el.blur();
            } else if (event.key === 'Escape') {
                event.preventDefault();
                el.textContent = before || S.state.title;
                el.blur();
            }
        });

        el.addEventListener('input', function () {
            var text = el.textContent.replace(/\n/g, ' ');
            if (text.length > 80) {
                el.textContent = text.slice(0, 80);
                var range = document.createRange();
                range.selectNodeContents(el);
                range.collapse(false);
                var selection = global.getSelection();
                selection.removeAllRanges();
                selection.addRange(range);
            }
        });

        el.addEventListener('paste', function (event) {
            event.preventDefault();
            var text = (event.clipboardData || global.clipboardData).getData('text').replace(/[\r\n]+/g, ' ');
            document.execCommand('insertText', false, text);
        });

        el.addEventListener('blur', function () {
            var next = el.textContent.replace(/\s+/g, ' ').trim().slice(0, 80);
            if (!next) {
                next = S.state.title;
            }
            el.textContent = next;
            if (next !== S.state.title) {
                S.setTitle(next);
            }
            if (dom.titleHint) {
                dom.titleHint.classList.remove('is-hidden');
            }
        });
    }

    /* ---------------------------------------------------------- interaction */

    function openNewTask(prefill) {
        Modals.openTaskModal(prefill || {});
    }

    function setupToolbar() {
        document.getElementById('btn-add').addEventListener('click', function () {
            openNewTask({});
        });

        document.getElementById('btn-settings').addEventListener('click', function () {
            Modals.openSettings();
        });

        var clearButton = document.getElementById('btn-clear');
        if (clearButton) {
            clearButton.addEventListener('click', function () {
                if (!global.confirm(I.t('confirmClear'))) {
                    return;
                }
                S.reset();
                Modals.toast(I.t('toastCleared'));
            });
        }

        document.getElementById('btn-sample').addEventListener('click', function () {
            S.seedSample();
            Modals.toast(I.t('toastSample'));
        });
    }

    /* ------------------------------------------------------------ save menu */

    function setupSaveMenu() {
        var btn = document.getElementById('btn-save');
        var menu = document.getElementById('save-menu');
        if (!btn || !menu) {
            return;
        }

        function items() {
            return U.each('.save-item', menu);
        }

        function open() {
            menu.hidden = false;
            btn.setAttribute('aria-expanded', 'true');
            var first = items()[0];
            if (first) {
                first.focus();
            }
        }

        function close(returnFocus) {
            if (menu.hidden) {
                return;
            }
            menu.hidden = true;
            btn.setAttribute('aria-expanded', 'false');
            if (returnFocus) {
                btn.focus();
            }
        }

        btn.addEventListener('click', function (event) {
            event.stopPropagation();
            if (menu.hidden) {
                open();
            } else {
                close(false);
            }
        });

        btn.addEventListener('keydown', function (event) {
            if (event.key === 'ArrowDown') {
                event.preventDefault();
                open();
            }
        });

        menu.addEventListener('click', function (event) {
            var item = event.target.closest('[data-save]');
            if (!item) {
                return;
            }
            close(true);
            if (item.disabled) {
                return;
            }
            if (item.getAttribute('data-save') === 'png') {
                global.SSExport.save();
            } else if (item.getAttribute('data-save') === 'json') {
                global.SSBackup.download();
            }
        });

        menu.addEventListener('keydown', function (event) {
            var list = items();
            if (!list.length) {
                return;
            }
            var index = list.indexOf(document.activeElement);

            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                event.preventDefault();
                var step = event.key === 'ArrowDown' ? 1 : -1;
                var next = (index + step + list.length) % list.length;
                list[next].focus();
            } else if (event.key === 'Home' || event.key === 'End') {
                event.preventDefault();
                list[event.key === 'Home' ? 0 : list.length - 1].focus();
            } else if (event.key === 'Escape') {
                event.preventDefault();
                close(true);
            } else if (event.key === 'Tab') {
                close(false);
            }
        });

        document.addEventListener('click', function (event) {
            if (menu.hidden) {
                return;
            }
            if (menu.contains(event.target) || btn.contains(event.target)) {
                return;
            }
            close(false);
        });

        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !menu.hidden) {
                close(true);
            }
        });
    }

    /* ---------------------------------------------------------- JSON import */

    function setupImport() {
        var trigger = document.getElementById('btn-import');
        var input = document.getElementById('import-input');
        if (!trigger || !input) {
            return;
        }

        trigger.addEventListener('click', function () {
            input.click();
        });

        input.addEventListener('change', function () {
            var file = input.files && input.files[0];
            /* reset right away so picking the same file again still fires change */
            input.value = '';
            if (!file) {
                return;
            }
            global.SSBackup.importFile(file).then(function (result) {
                Modals.toast(result && result.ok ? I.t('imported') : I.t('importInvalid'));
            });
        });
    }

    function isTypingTarget(target) {
        if (!target) {
            return false;
        }
        var tag = target.tagName;
        return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
    }

    function setupShortcuts() {
        document.addEventListener('keydown', function (event) {
            if (event.metaKey || event.ctrlKey || event.altKey) {
                return;
            }
            if (Modals.isOpen && Modals.isOpen()) {
                return;
            }
            var key = event.key.toLowerCase();

            if (key === 'n' && !isTypingTarget(event.target)) {
                event.preventDefault();
                openNewTask({});
                return;
            }

        });
    }

    /* ---------------------------------------------------------------- state */

    function handleState(state, reason) {
        I.apply(document);
        hydrateIcons();

        if (lastLang && lastLang !== state.settings.language &&
            DEFAULT_TITLES.indexOf(state.title) !== -1) {
            var nextDefault = I.t('defaultTitle');
            if (nextDefault && nextDefault !== state.title) {
                S.setTitle(nextDefault);
                return;
            }
        }
        lastLang = state.settings.language;

        renderAll();
    }

    function init() {
        dom.stats = document.getElementById('board-stats');
        dom.eyebrow = document.getElementById('eyebrow');
        dom.title = document.getElementById('schedule-title');
        dom.titleHint = document.getElementById('title-hint');
        dom.emptyHint = document.getElementById('empty-hint');

        S.load();
        lastLang = S.state.settings.language;
        I.apply(document);
        hydrateIcons();

        Grid.mount(document.getElementById('grid-root'));
        Modals.init();

        setupTitle();
        setupToolbar();
        setupShortcuts();
        setupSaveMenu();
        setupImport();
        global.SSExport.init();

        U.bus.on('task:new', function (detail) {
            openNewTask(detail);
        });
        U.bus.on('task:open', function (detail) {
            if (detail && detail.id) {
                Modals.openTaskModal({ id: detail.id, day: detail.day });
            }
        });

        S.subscribe(handleState);
        renderAll();
        renderTitle();

        global.setInterval(Grid.tick, 60 * 1000);
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible') {
                Grid.tick();
            }
        });

        /* cross-tab sync is handled by the store, which notifies every subscriber */
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    global.SSApp = {
        renderAll: renderAll,
        openNewTask: openNewTask
    };
})(window);
