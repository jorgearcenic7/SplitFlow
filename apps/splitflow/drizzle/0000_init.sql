CREATE SCHEMA "splitflow";
--> statement-breakpoint
CREATE TABLE "splitflow"."expense_shares" (
	"expense_id" text NOT NULL,
	"member_id" text NOT NULL,
	"cents" bigint NOT NULL,
	CONSTRAINT "expense_shares_expense_id_member_id_pk" PRIMARY KEY("expense_id","member_id")
);
--> statement-breakpoint
CREATE TABLE "splitflow"."expenses" (
	"seq" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "splitflow"."expenses_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"id" text NOT NULL,
	"group_id" text NOT NULL,
	"description" text NOT NULL,
	"payer_id" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "expenses_id_unique" UNIQUE("id")
);
--> statement-breakpoint
CREATE TABLE "splitflow"."group_members" (
	"group_id" text NOT NULL,
	"member_id" text NOT NULL,
	"name" text NOT NULL,
	"position" integer NOT NULL,
	CONSTRAINT "group_members_group_id_member_id_pk" PRIMARY KEY("group_id","member_id")
);
--> statement-breakpoint
CREATE TABLE "splitflow"."groups" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"version" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "splitflow"."payment_intents" (
	"id" text PRIMARY KEY NOT NULL,
	"group_id" text NOT NULL,
	"group_version" integer NOT NULL,
	"payer_id" text NOT NULL,
	"payee_id" text NOT NULL,
	"debt_cents" bigint NOT NULL,
	"amount_cents" bigint NOT NULL,
	"reserve_cents" bigint NOT NULL,
	"bank_balance_cents" bigint NOT NULL,
	"currency" text DEFAULT 'EUR' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
ALTER TABLE "splitflow"."expense_shares" ADD CONSTRAINT "expense_shares_expense_id_expenses_id_fk" FOREIGN KEY ("expense_id") REFERENCES "splitflow"."expenses"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "splitflow"."expenses" ADD CONSTRAINT "expenses_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "splitflow"."groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "splitflow"."group_members" ADD CONSTRAINT "group_members_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "splitflow"."groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "splitflow"."payment_intents" ADD CONSTRAINT "payment_intents_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "splitflow"."groups"("id") ON DELETE no action ON UPDATE no action;