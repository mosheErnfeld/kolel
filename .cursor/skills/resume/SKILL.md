---
name: resume
description: Resumes open work from docs/open-work.md - lists items or matches a topic/feature the user names, then continues from that item's Next step using its links. Use when the user invokes /resume or asks to continue parked / open work.
disable-model-invocation: true
---

# resume - continue open work

## Goal

Pick an item from `docs/open-work.md` and continue from its **Next** step, using Feature / Plan / Handoff links when present. Does not delete items and does not invent new open-work entries.

## When it applies

User invokes `/resume` (optionally with a topic/feature) or asks to continue parked / open work.

## Process

### 1. Read the file

Read `docs/open-work.md` fully.

If the file is missing or has **no** real items (only header/comments/example) - reply that there is no open work and **stop**. Do not create items.

### 2. Choose an item

**A. User named a topic/feature** (after `/resume` or in the message):
- Match against item titles and Links (feature/plan/handoff names and paths).
- One clear match → confirm briefly and continue (or ask only if ambiguous).
- Several matches → list them (title · Status · Next · Parked) and ask which one.
- No match → say it was not found in open work and **stop**. Do not create a new item; suggest `/park` if they want to add it.

**B. No topic given:**
- List all items briefly: title · Status · Next · Parked.
- Ask which to resume (by number or title).
- One item only → still ask whether to continue with that one.

### 3. Continue

After the user chooses:
1. Read linked files that exist (Feature, Plan, Handoff) - prefer Handoff for conversation continuity, then Feature, then Plan.
2. Treat Handoff instruction blocks as binding when present.
3. Continue from **Next** - do not re-ask what the work was about if the links are enough.
4. If a link path is broken/missing, say so and continue with what is available.

Do not update `docs/open-work.md` unless the user explicitly asks (then use the `/update-open-work` behavior).

## Out of scope

- Do not delete or archive items.
- Do not write to backlog or create handoffs.
- Do not start unrelated work when the requested topic is missing from the file.
