"use client";

import { Card, DatePicker, Empty, Select, Statistic, Table } from "antd";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition } from "react";
import { DATE_FORMAT, dayjs, MAX_DATE, MIN_DATE } from "@/lib/dayjs";
import { formatAmount } from "@/lib/money";
import type { Statement } from "@/lib/statement";
import { type StatementQuery, statementHref, type TransactionType } from "./query";

export function StatementView({
  query,
  statement: { rows, totals, count },
  pageSize,
  categoryOptions,
}: {
  query: StatementQuery;
  statement: Statement;
  pageSize: number;
  categoryOptions: { value: string; label: string }[];
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  // Mostra a escolha de imediato, enquanto o servidor responde.
  const [current, setCurrent] = useOptimistic(query);

  function navigate(changes: Partial<StatementQuery>) {
    const next = { ...current, page: 1, ...changes };
    startTransition(() => {
      setCurrent(next);
      router.push(statementHref(next));
    });
  }

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-4">
        <div className="flex flex-col gap-1">
          <label htmlFor="period-start">Período</label>
          <DatePicker.RangePicker
            id={{ start: "period-start", end: "period-end" }}
            value={[dayjs(current.from), dayjs(current.to)]}
            format={DATE_FORMAT}
            minDate={MIN_DATE}
            maxDate={MAX_DATE}
            allowClear={false}
            onChange={(range) => {
              if (!range?.[0] || !range[1]) return;
              navigate({ from: range[0].format("YYYY-MM-DD"), to: range[1].format("YYYY-MM-DD") });
            }}
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="type">Tipo</label>
          <Select<TransactionType | "all">
            id="type"
            className="w-40"
            value={current.type ?? "all"}
            options={[
              { value: "all", label: "Todos" },
              { value: "expense", label: "Gastos" },
              { value: "income", label: "Ganhos" },
            ]}
            onChange={(value) =>
              navigate({
                type: value === "all" ? undefined : value,
                // Ganhos não têm categoria.
                ...(value === "income" && { categoryId: undefined }),
              })
            }
          />
        </div>
        <div className="flex flex-col gap-1">
          <label htmlFor="category">Categoria</label>
          <Select
            id="category"
            className="w-64"
            allowClear
            showSearch={{ optionFilterProp: "label" }}
            disabled={current.type === "income"}
            placeholder={current.type === "income" ? "Ganhos não têm categoria" : "Todas"}
            value={current.categoryId}
            options={categoryOptions}
            onChange={(categoryId?: string) => navigate({ categoryId })}
          />
        </div>
      </div>
      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <Card size="small">
          <Statistic title="Ganhos" value={formatAmount(totals.income)} />
        </Card>
        <Card size="small">
          <Statistic title="Gastos" value={formatAmount(totals.expense)} />
        </Card>
        <Card size="small">
          <Statistic title="Resultado" value={formatAmount(totals.result)} />
        </Card>
      </div>
      <Table
        rowKey="id"
        dataSource={rows}
        loading={pending}
        scroll={{ x: "max-content" }}
        locale={{ emptyText: <Empty description="Nenhum lançamento encontrado" /> }}
        pagination={{
          current: current.page,
          pageSize,
          total: count,
          showSizeChanger: false,
          hideOnSinglePage: true,
          onChange: (page) => navigate({ page }),
        }}
        columns={[
          {
            title: "Data",
            dataIndex: "occurredOn",
            render: (date: string) => dayjs(date).format(DATE_FORMAT),
          },
          { title: "Descrição", dataIndex: "description", render: (text) => text ?? "—" },
          { title: "Categoria", dataIndex: "category", render: (text) => text ?? "—" },
          { title: "Lançado por", dataIndex: "createdBy" },
          {
            title: "Valor",
            dataIndex: "amount",
            align: "right",
            render: (amount: string, { type }) => (
              <span
                className={`whitespace-nowrap ${type === "income" ? "text-green-700" : "text-red-700"}`}
              >
                {type === "income" ? "+" : "-"} {formatAmount(amount)}
              </span>
            ),
          },
        ]}
      />
    </>
  );
}
