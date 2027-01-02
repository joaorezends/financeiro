"use client";

import { Button, DatePicker, Empty, Table } from "antd";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import type { Budget } from "@/lib/budgets";
import { dayjs, MAX_DATE, MIN_DATE } from "@/lib/dayjs";
import { formatAmount } from "@/lib/money";
import { BudgetModal } from "./budget-modal";
import { budgetsHref, formatMonth } from "./query";

export function BudgetManager({
  month,
  budgets,
  available,
  canEdit,
}: {
  month: string;
  budgets: Budget[];
  available: { value: string; label: string }[];
  canEdit: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Mostra a escolha de imediato, enquanto o servidor responde.
  const [current, setCurrent] = useOptimistic(month);
  const [editing, setEditing] = useState<Budget | "new">();

  function navigate(next: string) {
    startTransition(() => {
      setCurrent(next);
      router.push(budgetsHref(next));
    });
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="month">Mês</label>
          <DatePicker
            id="month"
            picker="month"
            value={dayjs(`${current}-01`)}
            format="MM/YYYY"
            minDate={MIN_DATE}
            maxDate={MAX_DATE}
            allowClear={false}
            onChange={(date) => date && navigate(date.format("YYYY-MM"))}
          />
        </div>
        {canEdit && (
          <Button type="primary" disabled={pending} onClick={() => setEditing("new")}>
            Novo orçamento
          </Button>
        )}
      </div>
      <Table
        rowKey="id"
        dataSource={budgets}
        loading={pending}
        pagination={false}
        scroll={{ x: "max-content" }}
        locale={{ emptyText: <Empty description={`Nenhum orçamento em ${formatMonth(month)}`} /> }}
        columns={[
          { title: "Categoria", dataIndex: "category" },
          {
            title: "Valor",
            dataIndex: "amount",
            align: "right",
            render: (amount: string) => (
              <span className="whitespace-nowrap">{formatAmount(amount)}</span>
            ),
          },
          {
            title: "Ações",
            width: 220,
            render: (_, budget) => (
              <>
                {canEdit && (
                  <Button
                    type="link"
                    size="small"
                    aria-label={`Alterar valor de ${budget.category}`}
                    onClick={() => setEditing(budget)}
                  >
                    Alterar valor
                  </Button>
                )}
                <Link
                  href={`/orcamentos/${budget.id}/historico`}
                  aria-label={`Histórico de ${budget.category}`}
                  className="px-2"
                >
                  Histórico
                </Link>
              </>
            ),
          },
        ]}
      />
      {editing && (
        <BudgetModal
          budget={editing === "new" ? undefined : editing}
          month={month}
          available={available}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
