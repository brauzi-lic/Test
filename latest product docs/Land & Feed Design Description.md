# Land & Feed Design Description

## Purpose

Define the intended user experience for the new Land & Feed experience in a form that is readable by both people and AI-assisted delivery tooling.

This document describes interaction intent and observable behaviour. Data-model and implementation guidance is separated into `Land_and_Feed_Technical_Guidance.md`.

## Core interaction model

The primary experience is a **Current Position** workspace for understanding and acting on the farm's pasture position.

- On sufficiently wide screens, use a resizable split layout:
  - map;
  - non-map content.
- The two areas stay synchronised. Selecting a paddock on the map highlights the corresponding feed-wedge bar and table row.
- On narrow screens, stack the same content vertically rather than introducing tabs:
  1. map;
  2. actions and feed content.
- Split-screen layout is a preferred desktop presentation, not a requirement at every viewport size.

## Current Position

Current Position is the default state. It is not itself a farm walk.

Suggested context label:

> **Current Position · Based on farm walk: 1 Dec · 30 paddocks**

### Baseline and current covers

- The latest valid farm walk establishes the Current Position baseline.
- A valid farm walk is an explicitly confirmed farm-walk event containing pasture covers for at least 3 paddocks.
- When a new valid farm walk becomes the baseline:
  - paddocks included in the walk receive the cover recorded in that walk;
  - in-rotation paddocks omitted from the walk have **no current cover**;
  - earlier covers are retained historically but are not carried forward as current values.
- Subsequent **Grazing** and **Cut silage/hay** events can establish newer current covers for individual paddocks.
- These paddock events do not themselves constitute or incrementally build a farm walk.

Example:

- 1 Dec farm walk records Paddock 12 at 2,650 kg DM/ha.
- 2 Dec grazing records a post-grazing cover of 1,500 kg DM/ha.
- On 3 Dec, Current Position shows Paddock 12 at 1,500 kg DM/ha, while still stating that Current Position is based on the 1 Dec farm walk.

### Farm-walk freshness

- Warn when the latest valid farm walk is more than **10 days old**.
- The warning measures when the farm was last meaningfully assessed, not when any individual paddock was last updated.
- Subsequent Grazing or Cut silage/hay events do not reset this warning.

## Map

### Paddock display

Map styling should communicate pasture state relative to the farmer's current targets.

- Around the pre-grazing target: positive green treatment.
- Between pre-grazing target and post-grazing residual: graduated cover-relative treatment.
- At or below post-grazing residual: alert-orange treatment.
- In rotation with no current cover: neutral grey, communicating unknown rather than low cover.
- Out of rotation: visually distinct non-cover treatment, such as hatching.
- Important states must remain distinguishable without reliance on colour alone.

### Selecting a paddock

Clicking a paddock opens a contextual popup and highlights the corresponding wedge bar and table row. The non-map content otherwise remains unchanged.

The popup shows:

- paddock name;
- area;
- current pasture cover;
- date of current cover;
- rotation status;
- growth rate, when available.

In Current Position, the popup provides:

- **Record grazing**;
- **Cut silage/hay**;
- **Move into rotation** or **Move out of rotation**, as applicable.

The associated recording steps happen within the popup.

### Record grazing

Keep the flow lightweight:

- date, default today and editable;
- post-grazing cover, defaulting to the farm's configured post-grazing residual and editable;
- save.

Saving records both the grazing event and its resulting cover.

### Cut silage/hay

Use the same simple pattern as grazing:

- date, default today and editable;
- post-cut cover, defaulting to the configured post-grazing residual and editable;
- option to add harvested feed to supplementary-feed inventory;
- save.

When feed is added to inventory, collect the feed type and harvested quantity and create linked pasture-management and inventory records from the same real-world event.

### Rotation status

Moving a paddock into or out of rotation records an effective date, defaulting to today.

- Moving out of rotation does not change or create a cover.
- Moving into rotation does not reinstate an old cover. The paddock has **no current cover** until included in a later farm walk or updated by a cover-producing event.
- Historical cover records remain available.

### Save behaviour

After a paddock event is saved:

