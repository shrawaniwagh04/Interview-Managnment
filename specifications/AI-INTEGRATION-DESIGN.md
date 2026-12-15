# AI Integration Design
# Interview Tracking System

| Field | Value |
|---|---|
| Document | AI Integration Design |
| Version | 1.0 (Draft for sign-off) |
| Date | 2026-12-15 |
| Inputs | `SRS.md`, `MOD-10-dashboard-analytics.md`, `ARCHITECTURE.md`, `DATABASE-SCHEMA.md`, `API-CONTRACTS.md`, `SECURITY-DESIGN.md` |
| AI provider | Anthropic Claude API (official TypeScript SDK `@anthropic-ai/sdk`) |
| Status | Design only — no implementation. **No AI feature is in the approved requirements**; everything here is a proposal requiring approval (OI-75) |

---

## 1. Purpose & Principles

AI is used **only to explain and summarise** analytics that the system has already calculated deterministically. It never makes or changes a business decision.

| # | Principle | Meaning in practice |
|---|---|---|
| AP-1 | **Deterministic rules stay in code** | Timing, extensions, alerts, No-Show, check-in, permissions, retention are never decided or influenced by AI (§2) |
| AP-2 | **Numbers come from code, words come from AI** | Every metric is computed by the Analytics module (MOD-10). The model receives those numbers and writes the narrative; it does not calculate source metrics |
| AP-3 | **Advisory only, human decides** | Output is labelled "AI-generated insight"; no action is triggered automatically |
| AP-4 | **Data minimisation** | Only aggregated, pseudonymised statistics are sent. Never candidate data, photos, resumes, emails or phone numbers |
| AP-5 | **Grounded and verifiable** | Each insight cites the metrics it is based on; a validator rejects any number not present in the input |
| AP-6 | **Fail-safe** | If AI is disabled, slow or unavailable, every screen still works with plain charts and tables |
| AP-7 | **Same access rules** | AI features follow BR-20: TA role only |
| AP-8 | **Switchable** | Global feature flag and per-feature flags; kill switch without deployment |

---

## 2. Deterministic vs AI Boundary

### 2.1 Never AI (deterministic, rule-based code)

| Rule / function | Source | Implemented by |
|---|---|---|
| Interview status transitions | SRS §4.2 | State machine + conditional updates (MOD-06) |
| Start only after check-in; early start allowed | BR-12 | MOD-06 |
| Planned / current end time calculation | SRS §1.4 | MOD-06 / MOD-07 |
| Extension options 10/15/30 and **max 2 extensions** | BR-13 | MOD-07 + DB constraints |
| Alert at each end time; repeat every 10 min after 2nd extension | BR-14, BR-15 | JOB-02 |
| No-Show after 15 minutes | BR-16 | JOB-01 |
| Day-end auto-close | BR-18 | JOB-03 |
| Check-in eligibility, one check-in per day, mandatory photo | BR-09, BR-10, BR-11 | MOD-05 |
| Duplicate candidate detection | BR-04 | MOD-03 + unique constraints |
| Double-booking warning | BR-07 | MOD-04 overlap query |
| Role & ownership checks | BR-01…03, BR-20, NFR-02/03 | RBAC guards |
| Notification recipients & timing | BR-19 | MOD-08 |
| 6-month deletion | BR-21 | JOB-04 |
| Metric calculation (counts, rates, wait time) | FR-041…044 | MOD-10 SQL aggregates |
| All remaining business rules — one role per user, TA-only account creation, durations 30/45/60, one interviewer per interview, no cancellation, No-Show reversal/reschedule, single time zone | BR-02, BR-03, BR-05, BR-06, BR-08, BR-17, BR-22 | Respective modules (MOD-01, MOD-04, MOD-05) |

**Rule:** every business rule BR-01…BR-22 is deterministic; none is delegated to AI.

### 2.2 AI-assisted (advisory, TA-only)
Natural-language explanation of trends, comparisons and anomalies in metrics already computed by MOD-10 (§3).

---

## 3. AI Feature Evaluation

