-- ============================================================
-- LEGPRO HRIS — Production PostgreSQL Schema
-- Version: 2.0.0
-- Generated: 2025-06-18
-- Architecture: Multi-Tenant (Organization-Scoped)
-- ============================================================

-- ============================================================
-- EXTENSIONS
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";       -- trigram full-text search
CREATE EXTENSION IF NOT EXISTS "btree_gin";     -- composite index support
CREATE EXTENSION IF NOT EXISTS "pgcrypto";      -- encryption helpers

-- ============================================================
-- CUSTOM TYPES (ENUMS)
-- ============================================================

DO $$ BEGIN
  CREATE TYPE "OrgStatus"           AS ENUM ('ACTIVE','SUSPENDED','TRIAL','INACTIVE');
  CREATE TYPE "OrgPlan"             AS ENUM ('STARTER','GROWTH','ENTERPRISE','CUSTOM');
  CREATE TYPE "UserStatus"          AS ENUM ('ACTIVE','INACTIVE','LOCKED','PENDING_VERIFICATION');
  CREATE TYPE "EmployeeStatus"      AS ENUM ('ACTIVE','INACTIVE','ON_LEAVE','PROBATION','TERMINATED','RESIGNED','RETIRED');
  CREATE TYPE "EmploymentType"      AS ENUM ('FULL_TIME','PART_TIME','CONTRACT','INTERN','CONSULTANT','FREELANCER');
  CREATE TYPE "Gender"              AS ENUM ('MALE','FEMALE','NON_BINARY','PREFER_NOT_TO_SAY');
  CREATE TYPE "BloodGroup"          AS ENUM ('A_POSITIVE','A_NEGATIVE','B_POSITIVE','B_NEGATIVE','O_POSITIVE','O_NEGATIVE','AB_POSITIVE','AB_NEGATIVE');
  CREATE TYPE "MaritalStatus"       AS ENUM ('SINGLE','MARRIED','DIVORCED','WIDOWED','SEPARATED');
  CREATE TYPE "DocumentType"        AS ENUM ('PAN_CARD','AADHAR_CARD','PASSPORT','DRIVING_LICENSE','VOTER_ID','OFFER_LETTER','APPOINTMENT_LETTER','EXPERIENCE_LETTER','DEGREE_CERTIFICATE','SALARY_SLIP','OTHER');
  CREATE TYPE "AttendanceStatus"    AS ENUM ('PRESENT','ABSENT','LATE','HALF_DAY','ON_LEAVE','HOLIDAY','WEEKEND','WORK_FROM_HOME');
  CREATE TYPE "TimesheetStatus"     AS ENUM ('DRAFT','SUBMITTED','APPROVED','REJECTED');
  CREATE TYPE "LeaveStatus"         AS ENUM ('PENDING','APPROVED','REJECTED','CANCELLED','WITHDRAWN');
  CREATE TYPE "GoalStatus"          AS ENUM ('NOT_STARTED','IN_PROGRESS','ON_HOLD','COMPLETED','CANCELLED');
  CREATE TYPE "GoalCategory"        AS ENUM ('PERFORMANCE','LEARNING','BUSINESS','PERSONAL','TEAM');
  CREATE TYPE "Priority"            AS ENUM ('LOW','MEDIUM','HIGH','CRITICAL');
  CREATE TYPE "ReviewStatus"        AS ENUM ('DRAFT','SUBMITTED','IN_REVIEW','ACKNOWLEDGED','COMPLETED');
  CREATE TYPE "ReviewType"          AS ENUM ('QUARTERLY','HALF_YEARLY','ANNUAL','PROBATION','PIP');
  CREATE TYPE "ApprovalStatus"      AS ENUM ('PENDING','APPROVED','REJECTED','ON_HOLD');
  CREATE TYPE "CandidateStatus"     AS ENUM ('OFFER_SENT','OFFER_ACCEPTED','OFFER_REJECTED','DOCUMENTS_PENDING','DOCUMENTS_SUBMITTED','BACKGROUND_CHECK','READY_TO_JOIN','JOINED','NO_SHOW','WITHDRAWN');
  CREATE TYPE "BGVStatus"           AS ENUM ('PENDING','IN_PROGRESS','COMPLETED','FAILED','WAIVED');
  CREATE TYPE "OnboardingTaskStatus" AS ENUM ('PENDING','IN_PROGRESS','COMPLETED','SKIPPED');
  CREATE TYPE "TicketStatus"        AS ENUM ('OPEN','IN_PROGRESS','WAITING_FOR_INFO','RESOLVED','CLOSED','REOPENED');
  CREATE TYPE "TicketCategory"      AS ENUM ('IT_SUPPORT','HR_QUERY','PAYROLL','LEAVE','ASSET','COMPLIANCE','GENERAL','FACILITY');
  CREATE TYPE "AssetStatus"         AS ENUM ('AVAILABLE','ASSIGNED','MAINTENANCE','RETIRED','LOST','DISPOSED');
  CREATE TYPE "AssetCategory"       AS ENUM ('LAPTOP','DESKTOP','MOBILE','TABLET','MONITOR','KEYBOARD','MOUSE','HEADSET','CHAIR','DESK','VEHICLE','OTHER');
  CREATE TYPE "AssetCondition"      AS ENUM ('EXCELLENT','GOOD','FAIR','POOR','DAMAGED');
  CREATE TYPE "PayrollStatus"       AS ENUM ('DRAFT','PROCESSING','PROCESSED','APPROVED','PAID','FAILED');
  CREATE TYPE "SalaryComponentType" AS ENUM ('EARNING','DEDUCTION','BENEFIT');
  CREATE TYPE "CalculationType"     AS ENUM ('FIXED','PERCENTAGE','FORMULA');
  CREATE TYPE "ExitType"            AS ENUM ('VOLUNTARY','INVOLUNTARY','RETIREMENT','CONTRACT_END','ABANDONMENT','DEATH');
  CREATE TYPE "ExitStatus"          AS ENUM ('INITIATED','NOTICE_PERIOD','CLEARANCE','FNF_PROCESSING','COMPLETED','CANCELLED');
  CREATE TYPE "NotificationType"    AS ENUM ('LEAVE_REQUEST','LEAVE_APPROVED','LEAVE_REJECTED','PAYROLL_PROCESSED','TASK_ASSIGNED','REVIEW_DUE','BIRTHDAY','WORK_ANNIVERSARY','TICKET_UPDATE','ASSET_ASSIGNED','GENERAL','ALERT');
  CREATE TYPE "SuccessionTier"      AS ENUM ('READY_NOW','READY_1_YEAR','READY_2_YEARS','POTENTIAL');
  CREATE TYPE "ReimbursementStatus" AS ENUM ('DRAFT','SUBMITTED','APPROVED','REJECTED','PAID');
  CREATE TYPE "FNFStatus"           AS ENUM ('PENDING','IN_PROGRESS','APPROVED','PAID');
