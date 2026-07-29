-- DropForeignKey
ALTER TABLE "document_field_value" DROP CONSTRAINT "document_field_value_fieldId_fkey";

-- AddForeignKey
ALTER TABLE "document_field_value" ADD CONSTRAINT "document_field_value_fieldId_fkey" FOREIGN KEY ("fieldId") REFERENCES "document_field"("id") ON DELETE CASCADE ON UPDATE CASCADE;
