-- AlterTable
ALTER TABLE "transactions" ADD COLUMN     "platform_fee" DECIMAL(15,2) NOT NULL DEFAULT 0;
