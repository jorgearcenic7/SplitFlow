CREATE SCHEMA "receipts";
--> statement-breakpoint
CREATE TYPE "receipts"."match_confidence" AS ENUM('high', 'medium');--> statement-breakpoint
CREATE TABLE "receipts"."matches" (
	"id" text PRIMARY KEY NOT NULL,
	"session_id" text NOT NULL,
	"receipt_id" text NOT NULL,
	"bank_tx_ref" text NOT NULL,
	"confidence" "receipts"."match_confidence" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "matches_sessionId_receiptId_bankTxRef_unique" UNIQUE("session_id","receipt_id","bank_tx_ref")
);
