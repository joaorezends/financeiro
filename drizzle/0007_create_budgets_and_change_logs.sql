CREATE TYPE "public"."change_log_action" AS ENUM('create', 'update');--> statement-breakpoint
CREATE TYPE "public"."change_log_entity" AS ENUM('budget');--> statement-breakpoint
CREATE TABLE "budgets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"category_id" uuid NOT NULL,
	"month" date NOT NULL,
	"amount" numeric(12, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "budgets_category_id_month_unique" UNIQUE("category_id","month"),
	CONSTRAINT "budgets_month_valid" CHECK (extract(day from "budgets"."month") = 1 and "budgets"."month" between '1900-01-01' and '2100-12-31'),
	CONSTRAINT "budgets_amount_valid" CHECK ("budgets"."amount" >= 0)
);
--> statement-breakpoint
CREATE TABLE "change_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" "change_log_entity" NOT NULL,
	"entity_id" uuid NOT NULL,
	"action" "change_log_action" NOT NULL,
	"changes" jsonb NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT clock_timestamp() NOT NULL,
	CONSTRAINT "change_logs_changes_valid" CHECK (jsonb_typeof("change_logs"."changes") = 'object' and "change_logs"."changes" <> '{}')
);
--> statement-breakpoint
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "change_logs" ADD CONSTRAINT "change_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "budgets_month_idx" ON "budgets" USING btree ("month");--> statement-breakpoint
CREATE INDEX "change_logs_entity_idx" ON "change_logs" USING btree ("entity_type","entity_id","created_at");