- remain in the Current Position workspace;
- return the popup to paddock-summary state;
- update map styling immediately;
- update cover value, date and source immediately;
- reposition the paddock in the wedge/table where necessary;
- recalculate available feed and growth rate where applicable;
- show a lightweight success acknowledgement;
- do not navigate to a confirmation page or require a page refresh.

## Non-map Current Position content

### Primary actions

The three primary actions use the existing non-map panel as their working area.

#### Farm walk

- Replaces the Current Position feed content with a simple cover-entry table.
- Shows in-rotation paddocks in configured **walk order**.
- Users enter pasture covers they already have. Do not add unnecessary prior-cover context.
- Focusing an input highlights the corresponding paddock on the map. The map does not drive data entry.
- Date defaults to today and is editable before saving.
- The user explicitly confirms that the entered records constitute a farm walk.
- At least **3 paddock covers** are required for a valid farm walk.
- Partial farm walks are allowed. Before saving, warn how many active/in-rotation paddocks have no cover.

#### Import CSV

- Uses the non-map panel for the upload flow.
- If the file contains a walk date, detect and propose it.
- The user must review and confirm the effective date before saving. Do not silently infer it.
- The user confirms that the imported records constitute a farm walk.
- The same minimum valid-farm-walk and partial-walk rules apply as manual entry.

#### Set targets

Provide farm-wide configuration for:

- pre-grazing target;
- post-grazing residual target.

The post-grazing residual:

- defaults the resulting cover when recording Grazing or Cut silage/hay;
- is used to calculate Available Feed.

The pre-grazing target:

- is shown as a reference on the feed wedge;
- can influence target-relative paddock shading on the map;
- does not alter underlying cover records.

### Secondary actions

Secondary actions are visually distinct from the primary things to do.

- **Pasture & Feed Records** sits on the non-map side and deliberately looks like navigation to a management/archive environment.
- **Edit farm** sits on the map side and is presented as a secondary settings/management action.
- These should share visual cues that distinguish them from primary operational actions.

## Feed wedge and Current Position table

### Feed wedge

- Sort by current pasture cover descending, highest to lowest.
- Include only paddocks that are:
  - in rotation; and
  - have a current cover.
- Clearly show how many paddocks are excluded because they lack current cover, for example:

> **32 of 35 in-rotation paddocks shown · 3 excluded: no current cover**

- Show the current pre-grazing target and post-grazing residual as reference lines.

### Table

The Current Position table is the precise companion to the wedge, not a record-editing environment.

Include:

- Paddock;
- Current cover;
- Cover date;
- Cover source;
- Growth rate;
- Area;
- Available feed.

Default ordering matches the wedge: current cover descending.

Record correction is not available here.

### Available Feed

For a paddock with a current cover:

`available_feed_kg_dm = max(0, current_cover_kg_dm_ha - target_residual_kg_dm_ha) * paddock_area_ha`

Use one farm-wide target residual for this version.

## Cover source

Capture provenance on individual cover records so it can be displayed selectively where useful.

Initial/source values:

- **Web**: farm-walk cover entered through this web experience;
- **Mobile app**: farm-walk cover captured through the mobile app;
- **CSV upload**: farm-walk cover imported from CSV;
- **Grazing or Cut**: cover produced by either management event.

Future sources:

- **Integration**: cover supplied through a third-party/external API;
- **Modelled**: model-derived cover.

Mobile-app behaviour itself is out of scope for this design.

## Growth rate

Growth rate is paddock-specific and calculated where valid:

`growth_rate_kg_dm_ha_day = (later_cover - earlier_cover) / days_between`

Rules:

- Maximum interval between the two values is **14 days**.
- A Grazing or Cut silage/hay event resets the starting point. Its post-event cover can become the earlier observation for the next calculation.
- A new valid farm walk resets the Current Position baseline. A cover from before that farm walk must not be brought back into a current growth-rate calculation for a paddock omitted from the new walk.
- If there is no valid earlier cover, show growth rate as unavailable, not zero.
- Future implementations may augment the observed rate with modelled data, but provenance should remain distinguishable.

## Historical Position

