-- CreateEnum
CREATE TYPE "OnboardingStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'UNDER_VERIFICATION', 'CHANGES_REQUESTED', 'RESUBMITTED', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "OnboardingSectionType" AS ENUM ('PERSONAL', 'AADHAAR', 'PAN', 'BANK', 'EDUCATION', 'DOCUMENTS');

-- CreateEnum
CREATE TYPE "OnboardingSectionStatus" AS ENUM ('PENDING', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "OnboardingDocumentType" AS ENUM ('AADHAAR', 'PAN', 'BANK_PROOF', 'EDUCATION_CERTIFICATE', 'PHOTO', 'SIGNATURE', 'OTHER');

-- CreateTable
CREATE TABLE "clients" (
    "id" UUID NOT NULL,
    "organizationId" UUID NOT NULL,
    "clientName" VARCHAR(255) NOT NULL,
    "clientCode" VARCHAR(50) NOT NULL,
    "industry" VARCHAR(100) NOT NULL,
    "address" TEXT,
    "contactPerson" VARCHAR(100) NOT NULL,
    "contactNumber" VARCHAR(20) NOT NULL,
    "email" VARCHAR(255),
    "gstNumber" VARCHAR(50),
    "contractStartDate" TIMESTAMP(3),
    "contractEndDate" TIMESTAMP(3),
    "status" VARCHAR(20) NOT NULL DEFAULT 'active',
    "units" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "clients_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "client_form_configs" (
    "id" UUID NOT NULL,
    "clientId" UUID NOT NULL,
    "configJson" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "client_form_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "onboarding_applications" (
    "id" UUID NOT NULL,
    "clientId" UUID NOT NULL,
    "candidateName" VARCHAR(255) NOT NULL,
    "mobile" VARCHAR(20) NOT NULL,
    "email" VARCHAR(255) NOT NULL,
    "status" "OnboardingStatus" NOT NULL DEFAULT 'DRAFT',
    "submittedAt" TIMESTAMP(3),
    "verifiedAt" TIMESTAMP(3),
    "approvedAt" TIMESTAMP(3),
    "rejectedAt" TIMESTAMP(3),
    "approvedBy" TEXT,
    "rejectedBy" TEXT,
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "onboarding_applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "onboarding_sections" (
    "id" UUID NOT NULL,
    "applicationId" UUID NOT NULL,
    "sectionType" "OnboardingSectionType" NOT NULL,
    "status" "OnboardingSectionStatus" NOT NULL DEFAULT 'PENDING',
    "remarks" TEXT,
    "verifiedBy" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "onboarding_sections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "onboarding_documents" (
    "id" UUID NOT NULL,
    "applicationId" UUID NOT NULL,
    "documentType" "OnboardingDocumentType" NOT NULL,
    "fileName" VARCHAR(255) NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "mimeType" VARCHAR(100) NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "onboarding_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "onboarding_audit_logs" (
    "id" UUID NOT NULL,
    "applicationId" UUID NOT NULL,
    "action" VARCHAR(100) NOT NULL,
    "remarks" TEXT,
    "performedBy" VARCHAR(255) NOT NULL,
    "performedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "onboarding_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "clients_organizationId_idx" ON "clients"("organizationId");

-- CreateIndex
CREATE INDEX "clients_clientCode_idx" ON "clients"("clientCode");

-- CreateIndex
CREATE INDEX "client_form_configs_clientId_idx" ON "client_form_configs"("clientId");

-- CreateIndex
CREATE UNIQUE INDEX "client_form_configs_clientId_key" ON "client_form_configs"("clientId");

-- CreateIndex
CREATE UNIQUE INDEX "onboarding_sections_applicationId_sectionType_key" ON "onboarding_sections"("applicationId", "sectionType");

-- AddForeignKey
ALTER TABLE "clients" ADD CONSTRAINT "clients_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "client_form_configs" ADD CONSTRAINT "client_form_configs_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_applications" ADD CONSTRAINT "onboarding_applications_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "clients"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_sections" ADD CONSTRAINT "onboarding_sections_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "onboarding_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_documents" ADD CONSTRAINT "onboarding_documents_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "onboarding_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "onboarding_audit_logs" ADD CONSTRAINT "onboarding_audit_logs_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "onboarding_applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
