# Land & Feed Technical and Data Model Guidance

## Purpose

Implementation guidance derived from the agreed Land & Feed design. This document focuses on domain entities, state derivation, invariants, calculations, provenance and edge-case behaviour useful to engineers and AI-assisted implementation.

It is intentionally separate from the user-facing design description so implementation rules do not obscure interaction intent.

## Core architectural principle

**Recorded domain events and observations are the source of truth. Current Position is derived state, not an independently editable datastore.**

This has important consequences:

- corrections to source records recalculate derived state;
- deleting an overriding event allows the next applicable historical record to become effective again;
- historical records remain immutable in meaning even when later state changes;
- UI projections should not become competing sources of truth.

## Suggested domain entities

### Farm

Relevant configuration:

- `pre_grazing_target_kg_dm_ha`
- `post_grazing_residual_kg_dm_ha`

Targets are farm-wide for the current scope and are not versioned for historical display.

### Paddock

Suggested attributes:

- stable paddock ID;
- current name;
- current geometry or reference to geometry version;
- walk order;
- lifecycle status, e.g. active/retired.

Area should be derived from geometry rather than stored as an independently editable user value.

### Paddock geometry version

If historical-area calculations are required, retain effective-dated geometry versions:

- paddock ID;
- geometry;
- calculated area;
- effective from/to.

Minor boundary edits preserve paddock identity. Split/merge operations retire source identities and create new paddock identities.

### FarmWalk

An explicit parent domain event, not a grouping inferred from date.

Suggested fields:

- farm-walk ID;
- farm ID;
- observation date;
- confirmation/status;
- created/updated audit metadata.

Validity rule:

- explicitly confirmed as a farm walk; and
- at least **3 linked paddock cover observations**.

Validity is dynamic if constituent records are edited/deleted. A formerly valid walk can become invalid.

### PastureCoverObservation

Suggested fields:

- observation ID;
- paddock ID;
- observation/effective date;
- cover in kg DM/ha;
- source/provenance;
- optional farm-walk ID;
- optional originating management-event ID;
- created/updated audit metadata.

Every cover should have traceable provenance.

Suggested source enum:

- `WEB`
- `MOBILE_APP`
- `CSV_UPLOAD`
- `GRAZING_OR_CUT`
- future: `INTEGRATION`
- future: `MODELLED`

Do not infer farm-walk membership from source or date. Use the explicit parent relationship.

### PaddockManagementEvent

Event types in current scope:

- `GRAZING`
- `CUT_SILAGE_HAY`
- `MOVE_INTO_ROTATION`
- `MOVE_OUT_OF_ROTATION`

Suggested common fields:

- event ID;
- paddock ID;
- effective date;
- event type;
- audit metadata.

Grazing and Cut silage/hay additionally create/link a resulting `PastureCoverObservation`.

Rotation events do not create or change a cover observation.

### SupplementaryFeedTransaction

Inventory should be ledger-derived by feed type.

Suggested transaction types:

- `PURCHASE`
- `HARVEST`
- `FEED_OUT`
- `SALE`
- `INVENTORY_ADJUSTMENT`

Suggested fields:

- transaction ID;
- farm ID;
- feed type using the applicable sector vocabulary;
- effective date;
- quantity and unit;
- signed inventory effect or transaction direction;
- optional originating paddock-management-event ID;
- audit metadata.

For Cut silage/hay, a single user action can create linked:

1. `PaddockManagementEvent(CUT_SILAGE_HAY)`;
2. post-cut `PastureCoverObservation`;
3. optional `SupplementaryFeedTransaction(HARVEST)`.

These should be linked by IDs/correlation rather than duplicated as unrelated user actions.

## Current Position derivation

### Determine baseline

1. Find all FarmWalk events that currently satisfy validity rules.
2. Select the valid walk with the latest effective observation date.
3. This event is the **Current Position baseline** and the basis for the 10-day freshness rule.

### Establish baseline covers

For each relevant in-rotation paddock:

- if the paddock has an observation linked to the baseline farm walk, that becomes its baseline current cover;
- if it does not, current cover is `null` / unavailable;
- do not carry forward observations from an earlier farm walk or pre-baseline management event.

### Apply cover-producing events

After the baseline date, apply later valid cover-producing events to the relevant paddock in chronological order.

Current cover becomes the latest applicable resulting cover from:

- Grazing;
- Cut silage/hay.

The expected general rule is:

`current_cover = latest valid cover observation that is either part of the latest valid farm walk or occurs after that farm walk as an allowed cover-producing event`

Do not treat arbitrary isolated observations as a normal UI-supported path in the current scope.

### Record correction

If an effective cover record is edited:

- retain its original effective/event date;
- recalculate Current Position;
- do not create a new domain event solely because the user corrected the stored value, although maintain technical audit history as appropriate.

If the latest overriding Grazing/Cut event is deleted:

