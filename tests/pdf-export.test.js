'use strict';

// Run with: node --test tests/*.test.js
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.join(__dirname, '..');
const realJsPDF = require('../assets/vendor/jspdf.umd.min.js');

function boot() {
    const context = vm.createContext({
        console, EventTarget, CustomEvent, setTimeout,
        document: { querySelectorAll: () => [] }
    });
    context.window = context;
    for (const name of ['utils', 'i18n', 'themes', 'store', 'export']) {
        vm.runInContext(fs.readFileSync(path.join(root, 'assets/js', name + '.js'), 'utf8'), context, { filename: name + '.js' });
    }
    context.SSStore.load();
    return context;
}

function range(w, format) {
    const r = w.SSExport._range(format);
    return [r.start, r.end, r.empty];
}

test('PDF crop uses 08:00–18:00 when blank and the same event range as PNG', () => {
    const w = boot();
    assert.deepEqual(range(w, 'pdf'), [480, 1080, true]);
    assert.deepEqual(range(w), [420, 900, true]);
    w.SSStore.addTask({ title: 'Monday', times: { 1: { start: 650, duration: 85 }, 3: { start: 720, duration: 40 } } });
    assert.deepEqual(range(w, 'pdf'), [600, 810, false]);
    assert.deepEqual(range(w), range(w, 'pdf'));
    w.SSStore.reset();
    w.SSStore.addTask({ title: 'Edges', times: { 0: { start: 5, duration: 10 }, 1: { start: 1430, duration: 10 } } });
    assert.deepEqual(range(w, 'pdf'), [0, 1440, false]);
    w.SSStore.setSettings({ showWeekend: false });
    assert.deepEqual(range(w, 'pdf'), [1380, 1440, false]);
    w.SSStore.reset();
    w.SSStore.setSettings({ showWeekend: false });
    w.SSStore.addTask({ title: 'Hidden', times: { 0: { start: 0, duration: 60 } } });
    assert.deepEqual(range(w, 'pdf'), [480, 1080, true]);
});

test('PDF placement preserves aspect ratio and centered margins for wide and tall captures', () => {
    const w = boot();
    let page;
    w.jspdf = { jsPDF: function (options) {
        assert.equal(options.orientation, 'landscape');
        assert.equal(options.format, 'a4');
        this.internal = { pageSize: { getWidth: () => 297, getHeight: () => 210 } };
        this.setFillColor = (...args) => { this.color = args; };
        this.rect = (...args) => { this.background = args; };
        this.addImage = (...args) => { this.image = args; };
        page = this;
    } };
    for (const [width, height] of [[2560, 1200], [2560, 5000], [2560, 2560]]) {
        const canvas = { width, height };
        w.SSExport._pdfFromCanvas(canvas);
        assert.deepEqual(page.color, ['0.0588235294', '0.0901960784', '0.1647058824']);
        assert.deepEqual(page.background, [0, 0, 297, 210, 'F']);
        const [image, type, x, y, placedWidth, placedHeight] = page.image;
        assert.equal(image, canvas);
        assert.equal(type, 'PNG');
        assert.ok(x >= 8 - 1e-8 && y >= 8 - 1e-8);
        assert.ok(x + placedWidth <= 289 + 1e-8 && y + placedHeight <= 202 + 1e-8);
        assert.ok(Math.abs(placedWidth / placedHeight - width / height) < 1e-8);
        assert.ok(Math.abs(x - (297 - placedWidth) / 2) < 1e-8);
        assert.ok(Math.abs(y - (210 - placedHeight) / 2) < 1e-8);
    }
    assert.throws(() => w.SSExport._pdfFromCanvas({ width: 0, height: 10 }), /empty/);
});

test('bundled jsPDF produces a single landscape A4 PDF containing the captured PNG', () => {
    const w = boot();
    w.jspdf = realJsPDF;
    const canvas = {
        nodeType: 1, nodeName: 'CANVAS', width: 2560, height: 1600,
        toDataURL: () => 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
    };
    const pdf = w.SSExport._pdfFromCanvas(canvas);
    const content = Buffer.from(pdf.output('arraybuffer')).toString('latin1');
    assert.ok(content.startsWith('%PDF-'));
    assert.equal(pdf.getNumberOfPages(), 1);
    assert.ok(pdf.internal.pageSize.getWidth() > pdf.internal.pageSize.getHeight());
    assert.match(content, /\/Subtype \/Image/);
    const mediaBox = content.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
    assert.ok(mediaBox);
    assert.ok(Math.abs(Number(mediaBox[1]) - 841.89) < 0.01);
    assert.ok(Math.abs(Number(mediaBox[2]) - 595.28) < 0.01);
    assert.match(content, /0\.0588235294 0\.0901960784 0\.1647058824 rg/);
});