EXCEPTION WHEN duplicate_object THEN null;
END $$;

-- ============================================================
-- HELPER: Auto-Update updatedAt Trigger
-- ============================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW."updatedAt" = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- MODULE 1: ORGANIZATION
-- ============================================================

CREATE TABLE IF NOT EXISTS organizations (
  id              UUID          NOT NULL DEFAULT uuid_generate_v4(),
  name            VARCHAR(255)  NOT NULL,
  "legalName"     VARCHAR(255),
  subdomain       VARCHAR(100)  NOT NULL,
  domain          VARCHAR(255),
  logo            TEXT,
  favicon         TEXT,
  website         TEXT,
  email           VARCHAR(255),
  phone           VARCHAR(20),
  address         TEXT,
  city            VARCHAR(100),
  state           VARCHAR(100),
  country         VARCHAR(100)  DEFAULT 'India',
  pincode         VARCHAR(10),
  gstin           VARCHAR(20),
  pan             VARCHAR(20),
  cin             VARCHAR(21),
  industry        VARCHAR(100),
  size            VARCHAR(50),
  status          "OrgStatus"   NOT NULL DEFAULT 'ACTIVE',
  plan            "OrgPlan"     NOT NULL DEFAULT 'STARTER',
  "maxEmployees"  INT           NOT NULL DEFAULT 50,
  "trialEndsAt"   TIMESTAMPTZ,
  settings        JSONB         DEFAULT '{}',
  "createdAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT organizations_pkey PRIMARY KEY (id),
  CONSTRAINT organizations_subdomain_key UNIQUE (subdomain)
);
CREATE INDEX idx_organizations_subdomain   ON organizations(subdomain)   WHERE "deletedAt" IS NULL;
CREATE INDEX idx_organizations_status      ON organizations(status)      WHERE "deletedAt" IS NULL;
CREATE INDEX idx_organizations_deleted_at  ON organizations("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER organizations_updated_at
  BEFORE UPDATE ON organizations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- MODULE 2: AUTHENTICATION
-- ============================================================

CREATE TABLE IF NOT EXISTS roles (
  id              UUID          NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID         NOT NULL,
  name            VARCHAR(100)  NOT NULL,
  "displayName"   VARCHAR(150)  NOT NULL,
  description     TEXT,
  "isSystem"      BOOLEAN       NOT NULL DEFAULT FALSE,
  "isDefault"     BOOLEAN       NOT NULL DEFAULT FALSE,
  "createdAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT roles_pkey PRIMARY KEY (id),
  CONSTRAINT roles_org_name_key UNIQUE ("organizationId", name),
  CONSTRAINT roles_org_fk FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE
);
CREATE INDEX idx_roles_org_id    ON roles("organizationId") WHERE "deletedAt" IS NULL;
CREATE INDEX idx_roles_deleted   ON roles("deletedAt")      WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER roles_updated_at
  BEFORE UPDATE ON roles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS permissions (
  id              UUID          NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID         NOT NULL,
  module          VARCHAR(100)  NOT NULL,
  action          VARCHAR(100)  NOT NULL,
  resource        VARCHAR(100)  NOT NULL,
  description     TEXT,
  "createdAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT permissions_pkey PRIMARY KEY (id),
  CONSTRAINT permissions_unique UNIQUE ("organizationId", module, action, resource),
  CONSTRAINT permissions_org_fk FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE
);
CREATE INDEX idx_permissions_org_id  ON permissions("organizationId");
CREATE INDEX idx_permissions_module  ON permissions(module);

CREATE TRIGGER permissions_updated_at
  BEFORE UPDATE ON permissions
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
  id                    UUID          NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId"      UUID          NOT NULL,
  email                 VARCHAR(255)  NOT NULL,
  "passwordHash"        TEXT          NOT NULL,
  status                "UserStatus"  NOT NULL DEFAULT 'ACTIVE',
  "isSuperAdmin"        BOOLEAN       NOT NULL DEFAULT FALSE,
  "refreshToken"        TEXT,
  "lastLoginAt"         TIMESTAMPTZ,
  "lastLoginIp"         VARCHAR(45),
  "loginAttempts"       INT           NOT NULL DEFAULT 0,
  "lockedUntil"         TIMESTAMPTZ,
  "emailVerified"       BOOLEAN       NOT NULL DEFAULT FALSE,
  "emailVerifyToken"    TEXT,
  "passwordResetToken"  TEXT,
  "passwordResetExpiry" TIMESTAMPTZ,
  "twoFactorEnabled"    BOOLEAN       NOT NULL DEFAULT FALSE,
  "twoFactorSecret"     TEXT,
  "employeeId"          UUID          UNIQUE,
  "createdAt"           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"           TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "deletedAt"           TIMESTAMPTZ,

  CONSTRAINT users_pkey PRIMARY KEY (id),
  CONSTRAINT users_org_email_key UNIQUE ("organizationId", email),
  CONSTRAINT users_org_fk FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE
);
CREATE INDEX idx_users_org_id     ON users("organizationId") WHERE "deletedAt" IS NULL;
CREATE INDEX idx_users_email      ON users(email)            WHERE "deletedAt" IS NULL;
CREATE INDEX idx_users_employee   ON users("employeeId");
CREATE INDEX idx_users_status     ON users(status)           WHERE "deletedAt" IS NULL;
CREATE INDEX idx_users_deleted    ON users("deletedAt")      WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS user_roles (
  id              UUID        NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID       NOT NULL,
  "userId"        UUID        NOT NULL,
  "roleId"        UUID        NOT NULL,
  "assignedBy"    UUID,
  "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT user_roles_pkey PRIMARY KEY (id),
  CONSTRAINT user_roles_unique UNIQUE ("userId", "roleId"),
  CONSTRAINT user_roles_user_fk FOREIGN KEY ("userId") REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT user_roles_role_fk FOREIGN KEY ("roleId") REFERENCES roles(id) ON DELETE CASCADE
);
CREATE INDEX idx_user_roles_user_id ON user_roles("userId");
CREATE INDEX idx_user_roles_role_id ON user_roles("roleId");
CREATE INDEX idx_user_roles_org_id  ON user_roles("organizationId");

