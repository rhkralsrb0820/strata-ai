-- STRATA AI schema (SQLite). Single source of truth shared by Claude Code, Codex, automation.
PRAGMA foreign_keys = ON;

-- Company / product / model as distinct entity kinds; industry-agnostic.
CREATE TABLE entity (
  id        TEXT PRIMARY KEY,                -- e.g. 'co:openai', 'pr:codex', 'md:gpt-6.3-astra'
  kind      TEXT NOT NULL CHECK (kind IN ('company','product','model')),
  name      TEXT NOT NULL,
  is_ours   INTEGER NOT NULL DEFAULT 0,      -- 1 = our (hypothetical) company
  meta_json TEXT
);

CREATE TABLE source (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  url           TEXT,
  access_method TEXT,                        -- api | manual | download
  terms_note    TEXT,
  checked_at    TEXT
);

CREATE TABLE relation (
  from_id   TEXT NOT NULL REFERENCES entity(id),
  to_id     TEXT NOT NULL REFERENCES entity(id),
  type      TEXT NOT NULL CHECK (type IN ('developed_by','powered_by','direct_competitor','adjacent_competitor','tech_supplier')),
  context   TEXT,                            -- e.g. candidate id for competitor tiers
  source_id TEXT REFERENCES source(id),
  PRIMARY KEY (from_id, to_id, type, context)
);

-- Governance fields (PRD §12) on every fact.
CREATE TABLE record (
  id                INTEGER PRIMARY KEY,
  entity_id         TEXT REFERENCES entity(id),
  category          TEXT NOT NULL,           -- e.g. financial.revenue, profile.arr, pricing.plan
  source_id         TEXT REFERENCES source(id),
  source_url        TEXT,
  period            TEXT,                    -- e.g. FY2025, 9M2026, as-of date
  published_at      TEXT,
  collected_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at        TEXT,
  original_value    TEXT,
  normalized_value  REAL,
  unit              TEXT,
  currency          TEXT,
  evidence_class    TEXT NOT NULL CHECK (evidence_class IN ('A','B','C','D','E','F','G','H')),
  layer             TEXT NOT NULL CHECK (layer IN ('raw','processed','ai','assumption')),
  confidence        TEXT CHECK (confidence IN ('high','medium','low')),
  validation_status TEXT NOT NULL DEFAULT 'unverified' CHECK (validation_status IN ('unverified','verified','rejected')),
  methodology       TEXT,
  limitations       TEXT,
  -- assumptions (G) and synthetic data (H) must never pose as other layers
  CHECK (evidence_class NOT IN ('G','H') OR layer = 'assumption')
);

CREATE TABLE analysis_run (
  id         TEXT PRIMARY KEY,               -- task id, e.g. T-001
  agent      TEXT NOT NULL,                  -- codex | claude-code | human
  model      TEXT,
  tool       TEXT,
  run_at     TEXT,
  conditions TEXT,
  status     TEXT NOT NULL CHECK (status IN ('requested','done','partial','failed'))
);

CREATE TABLE feedback (
  id              TEXT PRIMARY KEY,          -- e.g. 'gh:openai/codex#1234'
  entity_id       TEXT NOT NULL REFERENCES entity(id),
  source_url      TEXT NOT NULL,
  title           TEXT,
  body            TEXT,                      -- PII-masked
  status          TEXT,
  labels          TEXT,                      -- JSON array
  comments_count  INTEGER,
  reactions       INTEGER,
  created_at      TEXT,
  updated_at      TEXT,
  collected_at    TEXT NOT NULL DEFAULT (datetime('now')),
  dup_group       TEXT,
  category_ai     TEXT,
  severity_ai     INTEGER CHECK (severity_ai BETWEEN 1 AND 4),
  hypothesis_ai   TEXT,                      -- JSON array of hypothesis ids
  evidence_ai     TEXT,                      -- verbatim quote from title/body (checked on import)
  confidence_ai   TEXT,
  rationale_ai    TEXT,
  category_human  TEXT,
  severity_human  INTEGER CHECK (severity_human BETWEEN 1 AND 4),
  review_status   TEXT NOT NULL DEFAULT 'unreviewed' CHECK (review_status IN ('unreviewed','confirmed','corrected','excluded')),
  analysis_run_id TEXT REFERENCES analysis_run(id)
);

CREATE TABLE change_log (
  id         INTEGER PRIMARY KEY,
  table_name TEXT NOT NULL,
  row_id     TEXT NOT NULL,
  field      TEXT NOT NULL,
  old        TEXT,
  new        TEXT,
  changed_by TEXT NOT NULL,
  changed_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Business hypotheses to validate (PRD §2).
CREATE TABLE hypothesis (
  id    TEXT PRIMARY KEY,
  title TEXT NOT NULL
);

-- Opportunity candidates A–E and scoring.
CREATE TABLE criterion (
  id     TEXT PRIMARY KEY,
  name   TEXT NOT NULL,
  weight REAL NOT NULL CHECK (weight >= 0),
  rubric TEXT                                -- 1–5 definitions, approved by PM (Day 11)
);

CREATE TABLE opportunity (
  id          TEXT PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT
);

CREATE TABLE opportunity_score (
  opportunity_id TEXT NOT NULL REFERENCES opportunity(id),
  criterion_id   TEXT NOT NULL REFERENCES criterion(id),
  score          INTEGER CHECK (score BETWEEN 1 AND 5),   -- NULL = missing, never 0
  rationale      TEXT,
  record_ids     TEXT,                                    -- JSON array of evidence record ids
  PRIMARY KEY (opportunity_id, criterion_id)
);

-- Model evaluation (public benchmarks live in record; this is our own eval set).
CREATE TABLE eval_case (
  id               TEXT PRIMARY KEY,
  scenario         TEXT NOT NULL,
  input            TEXT,
  question         TEXT NOT NULL,
  expected         TEXT,
  criteria         TEXT,
  critical_failure TEXT
);

CREATE TABLE eval_result (
  id                INTEGER PRIMARY KEY,
  case_id           TEXT NOT NULL REFERENCES eval_case(id),
  model_entity_id   TEXT NOT NULL REFERENCES entity(id),
  response          TEXT,
  result            TEXT CHECK (result IN ('pass','fail','partial')),
  reviewer_feedback TEXT,
  run_at            TEXT,
  executed          INTEGER NOT NULL DEFAULT 0  -- 0 = not actually run; never shown as a result
);

CREATE TABLE decision (
  id               INTEGER PRIMARY KEY,
  title            TEXT NOT NULL,
  problem          TEXT,
  evidence         TEXT,
  counter_evidence TEXT,
  solution         TEXT,
  alternatives     TEXT,
  impact           TEXT,
  budget           TEXT,
  owner            TEXT,
  metrics          TEXT,
  risks            TEXT,
  stop_conditions  TEXT,
  next_review      TEXT,
  outcome          TEXT CHECK (outcome IN ('Invest','Pilot','Additional Research','Hold','Stop')),
  created_at       TEXT NOT NULL DEFAULT (datetime('now'))
);
