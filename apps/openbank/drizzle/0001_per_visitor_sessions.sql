-- Shared demo accounts predate per-visitor sessions. They are synthetic, so drop them: every visitor now gets fresh ones.
TRUNCATE "bank"."ledger_entries", "bank"."transfers", "bank"."accounts";
--> statement-breakpoint
CREATE TABLE "bank"."demo_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bank"."accounts" DROP CONSTRAINT "accounts_splitflowMemberId_unique";--> statement-breakpoint
ALTER TABLE "bank"."ledger_entries" DROP CONSTRAINT "ledger_entries_transfer_id_transfers_id_fk";
--> statement-breakpoint
ALTER TABLE "bank"."ledger_entries" DROP CONSTRAINT "ledger_entries_account_id_accounts_id_fk";
--> statement-breakpoint
ALTER TABLE "bank"."transfers" DROP CONSTRAINT "transfers_from_account_id_accounts_id_fk";
--> statement-breakpoint
ALTER TABLE "bank"."transfers" DROP CONSTRAINT "transfers_to_account_id_accounts_id_fk";
--> statement-breakpoint
ALTER TABLE "bank"."accounts" ALTER COLUMN "splitflow_member_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "bank"."accounts" ADD COLUMN "session_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "bank"."accounts" ADD CONSTRAINT "accounts_session_id_demo_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "bank"."demo_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank"."ledger_entries" ADD CONSTRAINT "ledger_entries_transfer_id_transfers_id_fk" FOREIGN KEY ("transfer_id") REFERENCES "bank"."transfers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank"."ledger_entries" ADD CONSTRAINT "ledger_entries_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "bank"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank"."transfers" ADD CONSTRAINT "transfers_from_account_id_accounts_id_fk" FOREIGN KEY ("from_account_id") REFERENCES "bank"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank"."transfers" ADD CONSTRAINT "transfers_to_account_id_accounts_id_fk" FOREIGN KEY ("to_account_id") REFERENCES "bank"."accounts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank"."accounts" ADD CONSTRAINT "accounts_sessionId_splitflowMemberId_unique" UNIQUE("session_id","splitflow_member_id");