-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ExerciseLog" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "weight" REAL NOT NULL,
    "reps" INTEGER NOT NULL,
    "date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "rpe" REAL NOT NULL DEFAULT 0,
    "rir" INTEGER NOT NULL DEFAULT 0,
    "exerciseId" INTEGER NOT NULL,
    CONSTRAINT "ExerciseLog_exerciseId_fkey" FOREIGN KEY ("exerciseId") REFERENCES "Exercise" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_ExerciseLog" ("date", "exerciseId", "id", "reps", "weight") SELECT "date", "exerciseId", "id", "reps", "weight" FROM "ExerciseLog";
DROP TABLE "ExerciseLog";
ALTER TABLE "new_ExerciseLog" RENAME TO "ExerciseLog";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
