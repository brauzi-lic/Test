---
title: "Land & Feed"
file: "land-and-feed/land-and-feed-prd.md"
purpose: "Define what needs to be built and why for one product feature"
version: 1.0
status: ready for review
last_updated: 2026-12-09
owner: "Blair Smith"

problem: "Held in this PRD (sections 1 and 3); no separate framed-problem file exists yet"

evidence:
  - "land-and-feed/land-and-feed.html (working prototype, primary source of behaviour, rules and calculations; published at https://claude.ai/artifact/2vVNDMdsWEjdM8UeRDrGSK)"
  - "land-and-feed/land-and-feed-technical-guidance-and-business-rules.md"
  - "land-and-feed/land-and-feed-design-description-v2.md"
  - "Land & Feed analytics and customer feedback summary (supplied by product manager, 9 Dec 2026; summarised in section 2.3)"
  - "MINDA Help, Land & Feed collection: https://mindahelp.lic.co.nz/en/collections/19750323-land-feed (current-state behaviour)"

context:
  - "product (1).md (context/product.md: MINDA product context, principles P1–P11, guardrails G1–G7)"
  - "DairyNZ feed values: https://www.dairynz.co.nz/feed/fundamentals/feed-values/ (standard dry matter percentages)"
  - "NZ Farm Data Standards, Pasture, Grazing and Feed, Lists of Valid Values: https://github.com/Datalinker-Org/Farm-Data-Standards/blob/master/Pasture%20Graze%20and%20Feed/PGFDS_Lists-of-Valid-Values.md (feed types)"
  - "users.md (MINDA Users Context v0.1: account types, supported users, permissions, personas)"
  - "context/glossary.md, context/compliance.md (do not exist yet)"
---

# Land & Feed

> Define the product intent, behaviour and boundaries for one feature. This PRD may produce multiple independently implementable Specs. It must define enough product behaviour to guide UX design and specification without prescribing technical implementation.

**Source precedence.** This PRD is the authority for what is built. It was derived from the working prototype (`land-and-feed.html`) and the Land & Feed design description and technical guidance, with current-state MINDA behaviour taken from MINDA Help and the Land & Feed analytics and feedback summary. Where a downstream Spec finds a gap in this PRD, the prototype is the reference for behaviour, rules and calculations, except where this PRD deliberately differs from it (listed below). The prototype is a behavioural reference only; it is not code to reuse and its storage, sample data and styling are not requirements.

**Where this PRD deliberately differs from the prototype.** In each case the PRD wins.

| Topic | Prototype | This PRD |
|---|---|---|
| Farm setup | Starts from a ready-made sample farm; boundaries can only be edited | Paddocks are created by drawing or by uploading a shapefile (FR-107, FR-130–FR-141) |
| Paddocks without boundaries | Every paddock has a boundary | Migrated paddocks work from a typed size until a boundary is added (FR-143–FR-145) |
| Supplementary feed | Seven feed types entered in tonnes of dry matter | NZFDS feed types plus Other, entered in tonnes wet weight with a DM % (FR-090–FR-097) |
| Merge paddocks | Not built | Should (FR-109) |
| Appearance | Its own dark-mode switch and prototype colours | Follows the MINDA design system (FR-112) |
| Farms and access | One farm, no sign-in or permissions | Multiple farms and MINDA permissions (FR-001, FR-120–FR-124, FR-146) |
| Mobile-app covers | Sample data only | Received from the MINDA mobile app (FR-060, FR-061) |
| Map imagery | Generated sample imagery | Real aerial imagery or base map (FR-025) |
| Prototype-only controls | "Sample farm" label, "Reset sample data", data kept in the browser | Not part of the product |

**How to read requirement levels.** **Must** is required for the first release that replaces current MINDA Land & Feed. **Should** is expected in that release unless a documented trade-off removes it. **Could** is desirable and may follow later without breaking the product intent.

**Terms used throughout.**

| Term | Meaning |
|---|---|
| DM | Dry matter: the weight of grass or feed with the water removed. |
| kg DM/ha | Kilograms of dry matter per hectare. The unit for pasture cover and targets. |
| kg DM, t DM | Kilograms or tonnes of dry matter (a total amount). 1 t DM = 1,000 kg DM. |
| Wet weight, DM % | Wet weight is the weight of feed as it is, including water. DM % (dry matter percentage) is the share of that weight that is dry matter. Wet weight × DM % = dry matter. |
| Shapefile | A widely used mapping file format (from Esri) that holds shapes such as paddock boundaries. It is a set of files, normally shared as one zip file. |
| CRS | Coordinate reference system: the system a mapping file uses to place shapes on the Earth, for example NZTM2000 or WGS 84. |
| ha | Hectare (10,000 square metres). |
| Pasture cover | How much grass is in a paddock, in kg DM/ha. |
| Farm walk | An explicit, whole-farm assessment event that records covers for many paddocks on one date. Covers are never grouped into a walk because they share a date or source. |
| Valid farm walk | A farm walk the user explicitly confirmed as a farm walk that has at least 3 paddock covers linked to it. |
| Baseline | The valid farm walk with the latest date. Current Position is built from it. |
| Current Position | The derived, default view of each paddock's current cover and the farm's feed position. It is calculated, never edited directly. |
| Historical Position | A read-only view of one earlier valid farm walk. |
| Pre-grazing target | The cover the farmer aims to graze at. One value per farm. |
| Post-grazing residual | The cover the farmer aims to leave after grazing. One value per farm. |
| In rotation / out of rotation | Whether a paddock is currently part of the grazing round. |
| Feed wedge | A bar chart of paddocks ranked from highest to lowest cover, compared with a target line, used to judge feed surplus or deficit. |
| Supplementary feed | Feed other than standing pasture, such as silage, hay or palm kernel expeller (PKE). |
| Derived view | Something calculated from records (Current Position, growth rate, inventory balance) rather than stored and edited. |
| CSV | Comma-separated values: a simple spreadsheet file format. |
| NZFDS | New Zealand Farm Data Standards: agreed data definitions for New Zealand farming, including a Pasture, Grazing and Feed vocabulary. |
| WCAG | Web Content Accessibility Guidelines, the international accessibility standard. |

## 1. Summary

- **Problem:** Managing day-to-day grazing decisions is unnecessarily complex for many farmers. They need to understand available feed and decide where animals should graze next, but existing tools are often manual, expensive or require ongoing data maintenance. Current MINDA Land & Feed records a lot of pasture data (about 2.5 million covers last season) but gives little back: farmers report having to export to Excel to get insight, corrections are awkward, and the farm is modelled as an image with pins.
- **Users:** Dairy farm owners and decision-makers (primary), and the farm managers and staff who record pasture and feed. Advisers and LIC (Livestock Improvement Corporation) support are secondary.
- **Outcome:** Farmers can see their current pasture position at a glance, trust where every number came from and how fresh it is, act on it in the same place (graze, cut, change rotation), keep a simple supplementary feed inventory, and get their records out easily.
- **Product direction:** A simple, accessible feed management tool that fits naturally inside MINDA, the product dairy farmers and their staff already use. It is centred on a **Current Position** workspace: a paddock map synchronised with a feed wedge, summary figures and a paddock table, all derived from explicit farm walks and paddock events. It is supported by lightweight in-context recording, a read-only Historical Position view, and a separate Pasture & Feed Records area for correction, audit and export.
- **Why now:** Land & Feed is the first feature to test the MINDA Software Factory approach (PRD → Specs → implementation). The target is a release by the **end of February 2027**, which allows the current Land & Feed module within MINDA to be retired and delivers new value to users. A working prototype has settled the core behaviours, business rules and calculations, so they can be specified with confidence.

## 2. Context and evidence

### 2.1 Strategic and product context

MINDA is herd-centric and farm-aware (product context §1.5): farm context such as land and feed is brought in where it improves herd decisions and outcomes. Pasture is the main and cheapest feed in New Zealand dairy systems, so a clear feed position directly supports grazing, conservation and supplement decisions that affect the herd. Land & Feed supports the value architecture as follows:

- **Record:** farm walks, grazing, cutting, rotation changes and supplementary feed movements are captured as explicit, dated, sourced records.
- **Retrieve:** Current Position, Historical Position and Pasture & Feed Records bring the relevant pasture and feed history back into context.
- **Decide:** the map, feed wedge and summary figures make surplus and deficit visible against the farmer's own targets.
- **Act:** grazing, cutting and rotation changes are recorded from the paddock the farmer is looking at.
- **Confirm:** the next farm walk confirms what actually happened, and growth rates are measured from real observations.

Land & Feed must not expand into general farm management (product context §1.5). It deliberately leaves out feed budgeting, mobs, and fertiliser, irrigation, effluent and other-event recording (section 6.2).

No separate framed-problem, evidence-synthesis, glossary or compliance context files exist yet. The problem summary and evidence are therefore held in this PRD (sections 2.3 and 3).

### 2.2 Current state MINDA

Current Land & Feed has six tabs: Farm, Pasture Cover, Fertiliser, Supplementary Feed, Mobs and History (MINDA Help, Land & Feed collection).

| Current-state consideration | What it means for this feature | Evidence |
|---|---|---|
| **What happens today** | **Setup:** the Admin/Owner creates one or more farms, optionally uploads a farm map image (JPG, PNG or GIF), drops a pin per paddock with a name and an optional typed area, and clicks paddocks in sequence to set walk order. **Pasture:** covers are entered manually, uploaded from a spreadsheet or captured in the MINDA mobile app, and produce a feed wedge and a forecast feed wedge. **Paddock Rank** ranks paddocks by production over a chosen date range, using the farm average growth rate where a paddock's own rate can't be calculated. **Events:** pasture cover, grazing (against a mob, with pre- and post-grazing covers), cut silage/hay, fertiliser, effluent, irrigation, feed out (against a mob), other event, and remove from / return to rotation. **Supplementary feed:** an inventory in 11 categories, entered as wet weight with a dry matter percentage, with increase, decrease and remove actions. **Mobs:** free-text groups with a name, animal count and notes. **History:** a log of all events, filtered by date range and event type, with edit, delete and print to PDF. | MINDA Help: Getting to know Land & Feed, Setting up Land & Feed, Farm, Supplementary Feed, Mobs, History |
| **What must be kept the same** | The farmer jobs: assess the farm's pasture, rank paddocks, decide what to graze, manage rotation and conservation, and track supplement stock. Data meaning for pasture cover (kg DM/ha), area (ha), targets and supplementary feed on a dry matter basis. Multiple farms per account. Walk order shared with the mobile app. Covers captured in the mobile app and uploaded from a spreadsheet continue to reach Land & Feed. Out-of-rotation paddocks stay excluded from farm walks. Records can be edited and deleted. Existing customer data is not silently lost. | MINDA Help; product context §3, G1 |
| **What must change or evolve** | Replace image-and-pins and typed areas with real paddock boundaries and calculated area. Make the difference between current, historical, missing and out-of-rotation paddocks explicit. Make farm walks explicit events so Current Position is predictable. Show the source and date of every cover. Make corrections direct (customers want to delete a wrong feed entry rather than enter a decrease). Remove the need to create a mob before a grazing can be recorded. Make it easy to get data out (the biggest feedback theme). Stop substituting the farm average for a missing paddock growth rate; show it as unavailable instead (P10, G4). | Prototype; analytics and feedback summary (section 2.3) |
| **What can go either way** | Nothing material. The choices that could have gone either way were settled during PRD review: farms set up boundaries by drawing or by uploading a shapefile; all pasture history is migrated; supplementary feed uses NZFDS feed types plus Other, with wet-weight entry; printing is a Could; Paddock Rank, the forecast feed wedge, single-paddock covers outside a farm walk, paddock notes and paddock search are out of scope and possible future enhancements; fertiliser, effluent, irrigation, other events and mobs are not rebuilt and their records are not migrated (section 6.2). | MINDA Help; feedback summary; prototype; product-manager decisions |

