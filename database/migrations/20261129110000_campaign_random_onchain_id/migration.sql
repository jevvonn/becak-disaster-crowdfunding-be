-- AlterTable
ALTER TABLE "campaigns" ALTER COLUMN "onchain_id" DROP DEFAULT;

-- DropSequence
DROP SEQUENCE IF EXISTS "campaigns_onchain_id_seq";
