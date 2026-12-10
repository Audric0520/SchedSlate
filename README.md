# SchedSlate

A dark-mode weekly schedule maker for time-blocking. Click a cell, block out the time, pick a colour.
Every visit starts from a fresh, blank slate — nothing is kept in the browser, so a shared device never
holds your schedule. Export a JSON backup when you want to keep it, and import it again later. No
account, no backend, no build step. The interface is available in English only.

![SchedSlate](SchedSlate%20Favicon.png)

---

## Quick start

The whole app is static. Either open `index.html` directly in a browser, or serve the folder:

```bash
# any static server works
python3 -m http.server 8000
# → http://localhost:8000
```

Deploying to GitHub Pages only requires publishing the repository root.

To run the regression tests with Node.js:

```bash
node --test tests/*.test.js
```

---

## What you can do

### Weekly time-block grid
- A full **24-hour timeline** ruled every 30 minutes (`00:00` → `23:30`), with solid 1px lines for each
  half hour and a slightly stronger line on the hour.
- Events are **not** restricted to those rules: any start and end minute is allowed (10:50, 14:20,
  23:58), and a card is placed proportionally — a 10:50 block begins two thirds of the way down the
  10:30 row and ends on its exact minute mark.
- **Click any empty cell** to create a block at that day and the cell's start time, or **drag
  vertically** to size a block in one gesture; a live ghost shows the exact time range while dragging.
- Blocks span as many consecutive slots as their duration requires and lay **side by side** when
  schedules overlap.
- A recurring block can use **different hours on each weekday** while staying one event.
- A red **now marker** runs through today's column, and today's day header is highlighted.
- The schedule title is **inline-editable** — click it to rename your slate (*"Fall Semester"*,
  *"Work Week"*, *"Family Routine"*).
- Click an existing block to edit it, or delete it with undo.

### Creating and customising blocks
Open the modal from either entry point — a grid cell or the **Add** button in the toolbar:

| Field | Details |
| --- | --- |
| Title | Required, used for the card and the accessible label |
| Repeat on | Multi-select weekday chips (Mon–Sun); one event can cover several days |
| Times per day | A separate start and end time for every selected day, on **any minute** (native time fields, `step="60"`) |
| Quick durations | Apply 30 min / 45 min / 1 h / 1½ h to all selected days at once |
| Theme inspiration | Four curated dark-mode card themes, previewed before you save |
| Note | Optional short note, shown on taller cards |

### Recurring events with per-day hours

Selecting more than one day does **not** force a single shared slot. Each selected day gets its own
start and end time, so one recurring event can cover *Monday 07:30–10:30* and *Saturday 07:30–09:30*
while remaining a single entry in your schedule.

- A newly selected day is **pre-filled** with the hours of the first selected day (09:00–10:00 when it
  is the only one), so adding days is quick and each one can then be adjusted.
- Changing one day's start keeps that day's duration and shifts its end; other days are untouched.
- Times are minute-precise: type or pick `10:50 – 12:15` and the card lands exactly there. Each row
  echoes the chosen range in your 12-hour or 24-hour format, whatever the browser's own field shows.
- Days are validated individually: every occurrence needs an end **at least 5 minutes after its start**
  and inside the same day (23:10 → 00:00 is a valid midnight end). Invalid ranges are rejected inline
  and the field snaps back to the last good value.
- Each occurrence is rendered at its own time and size, but all occurrences share one event id, so
  editing or deleting any card updates the whole recurrence.

Blocks are styled by theme alone — there is no colour picker and no icon picker.

### Theme inspirations

Instead of picking a raw colour, each event wears one of nine curated dark-mode themes. The selector
shows a miniature card preview (surface, accent bar and title tone) plus the palette dots, and the
chosen theme is applied to every occurrence on the grid.

