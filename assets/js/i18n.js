/* SchedSlate — English UI copy and date formatting */
(function (global) {
    'use strict';

    var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    var DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    var DAYS_MINI = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    var MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    var STRINGS = {
        brandTagline: 'Visual time blocking',
        skipToSchedule: 'Skip to schedule',
        add: 'Add',
        save: 'Save',
        saveMenu: 'Save options',
        savePng: 'Save as PNG',
        savePngNote: 'Wallpaper-ready image',
        savePdf: 'Save as PDF',
        savePdfNote: 'Printable schedule',
        saveJson: 'Save as JSON',
        saveJsonNote: 'Backup you can import later',
        importAction: 'Import',
        importHint: 'Import a schedule (JSON)',
        clearAction: 'Clear',
        clearHint: 'Clear the schedule and start fresh',
        confirmClear: 'Clear the whole schedule and start fresh?',
        toastCleared: 'Schedule cleared',
        imported: 'Schedule imported successfully',
        importInvalid: 'Invalid schedule JSON file',
        saveBusy: 'Rendering…',
        savedPng: 'Schedule saved as PNG',
        savedPdf: 'Schedule saved as PDF',
        saveFailed: 'Couldn’t save the image. Please try again.',
        savePdfFailed: 'Couldn’t save the PDF. Please try again.',
        settings: 'Settings',
        schedule: 'Schedule',
        scheduleTitle: 'Schedule title',
        titleHint: 'Click the title to rename your slate',
        emptyHint: 'Your slate is empty — click any cell on the grid to block out your first event.',
        loadSample: 'Try a sample week',
        sessionNote: 'Nothing is stored in this browser — export to keep your slate.',
        shortcutNew: 'new event',
        shortcutClose: 'close',
        todayLabel: 'Today',
        defaultTitle: 'My Schedule',
        dateEyebrow: '{weekday}, {month} {day}',
        statBlocks: 'blocks',
        statPlanned: 'planned',
        addEvent: 'Add event',
        editEvent: 'Edit event',
        titleLabel: 'Title',
        titlePlaceholder: 'e.g. Deep work, Lecture, Gym',
        themeLabel: 'Theme inspiration',
        daysLabel: 'Repeat on',
        startLabel: 'Start',
        endLabel: 'End',
        timesLabel: 'Times per day',
        varyingTimes: 'varies by day',
        quickPickHint: 'Duration chips apply to every selected day.',
        timeHint: 'Type or pick any minute — 10:50 is fine. Grid clicks start on the half hour.',
        noDaysSelected: 'Pick at least one day to set its hours.',
        errEnd: 'Pick an end time at least 5 minutes after the start.',
        quickPick: 'Quick pick',
        noteLabel: 'Note',
        optional: 'optional',
        notePlaceholder: 'Anything worth remembering (optional)',
        saveChanges: 'Save changes',
        addAction: 'Add to schedule',
        cancel: 'Cancel',
        deleteEvent: 'Delete',
        close: 'Close',
        errTitle: 'Give this block a title.',
        errDays: 'Pick at least one day.',
        toastAdded: 'Event added',
        toastUpdated: 'Event updated',
        toastDeleted: 'Deleted “{title}”',
        toastUndo: 'Undo',
        toastRestored: 'Event restored',
        toastSample: 'Sample week loaded',
        toastReset: 'Schedule reset',
        settingsTitle: 'Settings',
        clockType: 'Clock type',
        clock12: '12 hours',
        clock24: '24 hours',
        showWeekend: 'Show weekend',
        yes: 'Yes',
        no: 'No',
        weekStartTitle: 'Start of the week',
        monday: 'Monday',
        sunday: 'Sunday',
        incrementTitle: 'Time increment',
        incrementNote: 'Ruler density only. Events keep their exact minutes.',
        inc15: '15 min',
        inc30: '30 min',
        inc60: '1 hour',
        minimizeTitle: 'Minimize schedule height',
        minHeightTitle: 'Min schedule height (hours)',
        resetTitle: 'Reset',
        resetBtn: 'Reset schedule',
        resetNote: 'Deletes every block and restores the default settings.',
        confirmReset: 'Delete every block and reset all settings?',
        storedNote: 'Your schedule lasts only for this session.',
        unitHour: 'h',
        unitMin: 'min',
        hoursShort: '{n} h',
        sampleDeepWork: 'Deep work',
        sampleStandup: 'Team stand-up',
        sampleWorkout: 'Morning workout',
        sampleProject: 'Project sprint',
        sampleStudy: 'Study session',
        sampleDinner: 'Family dinner',
        sampleReading: 'Reading time',
        samplePlan: 'Plan the week',
        sampleLunch: 'Lunch break'
    };

    function format(template, vars) {
        if (!vars) {
            return template;
        }
        return template.replace(/\{(\w+)\}/g, function (match, key) {
            return Object.prototype.hasOwnProperty.call(vars, key) ? String(vars[key]) : match;
        });
    }

    function t(key, vars) {
        var value = STRINGS[key] !== undefined ? STRINGS[key] : key;
        return format(value, vars);
    }

    function duration(minutes) {
        var parts = global.SSUtil.durationParts(minutes);
        var hourUnit = t('unitHour');
        var minUnit = t('unitMin');
        if (parts.hours && parts.minutes) {
            return parts.hours + ' ' + hourUnit + ' ' + parts.minutes + ' ' + minUnit;
        }
        if (parts.hours) {
            return parts.hours + ' ' + hourUnit;
        }
        return parts.minutes + ' ' + minUnit;
    }

    function plural(key, keyOther, count) {
        return t(count === 1 ? key : keyOther, { n: count });
    }

    function apply(root) {
        var scope = root || document;
        Array.prototype.forEach.call(scope.querySelectorAll('[data-i18n]'), function (node) {
            node.textContent = t(node.getAttribute('data-i18n'));
        });
        Array.prototype.forEach.call(scope.querySelectorAll('[data-i18n-aria]'), function (node) {
            node.setAttribute('aria-label', t(node.getAttribute('data-i18n-aria')));
        });
        Array.prototype.forEach.call(scope.querySelectorAll('[data-i18n-title]'), function (node) {
            node.setAttribute('title', t(node.getAttribute('data-i18n-title')));
        });
    }

    global.SSI18n = {
        t: t,
        duration: duration,
        plural: plural,
        apply: apply,
        dayName: function (index) {
            return DAYS[((index % 7) + 7) % 7];
        },
        dayShort: function (index) {
            return DAYS_SHORT[((index % 7) + 7) % 7];
        },
        dayMini: function (index) {
            return DAYS_MINI[((index % 7) + 7) % 7];
        },
        monthShort: function (index) {
            return MONTHS_SHORT[((index % 12) + 12) % 12];
        }
    };
})(window);
