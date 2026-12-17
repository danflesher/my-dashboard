# FastForward Logistics Operations Dashboard - Project Brief

## Current build scope: V2 (Depth)
V1 is built and working. Build V2 as described below, including the "Changes to V1" section. Do not rebuild or restyle V1 features that aren't mentioned. Do not build V3 items yet, but keep the code structured so they can be added.

## What is this?
A single-page internal operations dashboard for the VP of Operations at FastForward Logistics, a fictional mid-size freight and supply chain company. She pulls it up in leadership meetings to see shipment volume, on-time delivery, regional performance, and open exceptions at a glance. Think a clean executive scorecard, readable when projected in a meeting room. This is a training prototype with generated data.

## Roadmap
| Version | Focus | Status |
|---|---|---|
| V1 | Testable core | Built |
| V2 | Depth: region/mode filters, regional performance, open exceptions table, chart accessibility alternatives, V1 refinements | Building now |
| V3 | Polish: aria-live, dark mode, reduced motion, sparklines, mobile refinements | Planned |

## Already built in V1 (keep as is unless listed under "Changes to V1")
- v-app-bar with title "FastForward Operations" and a Time period select (default "All of 2026", plus Jan-Dec)
- 4 KPI cards: Total Shipments, On-Time Delivery Rate, Avg Transit Time, Open Exceptions
- Combo chart (monthly shipment volume bars + on-time rate line + 92% target dashed line), with the selected month highlighted
- Exceptions by Type horizontal bar chart
- Shared filter composable, JSON data in src/data/, TypeScript types, Vuetify light theme, restrained palette
- Core accessibility: patterns plus color, text summaries under charts, aria-labels on canvases, keyboard-friendly filter, landmarks, skip link

## Changes to V1

### 1. Shipments card: year-over-year instead of a target
- Remove the shipments target from the card and from targets.json.
- Show the main value, then a comparison line: arrow icon + text, e.g. "up arrow +4.8% vs same period last year".
- Use a NEUTRAL style (primary/gray, not green/red) and NO status word like "Above target". Volume is demand-driven, so it is context and not a performance judgment.
- Compare like with like: a selected month vs the same month in 2025; "All of 2026" vs full-year 2025.
- Data: add 2025 data to metrics.json using the same month x region x mode structure, with a "year" field on every row (2025 and 2026). 2025 volume should be roughly 4-8% lower than 2026 overall, with the same seasonal shape and a slightly lower on-time rate. Update the types and the composable so existing 2026 logic filters by year.

### 2. Open Exceptions card: severity and aging
- Keep the open count as the large headline value.
- Replace the "Max: 40" comparison with two secondary lines:
  - "X high severity"
  - "Y open 7+ days"
- Status compares the 7+ days count to a threshold in targets.json (maxAgedExceptions: 10). Show arrow icon + text + status word, e.g. "up arrow +8 vs max aged - Needs attention". Remove openExceptions from targets.json.
- Make sure the generated exceptions data produces a believable spread of ages (some under 3 days, some 7+, a few over 30).

### 3. Volume / on-time chart legibility
- Bars: a light tint of the primary color (soft blue-gray), with a thin darker outline so bar edges stay visible.
- On-time line: the darkest color in the palette, 3px, with diamond markers that have a white outline.
- Axes: set the left (shipments) axis max so the tallest bar reaches only about 60% of the plot height, and the right (on-time %) axis to 80%-100%, so the line sits above the bars and does not run through them.
- Target line: dashed, dark neutral, with a direct text label on the line ("92% target"). No need to rely on the legend.
- Move volume data labels to the base inside the bars, or reduce their size, so they never collide with the line or markers.
- Legend swatches must match each series' style: box for bars, line with diamond for on-time, dashed line for target.
- Maintain 3:1 contrast between adjacent series and 4.5:1 for text.

### 4. Exceptions by Type chart
- Set the x-axis max to 25 (or the next multiple of 5 above the data) with a step size of 5 so there is no cramped final tick.
- Keep value labels on the bars.

## V2 scope: new features

### Filters
- Add Region (default "All regions": West, Midwest, South, Northeast) and Service mode (default "All modes": Truckload, LTL, Intermodal, Air) selects to the app bar, next to Time period.
- All three filters live in the existing shared composable.
- A "Reset filters" text button appears only when a filter is non-default.
- Show active filters as small chips directly below the app bar so the audience can always see what they are looking at. Chips have a close button that is keyboard accessible.
- All filters apply to every KPI card, chart, and table, with these exceptions:
  - The monthly volume chart always shows all 12 months (month highlighted when selected).
  - The Regional Performance section always shows all four regions; when a Region filter is set, that region is highlighted and the others are shown muted but still visible.
