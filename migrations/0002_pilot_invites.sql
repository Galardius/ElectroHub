CREATE UNIQUE INDEX team_members_one_email_per_issuer
ON team_members(identity_issuer, email COLLATE NOCASE);

CREATE TABLE pilot_invites (
  identity_issuer TEXT NOT NULL,
  email TEXT COLLATE NOCASE NOT NULL,
  display_name TEXT NOT NULL CHECK (length(trim(display_name)) > 0),
  role TEXT NOT NULL CHECK (role IN ('technician', 'department_manager', 'system_admin')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  PRIMARY KEY (identity_issuer, email)
);
