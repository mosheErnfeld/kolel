---
name: update-open-work
description: Updates an existing item in docs/open-work.md (status, next step, title, links) after showing a diff and getting explicit approval. Use when the user invokes /update-open-work or asks to update parked / open work.
disable-model-invocation: true
---

# update-open-work - edit open work

## Goal

Change fields on an existing `docs/open-work.md` item (status, Next, title, links, Parked date). Does not delete items. Completion is manual deletion by the user.

## When it applies

User invokes `/update-open-work` or asks to update parked / open work (e.g. new plan under the same work, new Next, status change, add handoff link).

## Process

### 1. Read and identify

Read `docs/open-work.md` fully.

Identify the target item from:
- text after the command,
- conversation context,
- or ask which item if unclear (list title · Status · Next).

If no items exist - say so and stop.

### 2. Propose changes

Show:
1. Current item (as in the file)
2. Proposed item after edits (only fields that change)

Allowed edits:
- Title
- Status: `waiting` | `in-progress` | `waiting-approval`
- Next
- Parked date
- Links: add / replace / remove Feature, Plan, Handoff, Chat lines (multiple plans/handoffs/chats allowed)

If the user says they finished the work entirely - do **not** delete. Remind them to delete the item manually from `docs/open-work.md`, and only change Status/Next if they still want an update before deleting.

Ask: approve or edit? Wait for explicit approval before writing.

### 3. Write

After approval, replace only that item in place. Keep other items and the file header comments intact.

Confirm briefly: which fields changed.

## Out of scope

- Do not delete items.
- Do not add a brand-new item (use `/park`).
- Do not create handoffs or edit backlog unless the user explicitly asks in this turn.
- Do not move plan files unless explicitly asked.
