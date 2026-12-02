-- Expand-only: pesan doa tamu kamera, satu per perangkat tamu, terpisah dari baris foto (guest_memories).

CREATE TABLE "guest_memory_messages" (
    "id" TEXT NOT NULL,
    "invitationId" TEXT NOT NULL,
    "senderEmail" TEXT NOT NULL,
    "senderName" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "guest_memory_messages_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "chk_guest_memory_messages_length" CHECK (char_length("message") BETWEEN 1 AND 1000)
);

CREATE UNIQUE INDEX "guest_memory_messages_invitationId_senderEmail_key" ON "guest_memory_messages"("invitationId", "senderEmail");

ALTER TABLE "guest_memory_messages" ADD CONSTRAINT "guest_memory_messages_invitationId_fkey" FOREIGN KEY ("invitationId") REFERENCES "invitations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