### 2.3 Supporting evidence

Analytics cover the 2025/26 season (1 June 2025 to 31 May 2026) and the 2026/27 season to date (1 June to 1 December 2026). "Herds" is the unit used in the analytics.

| Evidence | What it establishes | Source |
|---|---|---|
| 2,483,370 pasture covers recorded in 2025/26 and 1,021,866 so far in 2026/27. Use peaks September to November at about 259,000 recordings a month. This season is tracking lower than last. | Pasture cover recording is the core of Land & Feed and is highly seasonal. Declining use adds urgency. | Land & Feed analytics |
| 1,071 herds recorded more than 20 covers last season; 337 so far this season. Nine of the top ten users are corporate farms with multiple farm maps. One farm recorded covers on 296 days last season. | The size of the active base that replacement must retain (baseline for SM-01). Multi-farm use matters. Some farms record individual paddock covers almost daily rather than in whole-farm walks, which the farm-walk baseline model does not serve in this release (section 6.2, AS-08). | Land & Feed analytics |
| Paddock events are recorded far less often than covers. Grazing is the next most recorded, and it requires a mob to be created first. 293 herds added or edited a mob in the last 12 months. | Grazing recording matters but is held back by friction. Supports recording grazing directly from the paddock without mobs. | Land & Feed analytics |
| Supplementary feed: 22 herds with more than 5 records last season, 9 this season. Most common feed is pasture baleage. | Supplementary feed has very low use today. Keep it simple; it should not drive scope or delay release. | Land & Feed analytics |
| Fertiliser: 94 herds with more than 5 records last season, 47 this season. Urea is most common. Fertiliser and effluent are the next most recorded events after grazing. | A real but small group will be affected by not rebuilding fertiliser and effluent recording. Their records are not migrated (MR-009), so this needs clear communication (AS-07). | Land & Feed analytics |
| 555 map images uploaded in the last 12 months. | Farms actively set up and refresh maps, so setup and boundary creation must be easy (FR-107, FR-130–FR-142). | Land & Feed analytics |
| Feedback, engagement theme: export or print paddock rank; printouts cut off; bulk export of covers; seasonal and historical comparison; average cover and growth over time. "Land & Feed is falling behind, and he must extract data to Excel to get insights." | **The biggest gap is output and analysis.** Supports filtered CSV export and Historical Position. Seasonal comparison and Paddock Rank are possible future enhancements (section 6.2). | Land & Feed feedback summary |
| Feedback, recording theme: delete wrong feed entries instead of entering a decrease; record grazing in the mobile app; paddock notes; map zoom and paddock search; edit existing walk order; bulk edit of paddock size; a "cover added" indicator to stop staff duplicating recordings. | Supports direct correction and deletion, map zoom, walk-order editing and calculated area. Paddock notes, paddock search and mobile grazing are possible future enhancements (section 6.2). | Land & Feed feedback summary |
| Feedback, integration theme: demand is low; Aimer is the only explicit request. | Supports deferring third-party integrations. | Land & Feed feedback summary |
| Working prototype iterated with the product manager (3 Dec 2026), with 22 behaviour scenarios checked by hand, and the product-manager decisions made along the way. | The behaviours, rules and calculations are coherent end-to-end. This is design validation by the product manager, not farmer research. | `land-and-feed.html`; technical guidance §20, §22 |
| DairyNZ feed-wedge practice: paddocks ranked by cover against a diagonal line from pre-grazing target to residual. | The wedge follows a convention farmers already know. | Technical guidance §10 |

## 3. Problem and outcome

### 3.1 Problem statement

**Dairy farmers and their staff** need a better way to **understand available feed and decide where animals should graze next** because **existing tools are manual, expensive or need ongoing data upkeep, and today's Land & Feed gives little insight back for the data entered**, resulting in **grazing decisions made without a clear feed picture, and farmers exporting to Excel or giving up on recording**.

### 3.2 Product objective

Give every farm using MINDA a trustworthy, spatial Current Position of pasture and supplementary feed that:

- is based on an explicit, recent farm walk and later paddock events;
- shows clearly what is current, missing, out of rotation or stale;
- lets the farmer act on what they see in the same place; and
- keeps a complete and correctable history,

while replacing the current MINDA Land & Feed module without losing users, or the jobs and data they depend on.

The business outcome is retention, not growth: keeping current users is the proxy for MINDA continuing to offer a viable pasture tool for those who need it. Reversing this season's decline in recording is not a goal of this release.

### 3.3 Success measures

SM-01 is the primary measure and uses the actual baseline from current Land & Feed analytics. An **active farm** is a farm with at least one valid farm walk recorded in the current season (1 June to 31 May).

| ID | Outcome | Metric | Baseline | Target | Measurement method |
|---|---|---|---|---|---|
| SM-01 | **Primary.** Farms continue to use Land & Feed after replacement | Number of herds recording more than 20 pasture covers in a season | 1,071 herds (2025/26 season) | At least 1,071 herds in the first full season after release (2027/28) | Product analytics, same definition as the current Land & Feed analytics; track season-to-date against 337 herds (2026/27 to 1 December) as an early signal |
| SM-02 | Farms keep their pasture position current | % of active farms whose baseline farm walk is 10 days old or less, measured weekly | None (new measure) | 50% during spring (September to November) | Product analytics on baseline walk date per farm |
| SM-03 | Farms can set up without specialist help | % of farms that start drawing or uploading boundaries and have a boundary for every active paddock within 7 days, reported separately for new and migrated farms and for assisted and unassisted setup | None (new measure) | 80% | Product analytics and support records |
| SM-04 | Replacement does not add support burden | Support contacts per 100 active farms about Land & Feed (missing, wrong or confusing pasture or feed figures, setup and migration) | TBD (OQ-02) | No increase on current baseline | Support case tagging |

Usage counts, clicks and recording speed are diagnostic only (product context §6).

## 4. Users and scenarios

### 4.1 Users

Users, account types, permissions and personas are defined in `users.md` (MINDA Users Context) and are not repeated here. Land & Feed follows that file. The points that shape this PRD are:

- **Primary user:** the owner, represented by the **Customer account**, which owns or controls access to herd records and Land & Feed maps and manages permissions for supported users (users.md §1.1). Farm managers may act as authorised decision-makers.
- **Supported users:** anyone the owner has invited, such as farm managers, staff, farm advisers and other rural professionals. They hold a **User account**, own nothing, and have access only through permissions (users.md §2). An adviser can use Land & Feed only if that access has been granted.
- **Permissions:** Land & Feed uses MINDA's existing Land & Feed permission levels: view the land and feed map; view and edit; and view, edit and record (users.md §2.3). Recording paddock events depends on view access. Only the owner, or a user with **Delegated Authority**, can grant access, and only for permissions they hold themselves. Land & Feed does not introduce its own roles or account model.
- **Service state:** a cancelled herd, suspended service or removed permission must not continue to expose Land & Feed data or actions (users.md §1.2).
- **LIC administration users:** support staff use Admin accounts and may act on a customer's behalf within their admin role (users.md §2.4).
- **Personas:** the accountable owner, the farm manager, the recording staff member, the specialist adviser and the LIC support specialist (users.md §3). User stories below name these roles for readability; what a person can actually do is set by their permissions, not their job title.
- **Work in progress:** MINDA's account and permissions model is moving towards an organisation-centric model (users.md intro). Land & Feed must use MINDA's shared access capability so it follows that change rather than fixing today's structure in place (P11).

The MINDA mobile app is a data source rather than a user: it supplies covers captured in the paddock (OQ-01).

### 4.2 User stories and scenarios