- recalculate from the remaining valid event history;
- this can cause Current Position to fall back to the baseline farm-walk cover for that paddock.

### Editing the baseline walk

Adding a missing paddock observation to the latest valid farm walk can supply a baseline cover for a paddock that previously had none.

However:

- if that paddock has a later valid Grazing/Cut cover, the later record continues to win;
- editing a farm-walk observation must not overwrite a chronologically later cover-producing event.

### Farm-walk invalidation

If editing/deleting constituent observations lowers a farm walk below 3 paddock cover observations:

1. keep the underlying observations unless the user explicitly deleted them;
2. revoke that event's valid-farm-walk status;
3. select the immediately preceding valid farm walk as the new baseline;
4. rebuild Current Position from that baseline plus applicable later cover-producing events;
5. recompute farm-walk freshness.

This behaviour should be transactionally consistent. Avoid exposing a half-recalculated Current Position.

## Rotation-state interaction

Rotation status should be derived from effective-dated move-in/move-out events.

Rules:

- out-of-rotation paddocks are excluded from the Current Position wedge and whole-farm pasture calculations;
- re-entering rotation does not revive the paddock's historical cover;
- an in-rotation paddock can legitimately have no current cover;
- the UI must distinguish `out_of_rotation` from `in_rotation_no_current_cover`.

This distinction should exist in domain/view models rather than only through map styling.

## Historical Position derivation

Historical Position is a projection of **one selected FarmWalk**, not an as-of temporal reconstruction.

For a selected valid farm walk:

- include only observations explicitly linked to that farm-walk ID;
- do not carry forward older covers;
- do not apply subsequent Grazing/Cut events;
- paddocks without an observation in that walk are treated as unmeasured for that walk;
- presentation uses the farm's current pre/post-grazing target settings.

This intentionally differs from an event-sourced `state_as_of(timestamp)` query.

## Farm-walk freshness

`farm_walk_age_days = today - latest_valid_farm_walk.observation_date`

Warn when:

`farm_walk_age_days > 10`

Individual Grazing/Cut observations do not affect this calculation.

## Available Feed calculation

For a paddock with current cover:

`available_feed_kg_dm = max(0, current_cover_kg_dm_ha - farm.post_grazing_residual_kg_dm_ha) * paddock_area_ha`

Rules:

- use current paddock area for Current Position;
- if historical-area calculations are exposed, use the geometry/area effective for the relevant historical point;
- if current cover is unavailable, available feed is unavailable and the paddock is excluded from aggregate wedge calculations;
- do not represent unavailable as zero.

## Growth-rate calculation

Observed paddock growth rate:

`growth_rate_kg_dm_ha_day = (later_cover - earlier_cover) / days_between`

Eligibility rules:

- both covers refer to the same paddock;
- `days_between > 0`;
- `days_between <= 14`;
- a Grazing or Cut event establishes a new earlier-cover starting point using its resulting post-event cover;
- a new valid farm walk creates a new assessment baseline boundary;
- if a paddock is omitted from the new baseline walk, an observation from before that walk cannot later be reused to derive its current growth rate;
- if there is no eligible earlier observation, growth rate is unavailable, not zero.

Future modelled growth should include explicit provenance and must not silently masquerade as observed/calculated growth.

## Target configuration

For the current scope:

- one farm-wide pre-grazing target;
- one farm-wide post-grazing residual;
- targets are not historically versioned for Historical Position display.

Post-grazing residual is used as:

- the default resulting cover for Grazing;
- the default resulting cover for Cut silage/hay;
- the residual term in Available Feed calculations.

The default can be overridden when recording each Grazing/Cut event. The override is the resulting observation value, not a change to the farm-wide configuration.

## Cover provenance and record context

Keep **provenance** separate from **domain context** where possible.

Examples:

- A farm-walk observation may have source `WEB`, `MOBILE_APP`, or `CSV_UPLOAD`.
- A post-grazing cover has source `GRAZING_OR_CUT` and originating event type `GRAZING`.
- A post-cut cover has source `GRAZING_OR_CUT` and originating event type `CUT_SILAGE_HAY`.

This preserves the agreed simplified display category without losing the semantic difference between grazing and cutting in the domain model.

## Supplementary-feed inventory

### Inventory projection

Maintain one aggregate balance per feed type for this scope.

Conceptually:

`inventory_balance(feed_type) = purchases + harvests + positive_adjustments - feed_out - sales - negative_adjustments`

Use units and feed-type vocabularies aligned to the New Zealand Farm Data Standards where applicable. Normalize units at the domain boundary if multiple input units are accepted.

### Direct inventory editing

A user editing an inventory balance does not rewrite historical transactions.

Instead:

1. calculate the current ledger-derived balance;
2. compare it with the user-entered corrected balance;
3. create an `INVENTORY_ADJUSTMENT` transaction for the difference;
4. default effective date to today;
5. retain auditability of the adjustment.