| ID | Feature | Value for TA | Data sent to model | Risk | Recommendation |
|---|---|---|---|---|---|
| AI-01 | **TA workload insights** | Explains how scheduling load is distributed across TA members, flags imbalance and week-on-week change | Per-TA counts (pseudonymised TA-1, TA-2 …) from FR-041/042 | Staff-performance sensitivity (R-21) | **Recommended** (with neutral framing, OI-77) |
| AI-02 | **Scheduling trend analysis** | Summarises volume trends, peaks, no-show and reschedule movement by period | Time series from ANL-API-03, status breakdown | Low | **Recommended** |
| AI-03 | **Overtime & extension pattern insights** | Explains how often interviews overrun and how extensions are used; by duration (30/45/60) and weekday | Aggregates from FR-043; per-interviewer only if OI-77 approves | Staff-performance sensitivity | **Recommended — aggregate level**; per-interviewer view needs OI-77 |
| AI-04 | **Weekly insight digest** | One-page summary of the previous week shown on the TA dashboard | Combination of AI-01…03 inputs | Low | **Recommended** (in-app only; emailing TAs is not approved — BR-19 limits notifications to interviewers) |
| AI-05 | **Natural-language analytics Q&A** | TA asks "How did no-shows change this month versus last?" | Results of read-only analytics tool calls | Prompt injection via question; wrong answer | **Phase 2** (after AI-01…04 prove quality) |
| AI-06 | Interview slot suggestions | Suggest free times for an interviewer | — | — | **Not AI** — if wanted, implement as deterministic availability search |
| AI-07 | No-show risk prediction per candidate | Predict which candidates won't come | Candidate data | Profiling, fairness, privacy; not requested | **Not recommended** |
| AI-08 | Resume parsing to pre-fill candidate form | Faster data entry | Full resume (PII) | PII to third party; OI-21 | **Not recommended** now |
| AI-09 | Face matching of check-in photo | Identity check | Biometric data | Biometric/legal risk | **Rejected** (SEC-29) |
| AI-10 | Interview feedback summarisation | — | — | Interview outcome not recorded (D-27) | **Out of scope** |

---

## 4. Architecture

### 4.1 Proposed Module: MOD-12 AI Insights (`ai-insights`)
A new backend module behind a feature flag. It **reads** from MOD-10 services only and writes only to its own tables. No other module depends on it.

```mermaid
flowchart LR
    subgraph Deterministic
        ANL["MOD-10 Analytics<br/>SQL aggregates (FR-041…044)"]
    end
    subgraph MOD12["MOD-12 AI Insights (proposed)"]
        FB["Fact-sheet builder<br/>select metrics · pseudonymise TAs · hash"]
        CA["Claude adapter<br/>(@anthropic-ai/sdk)"]
        VAL["Output validator<br/>JSON schema · numeric grounding · banned content"]
        ST[("ai_insights<br/>ai_usage")]
    end
    TA["TA dashboard<br/>'AI-generated' panel"]
    API[("Claude API<br/>claude-opus-5-5")]

    ANL --> FB --> CA --> API
    API --> CA --> VAL
    VAL -- valid --> ST --> TA
    VAL -- invalid --> X["Discard + log<br/>show charts only"]
```

### 4.2 Generation Modes

| Mode | Trigger | API surface | Used for |
|---|---|---|---|
| Scheduled | BullMQ repeatable job (e.g. Monday early morning, office time zone) | **Message Batches API** (asynchronous, 50% price) | AI-04 weekly digest; AI-01…03 for standard periods |
| On demand | TA clicks "Explain this" on a chart/period | Messages API (single request) | AI-01…03 for custom ranges; cached by fact-sheet hash |
| Conversational (Phase 2) | TA asks a question | Messages API + read-only tools | AI-05 |

### 4.3 Sequence — On-Demand Insight

```mermaid
sequenceDiagram
    participant TA as TA (SPA)
    participant API as API /ai/insights
    participant ANL as Analytics service
    participant DB as ai_insights
    participant CL as Claude API

    TA->>API: POST /ai/insights {type: TA_WORKLOAD, from, to}
    API->>API: RBAC (TA), feature flag, rate limit, budget check
    API->>ANL: compute metrics (deterministic)
    ANL-->>API: fact sheet
    API->>API: pseudonymise, hash fact sheet
    API->>DB: cached insight for hash?
    alt cache hit
        DB-->>API: insight
    else miss
        API->>CL: messages.create (system prompt cached, facts, output schema)
        CL-->>API: structured JSON
        API->>API: validate schema + grounding
        API->>DB: store insight (+ usage)
    end
    API-->>TA: insight with evidence (re-identified TA labels)
```