| Theme | Surface | Accent | Title / body |
| --- | --- | --- | --- |
| **Kamen Rider OOO** | `#1F1216` deep crimson-charcoal | tri-colour bar: `#EF4444` · `#F59E0B` · `#10B981` | `#FDE68A` gold title, `#F8FAFC` body |
| **Wednesday** | `#09090B` obsidian | monochrome silver `#E4E4E7` / `#71717A` | `#FFFFFF` title, `#D4D4D8` body |
| **Gengar** | `#24113A` shadow purple | neon violet `#A855F7` with crimson `#F43F5E` tip | `#F3E8FF` title, `#E9D5FF` body |
| **Mobile Legends** | `#111C3D` midnight blue | gold `#EAB308` with cyan `#38BDF8` | `#FACC15` title, `#F0F9FF` body |
| **Call of Duty Mobile** | `#141918` matte gunmetal | tactical amber bar `#F97316` / `#FB923C`, steel `#475569` trim | `#FDBA74` amber title, `#F1F5F9` HUD-white body |
| **Kamen Rider W** | `#0D1B17` obsidian charcoal | Cyclone emerald bar `#10B981` / `#4ADE80` with Joker violet `#7C3AED`, slate trim | `#6EE7B7` mint-emerald title, `#F8FAFC` body |
| **One Piece** | `#0F1D33` Grand Line navy | Straw Hat crimson bar `#EF4444`, treasure-gold `#FBBF24` trim | `#FDE047` straw-gold title, `#F0F9FF` body |
| **Kamen Rider OOO TaJaDor Eternity** | `#1E0B18` royal garnet | four-band plume: crimson `#F43F5E` · gold `#FACC15` · emerald `#10B981` · royal blue `#38BDF8`, gold `#EAB308` trim | `#FEF08A` celestial-gold title, `#FFF1F2` pearl body |
| **Volleyball** | `#0E1B30` court navy | championship gold `#FACC15` · court blue `#3B82F6` · line white `#F8FAFC` bar, blue trim | `#FDE047` sun-yellow title, `#F8FAFC` court-white body |

Mobile Legends is the default for new events. All nine themes keep title, time and note text at high
contrast on their surfaces, and the accent stripe is built from solid colour segments — no gradients.
The CycloneJoker half-and-half idea is expressed as a flat charcoal card with emerald and violet
accents rather than a split gradient, so every theme stays a single solid surface.
Themes are pure CSS custom properties on `[data-theme="<id>"]`, so the same card, modal preview and
PNG export render every theme identically. The accent stripe is three bands by default; a theme can
declare more (TaJaDor Eternity declares four, one per plume hue) and the grid card, the modal preview
and the palette dots all follow that count.

### Save, export and import

The **Save** button offers PNG, PDF and JSON exports, and **Import** reads a `.json` backup from your
own device. All exports are generated locally; JSON is the format for restoring an editable schedule.

#### Save as PNG

- Only the schedule is captured. The image is rendered from a dedicated `#export-root` container that
  holds the schedule title above the timetable grid, and nothing else: no date line, no time-range or
  block/hour summary, no top bar, no Add / Settings / Save buttons, no stat pills, no modals, toasts or
  page margins. A `filter` callback drops anything chrome-related a second time.
- Capturing happens on an off-screen stage (`position: fixed; left: -9999px`), so the page never
  flickers while the image is built. The stage is removed as soon as the download fires, on success
  and on failure alike.
- The exported timeline is cropped to the hours that actually hold events: the earliest start and the
  latest end across the visible days are first rounded **outward to the enclosing 30-minute rows**, then
  given one 30-minute slot of breathing room above and below (clamped to the day), so a 10:50 card never
  sits mid-row or gets clipped by the crop. Rows outside that window are dropped, the body height shrinks, and every card
  and timestamp is re-based so events stay exactly on their real start/end. A completely empty slate
  exports a daytime **07:00 – 15:00** window instead of all 24 hours. The time labels inside the grid
  show the cropped window; nothing about it is printed in the header. The live app is untouched — it
  always keeps the full 00:00 – 23:30 grid.
- The cloned grid is unclamped (`height: auto`, `max-height: none`, `overflow: visible`) and its sticky
  headers flattened, so nothing is cut off by the scroll viewport.
- The canvas is a fixed **1280 px** desktop layout with **32 px** outer padding on a flat `#0F172A`
  slate background, so exports from a phone or a narrow window look the same as from a wide monitor,
  and the cropped height keeps the image within a widescreen-friendly aspect ratio.
- An `is-exporting` class on the canvas hides live markers (the "now" line), hover states, focus rings
  and scrollbars during the capture.
- Rendering is done with `html-to-image` at **2× pixel ratio**, so 30-minute rules, timestamps, Lucide
  icons and every **Theme Inspiration** card style stay crisp when zoomed or printed.
- The file is named after your schedule title: *My Schedule* → `my-schedule.png`, with `schedule.png`
  as the fallback for empty or non-latin titles.
- While the image renders the button shows a spinner and *Rendering…*; a toast confirms
  *Schedule saved as PNG* (or reports a failure without breaking the app).

#### Save as PDF

- Uses the same isolated title and grid capture, theme rendering, 2× pixel ratio, and active-event
  crop as PNG. A blank PDF uses **08:00 – 18:00**; the PNG blank window remains **07:00 – 15:00**.
