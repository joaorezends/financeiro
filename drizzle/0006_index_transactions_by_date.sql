DROP INDEX "transactions_user_id_occurred_on_idx";--> statement-breakpoint
CREATE INDEX "transactions_occurred_on_idx" ON "transactions" USING btree ("occurred_on");