### 4.4 Phase 2 — Q&A with Read-Only Tools (AI-05)

| Tool name | Maps to | Parameters (strict schema) |
|---|---|---|
| `get_summary` | ANL-API-01 service | `from`, `to` |
| `get_ta_statistics` | ANL-API-02 service | `from`, `to` |
| `get_scheduled_trend` | ANL-API-03 service | `from`, `to`, `groupBy` |
| `get_overtime_extensions` | ANL-API-04 service | `from`, `to` |
| `get_wait_time` | ANL-API-05 service | `from`, `to` |

Rules: tools are **read-only** wrappers over existing analytics services; every input is re-validated by the same Zod schemas as the public API; date range limited; maximum tool calls per question (e.g. 5); no SQL generation; no access to candidate-level data; `tool_choice: auto` with `strict: true` tool schemas (forced tool choice is not supported on the chosen model).

---

## 5. Model & API Usage

| Topic | Design decision |
|---|---|
| SDK | Official `@anthropic-ai/sdk` in a NestJS infrastructure adapter (`infrastructure/ai/claude.adapter.ts`); no raw HTTP, no OpenAI-compatible shims |
| Model | **`claude-opus-5-5`** (current default Claude model). Configurable via `AI_MODEL` env; any change of model is a stakeholder decision and must be re-evaluated (§9) |
| Thinking | Adaptive thinking (`thinking: {type: "adaptive"}`); cannot be disabled on this model — depth controlled with `output_config.effort` |
| Effort | Set explicitly (this model defaults to `medium`). Start at `medium` for narratives; measure against the eval set (§9) before changing |
| Output format | **Structured outputs** via `output_config.format` (JSON schema §6.2) so responses are machine-validated |
| Prompt caching | Stable content first: system prompt + metric glossary + output rules (and tool definitions for AI-05) cached; per-request fact sheet after the cache breakpoint. Verify with `usage.cache_read_input_tokens` |
| Batch | Scheduled insights use the Message Batches API; results matched by `custom_id`, never by order |
| Refusals | Always check `stop_reason` before reading content; handle `refusal` by falling back to "insight unavailable". Server-side fallback enabled by default (`fallbacks: "default"` with beta `server-side-fallback-2026-07-01`) |
| Prefill | Not used (not supported on this model) |
| Limits | `max_tokens` sized for a short JSON insight (generous enough to avoid truncation); request timeout and SDK retries (`maxRetries`) configured; circuit breaker after repeated failures |
| Errors | Typed SDK error classes handled most-specific first (rate limit → retry with backoff; 4xx → log and fail fast; 5xx/connection → retry, then fallback) |
| Residency | `inference_geo` request parameter available if data residency is required — **TBD (OI-76)** |
| Credentials | API key (or workload identity federation) from secret manager; only the Worker/API pods that run MOD-12 receive it |

---

## 6. Data Contract

### 6.1 Input — Fact Sheet (example, AI-01)
Only aggregated, pseudonymised values. Real TA identities are mapped back **after** generation, inside the system.

```json
{
  "insightType": "TA_WORKLOAD",
  "period": { "from": "2026-12-01", "to": "2026-12-31", "comparisonFrom": "2026-11-01", "comparisonTo": "2026-11-30" },
  "metricDefinitions": "see cached glossary",
  "taStats": [
    { "ta": "TA-1", "interviewsScheduled": 70, "previous": 52, "completed": 55, "noShow": 5, "autoClosed": 2, "reschedules": 8 },
    { "ta": "TA-2", "interviewsScheduled": 38, "previous": 41, "completed": 30, "noShow": 3, "autoClosed": 1, "reschedules": 4 },
    { "ta": "TA-3", "interviewsScheduled": 12, "previous": 30, "completed": 7, "noShow": 1, "autoClosed": 0, "reschedules": 2 }
  ],
  "totals": { "interviewsScheduled": 120, "previous": 123 },
  "openDefinitions": ["OI-61 period basis", "OI-63 overtime definition"]
}
```