| ID | User story or scenario | Importance | Evidence |
|---|---|---|---|
| US-01 | As a farm owner, I want to see every paddock on a map of my farm, shaded by how much grass it has relative to my targets, so that I can see the farm's pasture position at a glance. | Must | Prototype; design v2 "Map" |
| US-02 | As a farm manager, I want a feed wedge ranking paddocks from highest to lowest cover against my target line, so that I can judge surplus or deficit and decide which paddocks to graze next. | Must | Prototype; DairyNZ practice |
| US-03 | As a farm manager, I want to know which farm walk the position is based on and when it gets stale, so that I know how far to trust it. | Must | Prototype; design v2 "Farm-walk freshness" |
| US-04 | As a farm manager, I want to enter a farm walk's covers in walk order, so that I can record the whole-farm assessment quickly. | Must | Prototype |
| US-05 | As a farm manager, I want to import a farm walk from a CSV file, so that covers from a plate meter, spreadsheet or other tool don't need retyping. | Must | Prototype; MINDA Help: Pasture Cover (spreadsheet upload) |
| US-06 | As a farm manager, I want covers I capture in the MINDA mobile app to appear in Land & Feed, so that I don't record them twice. | Must | MINDA Help; current mobile-app capture |
| US-07 | As a farm manager, I want to record a grazing from the paddock on the map, so that the position reflects what the cows just ate. | Must | Prototype |
| US-08 | As a farm manager, I want to record a silage or hay cut and add the harvested feed to my stock in one step, so that pasture and feed stay consistent. | Must | Prototype |
| US-09 | As a farm manager, I want to move paddocks into or out of rotation, so that the position only counts paddocks in the grazing round. | Must | Prototype |
| US-10 | As a farm owner, I want to set my pre-grazing target and post-grazing residual, so that the map, wedge and available feed reflect how I farm. | Must | Prototype |
| US-11 | As a farm owner, I want to see each paddock's cover, area, available feed, growth rate, cover date and source in a table, so that I can check the detail behind the wedge. | Must | Prototype |
| US-12 | As a farm owner, I want to look back at an earlier farm walk exactly as it was recorded, so that I can see how the farm has changed. | Must | Prototype "Historical Position" |
| US-13 | As a farm manager, I want to find, correct and delete pasture records, so that mistakes don't distort the position. | Must | Prototype; product context benefit 6 |
| US-14 | As a farm manager, I want to add covers I missed to an earlier farm walk, so that the walk is complete. | Must | Prototype; product-manager decision 9 Dec 2026 |
| US-15 | As a farm owner, I want to export exactly the records I filtered, so that I can share them with my adviser or use them elsewhere. | Must | Prototype |
| US-16 | As a farm manager, I want to record feed coming in (purchased or grown) and going out (fed or sold) by wet weight, so that I know how much supplement I have of each feed. | Must | Prototype; MINDA Help: Supplementary Feed |
| US-17 | As a farm manager, I want to correct a feed balance after a stocktake without rewriting history, so that the balance is right and still traceable. | Must | Prototype |
| US-18 | As a farm owner, I want to draw my paddock boundaries on a map of my farm, adjust them later, and have area calculated for me, so that area-based figures are accurate. | Must | Prototype; Product-manager decision 9 Dec 2026 |
| US-19 | As a farm owner, I want to rename paddocks and set walk order without losing history, so that the farm model matches reality. | Must | Prototype |
| US-20 | As a farm owner, I want to merge two paddocks into one, so that the map reflects a fence I removed. | Should | Product-manager decision 9 Dec 2026 |
| US-21 | As an existing Land & Feed customer, I want my farm, paddocks, covers, targets and feed records carried across, so that I can keep working without starting again. | Must | Section 3.2; SM-01 |
| US-22 | As an owner, I want the people I have granted Land & Feed access to be able to view, edit or record only as far as their permissions allow, so that staff and advisers have the right access. | Must | users.md §2.3; product context P7, G6 |
| US-23 | As a farm owner, I want to split a paddock in two without losing its history, so that the map reflects a new fence. | Should | Prototype; product-manager decision 9 Dec 2026 |
| US-24 | As a farm owner who already has a mapping file of my paddocks, I want to upload it as a shapefile, so that I don't have to draw every paddock by hand. | Must | Product-manager decision 9 Dec 2026 |
| US-25 | As an existing customer whose paddocks have no mapped boundaries yet, I want to keep using Land & Feed with my existing paddock names and sizes, so that I am not blocked until I have drawn my farm. | Must | Product-manager decision 9 Dec 2026 |
| EC-01 | A new farm walk leaves out a paddock that had a newer grazing cover from before that walk. The paddock has no current cover. | Must | Tech guidance §20 #1 |
| EC-02 | A missing cover is added to the latest walk after a later grazing. The later grazing still sets the current cover. | Must | Tech guidance §20 #2 |
| EC-03 | The latest grazing is deleted. The paddock falls back to its baseline farm-walk cover. | Must | Tech guidance §20 #3 |
| EC-04 | A grazing residual is corrected. Current Position shows the corrected value at the original date. | Must | Tech guidance §20 #4 |
| EC-05 | The baseline farm walk drops below 3 covers. The previous valid walk becomes the baseline, later grazing/cut events are re-applied, the freshness warning is recalculated, and the user is told. | Must | Tech guidance §20 #5 |
| EC-06 | A paddock re-enters rotation after a long absence. No old cover is brought back. | Must | Tech guidance §20 #6 |
| EC-07 | Historical Position for a walk that didn't measure some paddocks shows them as Not measured, even if older covers exist. | Must | Tech guidance §20 #7 |
| EC-08 | Two covers more than 14 days apart give no growth rate. | Must | Tech guidance §20 #8 |
| EC-09 | A grazing between two covers becomes the starting point for the next growth rate. | Must | Tech guidance §20 #9 |
| EC-10 | A grazing on the same date as the baseline walk is treated as after the walk and becomes current. | Must | Tech guidance §20 #14 |
| EC-11 | A grazing dated before the baseline walk is kept as history, does not change Current Position, and the user is told. | Must | Tech guidance §20 #15 |
| EC-12 | Covers are added back to an invalid walk until it has 3 or more. It becomes valid again, and the baseline if it is the latest. | Must | Tech guidance §20 #16 |
| EC-13 | The baseline walk is more than 10 days old and paddocks were grazed since. The freshness warning still shows. | Must | Tech guidance §20 #17 |
| EC-14 | A CSV import has a detected date the user hasn't confirmed. It cannot be saved. | Must | Tech guidance §20 #18 |
| EC-15 | Feed out is more than the stock on hand for that feed type. It is blocked, with a prompt to edit the balance first. | Must | Tech guidance §20 #19 |
| EC-16 | A paddock is out of rotation with an old cover. It is excluded from the wedge, summary figures and grazing area. | Must | Tech guidance §20 #20 |
| EC-17 | A farm has no valid farm walk yet. Current Position says so and asks the user to record one. | Must | Tech guidance §5 |
| EC-18 | A paddock is split. Two new paddocks with no cover replace it; the original is retired and keeps its history. | Should | Tech guidance §20 #13 |
| EC-19 | A mobile-app or CSV submission arrives twice. It is not recorded twice. | Must | NFR-004 |
| EC-20 | A farm walk is saved with a date earlier than the current baseline. It is saved, and the later walk stays as the baseline; the user is told. | Must | Tech guidance §11 |
| EC-21 | A user's permission is removed, or the herd's service is cancelled or suspended. Land & Feed data and actions are no longer available to them. | Must | users.md §1.2 |
| EC-22 | A user with view-only access opens Land & Feed. They can see Current Position, Historical Position and records, and export, but no recording, correction or setup actions are offered. | Must | users.md §2.3 |
| EC-23 | An uploaded shapefile has no coordinate reference system, or one that is not supported. The location is not guessed; the user is told and asked to choose a supported system, and confirms on the preview. | Must | FR-134 |
| EC-24 | An uploaded shapefile contains shapes that are invalid, overlap each other or an existing paddock, or have blank or duplicate names. Each is flagged with a reason before anything is saved, and no invalid shape is imported silently. | Must | FR-136, FR-137 |
| EC-25 | A shapefile is uploaded to a farm that already has paddocks. Matched paddocks keep their identity and history and gain a new boundary; paddocks not in the file are left unchanged. | Must | FR-138 |
| EC-26 | A migrated farm has paddocks with names and typed sizes but no boundaries. The farm walk, wedge, table, recording and records all work using the typed sizes; those paddocks are not on the map; the user is prompted to draw or upload boundaries. | Must | FR-143–FR-145 |

## 5. Product direction

### 5.1 Direction and rationale

**One workspace for the feed decision.** Land & Feed is a contained tool within MINDA. Its default state is **Current Position**: a map of paddocks and a non-map panel (summary figures, feed wedge and paddock table) that stay synchronised. Selecting a paddock anywhere selects it everywhere. A context bar above both says exactly what the position is based on ("Current Position · Based on farm walk: 1 Dec · 25 paddocks") and warns when that walk is stale. On wide screens the map and panel sit side by side; on narrow screens the same content stacks rather than splitting into tabs. *Rationale:* the farmer's job is a decision made by looking at space and ranking together (P1, P5, P6).

**Explicit farm walks drive the position.** Current Position is derived from the latest valid farm walk plus later Grazing and Cut silage/hay events, never from covers that happen to share a date, and never by carrying old covers forward. A paddock with no current cover is shown as *unknown*, never as low or zero. *Rationale:* predictable, explainable figures are what make the position trustworthy (P5, P10, G1).

**Record where you look.** Grazing, cutting and rotation changes are recorded from the paddock's popup in Current Position. Farm walk, CSV import and targets are the three primary actions in the panel. After saving, the user stays in place and everything updates immediately. *Rationale:* shortens the distance between seeing and acting (product context §2.4).

**Records are the truth, views are calculated.** Every derived figure (current cover, growth rate, available feed, wedge, summary figures, inventory balances) is recalculated from records. Correcting or deleting a record recalculates everything that depends on it. Corrections keep the date the thing happened and leave an audit trail. Inventory corrections add a Balance edit record rather than rewriting history. *Rationale:* farmer control of their data and easy correction (benefit 6, P10).

**Separate operational and archive spaces.** Correction, filtering, export and the supplementary feed ledger live in **Pasture & Feed Records**, which feels like moving to a management area. Historical Position is a clearly marked read-only view. *Rationale:* keeps the day-to-day workspace simple without hiding history (P5).

**Spatial by default, not spatial only.** Paddocks are real boundaries, and area is calculated from them. Boundary changes are versioned by date so older walks keep their original areas. Splitting creates new paddocks and retires the old one without moving history. Existing customers arrive with paddock names and typed sizes but no boundaries; they can keep using Land & Feed without a map, and are prompted to draw or upload boundaries to get the most out of it.

**Focused scope.** Land & Feed shows the pasture and supplement position. It does not budget feed, prescribe grazing or replace specialist tools (section 6.2).

### 5.2 Product principles

| Principle | Application to this feature |
|---|---|
| P1 Start with the farmer outcome | Scope is limited to what helps the farmer know their pasture position and act on it; mobs and fertiliser, irrigation, effluent and other-event recording are not rebuilt. |
| P2 Domain meaning over legacy screens | Keep the meaning of covers, targets, walk order and feed stock; replace the image-and-pins model and current screen structure. |
| P4 Use what MINDA already knows | Area is calculated from boundaries wherever they exist; migrated typed sizes are reused, not re-asked. Grazing and cut covers default to the farm residual. Harvest quantity is pre-filled with an estimate. Walk dates in CSV files are detected and proposed. Mobile-app covers arrive without re-entry. |
| P5 Make the next step clear | Show the baseline walk, freshness warnings, how many paddocks the wedge excludes, partial-walk warnings, and what happened when a correction changes the baseline. Never show unknown as zero. |
| P6 Fit the farm context | Responsive layout that stacks on phones; in-paddock and offline capture stay in the mobile app. |
| P7 Decision-maker first, role-aware | Designed for the owner and authorised decision-makers first. Supported users see and do only what their MINDA permissions allow (users.md §2.3). |
| P10 Label information by type | Each cover shows its source (Web, Mobile app, CSV upload, Grazing or Cut) and record context; Historical Position is labelled as historical; estimates (harvest quantity) are only starting values; future modelled data must stay distinguishable. |
| P11 Reuse shared capabilities | Use MINDA's shared farm context, access control, design system and export patterns rather than building Land & Feed-specific versions. |
| G1 / G2 | Calculations and rules in this PRD come from the prototype and recognised practice; any change to them goes back through PRD review. |

