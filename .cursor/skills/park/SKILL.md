---
name: park
description: Adds a new open-work item to docs/open-work.md after drafting and explicit approval. Use when the user invokes /park or asks to park / save open work for later.
disable-model-invocation: true
---

# park - add open work

## Goal

Register one open piece of work in `docs/open-work.md` so it is not forgotten when switching tasks. Does not create handoffs, does not touch backlog, does not delete items.

## When it applies

User invokes `/park` or asks to park / save current work for later.

## Process

### 1. Read context

- Read `docs/open-work.md` fully (create it from the project template if missing).
- Infer the work from the conversation and/or text after `/park`.
- Collect any known links (feature doc, plan, handoff, chat title/date/uuid) - only if they exist or the user provided them.

### 2. Duplicate check

If an existing item has a very similar title or same feature/plan link - **stop and ask**:
> Found a similar item: **[existing title]**. Update it (use `/update-open-work` flow in this turn) or create a new one?

Wait for the answer before continuing.

### 3. Status

If the user did **not** specify status - **always ask** (exactly these three):
- `waiting` - planned/discussed, not started
- `in-progress` - mid-work
- `waiting-approval` - blocked on user approval / verification

Do not default silently.

### 4. Draft and approve

Propose the full item in this shape:

```markdown
## <short title>

- **Status:** waiting | in-progress | waiting-approval
- **Next:** <one sentence>
- **Parked:** YYYY-MM-DD

**Links**
- Feature: [name](path)   <!-- omit line if none -->
- Plan: [name](path)      <!-- omit line if none; multiple Plan lines allowed -->
- Handoff: [name](path)   <!-- omit line if none; multiple allowed -->
- Chat: <title> · YYYY-MM-DD · <uuid optional>
```

Rules:
- `Next` is required.
- `Parked` = today (`YYYY-MM-DD`) unless the user specifies otherwise.
- Omit empty link lines entirely. Multiple plans/handoffs/chats are fine.
- Hebrew user-facing text uses regular hyphen `-` only.
- Prefer workspace-relative plan paths under `.cursor/plans/` when available; if the plan only exists under the user global plans folder, link what the user provides and optionally remind: Save to Workspace for a stable project path.

Ask: approve or edit? Wait for explicit approval before writing.

### 5. Write

After approval, prepend the new item near the top of `docs/open-work.md` (below the header/comments, above older items). Keep the file header comments intact.

Confirm briefly with the title + Next. Optionally remind (do not run):
- `/handoff` if the conversation context matters
- Save to Workspace for an important plan still only in the global plans folder

## Out of scope

- Do not create or edit handoff files.
- Do not edit `docs/backlog.md`.
- Do not delete open-work items.
- Do not move or copy plan files unless the user explicitly asks in this turn.
