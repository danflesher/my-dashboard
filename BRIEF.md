# FastForward Logistics Operations Dashboard - Project Brief

## Current build scope: V1 (Testable Core)
Build ONLY what is listed under "V1 scope" below. Sections marked V2 or V3 describe the planned future direction. Do not build them yet, but do structure the code so they can be added without rewrites (for example, keep the full region/mode data in the dataset and keep filter state in one shared composable).

## What is this?
A single-page internal operations dashboard for the VP of Operations at FastForward Logistics, a mid-size freight and supply chain company. She will pull it up in leadership meetings to see how the business is running at a glance: shipment volume, on-time delivery, regional performance, and open exceptions. It replaces a pile of ops spreadsheets.
Think a clean executive scorecard, not a dense analyst tool. It must be readable when projected on a conference-room screen.

This is a prototype for a training exercise. FastForward is fictional and all data is generated.

## Audience and goals
- Primary user: VP of Operations (non-technical, time-pressed, presents to leadership)
- She should be able to answer these in under 10 seconds:
  - Are we hitting our on-time delivery target?
  - How is shipment volume trending?
  - What exceptions are open and what is causing them?
  - (V2) Which regions are doing well or struggling?
- No in-house dev team, so keep the code simple, well organized, and easy to extend.

## Roadmap
| Version | Focus | Contents |
|---|---|---|
| V1 | Testable core | Full dataset, time filter, 4 KPI cards with target comparison, volume/on-time chart, exceptions-by-type chart, core accessibility |
| V2 | Depth | Region and mode filters, filter chips, regional performance chart and table, open exceptions table, click-to-filter on charts, KPI sparklines |
| V3 | Polish | "View as table" chart alternatives, aria-live announcements, dark theme toggle, reduced-motion support, mobile refinements |

## Data (V1: generate the full dataset now)
Generate fake data as local JSON files in src/data/. No API calls. Generate the complete dataset in V1, including region and mode, even though V1 only filters by time. V2 depends on it.

### metrics.json
12 months of data (Jan-Dec 2026), broken out by month x region x service mode.
- Regions: West, Midwest, South, Northeast
- Service modes: Truckload, LTL, Intermodal, Air
- Each row contains:
  - month (e.g. "2026-01")
  - region
  - mode
  - shipments (number; seasonal pattern with a peak in Oct-Nov and a smaller bump in spring; South and Midwest are the largest regions)
  - onTimeShipments (number; overall on-time rate generally 88-96%, dipping in winter months)
  - avgTransitDays (number; varies by mode: Air ~2, Truckload ~4, LTL ~5, Intermodal ~7)
- Build in deliberate "stories" so the dashboard has something to highlight: the Northeast underperforms in winter, and Air consistently beats its target.

### targets.json
- shipments: monthly target for the whole business
- onTimeRate: 0.92
- avgTransitDays: overall target (e.g. 4.5)
- openExceptions: maximum acceptable count (e.g. 40)

### exceptions.json
About 50-70 exception records, open exceptions only. Each contains:
- id (e.g. "EX-1042")
- shipmentId
- type: Weather, Customs Hold, Carrier Delay, Damage, Address Issue, Documentation
- severity: High, Medium, Low
- status: Open, In Progress, Escalated
- region, mode
- openedDate (spread across the year, weighted toward recent weeks)
- ageDays (calculated from openedDate and a fixed "today" of 2026-12-15)
- owner (fake first name and last initial, e.g. "Dana R.")
- customer (fake company name)

## V1 scope

### Layout (Vuetify)
- v-app-bar at the top with the title "FastForward Operations" on the left and the Time period filter on the right.
- Below the app bar, a row of 4 KPI summary cards (v-card):
  1. Total Shipments
  2. On-Time Delivery Rate
  3. Avg Transit Time (days)
  4. Open Exceptions
- Below the cards, a row of 2 charts:
  - Left (wider): Combination chart with monthly shipment volume as bars and on-time delivery rate as a line, with the 92% target drawn as a labeled dashed line
  - Right: Horizontal bar chart of Exceptions by Type, sorted largest to smallest, with the count labeled on each bar
- Use v-container, v-row, v-col for a responsive grid layout.
- Plenty of whitespace: generous padding inside cards and consistent spacing between sections.

### Filter (V1)
- Time period: a v-select in the app bar. Default is "All of 2026", plus each month individually (Jan-Dec).
- Filter state lives in one shared composable (src/composables) so every component reads from the same filtered data. V2 will add region and mode to this same state.

### Interactions (V1)
- The time filter applies to the KPI cards and the exceptions chart.
- When a single month is selected, KPI cards show that month's numbers. When "All of 2026" is selected, cards show yearly totals (shipments), weighted averages (on-time rate, transit time), and the current open count (exceptions).
- The volume/on-time chart always shows all 12 months. When a month is selected, that month is visually highlighted (outlined bar plus label).
- Open exceptions is a point-in-time number. With a single month selected, it counts exceptions opened in that month.

