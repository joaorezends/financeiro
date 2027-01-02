"use client";

import { App, Button, Empty, Popconfirm, Table } from "antd";
import { useState } from "react";
import { describeActionError } from "@/lib/action-error";
import type { Category } from "@/lib/categories";
import { type CategoryResult, deleteCategoryAction } from "./actions";
import { CategoryModal } from "./category-modal";

type Row = Category & { children?: Category[] };

export function CategoryManager({ categories }: { categories: Category[] }) {
  const { message } = App.useApp();
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [editing, setEditing] = useState<Category | "new">();

  const rows: Row[] = categories
    .filter((category) => !category.parentId)
    .map((category) => {
      const children = categories.filter((child) => child.parentId === category.id);
      return children.length > 0 ? { ...category, children } : category;
    });

  async function remove(category: Category) {
    let result: CategoryResult;
    try {
      result = await deleteCategoryAction(category.id);
    } catch (error) {
      result = { message: describeActionError(error, "Não foi possível excluir. Tente novamente.") };
    }
    if (result.message) message.error(result.message);
    else message.success("Categoria excluída");
  }

  return (
    <>
      <div className="my-4 flex items-center justify-between gap-4">
        <h1 className="text-2xl font-semibold">Categorias de gastos</h1>
        <Button type="primary" onClick={() => setEditing("new")}>
          Nova categoria
        </Button>
      </div>
      <Table<Row>
        rowKey="id"
        dataSource={rows}
        pagination={false}
        locale={{ emptyText: <Empty description="Nenhuma categoria. Crie a primeira." /> }}
        expandable={{
          expandedRowKeys: rows.map((row) => row.id).filter((id) => !collapsed.includes(id)),
          onExpand: (expanded, { id }) =>
            setCollapsed((ids) => (expanded ? ids.filter((other) => other !== id) : [...ids, id])),
        }}
        columns={[
          { title: "Nome", dataIndex: "name" },
          {
            title: "Ações",
            width: 180,
            render: (_, category) => (
              <>
                <Button
                  type="link"
                  size="small"
                  aria-label={`Editar ${category.name}`}
                  onClick={() => setEditing(category)}
                >
                  Editar
                </Button>
                <Popconfirm
                  title={`Excluir "${category.name}"?`}
                  okText="Excluir"
                  okButtonProps={{ danger: true }}
                  onConfirm={() => remove(category)}
                >
                  <Button type="link" size="small" danger aria-label={`Excluir ${category.name}`}>
                    Excluir
                  </Button>
                </Popconfirm>
              </>
            ),
          },
        ]}
      />
      {editing && (
        <CategoryModal
          category={editing === "new" ? undefined : editing}
          categories={categories}
          onClose={() => setEditing(undefined)}
        />
      )}
    </>
  );
}
