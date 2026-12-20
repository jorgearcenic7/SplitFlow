CREATE TABLE "splitflow"."settlements" (
	"intent_id" text PRIMARY KEY NOT NULL,
	"group_id" text NOT NULL,
	"from_id" text NOT NULL,
	"to_id" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"transfer_ref" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "settlements_transferRef_unique" UNIQUE("transfer_ref")
);
--> statement-breakpoint
ALTER TABLE "splitflow"."settlements" ADD CONSTRAINT "settlements_intent_id_payment_intents_id_fk" FOREIGN KEY ("intent_id") REFERENCES "splitflow"."payment_intents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "splitflow"."settlements" ADD CONSTRAINT "settlements_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "splitflow"."groups"("id") ON DELETE cascade ON UPDATE no action;