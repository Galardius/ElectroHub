CREATE TABLE team_members (
  id TEXT PRIMARY KEY NOT NULL,
  identity_issuer TEXT NOT NULL,
  identity_subject TEXT NOT NULL,
  email TEXT NOT NULL,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('technician', 'department_manager', 'system_admin')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  UNIQUE (identity_issuer, identity_subject)
);

CREATE TABLE signed_inspections (
  id TEXT PRIMARY KEY NOT NULL,
  source_draft_id TEXT UNIQUE,
  form_id TEXT NOT NULL,
  form_revision TEXT NOT NULL,
  performed_on TEXT NOT NULL,
  signed_at TEXT NOT NULL,
  signer_id TEXT NOT NULL REFERENCES team_members(id),
  snapshot_json TEXT NOT NULL CHECK (json_valid(snapshot_json) AND json_type(snapshot_json) = 'object'),
  signature_object_key TEXT NOT NULL UNIQUE CHECK (length(trim(signature_object_key)) > 0),
  corrects_id TEXT,
  correction_reason TEXT,
  UNIQUE (id, form_id),
  FOREIGN KEY (corrects_id, form_id) REFERENCES signed_inspections(id, form_id),
  CHECK (
    (corrects_id IS NULL AND correction_reason IS NULL)
    OR (corrects_id IS NOT NULL AND corrects_id <> id
        AND correction_reason IS NOT NULL AND length(trim(correction_reason)) > 0)
  )
);

CREATE INDEX signed_inspections_by_date ON signed_inspections(performed_on DESC, signed_at DESC);
CREATE INDEX signed_inspections_by_correction ON signed_inspections(corrects_id);

CREATE TRIGGER signed_inspections_reject_duplicate_insert
BEFORE INSERT ON signed_inspections
WHEN EXISTS (
  SELECT 1 FROM signed_inspections
  WHERE id = NEW.id OR source_draft_id = NEW.source_draft_id
    OR signature_object_key = NEW.signature_object_key
)
BEGIN
  SELECT RAISE(ABORT, 'signed inspection already exists');
END;

CREATE TRIGGER signed_inspections_require_active_signer
BEFORE INSERT ON signed_inspections
WHEN NOT EXISTS (
  SELECT 1 FROM team_members
  WHERE id = NEW.signer_id AND active = 1
)
BEGIN
  SELECT RAISE(ABORT, 'active signer required');
END;

CREATE TRIGGER signed_inspections_restrict_corrections
BEFORE INSERT ON signed_inspections
WHEN NEW.corrects_id IS NOT NULL AND NOT EXISTS (
  SELECT 1 FROM team_members
  WHERE id = NEW.signer_id AND active = 1
    AND role IN ('department_manager', 'system_admin')
)
BEGIN
  SELECT RAISE(ABORT, 'manager required for correction');
END;

CREATE TRIGGER signed_inspections_preserve_original_on_update
BEFORE UPDATE ON signed_inspections
BEGIN
  SELECT RAISE(ABORT, 'signed inspections are immutable');
END;

CREATE TRIGGER signed_inspections_preserve_original_on_delete
BEFORE DELETE ON signed_inspections
BEGIN
  SELECT RAISE(ABORT, 'signed inspections are immutable');
END;

CREATE TABLE external_maintenance_reports (
  id TEXT PRIMARY KEY NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('chemical-cleaning', 'validation', 'certified-inspection', 'external-service')),
  equipment_label TEXT NOT NULL CHECK (length(trim(equipment_label)) > 0),
  performed_on TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  recorded_by TEXT NOT NULL REFERENCES team_members(id),
  approval_object_key TEXT NOT NULL UNIQUE CHECK (length(trim(approval_object_key)) > 0),
  approval_filename TEXT NOT NULL CHECK (length(trim(approval_filename)) > 0),
  approval_content_type TEXT NOT NULL CHECK (approval_content_type IN (
    'application/pdf', 'image/jpeg', 'image/png', 'image/webp'
  ))
);

CREATE INDEX external_maintenance_by_date ON external_maintenance_reports(performed_on DESC, recorded_at DESC);

CREATE TRIGGER external_maintenance_require_active_member
BEFORE INSERT ON external_maintenance_reports
WHEN NOT EXISTS (
  SELECT 1 FROM team_members
  WHERE id = NEW.recorded_by AND active = 1
)
BEGIN
  SELECT RAISE(ABORT, 'active team member required');
END;
