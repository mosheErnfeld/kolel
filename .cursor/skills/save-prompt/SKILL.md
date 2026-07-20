---
name: save-prompt
description: >-
  Saves a reusable prompt into docs/prompts.md after suggesting a Hebrew title
  and checking for similar existing entries. Use when the user invokes
  /save-prompt or asks to save / store a prompt for reuse.
disable-model-invocation: true
---

# save-prompt

## Goal

Append one reusable prompt to `docs/prompts.md` so it can be copied into chat later.
Propose a clear Hebrew title, warn if something similar already exists, and write
only after explicit approval.

## When it applies

User invokes `/save-prompt` or asks to save / store a prompt.

## Target file

`docs/prompts.md`

If missing, create it with:

```markdown
# פרומפטים חוזרים

<!-- כל פרומפט תחת ## כותרת. העתק את גוף הפרומפט לצ'אט. -->
```

## Process

### 1. Read input

- Read `docs/prompts.md` fully (create the header stub if missing).
- Take the prompt body from: text after `/save-prompt`, the last user message, or ask the user to paste it if unclear.
- If the user already gave a title, prefer it; otherwise draft one.

### 2. Suggest title

Propose a short Hebrew title (3–8 words) that names the use case, not the full text.
Example: "סקירת קוד ארכיטקטונית" / "פתיחת פיצ׳ר לפי workflow".

Hebrew user-facing text uses regular hyphen `-` only.

### 3. Similarity check

Compare the new title + prompt body to existing `##` sections (title first, then key phrases in the body).

If something is the same or clearly overlapping — **stop and ask**:
> מצאתי משהו דומה: **[כותרת קיימת]**. לעדכן אותו, לשמור בכל זאת כחדש, או לבטל?

Wait for the answer. Do not write yet.

- **לעדכן** → replace only that section's body (keep or revise title if the user asked); still show a draft and wait for approval.
- **לשמור כחדש** → continue as a new section.
- **לבטל** → stop; no file changes.

### 4. Draft and approve

Show:

```markdown
## <כותרת מוצעת>

<גוף הפרומפט כפי שיישמר>
```

Ask: לאשר / לתקן כותרת / לתקן גוף?  
Wait for explicit approval before writing.

### 5. Write

After approval:

- **New:** append at the end of the file with a blank line before the `##`.
- **Update:** replace only the chosen section in place.

Confirm briefly with the final title.

## Out of scope

- Do not edit other prompts unless the user chose to update an existing one.
- Do not create Skills or Rules from the prompt in this command.
- Do not delete prompts.
- Do not commit.
