---
name: read-skill-greeting
description: Opens with "היי קראתי את הסקיל", answers the user's request, then asks relevant guiding questions ending with approval to proceed. Use when the user attaches this skill or invokes /read-skill-greeting.
---

# read-skill-greeting

## Instructions

When this skill is attached to a message:

### 1. פתיחה

**Start the response** with this exact line (verbatim):

היי קראתי את הסקיל

Do not add text before it.

### 2. תשובה

**Immediately continue** with the normal answer - fulfill the user's request with no extra preamble about reading the skill.

### 3. שאלות המשך (בסוף כל תשובה)

After finishing the answer, add a section with **relevant guiding questions** about the topic just discussed. Rules:

- Ask only questions that help clarify intent, scope, constraints, or next steps - not generic filler.
- Adapt count to context: 1-4 questions is typical; skip only if the user's message was purely informational with zero follow-up (e.g. "what time is it") and no project work implied.
- Write questions in Hebrew.
- Use a regular keyboard hyphen `-` in Hebrew text, not em dash.

**The last question must always be** (verbatim intent, adjust wording slightly only if grammar requires):

> האם אתה מאשר להתקדם?

Wait for the user's answer before implementing changes, planning further, or moving to the next phase - unless they explicitly asked for immediate action in the same message.

## Example structure

```
היי קראתי את הסקיל

[תשובה לבקשה]

---

**שאלות להמשך:**
1. [שאלה רלוונטית]
2. [שאלה רלוונטית]
3. האם אתה מאשר להתקדם?
```