CREATE TRIGGER user_roles_updated_at
  BEFORE UPDATE ON user_roles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS role_permissions (
  id              UUID        NOT NULL DEFAULT uuid_generate_v4(),
  "roleId"        UUID        NOT NULL,
  "permissionId"  UUID        NOT NULL,
  "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

  CONSTRAINT role_permissions_pkey PRIMARY KEY (id),
  CONSTRAINT role_permissions_unique UNIQUE ("roleId", "permissionId"),
  CONSTRAINT role_permissions_role_fk FOREIGN KEY ("roleId") REFERENCES roles(id) ON DELETE CASCADE,
  CONSTRAINT role_permissions_perm_fk FOREIGN KEY ("permissionId") REFERENCES permissions(id) ON DELETE CASCADE
);
CREATE INDEX idx_role_perms_role_id ON role_permissions("roleId");
CREATE INDEX idx_role_perms_perm_id ON role_permissions("permissionId");

-- ============================================================
-- MODULE 3: ORGANIZATIONAL STRUCTURE
-- ============================================================

CREATE TABLE IF NOT EXISTS departments (
  id              UUID          NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID         NOT NULL,
  name            VARCHAR(150)  NOT NULL,
  code            VARCHAR(20),
  description     TEXT,
  "parentId"      UUID,
  "managerId"     UUID,
  "costCenter"    VARCHAR(50),
  "headCount"     INT           NOT NULL DEFAULT 0,
  "createdAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT departments_pkey PRIMARY KEY (id),
  CONSTRAINT departments_org_name_key UNIQUE ("organizationId", name),
  CONSTRAINT departments_org_fk FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT departments_parent_fk FOREIGN KEY ("parentId") REFERENCES departments(id) ON DELETE SET NULL
);
CREATE INDEX idx_departments_org_id    ON departments("organizationId") WHERE "deletedAt" IS NULL;
CREATE INDEX idx_departments_manager   ON departments("managerId");
CREATE INDEX idx_departments_parent    ON departments("parentId");
CREATE INDEX idx_departments_deleted   ON departments("deletedAt")      WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER departments_updated_at
  BEFORE UPDATE ON departments
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS designations (
  id              UUID          NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID         NOT NULL,
  "departmentId"  UUID          NOT NULL,
  name            VARCHAR(150)  NOT NULL,
  level           INT,
  grade           VARCHAR(20),
  description     TEXT,
  "minSalary"     NUMERIC(15,2),
  "maxSalary"     NUMERIC(15,2),
  "createdAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT designations_pkey PRIMARY KEY (id),
  CONSTRAINT designations_unique UNIQUE ("organizationId", "departmentId", name),
  CONSTRAINT designations_org_fk FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT designations_dept_fk FOREIGN KEY ("departmentId") REFERENCES departments(id) ON DELETE CASCADE
);
CREATE INDEX idx_designations_org_id  ON designations("organizationId") WHERE "deletedAt" IS NULL;
CREATE INDEX idx_designations_dept_id ON designations("departmentId");
CREATE INDEX idx_designations_deleted ON designations("deletedAt")       WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER designations_updated_at
  BEFORE UPDATE ON designations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- MODULE 4: EMPLOYEES
-- ============================================================

CREATE TABLE IF NOT EXISTS employees (
  id                  UUID              NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId"    UUID              NOT NULL,
  "employeeCode"      VARCHAR(30)       NOT NULL,
  "firstName"         VARCHAR(100)      NOT NULL,
  "lastName"          VARCHAR(100)      NOT NULL,
  "middleName"        VARCHAR(100),
  "displayName"       VARCHAR(255)      NOT NULL,
  email               VARCHAR(255)      NOT NULL,
  "workEmail"         VARCHAR(255),
  phone               VARCHAR(20),
  "alternatePhone"    VARCHAR(20),
  "departmentId"      UUID,
  "designationId"     UUID,
  "managerId"         UUID,
  "joinDate"          DATE              NOT NULL,
  "confirmationDate"  DATE,
  "probationEndDate"  DATE,
  status              "EmployeeStatus"  NOT NULL DEFAULT 'ACTIVE',
  "employmentType"    "EmploymentType"  NOT NULL DEFAULT 'FULL_TIME',
  "workLocation"      VARCHAR(200),
  "workMode"          VARCHAR(50),
  "currentSalary"     NUMERIC(15,2),
  ctc                 NUMERIC(15,2),
  skills              TEXT[],
  "profilePicture"    TEXT,
  "createdAt"         TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  "updatedAt"         TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  "deletedAt"         TIMESTAMPTZ,

  CONSTRAINT employees_pkey PRIMARY KEY (id),
  CONSTRAINT employees_org_code_key  UNIQUE ("organizationId", "employeeCode"),
  CONSTRAINT employees_org_email_key UNIQUE ("organizationId", email),
  CONSTRAINT employees_org_fk  FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT employees_dept_fk FOREIGN KEY ("departmentId")   REFERENCES departments(id)   ON DELETE SET NULL,
  CONSTRAINT employees_desig_fk FOREIGN KEY ("designationId") REFERENCES designations(id)  ON DELETE SET NULL,
  CONSTRAINT employees_mgr_fk  FOREIGN KEY ("managerId")      REFERENCES employees(id)      ON DELETE SET NULL
);
CREATE INDEX idx_employees_org_id     ON employees("organizationId") WHERE "deletedAt" IS NULL;
CREATE INDEX idx_employees_dept_id    ON employees("departmentId")   WHERE "deletedAt" IS NULL;
CREATE INDEX idx_employees_desig_id   ON employees("designationId")  WHERE "deletedAt" IS NULL;
CREATE INDEX idx_employees_manager_id ON employees("managerId")      WHERE "deletedAt" IS NULL;
CREATE INDEX idx_employees_status     ON employees(status)           WHERE "deletedAt" IS NULL;
CREATE INDEX idx_employees_emp_type   ON employees("employmentType") WHERE "deletedAt" IS NULL;
CREATE INDEX idx_employees_join_date  ON employees("joinDate");
CREATE INDEX idx_employees_deleted    ON employees("deletedAt")      WHERE "deletedAt" IS NOT NULL;
-- Full-text search on employee name/email
CREATE INDEX idx_employees_fts ON employees USING GIN (to_tsvector('english', "displayName" || ' ' || email));

