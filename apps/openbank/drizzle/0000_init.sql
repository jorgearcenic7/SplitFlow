CREATE SCHEMA "bank";
--> statement-breakpoint
CREATE TABLE "bank"."accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"holder" text NOT NULL,
	"splitflow_member_id" text,
	"balance_cents" bigint NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "accounts_splitflowMemberId_unique" UNIQUE("splitflow_member_id"),
	CONSTRAINT "balance_not_negative" CHECK ("bank"."accounts"."balance_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "bank"."ledger_entries" (
	"seq" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "bank"."ledger_entries_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"id" text NOT NULL,
	"transfer_id" text NOT NULL,
	"account_id" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ledger_entries_id_unique" UNIQUE("id")
);
--> statement-breakpoint
CREATE TABLE "bank"."transfers" (
	"id" text PRIMARY KEY NOT NULL,
	"from_account_id" text NOT NULL,
	"to_account_id" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"reserve_cents" bigint NOT NULL,
	"intent_id" text NOT NULL,
	"idempotency_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "transfers_intentId_unique" UNIQUE("intent_id"),
	CONSTRAINT "transfers_idempotencyKey_unique" UNIQUE("idempotency_key")
);
--> statement-breakpoint
ALTER TABLE "bank"."ledger_entries" ADD CONSTRAINT "ledger_entries_transfer_id_transfers_id_fk" FOREIGN KEY ("transfer_id") REFERENCES "bank"."transfers"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank"."ledger_entries" ADD CONSTRAINT "ledger_entries_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "bank"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank"."transfers" ADD CONSTRAINT "transfers_from_account_id_accounts_id_fk" FOREIGN KEY ("from_account_id") REFERENCES "bank"."accounts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bank"."transfers" ADD CONSTRAINT "transfers_to_account_id_accounts_id_fk" FOREIGN KEY ("to_account_id") REFERENCES "bank"."accounts"("id") ON DELETE no action ON UPDATE no action;