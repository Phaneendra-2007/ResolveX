-- Safely convert any TRIAL organizations to ACTIVE before removing TRIAL from enum
UPDATE "Organization" SET "status" = 'ACTIVE' WHERE "status"::text = 'TRIAL';

-- Drop subscription & billing tables
DROP TABLE IF EXISTS "Invoice";
DROP TABLE IF EXISTS "Subscription";
DROP TABLE IF EXISTS "SubscriptionPlan";

-- Update OrganizationStatus enum to ACTIVE | SUSPENDED
ALTER TYPE "OrganizationStatus" RENAME TO "OrganizationStatus_old";
CREATE TYPE "OrganizationStatus" AS ENUM ('ACTIVE', 'SUSPENDED');
ALTER TABLE "Organization" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "Organization" ALTER COLUMN "status" TYPE "OrganizationStatus" USING ("status"::text::"OrganizationStatus");
ALTER TABLE "Organization" ALTER COLUMN "status" SET DEFAULT 'ACTIVE';
DROP TYPE "OrganizationStatus_old";

-- Drop unused billing enums
DROP TYPE IF EXISTS "InvoiceStatus";
DROP TYPE IF EXISTS "BillingCycle";
DROP TYPE IF EXISTS "SubscriptionStatus";
