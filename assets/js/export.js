/* SchedSlate — save the current schedule as a high-resolution PNG or PDF.
 *
 *  The capture never touches the app window: a dedicated #export-root container
 *  (schedule header + timetable only) is rendered into an off-screen stage, the
 *  grid scroll box is unclamped and its timeline is cropped to the hours that
 *  actually hold events (plus one 30-minute slot either side) so the PNG stays
 *  compact and wallpaper-friendly, and html-to-image rasterises that node at 2x
 *  on a fixed 1280px canvas. The stage is removed again as
 *  soon as the download is triggered, so the page never flickers. */
(function (global) {
    'use strict';

    var S = global.SSStore;
    var U = global.SSUtil;
    var I = global.SSI18n;

    /* A fixed desktop layout keeps exports crisp and identical on phones: the
       app only has the weekly view, so 1280px is the right canvas width. */
    var EXPORT_WIDTH = 1280;
    var EXPORT_BG = '#0f172a';
    /* 2x is sharp on high-DPI screens and stays well inside the per-canvas
       limits older Safari builds enforce. */
    var PIXEL_RATIO = 2;
    var running = false;

    /* Vertical crop: one 30-minute slot of breathing room above and below the
       scheduled hours, and a daytime window for a completely empty slate. */
    var BUFFER_MINUTES = 30;
    var DAY_MINUTES = 1440;
    var FALLBACK_RANGE = { start: 7 * 60, end: 15 * 60 };
    var PDF_FALLBACK_RANGE = { start: 8 * 60, end: 18 * 60 };
    var PDF_MARGIN_MM = 8;

    /* Nothing matching these ever belongs in the saved image. The container is
       already built from the grid alone; this filter is a second safety net. */
    var CHROME_SELECTORS = [
        '.topbar', '.brand', '.topbar-actions', '.board-stats', '.stat',
        '.btn', '.btn-save', '.icon-btn', '.hint-bar', '.board-foot',
        '.toast', '.toasts', '.layer', '.modal', '.drawer', '.skip-link',
        '.drag-ghost', '.now-line', '[data-export-hide]'
    ];

    function t(key) {
        return I.t(key);
    }

    function button() {
        return document.getElementById('btn-save');
    }

    function scheduleTitle() {
        return String(S.state.title || '').trim();
    }

    /** "Fall Semester" → "fall-semester.png"; empty/odd titles → "schedule.png". */
    function fileName() {
        return U.slugify(scheduleTitle(), 'schedule') + '.png';
    }

    function settings() {
        return S.state.settings || {};
    }

    /** Days the grid is currently showing (respects the weekend toggle). */
    function visibleDays() {
        var order = U.dayOrder(settings().weekStart);
        if (!settings().showWeekend) {
            order = order.filter(function (day) {
                return day !== 0 && day !== 6;
            });
        }
        return order;
    }

    /**
     * Vertical window that actually holds events: earliest start minus one slot
     * to latest end plus one slot, clamped to the day. Empty slates fall back to
     * a daytime window instead of exporting all 24 hours.
     */
    function activeRange(format) {
        var days = visibleDays();
        var minStart = null;
        var maxEnd = null;

        S.state.tasks.forEach(function (task) {
            if (!task.times) {
                return;
            }
            days.forEach(function (day) {
                var slot = task.times[day];
                if (!slot) {
                    return;
                }
                if (minStart === null || slot.start < minStart) {
                    minStart = slot.start;
                }
                var end = slot.start + slot.duration;
                if (maxEnd === null || end > maxEnd) {
                    maxEnd = end;
                }
            });
        });

        if (minStart === null || maxEnd === null) {
            var fallback = format === 'pdf' ? PDF_FALLBACK_RANGE : FALLBACK_RANGE;
            return { start: fallback.start, end: fallback.end, empty: true };
        }

        /* snap outward to the 30-minute rows first, then add the visual buffer,
           so a 10:50 start never lands mid-row or clips inside the crop */
        var start = U.clamp(U.floorSlot(minStart) - BUFFER_MINUTES, 0, DAY_MINUTES);
        var end = U.clamp(U.ceilSlot(maxEnd) + BUFFER_MINUTES, 0, DAY_MINUTES);
        if (end - start < 60) {
            end = U.clamp(start + 60, 0, DAY_MINUTES);
            start = U.clamp(end - 60, 0, DAY_MINUTES);
        }
        return { start: start, end: end, empty: false };
    }

    /** Reads an inline custom property (e.g. --body-h) without relying on regex. */
    function inlineVar(node, name) {
        var raw = '';
        if (node.style && typeof node.style.getPropertyValue === 'function') {
            raw = node.style.getPropertyValue(name) || '';
        }
        if (!raw) {
            var style = node.getAttribute('style') || '';
            var index = style.indexOf(name + ':');
            if (index !== -1) {
                var rest = style.slice(index + name.length + 1);
                var stop = rest.indexOf(';');
                raw = stop === -1 ? rest : rest.slice(0, stop);
            }
        }
        return parseFloat(raw) || 0;
    }

    /** Pixels per minute used by the grid that is on screen right now. */
    function pxPerMinute() {
        var line = document.querySelector('#grid-root .grid-line.is-hour');
        if (line) {
            var top = parseFloat(line.style.top);
            if (top > 0) {
                return top / 60;
            }
        }
        var cols = document.querySelector('#grid-root .cols');
        if (cols) {
            var bodyHeight = inlineVar(cols, '--body-h');
            if (bodyHeight > 0) {
                return bodyHeight / DAY_MINUTES;
            }
        }
        return settings().compact ? 0.74 : 1.07;
    }

    /**
     * Re-maps the cloned timeline onto [start, end]: rows outside the window are
     * dropped, the body height shrinks, and every card/ruler mark keeps its exact
     * position relative to the new top edge.
     */
    function cropToRange(clone, range, ppm) {
        var shift = range.start * ppm;
        var height = Math.round((range.end - range.start) * ppm);

        U.each('.time-gutter, .cols', clone).forEach(function (node) {
            node.style.setProperty('--body-h', height + 'px');
        });

        U.each('.grid-line', clone).forEach(function (node) {
            var top = parseFloat(node.style.top);
            if (!isFinite(top)) {
                return;
            }
            /* rounding keeps float noise in top/ppm from clipping boundary rows */
            var minute = Math.round(top / ppm);
            if (minute <= range.start || minute >= range.end) {
                node.parentNode.removeChild(node);
                return;
            }
            node.style.top = (top - shift).toFixed(2) + 'px';
        });

        U.each('.time-label', clone).forEach(function (node) {
            var top = parseFloat(node.style.top);
            if (!isFinite(top)) {
                return;
            }
            var minute = Math.round(top / ppm);
            if (minute < range.start || minute >= range.end) {
                node.parentNode.removeChild(node);
                return;
            }
            node.style.top = (top - shift).toFixed(2) + 'px';
        });

        U.each('.task', clone).forEach(function (node) {
            var top = parseFloat(node.style.top);
            if (!isFinite(top)) {
                return;
            }
            node.style.top = Math.max(0, top - shift).toFixed(2) + 'px';
        });

        return height;
    }

    /** The sheet header is the schedule title alone — no date or stats lines. */
    function headNode() {
        var head = document.createElement('header');
        head.className = 'export-head';

        var title = document.createElement('h1');
        title.className = 'export-title';
        title.textContent = scheduleTitle() || I.t('defaultTitle');
        head.appendChild(title);

        return head;
    }

    /**
     * Unclamps the cloned grid: no scroll viewport, no sticky offsets, no
     * ghosts, and no <button> cards (so no focus ring or UA chrome can appear).
     */
    function normaliseGrid(clone) {
        clone.removeAttribute('id');

        U.each('.grid-scroll', clone).forEach(function (node) {
            node.style.height = 'auto';
            node.style.maxHeight = 'none';
            node.style.overflow = 'visible';
            node.style.scrollbarWidth = 'none';
            node.style.overscrollBehavior = 'auto';
            node.removeAttribute('tabindex');
        });

        U.each('.grid-head, .head-gutter, .time-gutter', clone).forEach(function (node) {
            node.style.position = 'static';
            node.style.zIndex = 'auto';
        });

        U.each('.drag-ghost', clone).forEach(function (node) {
            if (node.parentNode) {
                node.parentNode.removeChild(node);
            }
        });

        U.each('.task', clone).forEach(function (node) {
            var card = document.createElement('div');
            Array.prototype.forEach.call(node.attributes, function (attr) {
                if (attr.name === 'type' || attr.name === 'title' || attr.name === 'aria-label') {
                    return;
                }
                card.setAttribute(attr.name, attr.value);
            });
            card.style.cursor = 'default';
            while (node.firstChild) {
                card.appendChild(node.firstChild);
            }
            node.parentNode.replaceChild(card, node);
        });

        return clone;
    }

    /** Dedicated container: schedule header + the active time window only. */
    function buildExportRoot(format) {
        var grid = document.getElementById('grid-root');
        if (!grid) {
            return null;
        }

        var range = activeRange(format);
        var ppm = pxPerMinute();

        var root = document.createElement('div');
        root.id = 'export-root';
        root.className = 'export-canvas is-exporting';
        root.setAttribute('role', 'presentation');
        root.style.width = EXPORT_WIDTH + 'px';

        var clone = normaliseGrid(grid.cloneNode(true));
        cropToRange(clone, range, ppm);

        root.appendChild(headNode());
        root.appendChild(clone);
        return root;
    }

    /** Off-screen stage: `position: fixed` far to the left, no layout flicker. */
    function mount(root) {
        var stage = document.createElement('div');
        stage.className = 'export-stage';
        stage.setAttribute('aria-hidden', 'true');
        stage.style.cssText = 'position:fixed;top:0;left:-9999px;z-index:-1;pointer-events:none;';
        stage.appendChild(root);
        document.body.appendChild(stage);
        return stage;
    }

    function unmount(stage) {
        if (stage && stage.parentNode) {
            stage.parentNode.removeChild(stage);
        }
    }

    function fontsReady() {
        if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
            return document.fonts.ready.catch(function () {});
        }
        return Promise.resolve();
    }

    function nextFrame() {
        return new Promise(function (resolve) {
            if (typeof global.requestAnimationFrame !== 'function') {
                resolve();
                return;
            }
            global.requestAnimationFrame(function () {
                global.requestAnimationFrame(resolve);
            });
        });
    }

    /** Natural height of the fully expanded canvas (never the clipped viewport). */
    function canvasHeight(root) {
        var rect = root.getBoundingClientRect();
        var height = rect && rect.height ? rect.height : (root.offsetHeight || root.scrollHeight || 0);
        return Math.max(1, Math.ceil(height));
    }

    function captureOptions(root) {
        return {
            pixelRatio: PIXEL_RATIO,
            backgroundColor: EXPORT_BG,
            width: EXPORT_WIDTH,
            height: canvasHeight(root),
            cacheBust: false,
            filter: function (node) {
                if (!node || node.nodeType !== 1 || !node.matches) {
                    return true;
                }
                return !CHROME_SELECTORS.some(function (selector) {
                    return node.matches(selector);
                });
            }
        };
    }

    /** Renders the isolated schedule and always tears down the off-screen stage.
     * PDF receives the high-DPI canvas; PNG receives a blob or data URL. */
    function render(format) {
        var lib = global.htmlToImage;
        if (!lib) {
            return Promise.reject(new Error('html-to-image is not loaded'));
        }

        var root = buildExportRoot(format);
        if (!root) {
            return Promise.reject(new Error('grid is not mounted'));
        }

        var stage = null;

        try {
            stage = mount(root);
        } catch (error) {
            unmount(stage);
            return Promise.reject(error);
        }

        function cleanup() {
            unmount(stage);
        }

        var options = captureOptions(root);

        return fontsReady()
            .then(nextFrame)
            .then(function () {
                /* the canvas can reflow once webfonts land, so measure again */
                options.height = canvasHeight(root);
                if (format === 'pdf') {
                    return lib.toCanvas(root, options).then(function (canvas) {
                        return { canvas: canvas };
                    });
                }
                return lib.toBlob(root, options).then(function (blob) {
                    if (blob) {
                        return { blob: blob };
                    }
                    return lib.toPng(root, options).then(function (dataUrl) {
                        return { dataUrl: dataUrl };
                    });
                });
            })
            .then(function (result) {
                cleanup();
                return result;
            }, function (error) {
                cleanup();
                throw error;
            });
    }

    function download(href, revoke) {
        U.download(href, fileName(), revoke);
    }

    function setBusy(busy) {
        var btn = button();
        if (!btn) {
            return;
        }
        var label = btn.querySelector('[data-save-label]');
        btn.disabled = busy;
        btn.classList.toggle('is-busy', busy);
        btn.setAttribute('aria-busy', busy ? 'true' : 'false');
        if (label) {
            label.textContent = busy ? t('saveBusy') : t('save');
        }
    }

    function toast(message) {
        if (global.SSModals && typeof global.SSModals.toast === 'function') {
            global.SSModals.toast(message);
        }
    }

    /** Entry point: build the PNG, hand it to the browser, then report back. */
    function save() {
        if (running) {
            return Promise.resolve(null);
        }
        if (!global.htmlToImage) {
            toast(t('saveFailed'));
            return Promise.resolve(null);
        }

        running = true;
        setBusy(true);

        return render().then(function (result) {
            if (result.blob) {
                download(URL.createObjectURL(result.blob), true);
            } else if (result.dataUrl) {
                download(result.dataUrl, false);
            }
            toast(t('savedPng'));
            return result;
        }).catch(function (error) {
            if (global.console && global.console.warn) {
                global.console.warn('[SchedSlate] PNG export failed', error);
            }
            toast(t('saveFailed'));
            return null;
        }).then(function (result) {
            running = false;
            setBusy(false);
            return result;
        });
    }

    /** Place the high-resolution capture on one A4 landscape page, centered. */
    function pdfFromCanvas(canvas) {
        if (!canvas || !canvas.width || !canvas.height) {
            throw new Error('The schedule capture is empty');
        }
        var pdf = new global.jspdf.jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
        var pageWidth = pdf.internal.pageSize.getWidth();
        var pageHeight = pdf.internal.pageSize.getHeight();
        var scale = Math.min((pageWidth - 2 * PDF_MARGIN_MM) / canvas.width,
            (pageHeight - 2 * PDF_MARGIN_MM) / canvas.height);
        var width = canvas.width * scale;
        var height = canvas.height * scale;
        /* jsPDF rounds numeric RGB channels; strings retain the exact slate color. */
        pdf.setFillColor('0.0588235294', '0.0901960784', '0.1647058824');
        pdf.rect(0, 0, pageWidth, pageHeight, 'F');
        pdf.addImage(canvas, 'PNG', (pageWidth - width) / 2, (pageHeight - height) / 2, width, height);
        return pdf;
    }

    function savePdf() {
        if (running) {
            return Promise.resolve(null);
        }
        if (!global.htmlToImage || !global.jspdf || !global.jspdf.jsPDF) {
            toast(t('savePdfFailed'));
            return Promise.resolve(null);
        }
        var name = U.slugify(scheduleTitle(), 'schedule') + '.pdf';
        running = true;
        setBusy(true);
        return Promise.resolve().then(function () {
            return render('pdf');
        }).then(function (result) {
            var pdf = pdfFromCanvas(result.canvas);
            U.download(URL.createObjectURL(pdf.output('blob')), name, true);
            toast(t('savedPdf'));
            return pdf;
        }).catch(function (error) {
            if (global.console && global.console.warn) {
                global.console.warn('[SchedSlate] PDF export failed', error);
            }
            toast(t('savePdfFailed'));
            return null;
        }).then(function (result) {
            running = false;
            setBusy(false);
            return result;
        });
    }

    function disableItem(format) {
        var item = document.querySelector('[data-save="' + format + '"]');
        if (item) {
            item.disabled = true;
            item.classList.add('is-unavailable');
        }
    }

    function init() {
        if (!global.htmlToImage) {
            disableItem('png');
        }
        if (!global.htmlToImage || !global.jspdf || !global.jspdf.jsPDF) {
            disableItem('pdf');
        }
    }

    global.SSExport = {
        init: init,
        save: save,
        savePdf: savePdf,
        fileName: fileName,
        isBusy: function () {
            return running;
        },
        /* internals exposed for the jsdom suite */
        _pdfFromCanvas: pdfFromCanvas,
        _buildRoot: buildExportRoot,
        _render: render,
        _range: activeRange,
        _pxPerMinute: pxPerMinute,
        _crop: cropToRange,
        _chromeSelectors: CHROME_SELECTORS,
        WIDTH: EXPORT_WIDTH,
        PIXEL_RATIO: PIXEL_RATIO
    };
})(window);