- Transit time target: use the mode-specific target when a mode is selected (Air 2, Truckload 4, LTL 5, Intermodal 7) and the overall 4.5 target when "All modes". Add these to targets.json as avgTransitDaysByMode.

### Regional Performance section (full width, below the two charts)
- Heading: "Regional Performance"
- Left: horizontal bar chart of on-time rate by region, with the 92% target as a dashed line (labeled), data labels on bars, and a pattern or marker in addition to color for any region below target.
- Right (or below on small screens): sortable v-data-table with columns: Region, Shipments, On-Time %, vs Target (arrow + text), Avg Transit Days.
- Text summary under the chart, e.g. "Northeast has the lowest on-time rate at 88.4%, 3.6 pts below target."

### Open Exceptions table (full width, below Regional Performance)
- Heading: "Open Exceptions"
- v-data-table with columns: ID, Type, Severity, Status, Region, Mode, Age (days), Owner, Customer.
- Default sort: severity (High first), then age (oldest first). Sortable headers.
- Search field and a Type select in the table toolbar (this is also the keyboard-accessible way to filter by type).
- 10 rows per page.
- Severity and status shown as chips with icon + text, never color alone.
- The table respects Region, Mode, and Time period filters (time period = opened in that period).

### Click-to-filter (mouse shortcut, with keyboard-accessible equivalents)
- Clicking a bar in the Regional Performance chart sets the Region filter. Keyboard equivalent: each region row in the Regional table has a "Filter to region" button.
- Clicking a bar in the Exceptions by Type chart sets the Type filter on the Open Exceptions table. Keyboard equivalent: the Type select in the table toolbar.
- Charts themselves are NOT focusable and do not add tab stops. Chart canvases keep role="img" and a descriptive aria-label.
- Hover tooltips remain as a mouse enhancement only. No information may be available only through hover.

### "View as table" toggle on every chart
- A real button under each chart ("View as table" / "View as chart"), with aria-expanded and aria-controls.
- The table shows the same data with exact values, including on-time rate per month, which is not labeled on the chart.
- Applies to: the volume/on-time chart, the Exceptions by Type chart, and the Regional Performance chart.

## Accessibility reminders (WCAG 2.1 AA, applies to everything new)
- Color is never the only signal. Use icons, text, patterns, and direct labels.
- 4.5:1 text contrast, 3:1 for chart elements and icons.
- All new controls (selects, chips, buttons, tables, toggles) are fully keyboard operable with visible focus indicators.
- Tables use proper header cells and a caption or aria-label.
- Touch targets of at least 44x44px.

## Style
Unchanged from V1: light theme, clean and minimal, lots of whitespace, one primary color family plus neutrals and one accent, status colors only for status indicators and always paired with icon + text. New sections use the same card padding and spacing rhythm as V1.

## Tech
Unchanged: Vue 3 + TypeScript + Vuetify 3, Chart.js via vue-chartjs, local JSON, single page. New components: RegionalPerformance, ExceptionsTable, ActiveFilterChips, ChartTableToggle (reusable). Keep calculation logic in the composable.

## V3 plan (do not build yet)
- aria-live region announcing filter results
- Dark theme toggle with verified contrast
- Respect prefers-reduced-motion
- KPI card sparklines (6-month trend)
- Optional arrow-key navigation within charts
- Mobile refinements: filters collapse into a "Filters" panel; tables scroll or reflow

## Out of scope (all versions)
Real data, authentication, export/PDF, saved views, drill-down pages, alerts.

## V2 definition of done (my test checklist)
- [ ] No console errors; V1 features still work
- [ ] Shipments card shows YoY with a neutral style and no status word
- [ ] Open Exceptions card shows high severity and 7+ days counts, with status
- [ ] Region and Mode filters update all cards, charts, and tables; chips appear; Reset works
- [ ] Volume chart line is clearly distinguishable from the bars, and the target line is labeled
- [ ] Regional chart and table show all four regions with the filtered one highlighted
- [ ] Open Exceptions table sorts, searches, and filters by type
- [ ] "View as table" works on all three charts and is keyboard operable
- [ ] I can filter by region and by exception type using only the keyboard