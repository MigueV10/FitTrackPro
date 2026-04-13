-- AlterTable
ALTER TABLE "User" ADD COLUMN "birthDate" DATETIME;

-- CreateTable
CREATE TABLE "ClinicalRecord" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "weight" REAL NOT NULL,
    "height" REAL NOT NULL,
    "injuries" TEXT,
    "goals" TEXT,
    "consideracionesImportantes" TEXT,
    "fechaFicha" DATETIME NOT NULL,
    "userId" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClinicalRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
