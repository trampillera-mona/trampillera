-- NYONYA staff identity context and branch-scoped station assignments.
-- No branch, employee or role assignments are seeded. Production provisioning is explicit.

CREATE TABLE nyonya_branches (
  id BIGSERIAL PRIMARY KEY,
  branch_key TEXT NOT NULL UNIQUE
    CHECK (branch_key ~ '^[a-z0-9][a-z0-9._-]{1,79}$'),
  name TEXT NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 160),
  country_code CHAR(2) NOT NULL CHECK (country_code ~ '^[A-Z]{2}$'),
  timezone TEXT NOT NULL CHECK (length(btrim(timezone)) BETWEEN 1 AND 80),
  currency CHAR(3) NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT','ACTIVE','INACTIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE nyonya_stations (
  id BIGSERIAL PRIMARY KEY,
  branch_id BIGINT NOT NULL REFERENCES nyonya_branches(id) ON DELETE RESTRICT,
  station_key TEXT NOT NULL
    CHECK (station_key IN ('HOST','SERVICE','KITCHEN','BAR','PASS','RUNNER','MANAGER')),
  display_name TEXT NOT NULL CHECK (length(btrim(display_name)) BETWEEN 1 AND 100),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','INACTIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(branch_id, station_key),
  UNIQUE(branch_id, id)
);

CREATE TABLE nyonya_staff_assignments (
  id BIGSERIAL PRIMARY KEY,
  employee_id BIGINT NOT NULL REFERENCES employees(id) ON DELETE RESTRICT,
  branch_id BIGINT NOT NULL REFERENCES nyonya_branches(id) ON DELETE RESTRICT,
  station_id BIGINT NOT NULL,
  role_key TEXT NOT NULL
    CHECK (role_key IN ('HOST','WAITER','KITCHEN','BAR','EXPO','RUNNER','SHIFT_MANAGER')),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','ENDED','SUSPENDED')),
  valid_from DATE NOT NULL DEFAULT CURRENT_DATE,
  valid_until DATE,
  assigned_by TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  FOREIGN KEY (branch_id, station_id)
    REFERENCES nyonya_stations(branch_id, id) ON DELETE RESTRICT,
  CHECK (valid_until IS NULL OR valid_until >= valid_from),
  UNIQUE(employee_id, branch_id, station_id, role_key)
);

CREATE INDEX nyonya_staff_assignments_employee_idx
  ON nyonya_staff_assignments(employee_id, status, valid_from, valid_until);
CREATE INDEX nyonya_staff_assignments_branch_station_idx
  ON nyonya_staff_assignments(branch_id, station_id, status);

CREATE TABLE nyonya_staff_audit (
  id BIGSERIAL PRIMARY KEY,
  actor_type TEXT NOT NULL CHECK (actor_type IN ('ADMIN','EMPLOYEE','SYSTEM')),
  actor_key TEXT NOT NULL,
  branch_id BIGINT REFERENCES nyonya_branches(id) ON DELETE RESTRICT,
  station_id BIGINT REFERENCES nyonya_stations(id) ON DELETE RESTRICT,
  action TEXT NOT NULL CHECK (length(btrim(action)) BETWEEN 1 AND 100),
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX nyonya_staff_audit_created_idx ON nyonya_staff_audit(created_at DESC);
CREATE INDEX nyonya_staff_audit_branch_idx ON nyonya_staff_audit(branch_id, created_at DESC);

COMMENT ON TABLE nyonya_branches IS
  'Explicitly provisioned NYONYA restaurant branches. No branch is assumed or seeded.';
COMMENT ON TABLE nyonya_stations IS
  'Branch-specific staff workstations; a station is not itself an employee permission.';
COMMENT ON TABLE nyonya_staff_assignments IS
  'Effective-dated employee role/station assignment, checked server-side on every protected request.';
COMMENT ON TABLE nyonya_staff_audit IS
  'Dedicated audit trail for NYONYA staff context and provisioning actions; not a simulated shift log.';
