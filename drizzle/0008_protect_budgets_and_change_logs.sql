CREATE FUNCTION reject_budget_key_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'A categoria e o mês de um orçamento não podem mudar';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER budgets_reject_key_change BEFORE UPDATE ON "budgets"
	FOR EACH ROW WHEN (OLD.category_id <> NEW.category_id OR OLD.month <> NEW.month)
	EXECUTE FUNCTION reject_budget_key_change();
--> statement-breakpoint
CREATE FUNCTION reject_change_log_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'O histórico de alterações é permanente (% recusado)', TG_OP;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER change_logs_reject_update_delete BEFORE UPDATE OR DELETE ON "change_logs"
	FOR EACH ROW EXECUTE FUNCTION reject_change_log_change();
--> statement-breakpoint
CREATE TRIGGER change_logs_reject_truncate BEFORE TRUNCATE ON "change_logs"
	FOR EACH STATEMENT EXECUTE FUNCTION reject_change_log_change();