Example:

- calculated inventory = 20 t DM;
- corrected inventory = 17 t DM;
- create adjustment = -3 t DM.

### Feed out

Current required inputs only:

- feed type;
- quantity;
- effective date, default today.

Do not require paddock, herd, feeding location, stack or lot in this scope.

## Editing and audit behaviour

The Pasture & Feed Records UI exposes corrections, but implementation should distinguish:

- **domain effective date**: when the real-world observation/event occurred;
- **created/updated audit timestamps**: when the system record was created/corrected.

Editing an old event should not make it appear to have occurred on the edit date.

Recommended audit capabilities include:

- created by/at;
- last modified by/at;
- optional immutable change history where platform standards require it.

These audit details need not all be visible in the primary UI.

## Record relationships and referential integrity

Recommended invariants:

- a farm-walk observation references at most one FarmWalk;
- a FarmWalk and its observations belong to the same farm;
- a cover-producing management event has exactly one resulting cover observation for the affected paddock in the current scope;
- deleting/correcting linked records should preserve referential integrity and deterministically trigger projection recalculation;
- linked Cut silage/hay inventory transactions should retain correlation to the originating management event;
- structural paddock split/merge operations must not rewrite historical records to new paddock IDs.

## Sorting and selection projections

These are presentation projections and should not leak into the domain model:

- Current Position wedge/table: sort cover descending;
- farm-walk input: sort by configured walk order;
- CSV import: file-driven input flow;
- map/wedge/table selection: shared UI selection state, not persisted domain state.

## Export

Pasture & Feed Records exports should operate on the underlying filtered query result.

- Pasture: one row per selected/filtered cover observation.
- Supplementary Feed: one row per selected/filtered ledger transaction.
- Export must not substitute calculated Current Position rows for underlying source records.

The implementation rule is: **the active filters define the export dataset**.

## Responsive implementation

Maintain one conceptual state model across responsive breakpoints.

- Wide: resizable map/non-map split.
- Narrow: stack map first, then non-map content.
- Do not implement separate tab-driven navigation solely for small screens.
- State transitions, selected paddock, edit/input mode and Current/Historical Position should survive responsive layout changes.

## Suggested explicit UI/view states

Avoid inferring complex states from component visibility alone. A view model/state machine could explicitly represent at least:

- `CURRENT_POSITION`
- `HISTORICAL_POSITION`
- `FARM_WALK_ENTRY`
- `CSV_IMPORT`
- `SET_TARGETS`
- `EDIT_FARM_PROPERTIES`
- `EDIT_FARM_GEOMETRY`
- `PASTURE_FEED_RECORDS`

Paddock popup state can then nest contextual actions such as Grazing, Cut silage/hay and rotation changes.

## Recalculation triggers

Rebuild affected projections when any of the following changes:

- a FarmWalk is added, corrected, made valid/invalid, or deleted;
- a pasture-cover observation is added, corrected, deleted or moved between valid relationships;
- a Grazing/Cut event or resulting cover is corrected/deleted;
- rotation status changes;
- paddock geometry/area changes;
- pre/post-grazing targets change;
- supplementary-feed transactions are added/corrected/deleted.

Prefer deterministic projection functions that can be re-run from source records over ad-hoc incremental mutations that can drift from history.

## Edge cases worth automated tests

1. New farm walk omits a paddock that had a newer pre-walk grazing cover: paddock becomes no-current-cover.
2. Add a missing cover to latest farm walk after a later grazing event: later grazing cover still wins.
3. Delete latest grazing event: Current Position falls back to applicable baseline farm-walk cover.
4. Edit grazing residual: Current Position reflects corrected value at original event date.
5. Latest farm walk drops below 3 observations: previous valid walk becomes baseline and later events are reapplied.
6. Re-enter rotation after a long absence: no historical cover is resurrected.
7. Historical Position excludes paddocks not observed in the selected walk even if older covers exist.
8. Growth observations >14 days apart: growth rate unavailable.
9. Grazing between two covers: use post-grazing cover as the next growth starting point.
10. Direct feed inventory correction: adjustment transaction is created; past purchase/feed-out records remain unchanged.
11. Cut silage/hay with inventory addition: linked pasture event, cover observation and harvest transaction remain consistent.
12. Geometry-only minor edit: paddock ID and history survive; area-dependent Current Position calculations update.
13. Split/merge: new paddock IDs are created and old records remain attached to retired identities.

## Future extension points

Design schemas/enums so these additions do not require rewriting existing historical semantics:

- third-party cover `INTEGRATION` source;
- `MODELLED` cover source;
- modelled growth-rate inputs with provenance;
- richer supplementary-feed management;
- external API ingestion;
- additional mobile-app behaviours.

Do not implement these future capabilities merely because the model leaves room for them.
