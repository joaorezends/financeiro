CREATE FUNCTION reject_transaction_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
	RAISE EXCEPTION 'Lançamentos são imutáveis (% recusado)', TG_OP;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER transactions_reject_update_delete BEFORE UPDATE OR DELETE ON "transactions"
	FOR EACH ROW EXECUTE FUNCTION reject_transaction_change();
--> statement-breakpoint
CREATE TRIGGER transactions_reject_truncate BEFORE TRUNCATE ON "transactions"
	FOR EACH STATEMENT EXECUTE FUNCTION reject_transaction_change();
