-- AlterEnum
ALTER TYPE "disbursement_status" ADD VALUE 'TRANSFERRED' AFTER 'APPROVED';

-- AlterTable
ALTER TABLE "disbursements" ADD COLUMN     "bank_name" VARCHAR(100) NOT NULL DEFAULT '',
ADD COLUMN     "bank_account_number" VARCHAR(30) NOT NULL DEFAULT '',
ADD COLUMN     "transferred_at" TIMESTAMPTZ(6),
ALTER COLUMN "proof_url" DROP NOT NULL;

ALTER TABLE "disbursements" ALTER COLUMN "bank_name" DROP DEFAULT,
ALTER COLUMN "bank_account_number" DROP DEFAULT;
