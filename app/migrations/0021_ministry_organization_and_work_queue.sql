-- 0021: JARVISER Ministry organizational registry and role-based work queue.
-- This creates role queues and governance records only. It does not invent staff,
-- grant permissions, activate feeds, or assign work to unregistered identities.

CREATE TABLE IF NOT EXISTS ministry_units (
  unit_key TEXT PRIMARY KEY CHECK (unit_key ~ '^[a-z0-9][a-z0-9._-]{1,79}$'),
  name TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 160),
  unit_type TEXT NOT NULL CHECK (unit_type IN ('MINISTRY','DEPUTY_OFFICE','DIRECTORATE','DEPARTMENT','UNIT')),
  parent_unit_key TEXT REFERENCES ministry_units(unit_key) ON DELETE RESTRICT,
  remit TEXT NOT NULL DEFAULT '',
  application_scopes TEXT[] NOT NULL DEFAULT '{}',
  lifecycle TEXT NOT NULL DEFAULT 'REGISTERED' CHECK (lifecycle IN ('PROPOSED','REGISTERED','AVAILABLE','ACTIVE','PAUSED','BLOCKED','RETIRED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ministry_units_parent_idx ON ministry_units(parent_unit_key,lifecycle);

CREATE TABLE IF NOT EXISTS ministry_role_queues (
  role_key TEXT PRIMARY KEY CHECK (role_key ~ '^[a-z0-9][a-z0-9._-]{1,79}$'),
  unit_key TEXT NOT NULL REFERENCES ministry_units(unit_key) ON DELETE RESTRICT,
  title TEXT NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 160),
  authority_level SMALLINT NOT NULL CHECK (authority_level BETWEEN 1 AND 6),
  remit TEXT NOT NULL DEFAULT '',
  lifecycle TEXT NOT NULL DEFAULT 'REGISTERED' CHECK (lifecycle IN ('PROPOSED','REGISTERED','AVAILABLE','ACTIVE','PAUSED','BLOCKED','RETIRED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ministry_role_queues_unit_idx ON ministry_role_queues(unit_key,lifecycle);

CREATE TABLE IF NOT EXISTS ministry_staff_role_assignments (
  id BIGSERIAL PRIMARY KEY,
  employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
  role_key TEXT NOT NULL REFERENCES ministry_role_queues(role_key) ON DELETE RESTRICT,
  assignment_type TEXT NOT NULL DEFAULT 'PRIMARY' CHECK (assignment_type IN ('PRIMARY','ACTING','SUPPORT')),
  valid_from TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','ENDED','REVOKED')),
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (valid_until IS NULL OR valid_until > valid_from)
);
CREATE UNIQUE INDEX IF NOT EXISTS ministry_staff_role_active_unique
  ON ministry_staff_role_assignments(employee_id,role_key)
  WHERE status='ACTIVE';
CREATE INDEX IF NOT EXISTS ministry_staff_role_role_idx
  ON ministry_staff_role_assignments(role_key,status,valid_from DESC);

CREATE TABLE IF NOT EXISTS ministry_work_orders (
  id BIGSERIAL PRIMARY KEY,
  title TEXT NOT NULL CHECK (length(btrim(title)) BETWEEN 3 AND 200),
  description TEXT NOT NULL DEFAULT '',
  unit_key TEXT NOT NULL REFERENCES ministry_units(unit_key) ON DELETE RESTRICT,
  role_key TEXT NOT NULL REFERENCES ministry_role_queues(role_key) ON DELETE RESTRICT,
  assigned_employee_id BIGINT REFERENCES employees(id) ON DELETE RESTRICT,
  priority TEXT NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('LOW','NORMAL','HIGH','CRITICAL')),
  due_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'QUEUED' CHECK (status IN ('QUEUED','ASSIGNED','IN_PROGRESS','SUBMITTED','VERIFIED','REJECTED','HOLD','CANCELLED')),
  created_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (assigned_employee_id IS NULL OR status <> 'QUEUED')
);
CREATE INDEX IF NOT EXISTS ministry_work_orders_queue_idx
  ON ministry_work_orders(status,priority,due_at,created_at);
CREATE INDEX IF NOT EXISTS ministry_work_orders_unit_idx
  ON ministry_work_orders(unit_key,status,created_at DESC);

CREATE TABLE IF NOT EXISTS ministry_work_order_events (
  id BIGSERIAL PRIMARY KEY,
  work_order_id BIGINT NOT NULL REFERENCES ministry_work_orders(id) ON DELETE RESTRICT,
  event_type TEXT NOT NULL CHECK (event_type IN ('CREATED','ASSIGNED','REASSIGNED','STATUS_CHANGED','NOTE_ADDED')),
  actor TEXT NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(details)='object'),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS ministry_work_order_events_order_idx
  ON ministry_work_order_events(work_order_id,created_at,id);

-- Append-only event history: no UPDATE or DELETE privileges are used by application routes.
COMMENT ON TABLE ministry_work_order_events IS
  'Append-only event history for Ministry task assignment and state transitions.';

-- Seed only the organizational catalogue and role queues. All units and queues start
-- REGISTERED (not ACTIVE); staff assignments and work orders remain empty.
INSERT INTO ministry_units(unit_key,name,unit_type,parent_unit_key,remit,application_scopes) VALUES
('jarviser-ministry','JARVISER Ministry','MINISTRY',NULL,'Central coordination, mandate, governance and cross-application oversight.','{}'),
('deputy-operations','Deputy Office: Operations and Newsroom Delivery','DEPUTY_OFFICE','jarviser-ministry','Intake, research, editorial production and routing readiness.','{}'),
('deputy-assurance','Deputy Office: Governance, Assurance and Resilience','DEPUTY_OFFICE','jarviser-ministry','Internal control, security, standards, rights and continuity.','{}'),
('deputy-technology','Deputy Office: Technology and Ecosystem Integration','DEPUTY_OFFICE','jarviser-ministry','Platform engineering, connectors, application integration and recovery.','{}'),
('minister-secretariat','Office of the Minister / Secretariat','DIRECTORATE','jarviser-ministry','Agenda, instructions, delegations, decision register and escalation.','{}'),
('newsroom-operations','Operations and Newsroom Directorate','DIRECTORATE','deputy-operations','Shared intake, desk coordination, editorial delivery and application liaison.','{}'),
('research-intelligence','Research, Intelligence and Strategic Analysis Directorate','DIRECTORATE','deputy-operations','Cross-domain research, evidence methodology, market and strategic analysis.','{}'),
('governance-assurance','Governance, Assurance and Resilience Directorate','DIRECTORATE','deputy-assurance','Independent review, internal control, security, rights and audit.','{}'),
('technology-integration','Technology and Ecosystem Integration Directorate','DIRECTORATE','deputy-technology','Newsroom platform, connectors, subscriptions, reliability and automation governance.','{}'),
('administration-capability','Administration and Capability Directorate','DIRECTORATE','jarviser-ministry','Staff registry, qualifications, capacity planning and documentation.','{}'),
('defence-security','Defence, Security and Strategic Industry','DEPARTMENT','newsroom-operations','Defence policy, procurement, maritime, aerospace, industrial production and security.','{defence-industry-live}'),
('real-estate-urban','Real Estate, Construction and Urban Systems','DEPARTMENT','newsroom-operations','Listings, markets, construction, infrastructure, valuation and luxury assets.','{luximmo}'),
('gaming-interactive','Gaming and Interactive Entertainment','DEPARTMENT','newsroom-operations','Games, studios, platforms, esports, engines, VR/AR and gaming devices.','{gaming-applications}'),
('technology-ai','Technology, AI and Digital Infrastructure','DEPARTMENT','research-intelligence','AI, software, semiconductors, robotics, cybersecurity, cloud and developer tools.','{technology-applications}'),
('economy-industry','Economy, Finance and Industry','DEPARTMENT','research-intelligence','Macroeconomics, manufacturing, trade, logistics, investment and productivity.','{}'),
('energy-climate','Energy, Climate and Infrastructure','DEPARTMENT','research-intelligence','Power, grids, renewables, climate indicators and critical infrastructure.','{}'),
('science-research','Science, Research and Education','DEPARTMENT','research-intelligence','Scientific publications, laboratories, research funding and education policy.','{}'),
('media-culture','Media, Film, Music and Creator Economy','DEPARTMENT','newsroom-operations','Film, music, publishing, creator platforms, production and licensing.','{media-applications}'),
('society-policy','Society, Public Policy and Regional Affairs','DEPARTMENT','research-intelligence','Public institutions, law, policy, demographics and regional affairs.','{}'),
('transport-mobility','Transport, Mobility and Logistics','DEPARTMENT','research-intelligence','Aviation, rail, road, shipping, ports, logistics and mobility technology.','{}'),
('culture-travel','Culture, Travel and Lifestyle','DEPARTMENT','newsroom-operations','Heritage, tourism, hospitality, design, architecture and events.','{}'),
('emerging-topics','Cross-Domain Emerging Topics','DEPARTMENT','research-intelligence','Temporary scoped desks with an owner, review date and explicit subscriptions.','{}'),
('internal-control','Internal Control and Audit Unit','UNIT','governance-assurance','Independent process and journal reconciliation.','{}'),
('security-integrity','Security, Integrity and Access Control Unit','UNIT','governance-assurance','Access reviews, security incidents and integrity controls.','{}'),
('standards-compliance','Standards, Legal, Privacy and Compliance Unit','UNIT','governance-assurance','Safety, privacy, standards and restricted-content review.','{}'),
('rights-licensing','Rights, Licensing and Attribution Unit','UNIT','governance-assurance','Copyright, licensing and source attribution review.','{}'),
('journal-reconciliation','Journal Reconciliation Unit','UNIT','governance-assurance','Read-only reconciliation of application-local journals.','{}'),
('application-integration','Application Integration and Subscription Registry Unit','UNIT','technology-integration','Application adapters, subscriptions, routing contracts and acknowledgements.','{}'),
('continuity-recovery','Continuity, Incident and Recovery Unit','UNIT','technology-integration','Failover, retries, rollback and recovery testing.','{}')
ON CONFLICT(unit_key) DO UPDATE SET
 name=EXCLUDED.name,unit_type=EXCLUDED.unit_type,parent_unit_key=EXCLUDED.parent_unit_key,
 remit=EXCLUDED.remit,application_scopes=EXCLUDED.application_scopes,updated_at=NOW();

INSERT INTO ministry_role_queues(role_key,unit_key,title,authority_level,remit) VALUES
('minister','jarviser-ministry','Minister / JARVISER Orchestrator',2,'Cross-unit coordination and delegated ministerial decisions.'),
('deputy-operations','deputy-operations','Deputy Minister: Operations',3,'Routine operational coordination within written delegation.'),
('deputy-assurance','deputy-assurance','Deputy Minister: Governance and Assurance',3,'Control, security and continuity coordination within written delegation.'),
('deputy-technology','deputy-technology','Deputy Minister: Technology',3,'Technical integration and service continuity coordination.'),
('directorate-head','minister-secretariat','Directorate Head',4,'Owns a directorate queue and escalation path.'),
('intake-officer','newsroom-operations','Source Intake Officer',6,'Collects and registers source material; no verification authority.'),
('researcher','research-intelligence','Researcher / Analyst',6,'Researches claims and records evidence.'),
('verifier','research-intelligence','Verification Specialist',6,'Performs independent evidence checks.'),
('rights-reviewer','rights-licensing','Rights and Attribution Reviewer',6,'Reviews rights and attribution.'),
('standards-reviewer','standards-compliance','Standards and Privacy Reviewer',6,'Reviews standards, safety and privacy.'),
('editor','newsroom-operations','Editor',6,'Editorial review and content preparation.'),
('routing-officer','application-integration','Application Routing Officer',6,'Prepares destination routing after mandatory gates pass.'),
('internal-controller','internal-control','Internal Control Auditor',6,'Independent process and journal reconciliation.'),
('security-auditor','security-integrity','Security and Integrity Auditor',6,'Independent security and access review.'),
('journal-auditor','journal-reconciliation','Journal Reconciliation Auditor',6,'Read-only comparison of application-local journals.'),
('integration-engineer','technology-integration','Integration Engineer',6,'Maintains adapters and data contracts.'),
('continuity-officer','continuity-recovery','Continuity and Recovery Officer',6,'Tests failover, replay and rollback.'),
('staff-registrar','administration-capability','Staff and Agent Registrar',6,'Maintains registered identities and qualification records.'),
('standards-censor','standards-compliance','Standards Gate Reviewer',6,'Applies published standards; cannot silently erase or rewrite source records.')
ON CONFLICT(role_key) DO UPDATE SET
 unit_key=EXCLUDED.unit_key,title=EXCLUDED.title,authority_level=EXCLUDED.authority_level,
 remit=EXCLUDED.remit,updated_at=NOW();

CREATE OR REPLACE FUNCTION trampillera_reject_ministry_event_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  RAISE EXCEPTION 'Ministry work-order events are append-only'
    USING ERRCODE = '55000';
END;
$$;
DROP TRIGGER IF EXISTS ministry_work_order_events_append_only ON ministry_work_order_events;
CREATE TRIGGER ministry_work_order_events_append_only
BEFORE UPDATE OR DELETE ON ministry_work_order_events
FOR EACH ROW EXECUTE FUNCTION trampillera_reject_ministry_event_mutation();
