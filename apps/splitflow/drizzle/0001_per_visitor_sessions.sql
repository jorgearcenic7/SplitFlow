-- Shared demo rows predate per-visitor sessions. They are synthetic, so drop them: every visitor now gets a fresh copy.
TRUNCATE "splitflow"."expense_shares", "splitflow"."expenses", "splitflow"."group_members", "splitflow"."payment_intents", "splitflow"."groups";
--> statement-breakpoint
CREATE TABLE "splitflow"."demo_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "splitflow"."expense_shares" DROP CONSTRAINT "expense_shares_expense_id_expenses_id_fk";
--> statement-breakpoint
ALTER TABLE "splitflow"."expenses" DROP CONSTRAINT "expenses_group_id_groups_id_fk";
--> statement-breakpoint
ALTER TABLE "splitflow"."group_members" DROP CONSTRAINT "group_members_group_id_groups_id_fk";
--> statement-breakpoint
ALTER TABLE "splitflow"."payment_intents" DROP CONSTRAINT "payment_intents_group_id_groups_id_fk";
--> statement-breakpoint
ALTER TABLE "splitflow"."groups" ADD COLUMN "session_id" text NOT NULL;--> statement-breakpoint
ALTER TABLE "splitflow"."groups" ADD COLUMN "slug" text NOT NULL;--> statement-breakpoint
ALTER TABLE "splitflow"."expense_shares" ADD CONSTRAINT "expense_shares_expense_id_expenses_id_fk" FOREIGN KEY ("expense_id") REFERENCES "splitflow"."expenses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "splitflow"."expenses" ADD CONSTRAINT "expenses_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "splitflow"."groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "splitflow"."group_members" ADD CONSTRAINT "group_members_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "splitflow"."groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "splitflow"."groups" ADD CONSTRAINT "groups_session_id_demo_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "splitflow"."demo_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "splitflow"."payment_intents" ADD CONSTRAINT "payment_intents_group_id_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "splitflow"."groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "splitflow"."groups" ADD CONSTRAINT "groups_sessionId_slug_unique" UNIQUE("session_id","slug");