- The capture is proportionally centered on a single landscape A4 page with 8 mm minimum margins and
  a `#0F172A` background. Very tall schedules are scaled down to fit without clipping.
- The file uses the schedule title (for example, `my-schedule.pdf`), or `schedule.pdf` as a fallback.
  The Save button shows a spinner while rendering, then displays a success or failure toast.
- `html-to-image` and the locally bundled jsPDF generate the document entirely in the browser; no
  schedule data is uploaded. PDF is a printable image, not an editable schedule backup.

#### Save as JSON

Downloads the whole slate as formatted (`JSON.stringify(data, null, 2)`), versioned JSON — a backup
you can re-import or edit by hand:

```json
{
  "version": 1,
  "exportedAt": "2026-11-28T14:00:00.000Z",
  "schedule": {
    "title": "Fall Semester",
    "settings": { "view": "weekly", "showWeekends": true, "timeFormat": "24h" },
    "events": [
      {
        "id": "ev_a",
        "title": "Study Session",
        "note": "Chapter 4 review",
        "day": "monday",
        "startMinutes": 650,
        "endMinutes": 735,
        "theme": "gengar",
        "icon": null
      }
    ]
  }
}
```

- One entry per weekday occurrence, so a recurring event appears once per day but keeps a shared `id`.
- Times are **minutes from midnight**: `startMinutes: 650` is 10:50 and `endMinutes: 735` is 12:15, so
  any minute of the day round-trips exactly. When an event happens to sit on the half-hour grid, the
  export also mirrors the older `startSlot` / `durationSlots` fields so pre-minute builds can read it.
- `day` is a lowercase weekday name (`sunday` … `saturday`); `theme` is one of the nine Theme
  Inspirations (`kamen-rider-ooo`, `wednesday`, `gengar`, `mobile-legends`, `call-of-duty-mobile`,
  `kamen-rider-w`, `one-piece`, `kamen-rider-ooo-tajador`, `volleyball`). Older backups that spell the evolved form
  `kamen-rider-ooo-tajador-eternity` are accepted and normalised to `kamen-rider-ooo-tajador`.
  The app has no event icons, so `icon` is always `null` and ignored on import.
- The file is named after your schedule title: *Fall Semester* → `fall-semester.json`, falling back to
  `schedule.json`.

#### Import JSON

**Import** opens a file picker (`.json, application/json`) and replaces the current in-memory slate
with the file's contents. The imported schedule lives only in the open tab — refresh and it is gone
again.

- The payload is parsed inside `try/catch`, and the import only goes ahead when it contains a
  `schedule` object with an `events` array. For backwards compatibility a bare `{ "events": [...] }`
  payload and the app's own stored shape (`{ "title", "settings", "tasks": [{ "times": … }] }`) are
  accepted too.
- Every event needs `title`, `day` and a time range — `startMinutes` + `endMinutes`, or the legacy
  `startSlot` + `durationSlots` (30-minute units), or an internal `start` + `duration`. Unusable entries
  are skipped, and a file whose events are all unusable is rejected.
- Optional fields are filled in: an unknown or missing `theme` falls back to the closest Theme
  Inspiration (legacy flat `color` values are mapped too), a missing `note` becomes empty, and `day`
  accepts full names, three-letter names or `0`–`6`.
- Grid settings in the payload are applied (`timeFormat` → clock,
  `showWeekends` → weekend toggle); anything absent keeps your current preferences. Legacy
  language settings are ignored; user-provided titles, notes, and event text are preserved.
- A toast confirms *Schedule imported successfully*, or reports *Invalid schedule JSON file* without
  touching the current schedule. The file input is reset afterwards, so the same file can be picked
  again.

### Settings
The **Settings** drawer (gear icon) re-renders the schedule instantly:

- **Clock type** — 12 h or 24 h across the timeline axis, cards and the modal.
- **Show weekend** — 5-day vs. 7-day grids.
- **Start of the week** — Monday or Sunday.
- **Time increment** — ruler density of 15, 30 or 60 minutes. Blocks always snap to 30-minute slots.
- **Minimize schedule height** — compact rows for a denser overview.
- **Min schedule height (hours)** — how many hours are visible before the grid scrolls.
- **Reset schedule** — clears all blocks and restores defaults.
- **Clear** (toolbar) — asks for confirmation, then wipes the schedule back to a blank slate.