## 6. Scope

### 6.1 In scope

- Current Position workspace: context bar, freshness warning, map, summary figures, feed wedge and paddock table, all synchronised.
- Farm walk entry on the web (manual), including partial walks.
- Farm walk import from CSV.
- Receiving farm-walk covers captured in the MINDA mobile app (the data, not the mobile experience).
- Paddock events from the map: Record grazing, Cut silage/hay (with optional harvested feed), Move into rotation, Move out of rotation.
- Farm-wide pre-grazing target and post-grazing residual.
- Growth rate per paddock and available feed per paddock.
- Historical Position (read-only view of any valid farm walk).
- Pasture & Feed Records: pasture record list, farm walk list, filters, correction, deletion, adding missing covers to a walk, CSV export.
- Supplementary feed inventory: feed types and categories from the New Zealand Farm Data Standards plus a free-text Other category, entered by wet weight, with a dry matter percentage per feed; Feed in, Feed out, Balance edit; balances per feed; filters; CSV export.
- Edit farm: paddock names, walk order, boundary editing with calculated area, retired paddocks list; splitting and merging paddocks (Should).
- Farm setup: creating paddocks by **drawing** them on the map and by **uploading a shapefile** of existing paddock boundaries (both Must), with validation and a preview before saving.
- Multiple farms per user with a farm selector, and access governed by MINDA's existing Land & Feed permissions (users.md).
- Audit history of who created, corrected and deleted records (Should).
- Migration of current Land & Feed farms, paddocks, pasture covers, targets, grazing, cut and rotation records, walk order, supplementary feed and access (section 7.3).
- Responsive web experience that follows the MINDA design system, including whatever MINDA does for light and dark appearance.

### 6.2 Out of scope

| Item | Why it is outside this PRD |
|---|---|
| Native mobile-app capture experience and offline in-paddock recording | Provided by the MINDA mobile app. Land & Feed only receives its covers. |
| Feed budgeting, ration formulation, financial optimisation | Beyond the core feed-position decision; specialist tools exist (P1, product context §1.5). |
| Showing feed demand alongside feed supply | A possible future enhancement that would tie Land & Feed more closely into MINDA by using the shared Segmentation and Groups capability (in place of mobs) to estimate what the herd needs. Not under active consideration now. |
| Automated or prescriptive grazing recommendations | Land & Feed shows the position; the farmer decides (P8, G4). |
| Modelled or forecast pasture covers, modelled growth rates, gap filling | Deferred; not in the prototype. The `Modelled` source is reserved so they can be added later, clearly labelled (P10). |
| Paddock Rank (ranking paddocks by pasture grown over a date range) and the forecast feed wedge | In current Land & Feed but not in the prototype. Product-manager decision (9 Dec 2026): out of scope; possible future enhancement. Existing users lose these when the old module is retired, so this needs clear communication (AS-07). |
| Single-paddock pasture covers recorded outside a farm walk | Current Position is built only from farm walks and Grazing or Cut events. Product-manager decision (9 Dec 2026): out of scope; possible future enhancement. Farms that record covers paddock by paddock would need to record them as farm walks of at least 3 paddocks (AS-08). |
| Paddock notes and type-in paddock search | Requested in customer feedback but not in the prototype. Product-manager decision (9 Dec 2026): out of scope; possible future enhancement. |
| Regional benchmarking and same-period-last-season comparison | Deferred pending a data source and comparability rules. Historical Position covers looking back at past walks. |
| Notifications and alerts (stale data, predicted feed gap) | Deferred. The in-app freshness warning covers the core need. |
| Third-party integrations and external APIs (for example Aimer, Pasture.io, FarmIQ, measurement devices) | Deferred. The `Integration` source is reserved and data should align to NZFDS so this can be added later. |
| Versioned (effective-dated) targets | Prototype decision: targets are a single current value and Historical Position uses today's targets. |
| Supplementary feed by stack, lot or storage location; counting feed in bales or other units | Inventory is per feed, in tonnes wet weight with a dry matter percentage. |
| **Not rebuilt: fertiliser, effluent, irrigation and "other event" recording, and mobs** | Product-manager decision 9 Dec 2026. These parts of current Land & Feed are not rebuilt. New recording of them is not available in the new Land & Feed. Mobs could return later through MINDA Groups if validated. |
| **Existing records for the areas not rebuilt** (fertiliser, effluent, irrigation, other events, mobs, and the mob attached to a grazing or feed-out record) | Product-manager decision 9 Dec 2026. These records are **not migrated**, and are **not available read-only or as an export from the new build**. How, or whether, customers can access them once the current module is retired is outside this PRD. |
| General event-history (diary) browser | Not rebuilt as a standalone feature. Pasture & Feed Records provides the history for the record types that are in scope. |
| Source of aerial imagery or base map | An implementation question to be detailed in the relevant Spec with engineering input. The PRD only requires that paddocks can be seen and drawn against the real farm. |
| A Land & Feed-specific dark-mode switch | Appearance follows whatever MINDA does (FR-112). |
| Pixel-level design and technical architecture | Belong in design and downstream Specs. |

## 7. Product requirements

### 7.1 Functional requirements

**Farm context and Current Position**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-001 | The user can choose between farms they are authorised for, and the active farm is always visible. All views, calculations, records and exports are scoped to the active farm. | Must | US-22; MINDA Help (multiple farms per account) |
| FR-146 | The owner (Customer account) can add a farm by giving it a name, and can have more than one farm. As today, only the owner can add a farm. A new farm starts with no paddocks. | Must | US-18; MINDA Help: Setting up Land & Feed; users.md §1.1 |
| FR-002 | Current Position is the default view when Land & Feed opens. | Must | US-01 |
| FR-003 | A context bar above the map and panel shows "Current Position · Based on farm walk: *date* · *n* paddocks", where *n* is the number of covers in the baseline walk. | Must | US-03; P5 |
| FR-004 | The baseline is the valid farm walk with the latest date. If two valid walks share that date, the most recently created is the baseline. | Must | US-03 |
| FR-005 | A farm walk is valid only when the user explicitly confirmed it as a farm walk and it has at least 3 linked covers. Validity is recalculated whenever covers are added to or removed from it. | Must | EC-05, EC-12 |
| FR-006 | A freshness warning appears when the baseline walk is more than 10 days old (today minus the walk date is 11 or more). Grazing and cut events do not reset it. | Must | US-03; EC-13 |
| FR-007 | When there is no valid farm walk, Current Position says "No valid farm walk yet" and prompts the user to record one. | Must | EC-17 |
| FR-008 | Each active paddock is in exactly one of three states, each shown distinctly: *has a current cover*, *in rotation with no current cover* (unknown, not low), or *out of rotation*. | Must | P5, P10 |
| FR-009 | An in-rotation paddock's current cover is the latest of: its cover in the baseline walk, and covers from Grazing or Cut silage/hay events dated on or after the baseline walk date. Covers dated before the paddock's most recent move into rotation are ignored. | Must | EC-01, EC-06 |
| FR-010 | When candidate covers share a date, a Grazing or Cut cover beats the farm-walk cover; if still tied, the most recently created record wins. | Must | EC-10 |
| FR-011 | Covers from earlier farm walks are never carried forward, and covers from walks that are not valid are never used for Current Position. | Must | EC-01 |
| FR-012 | A paddock's growth rate is (this cover − earlier cover) ÷ days between them, in kg DM/ha/day. The earlier cover is the most recent cover for that paddock dated before it, from valid farm walks or grazing/cut events, ignoring anything before the paddock's latest move into rotation. | Must | US-11; EC-09 |
| FR-013 | Growth rate is unavailable when the gap is 0 days or more than 14 days, when there is no earlier cover, or when the current cover came from a Grazing or Cut event. Unavailable is shown as "n/a" or "—", never as zero. Where available, the number of days it was measured over is shown. | Must | EC-08; P10 |
| FR-014 | Available feed per paddock = max(0, current cover − post-grazing residual) × current paddock area, in kg DM. It is unavailable (not zero) when there is no current cover. | Must | US-11 |
| FR-015 | Three summary figures appear above the wedge: Average cover (area-weighted across wedge paddocks), Average growth (area-weighted across wedge paddocks that have a growth rate, "—" if none) and Grazing area (total area of in-rotation paddocks, with a count of out-of-rotation paddocks). | Must | US-02 |
| FR-016 | All derived values update immediately after any record is added, corrected or deleted, and the user never sees a partly updated position. | Must | P5 |

**Map**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-020 | The map shows every active paddock that has a boundary, with its name and either its current cover or a status word ("No cover", "Out", "Not measured"). | Must | US-01 |
| FR-021 | Paddock shading reflects current targets: at or below residual is alert orange with a ▼ marker and stronger outline; between residual and pre-grazing target is a smooth gradient from pale to mid green; above target the gradient continues to dark green at target + 800 kg DM/ha, with a ▲ marker at or beyond that; no current cover is neutral grey with a dashed outline; out of rotation is hatched. | Must | US-01 |
| FR-022 | No state relies on colour alone: markers, text and outline styles distinguish alert, unknown and out-of-rotation states. | Must | NFR-003 |
| FR-023 | A legend explains the alert colour, the gradient (labelled with the residual, target and target + 800 values), no cover and out of rotation. | Must | US-01 |
| FR-024 | The user can zoom (buttons and mouse wheel) from the whole farm up to at least 6×, pan when zoomed, and return to the whole farm in one action. | Should | US-01 |
| FR-025 | Paddocks are shown over aerial imagery (or an equivalent base map) of the real farm, with shading semi-transparent so the imagery shows through. The imagery source is decided in the Spec. | Must | US-01, US-18; needed for drawing boundaries |
| FR-026 | Selecting a paddock on the map opens its popup and highlights its wedge bar and table row; on wide screens the panel scrolls to bring the wedge into view. Selecting a bar or row selects the paddock without changing scroll position. | Must | US-01, US-02 |
| FR-027 | The paddock popup shows name, area, current cover, cover date with record context and source, rotation status with its effective date, and growth rate with days measured over when available. | Must | US-11; P10 |

