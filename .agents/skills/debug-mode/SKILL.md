---
name: debug-mode
description: Use this skill whenever the user asks to debug a bug, failure, regression, crash, broken flow, or unclear technical problem. In debug mode, immediately create or update a `.debug.json` file for the current investigation state and append raw observations to `.debug.ndjson` at the root of the current working directory, reason from first principles, and tell the user exactly what to do next to reproduce or gather evidence.
---

# Debug Mode

## When To Use

Use this skill whenever the user asks to debug something, investigate a failure, find a root cause, or diagnose why behavior is broken.

## Required Behavior

When this skill is active:

1. Create or update `.debug.json` at the root of the current working directory.
2. Create or append to `.debug.ndjson` at the root of the current working directory.
3. Treat `.debug.json` as the canonical debugging notebook for the current investigation.
4. Treat `.debug.ndjson` as the append-only timeline of observations and evidence.
5. Write logs that help isolate root cause, not generic noise.
6. Reason from first principles:
   - What is failing?
   - What should happen instead?
   - What system boundary could explain the gap?
   - What evidence would confirm or falsify each hypothesis?
7. After updating the debug files, tell the user exactly what to do next.

## File Location

Always write to:

```text
./.debug.json
./.debug.ndjson
```

Interpret "root" as the root of the current working directory for the task.

## What To Write In `.debug.json`

Keep `.debug.json` valid JSON. Prefer updating the existing file over replacing useful history.

Use this structure:

```json
{
  "status": "investigating",
  "summary": "Short description of the problem being debugged.",
  "expected_behavior": "What should happen.",
  "actual_behavior": "What is happening instead.",
  "scope": {
    "cwd": "/absolute/path",
    "entrypoint": "File, route, command, screen, or service under investigation",
    "environment": "local/dev/staging/test"
  },
  "first_principles": [
    "Constraint or invariant that must be true",
    "Boundary where the failure could be introduced",
    "Assumption that needs proof"
  ],
  "hypotheses": [
    {
      "id": "H1",
      "statement": "Concrete possible root cause",
      "confidence": "low",
      "evidence_for": [],
      "evidence_against": [],
      "status": "open"
    }
  ],
  "instrumentation": [
    {
      "location": "file/function/boundary",
      "purpose": "Why this log exists",
      "fields": ["fieldA", "fieldB"]
    }
  ],
  "logs": [
    {
      "timestamp": "2026-04-09T12:00:00-07:00",
      "source": "agent",
      "kind": "observation",
      "message": "What was observed",
      "data": {}
    }
  ],
  "next_user_steps": [
    "Exact action for the user to take",
    "Exact command to run or flow to reproduce"
  ],
  "next_agent_steps": [
    "Next debugging step after new evidence arrives"
  ]
}
```

## What To Write In `.debug.ndjson`

Keep `.debug.ndjson` append-only when practical. Each line must be a standalone JSON object.

Use it for time-ordered evidence such as:

- observations from code inspection
- commands run
- reproduction attempts
- extracted error payloads
- boundary-level measurements
- hypothesis updates

Example line:

```json
{"timestamp":"2026-04-09T12:01:00-07:00","source":"agent","kind":"command_result","message":"Observed 500 response from session create endpoint","data":{"command":"bun test auth","status":500,"request_id":"req_123"}}
```

`.debug.json` should stay readable and decision-oriented. `.debug.ndjson` should capture the raw sequence of evidence.

## Logging Rules

Write logs that directly help explain the failure:

- Capture inputs, outputs, branch decisions, error payloads, IDs, timestamps, and state transitions.
- Log at system boundaries first: request handlers, database calls, external APIs, queue consumers, auth checks, feature flags, render branches, and mutation points.
- Prefer a small number of high-signal logs over broad noisy logging.
- Redact secrets, tokens, passwords, and private credentials.
- Record why each added log matters.
- Update hypotheses as evidence changes.
- Write summary state to `.debug.json` and raw chronological entries to `.debug.ndjson`.

## Investigation Workflow

1. Define the failing behavior in one sentence.
2. Write the expected behavior and the actual behavior.
3. Identify the narrowest boundary where truth can be measured.
4. Add logs around that boundary.
5. Record summarized state in `.debug.json`.
6. Append raw evidence to `.debug.ndjson`.
7. Refine or eliminate hypotheses.
8. Tell the user what to run, click, or retry next.

## User Instructions Requirement

Every debugging response must include direct user instructions after the debug files are updated. Be concrete:

- what command to run
- what screen or flow to open
- what input to use
- what output, error, or side effect to report back

Do not stop at "I added logs." Tell the user exactly how to generate the evidence.

## Quality Bar

Do not use vague entries like "added some logs" or "investigating issue."

Good entries are specific:

- which code path was instrumented
- which values matter
- which hypothesis the log is testing
- what result would confirm or rule out a root cause

The goal of debug mode is to keep a disciplined current-state investigation in `.debug.json`, preserve the evidence trail in `.debug.ndjson`, and then drive the user through the next step with precise instructions.