### Ephemeral sessions and data model
SchedSlate deliberately keeps **no browser persistence**. Every page load starts with the default
title, an empty grid and the default settings (24-hour clock, weekends shown, Monday week start). On
boot the app also deletes any keys left in `localStorage` or `sessionStorage` by older, persistent
builds (`schedslate.state.v1` and its siblings), so a shared browser is wiped clean immediately. There
is no auto-save, no cross-tab sync and no flush on page hide — closing or refreshing the tab discards
the session.

While the tab is open everything lives in memory: creating, editing, deleting, importing and the
**Clear** button in the toolbar all update that in-memory state instantly. To keep a schedule, use
**Save as JSON**; to resume it later, use **Import**. PNG and PDF provide separate printable copies,
but cannot be imported as editable schedules.

An event stores one slot per weekday:

```js
{
  id: 'ev_…', title: 'Deep work', note: '', theme: 'mobile-legends',
  times: {
    1: { start: 450, duration: 180 },  // Monday   07:30–10:30
    6: { start: 450, duration: 120 }   // Saturday 07:30–09:30
  }
}
```

`start` is minutes from midnight and `duration` is in 30-minute steps. `theme` is one of
`kamen-rider-ooo`, `wednesday`, `gengar` or `mobile-legends`.

State is written to `localStorage` under the key `schedslate.state.v1` (debounced, flushed on page
hide), restored and sanitised on load, and kept in sync between open tabs. Malformed or outdated data
is repaired rather than crashing the app. Events saved by earlier versions are migrated: a shared
`{ days, start, duration }` slot is stamped onto every selected day, and an old flat `color` is mapped
to the closest inspiration theme (violet/rose → Gengar, amber/orange/lime → Kamen Rider OOO, slate →
Wednesday, blue/teal → Mobile Legends). Unknown or missing themes fall back to Mobile Legends.

---

## Design rules

- **Dark mode first:** deep slate surfaces, off-white typography, low-contrast hairlines.
- **Pure colours only:** every fill, border and shadow uses a flat single colour — no gradients
  anywhere in the stylesheet or in generated markup. Grid rules are real 1px elements rather than
  gradient hacks, and there are no blur filters.
- **Themes** render as flat opaque card surfaces with a solid tri-colour accent stripe and dedicated
  title/body/secondary text tones, so every card stays readable.

---

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `N` | New event |
| `Enter` | Save the title while renaming, or submit the modal |
| `Esc` | Close the modal, drawer or the Save menu |
| `↑` / `↓`, `Home` / `End` | Move through the Save menu items |

---

## Project structure

```
index.html               semantic shell: toolbar, title, grid mount, layers
assets/styles.css        design tokens, dark theme, grid, modal, drawer, responsive rules
assets/fonts/            Inter variable (latin subset), self-hosted
assets/js/icons.js       interface icons (Lucide geometry + inline SVG helper)
assets/js/utils.js       time/colour math, escaping, event bus
assets/js/i18n.js        English UI copy, date/time formatting
assets/js/store.js       in-memory state, validation, legacy-storage purge, sample data
assets/js/grid.js        weekly timeline rendering and pointer gestures
assets/js/modals.js      task modal, settings drawer, toasts
assets/js/export.js      isolated #export-root build, PNG and PDF capture and download
assets/js/backup.js      versioned JSON export, import parsing, validation and grouping
assets/js/app.js         bootstrap, toolbar, title editing, shortcuts
assets/vendor/           html-to-image 1.11.13 and jsPDF 4.2.1 (MIT) for exports
licenses/                ISC (Lucide), OFL (Inter) and MIT (html-to-image, jsPDF) texts
```

No frameworks, no bundler, no runtime network calls: every asset — including the export libraries —
is local, so the app works offline.

---

## Accessibility & responsiveness

- Works from 320 px phones to wide desktops; the grid scrolls horizontally with a sticky time gutter and
  sticky day headers.
- Blocks are real `<button>` elements, the title is an ARIA textbox, modals trap focus, restore it on
  close and close on `Esc` or backdrop click.
- Visible focus rings, labelled icon-only buttons, live-region toasts, `prefers-reduced-motion` support
  and a skip link.
- The Save menu is labelled for screen readers, exposes `aria-busy` while PNG or PDF renders, and its
  spinner animation is disabled for reduced-motion users.
- `color-scheme: dark` plus native `<select>` controls keep form UI consistent in dark mode.

---

## Credits

- Icons: [Lucide](https://lucide.dev) (ISC) — see `licenses/Lucide-ISC.txt`.
- Typeface: [Inter](https://rsms.me/inter/) (SIL OFL 1.1) — see `licenses/Inter-OFL.txt`.
- Built with plain HTML, CSS and JavaScript.