**Feed wedge and table**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-030 | The wedge includes only in-rotation paddocks with a current cover, sorted highest to lowest. | Must | US-02 |
| FR-031 | The wedge states how many in-rotation paddocks are shown and excluded, for example "25 of 28 in-rotation paddocks shown · 3 excluded: no current cover". | Must | P5 |
| FR-032 | The wedge shows a diagonal target line from the pre-grazing target at the left of the first bar to the post-grazing residual at the right of the last bar, labelled at both ends, with a one-line explanation that bars above suggest surplus and below suggest deficit. | Must | US-02; DairyNZ practice |
| FR-033 | The vertical scale runs from 0 to the larger of (pre-grazing target + 300) or the highest cover, rounded up to the next 500 kg DM/ha. Bars use the map's colour scale, and the selected paddock's bar is outlined. | Should | US-02 |
| FR-034 | The paddock table has columns, in order: Paddock, Current cover, Area, Available feed, Growth rate, Cover date, Cover source. Default order matches the wedge; any column can be re-sorted. | Must | US-11 |
| FR-035 | Below the wedge paddocks, the table lists "In rotation · no current cover" and "Out of rotation" groups in walk order, so every paddock can be selected. | Must | US-11; P5 |
| FR-036 | The Current Position table is read-only; corrections are made in Pasture & Feed Records. | Must | P5 |
| FR-037 | The wedge has an accessible text or table equivalent. | Must | NFR-003 |

**Recording from the paddock**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-040 | In Current Position, an in-rotation paddock's popup offers Record grazing and Cut silage/hay; every paddock's popup offers Move into or Move out of rotation as applicable. | Must | US-07, US-08, US-09 |
| FR-041 | All recording dates default to today and cannot be in the future. | Must | Prototype |
| FR-042 | Record grazing takes a date and a post-grazing cover (default: the farm residual; valid range 300–6,000 kg DM/ha). Saving creates a Grazing event and its linked cover with source "Grazing or Cut". Changing the cover here does not change the farm residual. | Must | US-07 |
| FR-043 | Cut silage/hay takes a date, a post-cut cover (as for grazing) and an option, ticked by default, to add harvested feed to the supplementary feed inventory: the feed type (from the Silage or Hay category) and a quantity in tonnes wet weight greater than 0. | Must | US-08 |
| FR-044 | The harvested quantity is pre-filled with an editable estimate. Dry matter harvested is estimated as (current cover − residual) × area × 0.7, then converted to wet weight using the chosen feed type's DM %. The estimate is only a starting value. | Should | US-08; P4 |
| FR-045 | One Cut silage/hay save creates the cut event, its cover and (if chosen) a "Feed in · Grown on farm" record, all linked, saved together or not at all. | Must | US-08; NFR-004 |
| FR-046 | Rotation changes take an effective date. Moving out of rotation does not create or change a cover. Moving into rotation does not bring back an old cover; the paddock has no current cover until a later walk or grazing/cut. A paddock with no rotation events is in rotation. Status comes from the latest rotation event dated on or before today. | Must | US-09; EC-06, EC-16 |
| FR-047 | After a save the user stays in Current Position, the popup returns to its summary, the map, wedge, table and figures update, and a short confirmation appears. No page change or refresh is needed. | Must | P5 |
| FR-048 | When a grazing or cut is dated before the baseline walk, it is saved as history and the user is told it does not change Current Position. | Must | EC-11 |

**Farm walk entry and import**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-050 | Farm walk, Import CSV and Set targets are the primary actions in the panel. Each uses the panel as its working area until saved or cancelled; while one is open, the View selector is disabled. | Must | US-04, US-05, US-10 |
| FR-051 | Manual farm walk entry lists in-rotation paddocks in walk order with name and area, without showing earlier covers. The date defaults to today and cannot be in the future. | Must | US-04 |
| FR-052 | Focusing a cover entry highlights that paddock on the map. | Should | US-04 |
| FR-053 | Each cover must be 300–6,000 kg DM/ha, flagged inline when out of range. Blank entries are allowed (partial walk). At least 3 covers are required to save. | Must | US-04; FR-005 |
| FR-054 | Before saving, the user sees how many in-rotation paddocks will have no current cover after the walk, and must confirm "These covers are a farm walk". | Must | P5; EC-01 |
| FR-055 | Saved manual covers have source "Web". If the walk date is before the current baseline, the walk is saved and the user is told the later walk stays as the baseline. | Must | EC-20 |
| FR-056 | CSV import accepts a file by choosing, dragging and dropping, or using a sample file. It finds the header row containing "paddock" and "cover" (any capitalisation), or else treats column 1 as paddock and column 2 as cover. | Must | US-05 |
| FR-057 | CSV import detects a walk date (from a value next to a "date" label above the header, or the first readable value in a Date column; formats YYYY-MM-DD, day-first D/M/YYYY with "/", "." or "-", and "3 Dec 2026"). A detected date is only proposed: the user must confirm the walk date separately before saving. | Must | US-05; EC-14 |
| FR-058 | CSV import matches paddocks by exact name or by number with or without a prefix ("12", "P12", "Pdk 12"), and shows a review table of every row with the paddock as written, matched paddock, cover and status: Will import, or Skipped (unknown paddock, out of rotation, cover not valid, or duplicate, where the first row for a paddock wins). | Must | US-05 |
| FR-059 | CSV import applies the same minimum-covers, partial-walk warning and farm-walk confirmation rules as manual entry. Saved covers have source "CSV upload". | Must | US-05 |
| FR-060 | Farm-walk covers captured in the MINDA mobile app are received as a farm walk for the matching farm and paddocks, with source "Mobile app", and then follow the same validity and baseline rules. A farm walk submitted from the mobile app counts as explicitly confirmed. How the mobile app identifies a farm walk is open (OQ-01). | Must | US-06 |
| FR-061 | Mobile-app and CSV submissions are recorded once only: a repeated submission does not create duplicate covers or walks, and a failed submission is visible rather than silently lost. | Must | EC-19 |

**Targets**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-065 | The user can set a farm-wide pre-grazing target (1,000–6,000 kg DM/ha) and post-grazing residual (500–4,000 kg DM/ha, lower than the pre-grazing target). | Must | US-10 |
| FR-066 | Changing targets updates map shading, the wedge line, the default grazing/cut cover and available feed, and never changes recorded covers. | Must | US-10 |

**Historical Position**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-070 | A View selector lists Current Position and every valid farm walk with its date and number of paddocks measured. | Must | US-12 |
| FR-071 | Historical Position shows only the selected walk's covers. Unmeasured paddocks that existed on that date show "Not measured"; paddocks out of rotation on that date show as out of rotation. Older covers are not carried forward and later events are not applied. | Must | EC-07 |
| FR-072 | Historical Position uses the paddock areas that applied on the walk date (from the boundary in place then, or the typed size where there was no boundary), and so the available feed,, and today's targets. Growth rate follows the same rules as FR-012/FR-013. | Must | US-12 |
| FR-073 | Historical Position is clearly marked and read-only: label "Historical Position · Farm walk: *date* · *n* paddocks measured · *m* not measured", a read-only note, a Back to Current Position action, no recording actions, and Edit farm hidden. Pasture & Feed Records stays available. | Must | P5, P10 |

**Pasture & Feed Records: pasture**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-080 | Pasture & Feed Records is a separate management area reached from Current Position, with a Back to Current Position action and two tabs: Pasture and Supplementary Feed. | Must | US-13 |
| FR-081 | The Pasture tab lists one row per cover record: Date, Paddock (marked if retired), Cover, Source, and Record context (Farm walk, Farm walk (not valid), Grazing or Cut silage/hay). | Must | US-13; P10 |
| FR-082 | A summary lists every farm walk with its date, number of covers, source, Valid / Not valid status, and which one is the current baseline. | Must | US-13 |
| FR-083 | Records can be filtered by date range, record type and paddock (including retired paddocks). | Must | US-13 |
| FR-084 | The user can correct a cover value (300–6,000). The record keeps its original date and Current Position recalculates. | Must | US-13; EC-04 |
| FR-085 | The user can correct the date of a Grazing or Cut record, which also moves its event and any linked harvest record. Farm-walk covers always take the walk's date. | Must | US-13 |
| FR-086 | Deleting a Grazing or Cut cover (after confirmation) also deletes its event and any linked harvest record, and the paddock falls back to the next applicable cover. | Must | EC-03 |
| FR-087 | Deleting a farm-walk cover (after confirmation) removes it from the walk without deleting the walk. If the baseline walk drops below 3 covers, Current Position is rebuilt from the previous valid walk plus later grazing/cut events, the freshness warning is recalculated, and the user is told. | Must | EC-05 |
| FR-088 | The user can add missing covers (source "Web") to an existing farm walk for paddocks that existed then but have no cover in it. Where a paddock has a later grazing/cut, the user is told that later record still sets its current cover. Adding covers can make an invalid walk valid. | Must | US-14; EC-02, EC-12 |
| FR-089 | Export produces a CSV of exactly the filtered cover records (Date, Paddock, Cover, Source, Record, Farm walk ID, Event ID), shows how many records will export, and never exports calculated Current Position values as if they were records. | Must | US-15 |

**Pasture & Feed Records: supplementary feed**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-090 | The Supplementary Feed tab shows the farm's feed inventory by feed type, grouped into the NZFDS Feed Type categories: Grains, Straws, Green feeds, Processed, Silage, Vegetable/Fruit and Hay, plus an **Other** category. For each feed type held it shows the name, quantity on hand in tonnes wet weight, the DM %, and the resulting dry matter. | Must | US-16; NZFDS Pasture, Grazing and Feed: Feed Type; product-manager decision 9 Dec 2026 |
| FR-091 | Feed types are the NZFDS Feed Type valid values (for example Pasture silage, Baleage, Maize silage, Pasture hay, Palm Kernel Extract, Barley grain). In addition, the user can record a feed under an **Other** category by typing its name as free text. Each feed has a DM %, shown to the user. Industry-standard values from DairyNZ's published feed values are the intended source; the exact value for each feed type, the value for Other feeds, and whether a farmer can override a value are open (OQ-03). | Must | US-16; DairyNZ feed values; P4, P10; product-manager decision 9 Dec 2026 |
| FR-092 | The user records Feed in (source: Purchased or Grown on farm) or Feed out (destination: Fed on farm or Sold) against a feed, with a quantity in tonnes wet weight greater than 0, date (default today, not in the future) and optional notes. Dry matter is derived as wet weight × DM %. No paddock, mob or location is required. | Must | US-16 |
| FR-093 | Feed out cannot exceed the quantity on hand for that feed; the user is told to edit the balance first if stock is really higher. | Must | EC-15 |
| FR-094 | Edit balance lets the user type the correct quantity on hand; the difference is saved as a Balance edit record dated today with a note (for example "Balance edited from 7.8 to 6.0 t"). Past records are not changed. | Must | US-17 |
| FR-095 | Harvest records created by a Cut silage/hay show their link (for example "Grown on farm · Cut silage/hay, Paddock 14"). | Must | US-08; P10 |
| FR-096 | The records table shows Date, Record, Source / destination, Feed, Quantity (± tonnes wet weight, with dry matter) and Notes; records can be deleted after confirmation and balances recalculate. A feed with no quantity on hand can be removed from the inventory without deleting its records. | Must | US-16; feedback: delete wrong entries |
| FR-097 | Feed records can be filtered by date range, feed type or category, and record (all feed in, purchased, grown on farm, all feed out, fed on farm, sold, balance edits), and exactly the filtered set exported to CSV (Date, Record, Source / destination, Feed, Category, Quantity in tonnes wet weight, DM %, Dry matter, Linked paddock event, Notes). | Must | US-15 |