### Comparison and trends: period vs target
- Every KPI card is compared against its target from targets.json.
- Each card shows:
  - the main value (large)
  - the target (e.g. "Target: 92%")
  - the delta vs target with BOTH an arrow icon AND text (e.g. "up arrow +1.4 pts vs target")
  - a status word ("On target", "Below target", "Above target"), never color alone
- For Open Exceptions and Avg Transit Time, lower is better. The status wording must reflect that (e.g. "Better than target").
- For a single month, compare to the monthly target. For the full year, scale the shipments target to a yearly total.

### Accessibility in V1 (target: WCAG 2.1 AA)
Build these in from the start, since they are costly to retrofit:
- Never use color as the only way to convey meaning. Status uses icon + text + color; chart series are distinguished by pattern, dash style, markers, and direct labels.
- Text contrast of at least 4.5:1 and non-text contrast (lines, bars, icons) of at least 3:1.
- Every chart has a visible title, axis titles with units, data labels where practical, and a one-sentence text summary beneath it (e.g. "On-time rate was below the 92% target in 3 of 12 months").
- Each chart canvas has role="img" and a descriptive aria-label.
- Fully keyboard operable with visible focus indicators and a logical tab order.
- Semantic structure: one h1, h2 per section, landmark regions (header, main), and a "Skip to main content" link.
- Touch targets of at least 44x44px.

## Style
- Light theme by default (Vuetify light), because it projects well in meeting rooms.
- Clean, minimal, lots of whitespace. No decorative elements.
- Restrained palette: one primary brand color (deep navy or teal), a neutral gray family, and one accent for emphasis. Reserve a status color pair (green and amber/red) for status indicators only, always paired with an icon and text.
- Charts use the primary color and its tints, not a rainbow.
- One sans-serif font family with a clear hierarchy (large KPI numbers, small muted labels).
- Mobile responsive: cards stack to one column on small screens.

## Tech
- Vue 3 + TypeScript + Vuetify 3 (Material Design Icons)
- Chart.js via vue-chartjs for all charts (register only the components used; draw target lines with an extra dataset or the annotation plugin)
- Local JSON data, no API calls
- Single page. Vue Router is installed but only one route is used.
- Code organization:
  - src/data/ for JSON files
  - src/types/ for TypeScript interfaces matching the JSON
  - src/composables/ for shared filter state and derived metrics
  - src/components/ for KpiCard, VolumeOnTimeChart, ExceptionsByTypeChart, FilterBar
- Keep all calculation logic (totals, weighted averages, deltas vs target) in the composable so components stay presentational.

## V2 plan: Depth (do not build yet)
- Add Region and Service mode filters to the app bar (same simple select pattern as Time period, with "All regions" and "All modes" defaults) and a "Reset filters" button that appears only when a filter is non-default.
- Active filter chips below the app bar.
- Regional Performance section: bar chart comparing regions on on-time rate with a target line, plus a sortable v-data-table (Region, Shipments, On-Time %, vs Target, Avg Transit Days).
- Open Exceptions table: v-data-table with ID, Type, Severity, Status, Region, Mode, Age, Owner, Customer; default sort by severity then age; search field; 10 rows per page.
- Click-to-filter: clicking a region bar sets the Region filter; clicking an exception type bar filters the exceptions table. Must also work by keyboard.
- KPI cards gain a small 6-month trend sparkline.

## V3 plan: Polish (do not build yet)
- "View as table" toggle on every chart showing the same data in a v-data-table.
- aria-live region announcing filter results (e.g. "Showing 1,240 shipments for West region, March").
- Dark theme toggle with contrast verified in both themes.
- Respect prefers-reduced-motion by minimizing chart animations.
- Sortable table headers announce sort state; verify 200% text scaling.
- Mobile refinements: filters collapse into a "Filters" button opening a panel; tables scroll or reflow.

## Out of scope (all versions of this prototype)
- Real data connections, authentication, user accounts
- Export/PDF, saved views, drill-down pages
- Alerts or notifications

## V1 definition of done (my test checklist)
- [ ] App runs with npm run dev and shows no console errors
- [ ] Time filter updates all 4 KPI cards and the exceptions chart
- [ ] Each KPI card shows value, target, delta with icon + text, and status word
- [ ] Volume/on-time chart shows the dashed 92% target line and highlights the selected month
- [ ] Both charts have titles, axis labels, a text summary, and an aria-label
- [ ] I can operate the filter and reach everything using only the keyboard
- [ ] Layout looks right at desktop and phone widths
