"use client";

import { Empty, Table } from "antd";
import type { ChangeEntry } from "@/lib/change-log";

const ACTIONS = { create: "Criação", update: "Alteração" };

/** Histórico de qualquer cadastro, como devolvido por `listChanges()`. */
export function ChangeHistory({ entries }: { entries: ChangeEntry[] }) {
  return (
    <Table
      rowKey="id"
      dataSource={entries}
      scroll={{ x: "max-content" }}
      pagination={{ pageSize: 50, showSizeChanger: false, hideOnSinglePage: true }}
      locale={{ emptyText: <Empty description="Nenhuma alteração registrada" /> }}
      columns={[
        { title: "Data e hora", dataIndex: "createdAt" },
        { title: "Feita por", dataIndex: "createdBy" },
        {
          title: "Ação",
          dataIndex: "action",
          render: (action: ChangeEntry["action"]) => ACTIONS[action],
        },
        {
          title: "O que mudou",
          dataIndex: "changes",
          render: (changes: ChangeEntry["changes"], { action }) => (
            <ul>
              {changes.map(({ label, from, to }) => (
                <li key={label}>
                  {action === "create"
                    ? `${label}: ${to ?? "vazio"}`
                    : `${label}: de ${from ?? "vazio"} para ${to ?? "vazio"}`}
                </li>
              ))}
            </ul>
          ),
        },
      ]}
    />
  );
}