Historical Position is a read-only view of a selected farm walk, not a reconstructed point-in-time Current Position.

- Current Position remains the default.
- A historical selector/date picker exposes previous valid farm walks and should show the walk date and number of paddocks measured.
- Selecting a historical farm walk changes the entire workspace to a clearly historical, read-only state.
- The wedge contains **only the paddocks measured in that selected farm walk**.
- Paddocks not measured in that walk show as no cover for that walk rather than inheriting older values.
- No Grazing, Cut silage/hay, rotation, or other recording actions are available in historical mode.
- Paddock popups are read-only.
- Use the farmer's **current** pre/post-grazing targets for historical visual comparison. Targets are not versioned in this design.

Suggested context label:

> **Historical Position · Farm walk: 1 Dec · 30 paddocks measured · 5 not measured**

## Pasture & Feed Records

This is a separate management/archive experience and should feel like the user has navigated away from the operational Current Position workspace.

Use two primary tabs:

1. **Pasture**
2. **Supplementary Feed**

Filtering and export are available in this environment.

### Pasture tab

The table is record-level: **one row per pasture-cover record**.

Useful fields include:

- Date;
- Paddock;
- Cover;
- Source;
- Record context/event, such as Farm walk, Grazing or Cut silage/hay.

Capabilities:

- filter by date and record/event type;
- correct underlying records using cell-oriented editing;
- add missing paddock covers to an existing farm walk;
- delete/correct records where appropriate;
- export the current filtered record set to CSV.

A farm walk is an explicit parent event connecting its constituent cover records. Date alone does not define farm-walk membership.

Editing the latest farm walk can update Current Position. However, a farm-walk cover must not override a later cover-producing event for the same paddock.

If editing reduces a farm walk below 3 constituent paddock covers:

- allow the correction;
- the event ceases to qualify as a valid farm walk;
- recalculate Current Position using the immediately preceding valid farm walk plus subsequent valid cover-changing events;
- recalculate the 10-day freshness warning.

### Supplementary Feed tab

The default is an **inventory view** aggregated by feed type rather than by stack, lot, or storage location.

Inventory increases through:

- purchase;
- harvest on farm, including linked Cut silage/hay events.

Inventory decreases through:

- feed out;
- sale.

Keep feed-out deliberately simple:

- feed type;
- quantity fed;
- date, default today;
- save.

Do not require paddock, herd or feeding location.

Directly editing an inventory balance creates an **Inventory Adjustment** event rather than rewriting historical transactions. The underlying ledger remains auditable.

Feed terminology and exchange fields should align with the New Zealand Farm Data Standards Pasture, Grazing and Feed vocabulary where applicable.

## Edit Farm

Edit Farm is map-related farm configuration and remains visually secondary to operational actions.

### Property editing

Entering Edit Farm does not automatically resize the split layout.

Allow management of properties such as:

- paddock name;
- walk order.

Walk order is used for pasture-cover data entry and is shared with the mobile app. It does not control Current Position wedge/table ordering.

### Geometry editing

Only when the user begins a geometry action should the map expand to become the dominant workspace.

- Paddock area is calculated from mapped geometry and is read-only as a numeric property.
- Changing a boundary recalculates area.
- Current calculations such as Available Feed immediately use the revised area.
- Minor boundary edits preserve paddock identity and history.
- Structural operations such as split/merge create new paddock identities. Retired paddocks retain their historical records rather than copying history arbitrarily to new paddocks.
- Where geometry history is retained, historical calculations should use the area applicable at the historical point in time.

## Export behaviour

In Pasture & Feed Records:

> **What the user filters is what is exported.**

- Pasture export: one row per underlying cover record in the currently filtered set.
- Supplementary Feed export: the currently filtered ledger records.
- Do not export the Current Position wedge or other calculated presentation state as though it were source data.

## Out of scope / future

- Native mobile-app interaction design.
- Third-party cover integrations, although **Integration** is reserved as a future cover source.
- Modelled pasture covers and modelled growth-rate augmentation, although **Modelled** is reserved as future provenance.
- Versioning historical target settings.
- Supplementary-feed lot/stack/location management.
