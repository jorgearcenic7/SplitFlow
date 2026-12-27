-- IF NOT EXISTS: a preview of this branch created the table as 0003_bank_imports on the shared database,
-- before main's 0003_agent_activity took that number.
CREATE TABLE IF NOT EXISTS "splitflow"."bank_imports" (
	"session_id" text NOT NULL,
	"provider" text NOT NULL,
	"external_tx_id" text NOT NULL,
	"expense_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "bank_imports_session_id_provider_external_tx_id_pk" PRIMARY KEY("session_id","provider","external_tx_id"),
	CONSTRAINT "bank_imports_expenseId_unique" UNIQUE("expense_id"),
	CONSTRAINT "bank_imports_session_id_demo_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "splitflow"."demo_sessions"("id") ON DELETE cascade ON UPDATE no action,
	CONSTRAINT "bank_imports_expense_id_expenses_id_fk" FOREIGN KEY ("expense_id") REFERENCES "splitflow"."expenses"("id") ON DELETE cascade ON UPDATE no action
);
