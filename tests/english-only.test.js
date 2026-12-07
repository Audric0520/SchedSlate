'use strict';

// Run with: node --test tests/english-only.test.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '..');

function boot() {
    const document = { querySelectorAll: () => [] };
    const context = vm.createContext({ document, EventTarget, CustomEvent, console, setTimeout });
    context.window = context;
    for (const name of ['utils', 'i18n', 'themes', 'store', 'backup']) {
        vm.runInContext(fs.readFileSync(path.join(root, 'assets/js', name + '.js'), 'utf8'), context, { filename: name + '.js' });
    }
    context.SSStore.load();
    return context;
}

test('English is the only UI copy, with no language setting or switcher', () => {
    const w = boot();
    assert.equal(w.SSI18n.t('defaultTitle'), 'My Schedule');
    assert.equal(w.SSI18n.dayName(1), 'Monday');
    assert.equal(w.SSI18n.dayShort(3), 'Wed');
    assert.equal(w.SSI18n.dayMini(4), 'Th');
    assert.equal(w.SSI18n.monthShort(2), 'Mar');
    assert.equal(w.SSI18n.t('dateEyebrow', { weekday: 'Wed', month: 'Mar', day: 3 }), 'Wed, Mar 3');
    assert.equal(w.SSI18n.setLang, undefined);
    assert.equal(w.SSStore.state.title, 'My Schedule');
    assert.equal('language' in w.SSStore.state.settings, false);
    w.SSStore.setSettings({ language: 'de', clock: '12h' });
    assert.equal('language' in w.SSStore.state.settings, false);
    assert.equal(w.SSStore.state.settings.clock, '12h');
    assert.equal(w.SSI18n.dayName(1), 'Monday');
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    assert.match(html, /<html lang="en">/);
    const modal = fs.readFileSync(path.join(root, 'assets/js/modals.js'), 'utf8');
    assert.doesNotMatch(modal, /pillGroup\('language'|langDe|languageTitle/);
});

test('legacy language settings are ignored while schedule data round-trips', () => {
    const w = boot();
    const legacy = {
        version: 1,
        schedule: {
            title: 'Mein Zeitplan',
            settings: { language: 'de', timeFormat: '12h', showWeekends: false },
            events: [
                { id: 'one', title: 'Besprechung', note: 'Notiz', day: 'monday', startMinutes: 650, endMinutes: 735, theme: 'gengar' },
                { id: 'one', title: 'Besprechung', note: 'Notiz', day: 'wednesday', startMinutes: 710, endMinutes: 755, theme: 'gengar' }
            ]
        }
    };
    assert.equal(w.SSBackup.importText(JSON.stringify(legacy)).ok, true);
    assert.equal(w.SSStore.state.title, 'Mein Zeitplan');
    assert.equal(w.SSStore.state.settings.clock, '12h');
    assert.equal(w.SSStore.state.settings.showWeekend, false);
    assert.equal('language' in w.SSStore.state.settings, false);
    assert.equal(w.SSStore.state.tasks.length, 1);
    assert.equal(w.SSStore.state.tasks[0].note, 'Notiz');
    assert.equal(w.SSStore.state.tasks[0].times[1].start, 650);
    assert.equal(w.SSStore.state.tasks[0].times[3].start, 710);
    assert.equal(w.SSI18n.dayName(1), 'Monday');
    const exported = JSON.parse(w.SSBackup.text());
    assert.equal('language' in exported.schedule.settings, false);
    assert.equal(exported.schedule.title, 'Mein Zeitplan');
    assert.equal(exported.schedule.events.length, 2);
    assert.equal(w.SSBackup.importText(JSON.stringify(exported)).ok, true);
    assert.equal(w.SSStore.state.tasks[0].title, 'Besprechung');
    w.SSStore.setSettings({ language: 'de' });
    assert.equal(w.SSStore.state.title, 'Mein Zeitplan');
    w.SSStore.replaceSchedule({ settings: { language: 'de' }, tasks: [] });
    assert.equal(w.SSStore.state.title, 'My Schedule');
    assert.equal('language' in w.SSStore.state.settings, false);
    w.SSStore.reset();
    assert.equal(w.SSStore.state.title, 'My Schedule');
    assert.equal(w.SSStore.state.tasks.length, 0);
    assert.equal('language' in w.SSStore.state.settings, false);
});
