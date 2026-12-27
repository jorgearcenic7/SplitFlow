CREATE TABLE "bank"."card_transactions" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"description" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"currency" text DEFAULT 'EUR' NOT NULL,
	"booked_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bank"."card_transactions" ADD CONSTRAINT "card_transactions_account_id_accounts_id_fk" FOREIGN KEY ("account_id") REFERENCES "bank"."accounts"("id") ON DELETE cascade ON UPDATE no action;