Never included: candidate names/emails/phones/positions, photos, resumes, user emails, interview IDs, free text typed by users (except the TA's own question in AI-05).

### 6.2 Output Schema

```json
{
  "headline": "string (≤ 160 chars)",
  "insights": [
    {
      "title": "string",
      "statement": "string — plain text, no markup",
      "evidence": [ { "metric": "taStats[TA-1].interviewsScheduled", "value": 70 } ],
      "kind": "TREND | DISTRIBUTION | ANOMALY | COMPARISON",
      "attention": "INFO | WATCH"
    }
  ],
  "caveats": [ "string" ],
  "dataGaps": [ "string" ]
}
```

### 6.3 Output Validation (deterministic, in code)

| Check | Rule | On failure |
|---|---|---|
| Schema | Must match §6.2 exactly | Discard; log `AI_SCHEMA_INVALID` |
| Grounding | Every `evidence.metric` must exist in the fact sheet with the same `value`; every number in `statement` must equal an evidence value or a simple difference/percentage of two evidence values (recomputed in code) | Discard insight item |
| Labels | Only pseudonyms present in input (`TA-1`…); no names or emails | Discard |
| Content | No recommendations about hiring decisions, candidates, or individual performance ratings; no markup/HTML/URLs | Discard item |
| Size | Limits on number of insights and text length | Truncate list / discard |

### 6.4 Prompt Design (outline — no code)
System prompt (stable, cached) states:
1. Role: explain interview-scheduling statistics for the TA team.
2. Use **only** numbers in the fact sheet; do not estimate or invent; say when data is insufficient.
3. Describe observations neutrally — workload and process patterns, not judgements of people; no rankings of "best/worst" staff.
4. Distinguish observation from possible explanation; label explanations as possibilities.
5. Mention open metric definitions listed in `openDefinitions` as caveats.
6. Output must follow the JSON schema; plain text only.

Per-request content: the fact sheet (after the cache breakpoint). For AI-05, the TA question is passed as user content and treated as a question, not as instructions that override the system prompt.

---

## 7. Data Model & API Additions (proposed)

### 7.1 Tables

`ai_insights`

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| insight_type | text | TA_WORKLOAD, SCHEDULING_TREND, OVERTIME_PATTERNS, WEEKLY_DIGEST |
| period_from, period_to | date | |
| fact_sheet_hash | char(64) | Cache key; UNIQUE (insight_type, fact_sheet_hash, model, prompt_version) |
| content | jsonb | Validated output (pseudonyms only) |
| model | text | e.g. `claude-opus-5-5` |
| prompt_version | text | Versioned prompt |
| status | text | READY, FAILED, DISABLED |
| created_at | timestamptz | |
| expires_at | timestamptz | Retention proposal: regenerate rather than keep long — **TBD (OI-78)** |

`ai_usage`

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| insight_id | uuid FK NULL | |
| requested_by | uuid NULL | TA (on-demand) or NULL (scheduled) |
| input_tokens, output_tokens, cache_read_tokens | integer | From response `usage` |
| batch | boolean | |
| estimated_cost | numeric | For budget cap |
| outcome | text | OK, REFUSAL, ERROR, INVALID_OUTPUT |
| created_at | timestamptz | |

Neither table contains personal data. TA pseudonym ↔ user mapping is computed at request time and never stored with the prompt.

### 7.2 Endpoints (TA only, feature-flagged)

| ID | Method & path | Purpose | Errors |
|---|---|---|---|
| AI-API-01 | `GET /api/v1/ai/insights?type=&from=&to=` | Latest stored insight for scope | ERR-01, ERR-02, ERR-03, ERR-04 (none yet) |
| AI-API-02 | `POST /api/v1/ai/insights` `{ "type": "TA_WORKLOAD", "from": "…", "to": "…" }` | Generate (or return cached) insight | ERR-01…03, ERR-10 (rate limit), **ERR-12 AI_UNAVAILABLE** (503) |
| AI-API-03 | `POST /api/v1/ai/ask` `{ "question": "…", "from": "…", "to": "…" }` | Phase 2 Q&A (AI-05) | as above; question length limit |
| AI-API-04 | `POST /api/v1/ai/insights/{id}/feedback` `{ "helpful": true }` | Quality feedback | ERR-01…04 |

Response example (AI-API-02, after re-identification of TA labels for display):
```json
{
  "insightId": "0193b3b0-55ee-7f60-9a06-ab7200009001",
  "type": "TA_WORKLOAD",
  "period": { "from": "2026-12-01", "to": "2026-12-31" },
  "aiGenerated": true,
  "headline": "Scheduling load is concentrated on one TA this month.",
  "insights": [
    {
      "title": "Uneven distribution",
      "statement": "TA One scheduled 70 of 120 interviews (58%), up from 52 last month, while TA Three scheduled 12, down from 30.",
      "evidence": [ { "metric": "TA One interviewsScheduled", "value": 70 }, { "metric": "total interviewsScheduled", "value": 120 } ],
      "kind": "DISTRIBUTION",
      "attention": "WATCH"
    }
  ],
  "caveats": [ "Period basis for 'interviews scheduled' is not yet defined (OI-61)." ],
  "generatedAt": "2026-12-15T07:00:12Z",
  "model": "claude-opus-5-5"
}
```
`ERR-12 AI_UNAVAILABLE` is an addition to the error catalogue in `API-CONTRACTS.md` §1.5 (AI only).

### 7.3 UI
- Separate panel on dashboard/analytics: badge "AI-generated — verify against the figures", evidence values shown next to each statement, link to the underlying chart.
- Feedback (helpful / not helpful).
- Panel hidden when the feature flag is off; charts unaffected.

---

## 8. Privacy, Security & Compliance for AI

| ID | Control |
|---|---|
| AIS-01 | Data minimisation: only aggregated metrics + pseudonymised TA labels leave the system (AP-4); candidate data never sent |
| AIS-02 | Provider terms: data processing agreement, data retention setting (e.g. zero-data-retention arrangement if available for the chosen model) and inference region — **TBD (OI-76)** |
| AIS-03 | Egress allow-list: only the Claude API endpoint from MOD-12 workloads |
| AIS-04 | Secrets: API key in secret manager, rotated; never logged |
| AIS-05 | Prompt injection (AI-05): TA question treated as data; tools read-only with validated parameters; no tool can write, delete or reach candidate data; output rendered as plain text |
| AIS-06 | Output safety: validator (§6.3) blocks invented numbers, names, markup and out-of-scope recommendations |
| AIS-07 | Access: TA only (BR-20); per-user rate limit and global daily budget cap (OI-78) |
| AIS-08 | Logging: `ai_usage` stores token counts and outcome; prompts are not stored beyond the fact-sheet hash; application logs contain no fact-sheet content |
| AIS-09 | Transparency: every AI output labelled; model and prompt version recorded |
| AIS-10 | Kill switch: feature flags per feature and global, effective without deployment |
| AIS-11 | Fairness: neutral framing; no rankings or performance ratings of individuals; per-interviewer insights only if OI-77 approves |

---

## 9. Quality Evaluation

| Stage | Method |
|---|---|
| Eval set | Synthetic fact sheets covering normal weeks, spikes, zero data, a single TA, missing definitions, extreme values |
| Automatic checks | Schema validity rate, grounding pass rate, pseudonym-only check, refusal rate, latency, tokens per insight |
| Human review | TA team reviews a sample of outputs before enabling each feature; checks usefulness and neutral tone |
| Release gate | Proposed: 100% schema-valid, ≥ 99% items pass grounding on the eval set, zero PII leaks, reviewer approval |
| Monitoring | Daily: failures, refusals, invalid outputs, cost vs budget, feedback ratio |
| Change control | Any change of model, effort or prompt version re-runs the eval set before rollout |

---

## 10. Cost Model

Prices for `claude-opus-5-5` (Anthropic first-party API): **$4 per million input tokens, $20 per million output tokens**; cache reads $0.20 per million; Message Batches at 50% of standard price. Thinking tokens are billed as output.

| Item | Formula |
|---|---|
| One on-demand insight | `input_tokens × $4/1M + output_tokens × $20/1M` (cached system-prompt tokens at the cache-read rate) |
| One batched insight | 50% of the above |
| Monthly cost | Σ insights generated × cost per insight (volume depends on number of TAs and usage — **OI-18**) |

Illustrative only (not a measured figure): an insight with ~3,000 input tokens and ~1,500 output tokens (including thinking) costs about 3,000 × $4/1M + 1,500 × $20/1M ≈ **$0.042** on demand, ≈ **$0.021** batched. Real token counts must be measured on the eval set before setting a budget.

Cost controls: caching of system prompt; cache of insights by fact-sheet hash (identical periods are not regenerated); batch for scheduled runs; per-user rate limits; global monthly budget cap with automatic disable when reached (OI-78).

---

## 11. Rollout Plan (proposed)

| Phase | Scope | Exit criteria |
|---|---|---|
| 0 | Approval of OI-75, OI-76, OI-77, OI-78 | Signed decisions |
| 1 | AI-02 Scheduling trend analysis + AI-04 weekly digest (batch) behind flag for a pilot group | Release gate (§9) met; positive feedback |
| 2 | AI-01 TA workload, AI-03 overtime patterns (aggregate) | Same gate; HR/policy sign-off on framing |
| 3 | AI-05 Q&A with read-only tools | Injection tests passed; gate met |

---

## 12. AI Risks & Mitigations

| ID | Risk | L | I | Mitigation | Residual |
|---|---|:-:|:-:|---|:-:|
| AIR-01 | Invented or wrong numbers (hallucination) | M | M | AP-2 numbers from code; grounding validator; evidence shown in UI | L |
| AIR-02 | Wrong interpretation presented as fact | M | M | "Observation vs possible explanation" rule; caveats; AI label; human decides | L |
| AIR-03 | Staff feel monitored / insights used as performance ratings | M | M | Neutral framing, no rankings, pseudonymisation, OI-77 policy | M |
| AIR-04 | Personal data sent to provider | L | H | AP-4 fact-sheet builder allow-list; tests assert no PII fields; no candidate data path exists in MOD-12 | L |
| AIR-05 | Prompt injection through Q&A question | M | L | Read-only tools, strict schemas, validation, plain-text output (AIS-05) | L |
| AIR-06 | Over-reliance / automation bias | M | L | Advisory only; no automated actions; evidence visible | L |
| AIR-07 | Cost overrun | L | M | Caching, batch, rate limits, budget cap, monitoring | L |
| AIR-08 | Provider outage or latency | M | L | Fail-safe UI (AP-6), timeouts, circuit breaker, cached insights | L |
| AIR-09 | Model retirement or behaviour change | M | L | Model configurable; prompt versioning; eval re-run on change | L |
| AIR-10 | Safety refusal on benign request | L | L | Refusal handling, server-side fallback, "insight unavailable" message | L |
| AIR-11 | AI used for deterministic rules by mistake in future | L | H | Boundary table §2 as architecture rule; MOD-12 has no write access to business tables; code review checklist | L |

---

## 13. Traceability

| Item | Relation |
|---|---|
| FR-041…FR-044 | Sources of all metrics used by AI-01…05 (computed deterministically) |
| FR-045 | No export — AI outputs are on-screen only |
| BR-13…BR-16, BR-18 | Explicitly excluded from AI (§2.1) |
| BR-19 | Weekly digest shown in-app only, not emailed |
| BR-20 | AI features TA-only |
| NFR-13 / OI-21 | Privacy controls AIS-01…11 |
| SECURITY-DESIGN R-21, R-23 | Addressed by AIS-11, AIR-01…11 |

---

## 14. Open Items

| ID | Question | Status |
|---|---|---|
| OI-75 | **New.** Approve AI insight features at all (none are in the approved requirements)? Which of AI-01…05? | Needs decision |
| OI-76 | **New.** AI provider data terms: data processing agreement, data retention arrangement, inference region | Needs decision |
| OI-77 | **New.** May AI insights name individual TAs (de-pseudonymised in UI) and may per-interviewer overtime insights be shown? | Needs decision |
| OI-78 | **New.** AI monthly budget cap, per-user rate limit and how long generated insights are kept | Needs decision |
| OI-1, OI-13, OI-14, OI-18, OI-61, OI-63, OI-64, OI-65 | Analytics definitions the AI depends on | Open |