**Edit farm**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-100 | Edit farm is a secondary action from the map. It lists paddocks with editable name (not blank, unique among active paddocks), walk order (move up/down) and read-only area. | Must | US-19 |
| FR-101 | Walk order controls farm-walk entry order and is shared with the mobile app; it does not affect wedge or table order. | Must | US-19; US-06 |
| FR-102 | The user can edit paddock boundaries on the map by dragging corners; shared corners move together so fences stay joined. Area updates live and is calculated, not typed. | Must | US-18 |
| FR-103 | A boundary edit keeps the paddock and its history and takes effect from today; Current Position uses the new area, and older walks keep the area that applied at the time. | Must | US-18 |
| FR-104 | The user can split a paddock (left/right or top/bottom). This retires the original, which keeps all its history, and creates two new paddocks (for example 8a and 8b) in rotation with no cover, in the original's walk-order position. | Should | US-23; EC-18 |
| FR-105 | Retired paddocks are listed separately with their retirement date and number of records kept. | Should | US-19 |
| FR-106 | Boundary editing enlarges the map as the main workspace and returns to the previous layout when done. | Could | US-18 |
| FR-107 | A farm's paddocks can be set up, without specialist help, by drawing them, by uploading a shapefile, or a mix of both. Either method can also be used later to add paddocks or replace boundaries. | Must | US-18, US-24; SM-03 |
| FR-108 | The user can add a new paddock (by drawing or upload) and retire a paddock that no longer exists. A retired paddock leaves Current Position, farm walk entry and the walk order, keeps all its records, and still appears in the farm walks it was part of and in Pasture & Feed Records. Paddocks are never deleted. | Must | US-19; DR-006, DR-008 |
| FR-109 | The user can merge paddocks, which retires the originals (keeping their history) and creates one new paddock with no cover. | Should | US-20 |

**Farm setup: drawing boundaries**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-130 | The user can draw a new paddock on the map as a closed shape by placing corner points over the farm imagery, and give it a name. Area is calculated and shown while drawing. | Must | US-18 |
| FR-131 | While drawing or editing, points snap to the corners and edges of neighbouring paddocks so shared fences join without gaps or overlaps. | Should | US-18 |
| FR-132 | A drawn or edited boundary must have at least 3 corners, must not cross itself, and must not overlap another active paddock. Problems are shown as the user draws, and an invalid boundary cannot be saved. | Must | US-18; DR-007 |
| FR-142 | New paddocks created by drawing or upload are in rotation, have no cover, and are added to the end of the walk order for the user to reorder. | Must | US-18, US-24 |

**Farms without mapped boundaries**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-143 | A migrated paddock that has no boundary uses its migrated typed size as its area, shown as a typed size rather than a calculated one. Everything that does not need a map works for it: farm walk entry, CSV import, the wedge, the table, summary figures, available feed, Historical Position and records. Its details and recording actions (grazing, cut, rotation) are reachable from the table and wedge. A paddock with neither a boundary nor a typed size shows area-based figures as unavailable. | Must | US-25; EC-26; P10 |
| FR-144 | Where any active paddocks have no boundary, Land & Feed prompts the user to draw or upload boundaries to get the most out of the product, saying how many paddocks are affected. The prompt does not block use and can be dismissed. A farm with no boundaries at all sees this prompt in place of the map. A farm with no paddocks yet is guided straight to drawing or uploading them. | Must | US-25; P5 |
| FR-145 | When a boundary is drawn or uploaded for such a paddock, the paddock keeps its identity and history, and its area is calculated from the boundary from that date. Earlier farm walks keep the typed size that applied at the time. A typed size cannot be edited in the new Land & Feed; a boundary is the way to change area. New paddocks are always created with a boundary. | Must | US-25; DR-006, DR-007 |

**Farm setup: uploading a shapefile**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-133 | The user can upload a shapefile as a single zip file containing at least the .shp, .shx and .dbf files, and normally the .prj file that states its coordinate reference system. Only area shapes (polygons, including multi-part polygons) are accepted. | Must | US-24 |
| FR-134 | The coordinate reference system is read from the file. At minimum NZTM2000 (EPSG:2193), NZGD2000 (EPSG:4167) and WGS 84 (EPSG:4326) are supported. If it is missing or unsupported, the location is never guessed silently: the user is told, can choose a supported system, and confirms the result on the preview. | Must | EC-23 |
| FR-135 | Before anything is saved, the user sees a preview of the uploaded shapes on the map over the farm imagery, with the number of paddocks and total area. Nothing is created or changed until the user confirms. Cancelling leaves the farm unchanged. | Must | US-24; P5 |
| FR-136 | The user chooses which column in the file holds the paddock name and sees the resulting names in the preview. Blank and duplicate names are flagged and must be fixed (or the shape excluded) before saving. | Must | EC-24; FR-100 |
| FR-137 | Each shape is listed as Will import or flagged with a plain-language reason: not an area shape, empty, invalid or self-crossing, overlapping another shape or an existing paddock, an exact duplicate, an implausible area, or far from the rest of the farm or outside New Zealand. The user can exclude flagged shapes and import the rest. No flagged shape is imported silently. | Must | EC-24 |
| FR-138 | When the farm already has paddocks, the user can match uploaded shapes to existing paddocks (suggested by name). A matched paddock keeps its identity and history and gains a new boundary effective from today. Unmatched shapes become new paddocks. Existing paddocks not in the file are left unchanged and are never retired automatically. | Must | EC-25; DR-006, DR-007 |
| FR-139 | A file that cannot be read, is missing required parts, or exceeds the published limits on file size or number of shapes is rejected with a message that says what is wrong and what to do. Limits are set in the Spec (OQ-04). | Must | US-24; P5 |
| FR-140 | Paddock area is always calculated from the uploaded shape; any area value in the file is not used. After import, boundaries can be edited in the same way as drawn ones. | Must | FR-102; DR-007 |
| FR-141 | GeoJSON and KML/KMZ files are accepted with the same preview, naming, validation and matching rules. | Could | US-24 |

**Layout and appearance**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-110 | On wide screens the map and panel sit side by side with a divider that can be dragged or moved by keyboard, and the position is remembered. On narrow screens the context bar, map (with popup beneath) and panel stack vertically. | Must | P6 |
| FR-111 | Primary actions (Farm walk, Import CSV, Set targets) look clearly different from secondary actions (Edit farm, Pasture & Feed Records). | Should | P5 |
| FR-112 | Visual style follows the MINDA design system, including whatever MINDA does for light and dark appearance. Land & Feed has no appearance switch of its own. | Must | P11; Product-manager decision 9 Dec 2026 |

**Access and permissions**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-120 | Access to Land & Feed is governed by MINDA's existing permission levels for the land and feed map (view; view and edit; view, edit and record), as defined in users.md §2.3. Land & Feed has no separate roles, logins or invitation process. | Must | US-22; users.md §2.3; P11 |
| FR-121 | Each Land & Feed action is available only to users whose permission level allows it, and actions a user cannot perform are not offered. **View:** see everything and export. **View and edit:** also record farm walks (manual and CSV), grazing, cuts, rotation changes and supplementary feed, and correct or delete records. **View, edit and record:** also farm setup (drawing, shapefile upload, names, walk order, add and retire, split and merge) and setting targets. | Must | EC-22; product-manager decision 9 Dec 2026 |
| FR-122 | A user with view access can see Current Position, Historical Position and Pasture & Feed Records, and can export, but cannot record, correct, delete or change farm setup or targets. | Must | EC-22 |
| FR-123 | When a permission is removed, or a herd's service is cancelled or suspended, Land & Feed data and actions stop being available to the affected users. | Must | EC-21; users.md §1.2 |
| FR-124 | LIC Admin users can support a customer in Land & Feed within their admin role, and that access is logged. | Must | users.md §2.4; NFR-002 |

**Could-have extensions**

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| FR-074 | The user can correct a farm walk's own date, moving all its covers. | Could | US-13 |
| FR-075 | The user can delete a whole farm walk in one action, with confirmation. | Could | US-13 |
| FR-076 | The user can correct a supplementary feed record in place rather than delete and re-enter. | Could | US-16 |
| FR-077 | The user can print a farm walk sheet in walk order. | Could | Customer feedback: printing |
| FR-078 | When two people change the same record at about the same time, the later save does not silently overwrite the earlier one: the second person is told the record has changed and sees the latest version before saving again. | Could | Customer feedback: staff duplicating recordings; NFR-004 |

### 7.2 Data and information requirements

