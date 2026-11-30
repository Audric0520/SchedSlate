/* SchedSlate — curated dark-mode "Theme Inspirations" for schedule cards.
 *  Colours live in assets/styles.css under [data-theme="<id>"]; this module is the
 *  single source of truth for ids, labels, the default and legacy migration. */
(function (global) {
    'use strict';

    var THEMES = [
        { id: 'kamen-rider-ooo', name: 'Kamen Rider OOO' },
        { id: 'wednesday', name: 'Wednesday' },
        { id: 'gengar', name: 'Gengar' },
        { id: 'mobile-legends', name: 'Mobile Legends' },
        { id: 'call-of-duty-mobile', name: 'Call of Duty Mobile' },
        { id: 'kamen-rider-w', name: 'Kamen Rider W' },
        { id: 'one-piece', name: 'One Piece' },
        { id: 'kamen-rider-ooo-tajador', name: 'Kamen Rider OOO TaJaDor Eternity', bands: 4 },
        { id: 'volleyball', name: 'Volleyball' }
    ];

    var DEFAULT_THEME = 'mobile-legends';

    /* Older and newer backups name the evolved form explicitly; both spellings
     * resolve to the one stored id so saved slates keep their look. */
    var ALIASES = {
        'kamen-rider-ooo-tajador-eternity': 'kamen-rider-ooo-tajador'
    };

    /* Events saved before themes existed carry one of the old flat colours.
     * Map each to the closest curated theme instead of losing the distinction. */
    var LEGACY_COLORS = {
        '#7c8cff': 'mobile-legends',
        '#38bdf8': 'mobile-legends',
        '#2dd4bf': 'gengar',
        '#a3e635': 'kamen-rider-ooo',
        '#fbbf24': 'kamen-rider-ooo',
        '#fb923c': 'kamen-rider-ooo',
        '#fb7185': 'gengar',
        '#c084fc': 'gengar',
        '#94a3b8': 'wednesday',
        // the tactical amber is the new theme's signature; it never appeared in the old palette
        '#f97316': 'call-of-duty-mobile'
    };

    var byId = {};
    THEMES.forEach(function (theme) {
        byId[theme.id] = theme;
    });

    /** Canonical stored id for a theme, resolving aliases. Empty when unknown. */
    function canonical(id) {
        if (typeof id !== 'string') {
            return '';
        }
        var key = id.trim().toLowerCase();
        if (Object.prototype.hasOwnProperty.call(ALIASES, key)) {
            key = ALIASES[key];
        }
        return Object.prototype.hasOwnProperty.call(byId, key) ? key : '';
    }

    function has(id) {
        return canonical(id) !== '';
    }

    function get(id) {
        return byId[canonical(id)] || byId[DEFAULT_THEME];
    }

    function fromLegacyColor(color) {
        return LEGACY_COLORS[String(color || '').toLowerCase()] || DEFAULT_THEME;
    }

    global.SSThemes = {
        list: THEMES,
        ids: THEMES.map(function (theme) {
            return theme.id;
        }),
        defaultTheme: DEFAULT_THEME,
        has: has,
        canonical: canonical,
        aliases: ALIASES,
        get: get,
        fromLegacyColor: fromLegacyColor
    };
})(window);