CREATE TRIGGER employees_updated_at
  BEFORE UPDATE ON employees
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Department manager FK (circular — add after both tables exist)
ALTER TABLE departments ADD CONSTRAINT departments_manager_fk
  FOREIGN KEY ("managerId") REFERENCES employees(id) ON DELETE SET NULL;

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS employee_profiles (
  id                      UUID            NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId"        UUID            NOT NULL,
  "employeeId"            UUID            NOT NULL,
  gender                  "Gender",
  dob                     DATE,
  age                     INT,
  "bloodGroup"            "BloodGroup",
  "maritalStatus"         "MaritalStatus",
  nationality             VARCHAR(100),
  religion                VARCHAR(100),
  caste                   VARCHAR(100),
  languages               TEXT[],
  "panNumber"             VARCHAR(20),
  "aadharNumber"          VARCHAR(20),
  "passportNumber"        VARCHAR(20),
  "pfNumber"              VARCHAR(25),
  "esiNumber"             VARCHAR(25),
  "uanNumber"             VARCHAR(25),
  "currentAddress"        TEXT,
  "permanentAddress"      TEXT,
  city                    VARCHAR(100),
  state                   VARCHAR(100),
  country                 VARCHAR(100),
  pincode                 VARCHAR(10),
  "highestQualification"  VARCHAR(100),
  specialization          VARCHAR(100),
  "instituteName"         VARCHAR(200),
  "passoutYear"           INT,
  "linkedinUrl"           TEXT,
  bio                     TEXT,
  "createdAt"             TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  "updatedAt"             TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  "deletedAt"             TIMESTAMPTZ,

  CONSTRAINT employee_profiles_pkey PRIMARY KEY (id),
  CONSTRAINT employee_profiles_emp_key UNIQUE ("employeeId"),
  CONSTRAINT employee_profiles_emp_fk FOREIGN KEY ("employeeId") REFERENCES employees(id) ON DELETE CASCADE
);
CREATE INDEX idx_emp_profiles_org_id ON employee_profiles("organizationId");
CREATE INDEX idx_emp_profiles_deleted ON employee_profiles("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER employee_profiles_updated_at
  BEFORE UPDATE ON employee_profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS employee_documents (
  id              UUID            NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID           NOT NULL,
  "employeeId"    UUID            NOT NULL,
  "documentType"  "DocumentType"  NOT NULL,
  "documentName"  VARCHAR(255)    NOT NULL,
  "documentNumber" VARCHAR(100),
  "fileUrl"       TEXT            NOT NULL,
  "fileSize"      INT,
  "mimeType"      VARCHAR(100),
  "expiryDate"    DATE,
  "isVerified"    BOOLEAN         NOT NULL DEFAULT FALSE,
  "verifiedBy"    UUID,
  "verifiedAt"    TIMESTAMPTZ,
  remarks         TEXT,
  "createdAt"     TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT employee_documents_pkey PRIMARY KEY (id),
  CONSTRAINT employee_documents_emp_fk FOREIGN KEY ("employeeId") REFERENCES employees(id) ON DELETE CASCADE
);
CREATE INDEX idx_emp_docs_org_id    ON employee_documents("organizationId");
CREATE INDEX idx_emp_docs_emp_id    ON employee_documents("employeeId");
CREATE INDEX idx_emp_docs_type      ON employee_documents("documentType");
CREATE INDEX idx_emp_docs_deleted   ON employee_documents("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER employee_documents_updated_at
  BEFORE UPDATE ON employee_documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS emergency_contacts (
  id              UUID        NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID       NOT NULL,
  "employeeId"    UUID        NOT NULL,
  name            VARCHAR(150) NOT NULL,
  relationship    VARCHAR(50)  NOT NULL,
  phone           VARCHAR(20)  NOT NULL,
  "alternatePhone" VARCHAR(20),
  email           VARCHAR(255),
  address         TEXT,
  "isPrimary"     BOOLEAN     NOT NULL DEFAULT FALSE,
  "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT emergency_contacts_pkey PRIMARY KEY (id),
  CONSTRAINT emergency_contacts_emp_fk FOREIGN KEY ("employeeId") REFERENCES employees(id) ON DELETE CASCADE
);
CREATE INDEX idx_emergency_contacts_org_id ON emergency_contacts("organizationId");
CREATE INDEX idx_emergency_contacts_emp_id ON emergency_contacts("employeeId");
CREATE INDEX idx_emergency_contacts_deleted ON emergency_contacts("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER emergency_contacts_updated_at
  BEFORE UPDATE ON emergency_contacts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS bank_accounts (
  id                    UUID        NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId"      UUID        NOT NULL,
  "employeeId"          UUID        NOT NULL,
  "accountHolderName"   VARCHAR(150) NOT NULL,
  "accountNumber"       VARCHAR(50)  NOT NULL,
  "bankName"            VARCHAR(150) NOT NULL,
  "branchName"          VARCHAR(150),
  "ifscCode"            VARCHAR(15)  NOT NULL,
  "swiftCode"           VARCHAR(15),
  "accountType"         VARCHAR(50)  NOT NULL DEFAULT 'Savings',
  "isPrimary"           BOOLEAN      NOT NULL DEFAULT FALSE,
  "isVerified"          BOOLEAN      NOT NULL DEFAULT FALSE,
  "createdAt"           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  "updatedAt"           TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  "deletedAt"           TIMESTAMPTZ,

  CONSTRAINT bank_accounts_pkey PRIMARY KEY (id),
  CONSTRAINT bank_accounts_emp_fk FOREIGN KEY ("employeeId") REFERENCES employees(id) ON DELETE CASCADE
);
CREATE INDEX idx_bank_accounts_org_id ON bank_accounts("organizationId");
CREATE INDEX idx_bank_accounts_emp_id ON bank_accounts("employeeId");
CREATE INDEX idx_bank_accounts_deleted ON bank_accounts("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER bank_accounts_updated_at
  BEFORE UPDATE ON bank_accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- MODULE 5: PREBOARDING
-- ============================================================

CREATE TABLE IF NOT EXISTS candidates (
  id                    UUID              NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId"      UUID              NOT NULL,
  "firstName"           VARCHAR(100)      NOT NULL,
  "lastName"            VARCHAR(100)      NOT NULL,
  email                 VARCHAR(255)      NOT NULL,
  phone                 VARCHAR(20),
  designation           VARCHAR(150),
  department            VARCHAR(150),
  "expectedJoiningDate" DATE,
  "offeredCTC"          NUMERIC(15,2),
  status                "CandidateStatus" NOT NULL DEFAULT 'OFFER_SENT',
  "referredBy"          VARCHAR(150),
  source                VARCHAR(100),
  "recruiterNotes"      TEXT,
  "createdAt"           TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  "updatedAt"           TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  "deletedAt"           TIMESTAMPTZ,

  CONSTRAINT candidates_pkey PRIMARY KEY (id),
  CONSTRAINT candidates_org_email_key UNIQUE ("organizationId", email),
  CONSTRAINT candidates_org_fk FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE
);
CREATE INDEX idx_candidates_org_id  ON candidates("organizationId") WHERE "deletedAt" IS NULL;
CREATE INDEX idx_candidates_status  ON candidates(status);
CREATE INDEX idx_candidates_deleted ON candidates("deletedAt")      WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER candidates_updated_at
  BEFORE UPDATE ON candidates
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS offer_letters (
  id              UUID              NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID             NOT NULL,
  "candidateId"   UUID              NOT NULL,
  "offerDate"     DATE              NOT NULL,
  "expiryDate"    DATE,
  designation     VARCHAR(150)      NOT NULL,
  department      VARCHAR(150)      NOT NULL,
  "joiningDate"   DATE              NOT NULL,
  "offeredCTC"    NUMERIC(15,2)     NOT NULL,
  status          "ApprovalStatus"  NOT NULL DEFAULT 'PENDING',
  "fileUrl"       TEXT,
  "signedFileUrl" TEXT,
  "signedAt"      TIMESTAMPTZ,
  "preparedBy"    UUID,
  "approvedBy"    UUID,
  remarks         TEXT,
  "createdAt"     TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT offer_letters_pkey PRIMARY KEY (id),
  CONSTRAINT offer_letters_cand_fk FOREIGN KEY ("candidateId") REFERENCES candidates(id) ON DELETE CASCADE
);
CREATE INDEX idx_offer_letters_org_id    ON offer_letters("organizationId");
CREATE INDEX idx_offer_letters_cand_id   ON offer_letters("candidateId");
CREATE INDEX idx_offer_letters_status    ON offer_letters(status);
CREATE INDEX idx_offer_letters_deleted   ON offer_letters("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER offer_letters_updated_at
  BEFORE UPDATE ON offer_letters
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS joining_checklists (
  id              UUID        NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID       NOT NULL,
  "candidateId"   UUID        NOT NULL,
  "itemTitle"     VARCHAR(255) NOT NULL,
  description     TEXT,
  category        VARCHAR(100) NOT NULL,
  "isRequired"    BOOLEAN     NOT NULL DEFAULT TRUE,
  "isCompleted"   BOOLEAN     NOT NULL DEFAULT FALSE,
  "completedAt"   TIMESTAMPTZ,
  "dueDate"       DATE,
  "fileUrl"       TEXT,
  remarks         TEXT,
  "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT joining_checklists_pkey PRIMARY KEY (id),
  CONSTRAINT joining_checklists_cand_fk FOREIGN KEY ("candidateId") REFERENCES candidates(id) ON DELETE CASCADE
);
CREATE INDEX idx_joining_checklists_org_id  ON joining_checklists("organizationId");
CREATE INDEX idx_joining_checklists_cand_id ON joining_checklists("candidateId");
CREATE INDEX idx_joining_checklists_deleted ON joining_checklists("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER joining_checklists_updated_at
  BEFORE UPDATE ON joining_checklists
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS background_verifications (
  id                UUID        NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId"  UUID        NOT NULL,
  "candidateId"     UUID        NOT NULL,
  vendor            VARCHAR(150),
  status            "BGVStatus" NOT NULL DEFAULT 'PENDING',
  "initiatedAt"     TIMESTAMPTZ,
  "completedAt"     TIMESTAMPTZ,
  "expiryDate"      DATE,
  "reportUrl"       TEXT,
  "educationCheck"  BOOLEAN     NOT NULL DEFAULT FALSE,
  "employmentCheck" BOOLEAN     NOT NULL DEFAULT FALSE,
  "criminalCheck"   BOOLEAN     NOT NULL DEFAULT FALSE,
  "addressCheck"    BOOLEAN     NOT NULL DEFAULT FALSE,
  "referenceCheck"  BOOLEAN     NOT NULL DEFAULT FALSE,
  remarks           TEXT,
  "createdAt"       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt"       TIMESTAMPTZ,

  CONSTRAINT background_verifications_pkey PRIMARY KEY (id),
  CONSTRAINT background_verifications_cand_key UNIQUE ("candidateId"),
  CONSTRAINT background_verifications_cand_fk FOREIGN KEY ("candidateId") REFERENCES candidates(id) ON DELETE CASCADE
);
CREATE INDEX idx_bgv_org_id  ON background_verifications("organizationId");
CREATE INDEX idx_bgv_status  ON background_verifications(status);
CREATE INDEX idx_bgv_deleted ON background_verifications("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER background_verifications_updated_at
  BEFORE UPDATE ON background_verifications
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- MODULE 6: ONBOARDING
-- ============================================================

CREATE TABLE IF NOT EXISTS onboarding_tasks (
  id              UUID                  NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID                 NOT NULL,
  "candidateId"   UUID,
  "employeeId"    UUID,
  title           VARCHAR(255)          NOT NULL,
  description     TEXT,
  category        VARCHAR(100)          NOT NULL,
  "assignedTo"    UUID,
  "dueDate"       DATE,
  status          "OnboardingTaskStatus" NOT NULL DEFAULT 'PENDING',
  "completedAt"   TIMESTAMPTZ,
  priority        "Priority"            NOT NULL DEFAULT 'MEDIUM',
  "isTemplate"    BOOLEAN               NOT NULL DEFAULT FALSE,
  "createdAt"     TIMESTAMPTZ           NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ           NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT onboarding_tasks_pkey PRIMARY KEY (id),
  CONSTRAINT onboarding_tasks_cand_fk FOREIGN KEY ("candidateId") REFERENCES candidates(id) ON DELETE SET NULL,
  CONSTRAINT onboarding_tasks_org_fk  FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE
);
CREATE INDEX idx_onboarding_tasks_org_id  ON onboarding_tasks("organizationId");
CREATE INDEX idx_onboarding_tasks_cand_id ON onboarding_tasks("candidateId");
CREATE INDEX idx_onboarding_tasks_emp_id  ON onboarding_tasks("employeeId");
CREATE INDEX idx_onboarding_tasks_status  ON onboarding_tasks(status);
CREATE INDEX idx_onboarding_tasks_deleted ON onboarding_tasks("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER onboarding_tasks_updated_at
  BEFORE UPDATE ON onboarding_tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS employee_buddies (
  id              UUID        NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID       NOT NULL,
  "employeeId"    UUID        NOT NULL,
  "buddyId"       UUID        NOT NULL,
  "startDate"     DATE        NOT NULL,
  "endDate"       DATE,
  notes           TEXT,
  "isActive"      BOOLEAN     NOT NULL DEFAULT TRUE,
  "createdAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT employee_buddies_pkey PRIMARY KEY (id),
  CONSTRAINT employee_buddies_emp_fk   FOREIGN KEY ("employeeId") REFERENCES employees(id) ON DELETE CASCADE,
  CONSTRAINT employee_buddies_buddy_fk FOREIGN KEY ("buddyId")    REFERENCES employees(id) ON DELETE CASCADE
);
CREATE INDEX idx_employee_buddies_org_id ON employee_buddies("organizationId");
CREATE INDEX idx_employee_buddies_emp_id ON employee_buddies("employeeId");
CREATE INDEX idx_employee_buddies_deleted ON employee_buddies("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER employee_buddies_updated_at
  BEFORE UPDATE ON employee_buddies
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS orientations (
  id              UUID                  NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID                 NOT NULL,
  "employeeId"    UUID                  NOT NULL,
  title           VARCHAR(255)          NOT NULL,
  description     TEXT,
  facilitator     VARCHAR(150),
  "scheduledAt"   TIMESTAMPTZ,
  "completedAt"   TIMESTAMPTZ,
  venue           VARCHAR(200),
  "isVirtual"     BOOLEAN               NOT NULL DEFAULT FALSE,
  "meetingLink"   TEXT,
  status          "OnboardingTaskStatus" NOT NULL DEFAULT 'PENDING',
  notes           TEXT,
  "createdAt"     TIMESTAMPTZ           NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ           NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT orientations_pkey PRIMARY KEY (id),
  CONSTRAINT orientations_emp_fk FOREIGN KEY ("employeeId") REFERENCES employees(id) ON DELETE CASCADE
);
CREATE INDEX idx_orientations_org_id  ON orientations("organizationId");
CREATE INDEX idx_orientations_emp_id  ON orientations("employeeId");
CREATE INDEX idx_orientations_deleted ON orientations("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER orientations_updated_at
  BEFORE UPDATE ON orientations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- MODULE 7: ATTENDANCE
-- ============================================================

CREATE TABLE IF NOT EXISTS attendance (
  id                  UUID              NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId"    UUID              NOT NULL,
  "employeeId"        UUID              NOT NULL,
  date                DATE              NOT NULL,
  "checkIn"           TIMESTAMPTZ,
  "checkOut"          TIMESTAMPTZ,
  "checkInIp"         VARCHAR(45),
  "checkOutIp"        VARCHAR(45),
  "checkInLocation"   JSONB,
  "checkOutLocation"  JSONB,
  status              "AttendanceStatus" NOT NULL DEFAULT 'PRESENT',
  "workingHours"      NUMERIC(5,2),
  "overtimeHours"     NUMERIC(5,2),
  "isManualEntry"     BOOLEAN           NOT NULL DEFAULT FALSE,
  "approvedBy"        UUID,
  remarks             TEXT,
  "createdAt"         TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  "updatedAt"         TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  "deletedAt"         TIMESTAMPTZ,

  CONSTRAINT attendance_pkey PRIMARY KEY (id),
  CONSTRAINT attendance_org_emp_date_key UNIQUE ("organizationId", "employeeId", date),
  CONSTRAINT attendance_org_fk  FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT attendance_emp_fk  FOREIGN KEY ("employeeId")     REFERENCES employees(id)     ON DELETE CASCADE
);
CREATE INDEX idx_attendance_org_id  ON attendance("organizationId") WHERE "deletedAt" IS NULL;
CREATE INDEX idx_attendance_emp_id  ON attendance("employeeId");
CREATE INDEX idx_attendance_date    ON attendance(date);
CREATE INDEX idx_attendance_status  ON attendance(status);
-- Composite for dashboards
CREATE INDEX idx_attendance_emp_date ON attendance("employeeId", date DESC);
CREATE INDEX idx_attendance_org_date ON attendance("organizationId", date DESC);
CREATE INDEX idx_attendance_deleted  ON attendance("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER attendance_updated_at
  BEFORE UPDATE ON attendance
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS timesheets (
  id              UUID              NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId" UUID             NOT NULL,
  "employeeId"    UUID              NOT NULL,
  "weekStartDate" DATE              NOT NULL,
  "weekEndDate"   DATE              NOT NULL,
  "totalHours"    NUMERIC(6,2)      NOT NULL DEFAULT 0,
  "billableHours" NUMERIC(6,2),
  status          "TimesheetStatus"  NOT NULL DEFAULT 'DRAFT',
  "submittedAt"   TIMESTAMPTZ,
  "approvedBy"    UUID,
  "approvedAt"    TIMESTAMPTZ,
  "rejectionReason" TEXT,
  "projectCode"   VARCHAR(50),
  notes           TEXT,
  entries         JSONB,
  "createdAt"     TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  "updatedAt"     TIMESTAMPTZ       NOT NULL DEFAULT NOW(),
  "deletedAt"     TIMESTAMPTZ,

  CONSTRAINT timesheets_pkey PRIMARY KEY (id),
  CONSTRAINT timesheets_org_emp_week_key UNIQUE ("organizationId", "employeeId", "weekStartDate"),
  CONSTRAINT timesheets_org_fk FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT timesheets_emp_fk FOREIGN KEY ("employeeId")     REFERENCES employees(id)     ON DELETE CASCADE
);
CREATE INDEX idx_timesheets_org_id    ON timesheets("organizationId");
CREATE INDEX idx_timesheets_emp_id    ON timesheets("employeeId");
CREATE INDEX idx_timesheets_status    ON timesheets(status);
CREATE INDEX idx_timesheets_week      ON timesheets("weekStartDate");
CREATE INDEX idx_timesheets_deleted   ON timesheets("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER timesheets_updated_at
  BEFORE UPDATE ON timesheets
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- MODULE 8: LEAVE
-- ============================================================

CREATE TABLE IF NOT EXISTS leave_types (
  id                    UUID        NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId"      UUID        NOT NULL,
  name                  VARCHAR(100) NOT NULL,
  code                  VARCHAR(20)  NOT NULL,
  description           TEXT,
  "defaultDays"         INT         NOT NULL DEFAULT 0,
  "maxCarryForward"     INT         NOT NULL DEFAULT 0,
  "isPaid"              BOOLEAN     NOT NULL DEFAULT TRUE,
  "isCarryForwardable"  BOOLEAN     NOT NULL DEFAULT FALSE,
  "isEncashable"        BOOLEAN     NOT NULL DEFAULT FALSE,
  "requiresApproval"    BOOLEAN     NOT NULL DEFAULT TRUE,
  "minNoticeDays"       INT         NOT NULL DEFAULT 0,
  "maxConsecutiveDays"  INT,
  "applicableGender"    VARCHAR(20),
  "isActive"            BOOLEAN     NOT NULL DEFAULT TRUE,
  color                 VARCHAR(10),
  "createdAt"           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "updatedAt"           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  "deletedAt"           TIMESTAMPTZ,

  CONSTRAINT leave_types_pkey PRIMARY KEY (id),
  CONSTRAINT leave_types_org_code_key UNIQUE ("organizationId", code),
  CONSTRAINT leave_types_org_fk FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE
);
CREATE INDEX idx_leave_types_org_id  ON leave_types("organizationId") WHERE "deletedAt" IS NULL;
CREATE INDEX idx_leave_types_active  ON leave_types("isActive");
CREATE INDEX idx_leave_types_deleted ON leave_types("deletedAt")       WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER leave_types_updated_at
  BEFORE UPDATE ON leave_types
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS leave_balances (
  id                UUID        NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId"  UUID        NOT NULL,
  "employeeId"      UUID        NOT NULL,
  "leaveTypeId"     UUID        NOT NULL,
  year              INT         NOT NULL,
  "openingBalance"  NUMERIC(6,2) NOT NULL DEFAULT 0,
  accrued           NUMERIC(6,2) NOT NULL DEFAULT 0,
  taken             NUMERIC(6,2) NOT NULL DEFAULT 0,
  adjusted          NUMERIC(6,2) NOT NULL DEFAULT 0,
  "carryForward"    NUMERIC(6,2) NOT NULL DEFAULT 0,
  lapsed            NUMERIC(6,2) NOT NULL DEFAULT 0,
  available         NUMERIC(6,2) NOT NULL DEFAULT 0,
  "createdAt"       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  "updatedAt"       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  "deletedAt"       TIMESTAMPTZ,

  CONSTRAINT leave_balances_pkey PRIMARY KEY (id),
  CONSTRAINT leave_balances_unique UNIQUE ("organizationId", "employeeId", "leaveTypeId", year),
  CONSTRAINT leave_balances_org_fk  FOREIGN KEY ("organizationId") REFERENCES organizations(id)  ON DELETE CASCADE,
  CONSTRAINT leave_balances_emp_fk  FOREIGN KEY ("employeeId")     REFERENCES employees(id)      ON DELETE CASCADE,
  CONSTRAINT leave_balances_type_fk FOREIGN KEY ("leaveTypeId")    REFERENCES leave_types(id)    ON DELETE CASCADE
);
CREATE INDEX idx_leave_balances_org_id  ON leave_balances("organizationId");
CREATE INDEX idx_leave_balances_emp_id  ON leave_balances("employeeId");
CREATE INDEX idx_leave_balances_type    ON leave_balances("leaveTypeId");
CREATE INDEX idx_leave_balances_year    ON leave_balances(year);
CREATE INDEX idx_leave_balances_deleted ON leave_balances("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER leave_balances_updated_at
  BEFORE UPDATE ON leave_balances
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS leave_requests (
  id                UUID          NOT NULL DEFAULT uuid_generate_v4(),
  "organizationId"  UUID          NOT NULL,
  "employeeId"      UUID          NOT NULL,
  "leaveTypeId"     UUID          NOT NULL,
  "fromDate"        DATE          NOT NULL,
  "toDate"          DATE          NOT NULL,
  "totalDays"       NUMERIC(5,2)  NOT NULL,
  "isHalfDay"       BOOLEAN       NOT NULL DEFAULT FALSE,
  "halfDayPeriod"   VARCHAR(10),
  reason            TEXT          NOT NULL,
  "attachmentUrl"   TEXT,
  status            "LeaveStatus" NOT NULL DEFAULT 'PENDING',
  "appliedAt"       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "approvedBy"      UUID,
  "approvedAt"      TIMESTAMPTZ,
  "rejectionReason" TEXT,
  "cancelledAt"     TIMESTAMPTZ,
  "createdAt"       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "updatedAt"       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  "deletedAt"       TIMESTAMPTZ,

  CONSTRAINT leave_requests_pkey PRIMARY KEY (id),
  CONSTRAINT leave_requests_org_fk  FOREIGN KEY ("organizationId") REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT leave_requests_emp_fk  FOREIGN KEY ("employeeId")     REFERENCES employees(id)     ON DELETE CASCADE,
  CONSTRAINT leave_requests_type_fk FOREIGN KEY ("leaveTypeId")    REFERENCES leave_types(id)   ON DELETE RESTRICT,
  CONSTRAINT leave_requests_dates_check CHECK ("fromDate" <= "toDate")
);
CREATE INDEX idx_leave_requests_org_id  ON leave_requests("organizationId");
CREATE INDEX idx_leave_requests_emp_id  ON leave_requests("employeeId");
CREATE INDEX idx_leave_requests_type    ON leave_requests("leaveTypeId");
CREATE INDEX idx_leave_requests_dates   ON leave_requests("fromDate", "toDate");
CREATE INDEX idx_leave_requests_status  ON leave_requests(status);
CREATE INDEX idx_leave_requests_deleted ON leave_requests("deletedAt") WHERE "deletedAt" IS NOT NULL;

CREATE TRIGGER leave_requests_updated_at
  BEFORE UPDATE ON leave_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- MODULES 9-17: PERFORMANCE, MOBILITY, HELPDESK, ASSETS,
--               PAYROLL, EXIT, AUDIT, NOTIFICATIONS
--
-- NOTE: Full SQL for remaining tables follows the same pattern.
-- They are created by Prisma migrations from the schema.prisma.
-- The Prisma-generated migration in:
--   prisma/migrations/[timestamp]_init/migration.sql
-- contains ALL remaining DDL statements.
-- ============================================================

-- ============================================================
-- VIEWS (Analytics & Reporting)
-- ============================================================

-- Employee Directory View
CREATE OR REPLACE VIEW v_employee_directory AS
SELECT
  e.id,
  e."organizationId",
  e."employeeCode",
  e."displayName",
  e.email,
  e.phone,
  e.status,
  e."employmentType",
  e."workLocation",
  e."workMode",
  e."joinDate",
  d.name  AS department,
  dg.name AS designation,
  CONCAT(m."firstName", ' ', m."lastName") AS manager
FROM employees e
LEFT JOIN departments  d  ON d.id = e."departmentId"
LEFT JOIN designations dg ON dg.id = e."designationId"
LEFT JOIN employees    m  ON m.id = e."managerId"
WHERE e."deletedAt" IS NULL;

-- Monthly Attendance Summary View
CREATE OR REPLACE VIEW v_attendance_summary AS
SELECT
  a."organizationId",
  a."employeeId",
  e."displayName",
  EXTRACT(MONTH FROM a.date) AS month,
  EXTRACT(YEAR  FROM a.date) AS year,
  COUNT(*) FILTER (WHERE a.status = 'PRESENT')   AS present_days,
  COUNT(*) FILTER (WHERE a.status = 'ABSENT')    AS absent_days,
  COUNT(*) FILTER (WHERE a.status = 'LATE')      AS late_days,
  COUNT(*) FILTER (WHERE a.status = 'HALF_DAY')  AS half_days,
  COUNT(*) FILTER (WHERE a.status = 'ON_LEAVE')  AS leave_days,
  SUM(a."workingHours")                          AS total_working_hours
FROM attendance a
JOIN employees  e ON e.id = a."employeeId"
WHERE a."deletedAt" IS NULL
GROUP BY a."organizationId", a."employeeId", e."displayName", month, year;

-- Leave Pending Approvals View
CREATE OR REPLACE VIEW v_pending_leave_requests AS
SELECT
  lr.id,
  lr."organizationId",
  lr."employeeId",
  e."displayName"  AS employee_name,
  lt.name          AS leave_type,
  lr."fromDate",
  lr."toDate",
  lr."totalDays",
  lr.reason,
  lr."appliedAt"
FROM leave_requests lr
JOIN employees   e  ON e.id  = lr."employeeId"
JOIN leave_types lt ON lt.id = lr."leaveTypeId"
WHERE lr.status = 'PENDING'
  AND lr."deletedAt" IS NULL;

-- Payroll Summary View
CREATE OR REPLACE VIEW v_payroll_summary AS
SELECT
  p."organizationId",
  p.year,
  p.month,
  COUNT(*)               AS total_employees,
  SUM(p."grossEarnings") AS total_gross,
  SUM(p."totalDeductions") AS total_deductions,
  SUM(p."netSalary")     AS total_net,
  p.status
FROM payrolls p
WHERE p."deletedAt" IS NULL
GROUP BY p."organizationId", p.year, p.month, p.status;

-- ============================================================
-- ROW-LEVEL SECURITY (Multi-Tenant Isolation)
-- ============================================================

-- Enable RLS on core tables
ALTER TABLE organizations        ENABLE ROW LEVEL SECURITY;
ALTER TABLE users                ENABLE ROW LEVEL SECURITY;
ALTER TABLE employees            ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments          ENABLE ROW LEVEL SECURITY;
ALTER TABLE designations         ENABLE ROW LEVEL SECURITY;
ALTER TABLE attendance           ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_requests       ENABLE ROW LEVEL SECURITY;
ALTER TABLE leave_balances       ENABLE ROW LEVEL SECURITY;
ALTER TABLE payrolls             ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs           ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Each organization sees only its own data
-- Application must SET app.organization_id = '<uuid>' at session start
CREATE POLICY org_isolation_policy ON organizations
  USING (id = current_setting('app.organization_id', true)::uuid OR
         current_setting('app.is_super_admin', true) = 'true');

CREATE POLICY org_isolation_policy ON users
  USING ("organizationId" = current_setting('app.organization_id', true)::uuid OR
         current_setting('app.is_super_admin', true) = 'true');

CREATE POLICY org_isolation_policy ON employees
  USING ("organizationId" = current_setting('app.organization_id', true)::uuid OR
         current_setting('app.is_super_admin', true) = 'true');

CREATE POLICY org_isolation_policy ON departments
  USING ("organizationId" = current_setting('app.organization_id', true)::uuid OR
         current_setting('app.is_super_admin', true) = 'true');

CREATE POLICY org_isolation_policy ON designations
  USING ("organizationId" = current_setting('app.organization_id', true)::uuid OR
         current_setting('app.is_super_admin', true) = 'true');

CREATE POLICY org_isolation_policy ON attendance
  USING ("organizationId" = current_setting('app.organization_id', true)::uuid OR
         current_setting('app.is_super_admin', true) = 'true');

CREATE POLICY org_isolation_policy ON leave_requests
  USING ("organizationId" = current_setting('app.organization_id', true)::uuid OR
         current_setting('app.is_super_admin', true) = 'true');

CREATE POLICY org_isolation_policy ON leave_balances
  USING ("organizationId" = current_setting('app.organization_id', true)::uuid OR
         current_setting('app.is_super_admin', true) = 'true');

-- ============================================================
-- PARTITIONING STRATEGY (for 100k+ employees)
-- ============================================================

-- Attendance table partitioned by year (for large orgs)
-- In production, replace the attendance table with:
--
-- CREATE TABLE attendance (... same cols ...)
--   PARTITION BY RANGE (date);
--
-- CREATE TABLE attendance_2023 PARTITION OF attendance
--   FOR VALUES FROM ('2023-01-01') TO ('2024-01-01');
-- CREATE TABLE attendance_2024 PARTITION OF attendance
--   FOR VALUES FROM ('2024-01-01') TO ('2025-01-01');
-- CREATE TABLE attendance_2025 PARTITION OF attendance
--   FOR VALUES FROM ('2025-01-01') TO ('2026-01-01');

-- Audit logs partitioned by month
-- CREATE TABLE audit_logs (...) PARTITION BY RANGE ("createdAt");
-- CREATE TABLE audit_logs_2025_01 PARTITION OF audit_logs
--   FOR VALUES FROM ('2025-01-01') TO ('2025-02-01');

-- ============================================================
-- PERFORMANCE TUNING
-- ============================================================

-- Analyze all tables after seed
ANALYZE organizations, users, employees, departments, designations,
        attendance, leave_requests, leave_balances, leave_types,
        candidates, payrolls;

-- Set statistics target for frequently filtered columns
ALTER TABLE employees      ALTER COLUMN status SET STATISTICS 500;
ALTER TABLE employees      ALTER COLUMN "departmentId" SET STATISTICS 500;
ALTER TABLE attendance     ALTER COLUMN date SET STATISTICS 500;
ALTER TABLE leave_requests ALTER COLUMN status SET STATISTICS 500;
