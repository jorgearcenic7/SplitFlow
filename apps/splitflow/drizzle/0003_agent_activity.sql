CREATE TABLE "splitflow"."agent_activity" (
	"seq" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "splitflow"."agent_activity_seq_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"session_id" text NOT NULL,
	"actor" text NOT NULL,
	"step" text NOT NULL,
	"tool" text,
	"effect" text,
	"authorized_by" text,
	"outcome" text NOT NULL,
	"ref" text,
	"dedupe_key" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "agent_activity_dedupeKey_unique" UNIQUE("dedupe_key")
);
--> statement-breakpoint
ALTER TABLE "splitflow"."agent_activity" ADD CONSTRAINT "agent_activity_session_id_demo_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "splitflow"."demo_sessions"("id") ON DELETE cascade ON UPDATE no action;