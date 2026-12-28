const fs = require("fs");
let content = fs.readFileSync("schema.prisma", "utf8");

content = content.replace(
  "  clients           Client[]",
  "  clients           Client[]\n  clientDocuments   ClientDocument[]"
);

content = content.replace(
  "  attendanceUploads AttendanceUploadLog[]",
  "  attendanceUploads AttendanceUploadLog[]\n  documents         ClientDocument[]"
);

content = content.replace(
  "  attendanceLocks AttendanceLockLog[]",
  "  attendanceLocks AttendanceLockLog[]\n  uploadedClientDocs ClientDocument[] @relation(\"UploadedClientDocs\")"
);

const modelStr = `model ClientDocument {
  id             String       @id @default(uuid()) @db.Uuid
  organizationId String       @db.Uuid
  organization   Organization @relation(fields: [organizationId], references: [id], onDelete: Cascade)
  clientId       String       @db.Uuid
  client         Client       @relation(fields: [clientId], references: [id], onDelete: Cascade)
  name           String       @db.VarChar(255)
  category       String       @db.VarChar(100)
  description    String?      @db.Text
  fileUrl        String       @db.VarChar(500)
  fileSize       Int?
  mimeType       String?      @db.VarChar(100)
  documentDate   DateTime?
  expiryDate     DateTime?
  status         String       @default("Active") @db.VarChar(50)
  uploadedById   String?      @db.Uuid
  uploadedBy     User?        @relation("UploadedClientDocs", fields: [uploadedById], references: [id], onDelete: SetNull)
  createdAt      DateTime     @default(now())
  updatedAt      DateTime     @updatedAt
  deletedAt      DateTime?

  @@index([organizationId])
  @@index([clientId])
  @@index([status])
  @@map("client_documents")
}`;

content = content.replace(/model ClientDocument \{[\s\S]*?\}/, modelStr);

fs.writeFileSync("schema.prisma", content);
console.log("Schema updated successfully");
