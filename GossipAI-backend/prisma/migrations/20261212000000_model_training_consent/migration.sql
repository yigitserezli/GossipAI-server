-- CreateTable
CREATE TABLE "model_training_consent_events" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "policyVersion" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "model_training_consent_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "model_training_consent_events_userId_createdAt_idx" ON "model_training_consent_events"("userId", "createdAt");

-- AddForeignKey
ALTER TABLE "model_training_consent_events" ADD CONSTRAINT "model_training_consent_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