| ID | Requirement | Requirement level | Traceability |
|---|---|---|---|
| DR-001 | Recorded events and observations are the source of truth. Current Position, growth rates, available feed, wedge, summary figures, Historical Position and inventory balances are derived from them and are never stored as editable values. The same records always produce the same results. | Must | P10; G1 |
| DR-002 | Every record keeps the date it happened (in the farm's local date) separately from when it was created and last corrected. Correcting a record never changes the date it happened unless that is the thing corrected. | Must | Benefit 6 |
| DR-003 | A farm walk is an explicit record. A farm-walk cover belongs to at most one walk; a cover links to a walk or to an originating Grazing/Cut event, never both; walk membership is never inferred from date or source. | Must | FR-005 |
| DR-004 | Each Grazing or Cut silage/hay event has exactly one resulting cover; a harvest record created by a cut keeps its link to that event. Linked records are created, corrected and deleted together, so nothing is left orphaned. | Must | FR-045, FR-086 |
| DR-005 | Each cover records its source: Web, Mobile app, CSV upload, or Grazing or Cut, with Integration and Modelled reserved for future use. Migrated covers keep their original source, mapped to these values. Source (where it came from) is kept separate from record context (Farm walk, Grazing, Cut silage/hay). | Must | P10 |
| DR-006 | Paddocks have permanent IDs that are never reused or reassigned. Renaming does not change identity. Splitting or merging never moves existing records onto new paddock IDs. | Must | G1; FR-104 |
| DR-007 | Paddock boundaries are kept as dated versions. Area is derived from the boundary that applied on the relevant date. The only exception is a migrated paddock with no boundary yet, which uses its migrated typed size until a boundary exists (FR-143). Whether an area is calculated or typed is always recorded and shown. | Must | FR-103, FR-143; P10 |
| DR-008 | Paddock lifecycle (active or retired, with created and retired dates) determines which paddocks existed on any date. | Must | FR-071 |
| DR-009 | Rotation changes are dated events; rotation status is derived from them. | Must | FR-046 |
| DR-010 | Supplementary feed is a ledger of signed transactions per feed type (Purchase, Harvest, Feed out, Sale, Inventory adjustment) shown to the farmer as Feed in, Feed out and Balance edit. Quantity on hand is the sum of the ledger. Each feed has a name, a category (an NZFDS category or Other) and a DM %. | Must | FR-090–FR-094 |
| DR-011 | Units: covers in whole kg DM/ha; area in hectares; supplementary feed entered and shown in tonnes wet weight, with dry matter derived as wet weight × the feed's DM %. The entered wet weight is the recorded fact; dry matter is a derived value, and is labelled as such (P10). | Must | Tech guidance §18; DairyNZ feed values |
| DR-012 | Every record carries its farm. A farm walk and its covers, and a cut and its harvest record, belong to the same farm. Targets and walk order are held per farm. | Must | FR-001 |
| DR-013 | Targets are a single current pair of values per farm and are not versioned. | Must | Prototype decision |
| DR-014 | Feed types and their categories use the NZFDS Pasture, Grazing and Feed "Feed Type" valid values, with the standard value kept alongside the display name. Feeds recorded under Other are free text and are identified as outside the standard list. | Must | NZFDS; product-manager decision 9 Dec 2026 |
| DR-015 | Record who created and last changed each record, and keep a change history (old value, new value, who, when) for corrections. | Should | NFR-002; product-manager decision 9 Dec 2026 |
| DR-016 | Deletions are recorded (for example hidden but kept for audit, or logged), not silently erased. | Should | NFR-002; benefit 6; product-manager decision 9 Dec 2026 |
| DR-017 | Screen-only state (sort order, selected paddock, zoom, open tab, split position, light/dark choice) never becomes a source of truth for farm data. | Must | DR-001 |
| DR-018 | Unavailable values (no current cover, no growth rate, no available feed) are represented as unavailable, never as zero. | Must | P10 |
| DR-019 | Exports contain source records with their IDs and never present calculated values as source data. | Must | FR-089 |
| DR-020 | Each boundary version records how it was created (drawn, uploaded or migrated). Uploaded boundaries are converted to one consistent coordinate reference system, so area is calculated the same way whatever the source. | Must | FR-134, FR-140; P10 |

### 7.3 Data migration expectations

Principle: **no silent loss.** Every data set in current Land & Feed has an explicit treatment below: it is migrated, transformed, or explicitly excluded. Excluded data is a deliberate product decision (section 6.2), not an oversight, and must be communicated to affected customers before the current module is retired.

| ID | Data or capability | Current-state data | Target treatment | Requirement level | Traceability | Key rules or constraints |
|---|---|---|---|---|---|---|
| MR-001 | Farms | Current MINDA farm records using Land & Feed | Migrate | Must | US-21 | Keep farm identity consistent with MINDA's shared farm context. |
| MR-002 | Paddocks | Names, typed areas, walk order, active state, rotation state, pin positions on a map image | Transform and reconcile | Must | US-21, US-25; FR-143 | Each paddock gets a permanent ID and keeps its name, typed size, walk order and rotation state. Migrated paddocks have no boundary and work from their typed size until the user draws or uploads one (FR-143–FR-145). Report counts and total area per farm. Map images and pin positions are not migrated. |
| MR-003 | Pasture covers | Historical covers with dates, values and sources (including mobile app) | Migrate all history | Must | US-12, US-21 | All pasture cover history is migrated (product-manager decision 9 Dec 2026). Keep original dates and sources (mapped to the source values in DR-005). Covers must be grouped into farm walks only where the legacy data explicitly identifies a walk; otherwise rules for forming walks must be agreed (OQ-01). The latest legacy walk must produce the same Current Position the farmer sees today, or differences must be explained. |
| MR-004 | Pre-grazing target and residual | Current settings | Migrate current values | Must | US-10 | Values outside the new ranges are reported as exceptions, not silently changed. |
| MR-005 | Paddock status and events | Grazing (with mob and pre- and post-grazing covers), cut silage/hay, remove from / return to rotation | Transform | Must | US-07–US-09 | Current rotation state must be preserved. Grazing and cut records become events with their linked covers where a post-event cover exists. The mob on a grazing record is not migrated. |
| MR-006 | Supplementary feed | Inventory feeds in 11 MINDA categories, each with a DM % and quantity on hand; history of additions, increases, decreases and feed-outs | Transform and reconcile | Must | US-16, US-17 | Each current feed is mapped to an NZFDS feed type using an agreed mapping table (OQ-05). Wet-weight quantities carry over unchanged. The DM % applied after migration follows OQ-03; wet-weight quantity on hand must equal the legacy figure per feed type, using an opening Balance edit where history is incomplete. Increases become Feed in; decreases and feed-outs become Feed out. The mob on a feed-out record is not migrated. Feeds that map to no NZFDS feed type move to Other with their original name. |
| MR-007 | Walk order | Current walk order | Migrate | Must | FR-101 | Must stay consistent with the mobile app. |
| MR-008 | Mobs | Mob names, counts and notes; mob references on grazing and feed-out records | Explicitly exclude | Must | Section 6.2; Product-manager decision 9 Dec 2026 | Not migrated, and not available read-only or as an export from the new build. Access after retirement is outside this PRD. |
| MR-009 | Fertiliser, effluent, irrigation and other events | Historical events | Explicitly exclude | Must | Section 6.2; Product-manager decision 9 Dec 2026 | Not migrated, and not available read-only or as an export from the new build. Access after retirement is outside this PRD. Affected customers are told before retirement (AS-07). |
| MR-010 | History log | Combined log of all event types | Explicitly exclude as a feature | Must | Section 6.2 | In-scope record types are migrated under MR-003, MR-005 and MR-006 and appear in Pasture & Feed Records. Excluded types follow MR-008 and MR-009. |
| MR-011 | Access | Existing Land & Feed permissions held by users (view; view and edit; view, edit and record) | Retain | Must | US-22; users.md §2.3 | Users keep the access they have today without the owner needing to re-grant it. Report exceptions. |
| MR-012 | Reconciliation | n/a | Report per farm | Must | US-21 | Source and target counts, total area, targets, feed balances and exceptions are visible to support and the farm owner. |

### 7.4 Non-functional requirements

| ID | Category | Requirement or threshold | Requirement level | Traceability |
|---|---|---|---|---|
| NFR-001 | Scale | Supports farms with 3 to 200 paddocks without loss of function or usability, including the map, wedge, table, farm walk entry and shapefile upload. Current Position updates after a save with no partial states. No speed thresholds are set in this PRD. | Must | FR-016, FR-047; product-manager decision 9 Dec 2026 |
| NFR-002 | Security and privacy | Access follows MINDA's permission model (users.md §2.3; FR-120–FR-124). View-only users cannot change data. LIC support access is logged. Uploaded files are treated as untrusted: checked, size-limited and never run. Material changes, corrections, imports and deletions should be auditable (who, what, when, source; DR-015 and DR-016 are Should). Meets MINDA compliance requirements (G5, G6). | Must | US-22; DR-015, DR-016 |
| NFR-003 | Accessibility | Meets WCAG 2.2 AA: keyboard operable (including the map, wedge, split divider and paddock selection), text alternatives for map and wedge, states not shown by colour alone, scalable text and adequate touch targets. | Must | FR-022, FR-037 |
| NFR-004 | Reliability and resilience | Linked records are saved together or not at all. Mobile-app and CSV submissions are processed once and failures are visible, with no silent loss or duplication. If a save fails or the connection drops, nothing is partly saved, the user is told, and what they entered is still there to retry. | Must | FR-045, FR-061 |
| NFR-005 | Observability | Capture events needed for SM-01 to SM-04 (farm walk saved and source, Current Position viewed, paddock events, imports and failures, feed records, setup completion) without unnecessary personal data. Calculation and import failures are diagnosable by support. | Must | Section 3.3 |
| NFR-006 | Compatibility and responsiveness | Works in MINDA's supported desktop, tablet and phone browsers; all Must journeys usable on phone without horizontal page scrolling or loss of core actions. | Must | FR-110; P6 |
| NFR-007 | Localisation | New Zealand English; dates in the farm's local time zone and shown day-first (for example "1 Dec 2026"); CSV dates day-first; NZ number formatting; units kg DM/ha, kg DM, t DM, tonnes wet weight and ha. | Must | FR-057; DR-011 |

## 8. PRD-to-Spec map

Each Spec is a thin, working slice of the product. There are 16 Specs, numbered in the suggested build order: the farm model first, then the pasture position, then the ways data reaches it, then correction, feed and production concerns. Should and Could items come last.

Rules for every downstream Spec, so that people and AI-assisted delivery tooling work from the same contract:

- **Leaves the product working.** Each Spec ends in behaviour that can be demonstrated and checked by hand, with nothing half-built, and confirms that earlier Specs still work.
- **Traces back.** Each Spec cites the requirement IDs it delivers. Every acceptance criterion traces to an ID in this PRD.
- **Says what is not included.** Each Spec states its exclusions positively (for example "do not build merge in this Spec"), because scope cannot be inferred from what is left out. Section 6.2 applies to every Spec.
- **Makes rules testable.** Calculations and rules are turned into worked examples with inputs and expected results. The edge cases (EC-01 to EC-26) are the minimum set, and each calculation requirement (FR-009 to FR-015, FR-044, FR-092) gets at least one worked example.
- **Does not change meaning.** A Spec may decide how something is built or presented. If it needs to change a rule, calculation, scope boundary or migration treatment in this PRD, that change comes back to the PRD first (G1, G2).
- **Names its dependencies.** Listed in the Scope column below.

The non-functional requirements for accessibility, compatibility and localisation (NFR-003, NFR-006, NFR-007) apply to every Spec, not only the one that lists them. Where a requirement depends on an open question (section 10), the Spec that delivers it is not started until that question is answered.

**Release readiness.** The release that retires the current module needs: every Must requirement delivered (S1 to S14); every Must edge case (EC) passing; migration reconciled for every farm with exceptions visible (MR-012); the accessibility requirement met on all Must journeys (NFR-003); and the data needed for SM-01 to SM-04 being captured (NFR-005). Should items (S15 and those inside other Specs) are included unless a documented trade-off removes them.

| Spec | Scope | PRD traceability | Expected evaluation evidence |
|---|---|---|---|
| S1 Farm and paddock model (drawing) | Adding a farm, paddock identity, drawing and editing boundaries, validation, calculated area, dated boundary versions, names, walk order, add/retire; working without boundaries and the prompt to add them. **Depends on:** None. | US-18, US-19, US-25; EC-26; FR-146, FR-100–FR-103, FR-105, FR-107, FR-108, FR-130–FR-132, FR-142–FR-145; DR-006–DR-008, DR-020 | Boundary and area fixtures; invalid-shape cases; setup usability test |
| S2 Shapefile boundary upload | Upload, coordinate reference system handling, preview, naming, validation, matching to existing paddocks, limits and errors. **Depends on:** S1. | US-24; EC-23–EC-25; FR-133–FR-140 | Library of shapefiles: valid, missing .prj, each supported coordinate system, invalid and overlapping shapes, duplicate names, oversized; re-upload to a farm with history |
| S3 Manual farm walk and baseline | Farm walk entry, validity, baseline selection, context bar, freshness and no-walk states. **Depends on:** S1. | US-03, US-04; EC-13, EC-17, EC-20; FR-003–FR-007, FR-050–FR-055; DR-002, DR-003, DR-005 | Validity and baseline fixtures; freshness boundary (10/11 days) cases |
| S4 Current Position map, targets and layout | Current cover rules, paddock states, shading, legend, popup, selection, zoom, imagery. Setting and validating targets and their effect on dependent views. Split and stacked layouts, divider, primary and secondary actions, MINDA design system. **Depends on:** S1, S3. | US-01, US-10; EC-01, EC-10, EC-16; FR-002, FR-008–FR-011, FR-016, FR-020–FR-027, FR-065, FR-066, FR-110–FR-112; DR-001, DR-013, DR-017, DR-018; NFR-001, NFR-003, NFR-006, NFR-007 | Current-cover calculation fixtures; colour-independent state check; accessibility audit; target range and target-change cases; device and browser checks; design review |
| S5 Feed wedge, figures and table | Wedge, target line, exclusions, summary figures, table and sorting, growth rate, available feed. **Depends on:** S4. | US-02, US-11; EC-08, EC-09; FR-012–FR-015, FR-030–FR-037 | Growth and available-feed fixtures; area-weighted averages; accessible wedge equivalent |
| S6 Paddock events | Record grazing, Cut silage/hay with linked harvest, rotation changes, save behaviour, back-dated messaging. **Depends on:** S4 (harvested feed link also needs S11). | US-07–US-09; EC-06, EC-11; FR-040–FR-048; DR-004, DR-009 | Linked-record atomicity tests; rotation re-entry fixture; same-day and back-dated cases |
| S7 CSV farm walk import | Upload, header and date detection, paddock matching, review table, confirmation. **Depends on:** S3. | US-05; EC-14; FR-056–FR-059, FR-061 | Library of valid, messy and invalid CSV files; duplicate submission test |
| S8 Mobile-app cover intake | Receive mobile farm walks, source labelling, once-only processing, failure visibility, shared walk order. **Depends on:** S3. | US-06; EC-19; FR-060, FR-061, FR-101; NFR-004 | End-to-end mobile fixtures; repeat-submission and failure tests |
| S9 Historical Position | View selector, historical rules, read-only mode. **Depends on:** S4, S5. | US-12; EC-07; FR-070–FR-073 | Not-measured and boundary-at-date fixtures |
| S10 Pasture records | Record list, walk summary, filters, correction, deletion, add missing covers, export. **Depends on:** S3, S6. | US-13–US-15; EC-02–EC-05, EC-12; FR-080–FR-089; DR-019 | Correction and fallback fixtures; baseline-drops-below-3 scenario; export equals filter |
| S11 Supplementary feed | Feed inventory by NZFDS feed type and category, free-text Other, wet weight and DM %, ledger, Feed in/out, Balance edit, linked harvests, filters, export. **Depends on:** None (linked harvests need S6). | US-16, US-17; EC-15; FR-090–FR-097; DR-010, DR-011, DR-014 | Balance invariants; wet-weight to dry-matter cases; over-draw block; balance-edit traceability |
| S12 Access, farm context and audit | Farm selector, MINDA permission levels applied to each action, service state, support access, audit history, recorded deletions. **Depends on:** Applies across all Specs; build the permission checks alongside S1. | US-22; EC-21, EC-22; FR-001, FR-120–FR-124; DR-012, DR-015, DR-016; NFR-002; MR-011 | Permission matrix tests; removed-permission and suspended-service cases; audit trail review |
| S13 Migration | Extract, transform, reconcile and report the in-scope current Land & Feed data; confirm excluded data is left out. **Depends on:** S1, S3, S6, S11, S12. | US-21; MR-001–MR-012 | Representative farm data packs; reconciliation reports; rollback rehearsal |
| S14 Product analytics and observability | Events and dashboards for success measures; diagnostics. **Depends on:** S3 onwards. | NFR-005; SM-01–SM-04 | Metric reproducibility; privacy review |
| S15 Split and merge paddocks (Should) | Split and merge, retiring originals and keeping their history. **Depends on:** S1. | US-20, US-23; EC-18; FR-104, FR-109 | Split and merge history fixtures |
| S16 Could-have extensions | Walk-date correction, whole-walk delete, in-place feed correction, walk sheet print, protection against two people overwriting each other, enlarged map while editing boundaries, GeoJSON and KML upload. **Depends on:** The Spec each item extends. | FR-074–FR-078, FR-106, FR-141 | Scheduled after release if prioritised |

## 9. Assumptions

| ID | Assumption | Risk if wrong | How it will be validated |
|---|---|---|---|
| AS-01 | Farmers understand and accept that Current Position comes only from the latest valid farm walk plus later grazing/cut events, and that omitted paddocks show no cover rather than an older value. | Farmers may see "missing" paddocks as data loss and lose trust. | Usability testing with farm managers using the prototype; monitor SM-04 in beta. |
| AS-02 | Grazing or cutting recorded on the same date as a farm walk happened after the walk. | Wrong current cover on rare days when grazing happened first. | Beta feedback; review support cases. |
| AS-03 | The prototype's assumed numbers are appropriate. They are used as follows. **Target limits:** Set targets accepts a pre-grazing target of 1,000–6,000 kg DM/ha and a residual of 500–4,000 kg DM/ha, which must be lower than the target. **Harvest efficiency 0.7:** when a silage or hay cut is recorded, the harvested quantity is pre-filled assuming 70% of the grass above the residual ends up as feed; the user can overwrite it. **Target + 800:** the map and wedge colour gradient reaches its darkest green at the pre-grazing target plus 800 kg DM/ha, and a ▲ marker shows at or above that. (The cover range of 300–6,000, the 10-day freshness warning and the 14-day growth limit are locked in by product-manager decision.) | Valid targets rejected, a misleading pre-filled harvest figure, or shading that hides very high covers. | Confirm with a pasture specialist and against legacy data ranges before the Specs that use them (S4 and S6). |
| AS-04 | Covers from the MINDA mobile app can be identified as belonging to an explicit farm walk. | Mobile covers can't build a valid baseline. | Confirm with the mobile app team (OQ-01). |
| AS-05 | One farm-wide pre-grazing target and residual is enough for this release. | Farms with different blocks or seasons may need more. | Beta feedback. |
| AS-06 | Current Land & Feed data can be extracted with stable identifiers. | Migration reconciliation fails. | Profile production data before the migration Spec. |
| AS-07 | Customers who use fertiliser, effluent, irrigation, other-event or mob recording (for example 94 herds with more than 5 fertiliser records last season) will accept that these are not rebuilt and that their existing records do not come across. | Complaints, loss of trust or churn; possible record-keeping obligations customers were relying on Land & Feed for. | Check usage and any compliance reliance before release; communicate early; decide separately how customers can get these records before the current module is retired. |
| AS-08 | Farms that today record single paddock covers frequently (including the heaviest users, mostly corporate farms) can work with farm walks of at least 3 paddocks. | The most engaged users may find the tool no longer fits how they work, putting SM-01 at risk. | Talk to several of the top-recording farms before beta; monitor their activity after migration. |
| AS-09 | Users of Paddock Rank and the forecast feed wedge will accept losing them at replacement. | Complaints or churn among users who rely on these outputs. | Check usage of both in current analytics; migration communication. |

## 10. Open questions

| ID | Question | Why it matters | Owner | Needed by | Status |
|---|---|---|---|---|---|
| OQ-01 | Does the MINDA mobile app record covers as an explicit farm walk (one session in walk order) or as individual covers? Does existing Land & Feed data identify farm walks explicitly? If not, what rule forms walks from it? | Decides whether mobile and migrated covers can feed the farm-walk baseline rules directly (FR-005, FR-060, MR-003). | Product manager, mobile app team | Before S8 and S13 | Open |
| OQ-02 | What is the current baseline for support contacts about Land & Feed (SM-04)? | The "no increase" target needs a starting figure. | Product manager, support | Before beta | Open |
| OQ-03 | What DM % applies to each feed type, and can a farmer override it? DairyNZ's published feed values are the intended source, but they give single values for some feeds (for example maize silage 33%), ranges for others (for example lucerne silage 30–40%), separate good and poor values for pasture silage (23% and 38%), and no value for some NZFDS feed types (for example Copra, Broll, Citrus pulp) or for free-text Other feeds. | FR-091 needs a value per feed. Values must come from a recognised source, not be invented (G2). | Product manager, pasture or nutrition specialist | Before S11 | Open |
| OQ-04 | What limits apply to shapefile uploads (file size, number of shapes), and how much overlap between neighbouring paddocks is tolerated before it is flagged? | FR-132, FR-137 and FR-139 need measurable thresholds. | Engineering, in the Spec | Before S2 | Open |
| OQ-05 | How does each feed in today's 11 MINDA categories map to an NZFDS feed type? The NZFDS list contains a duplicate ("Cereal silage") and a likely typo ("Baleagev") to resolve. Feeds with no match move to Other. | MR-006 and FR-091. | Product manager, data | Before S11 and S13 | Open |
