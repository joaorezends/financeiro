"use client";

import { Alert, App, Form, Input, Modal, Select } from "antd";
import { useState, useTransition } from "react";
import { describeActionError } from "@/lib/action-error";
import type { Category } from "@/lib/categories";
import { type CategoryResult, saveCategoryAction } from "./actions";

type Values = { name: string; parentId?: string };

export function CategoryModal({
  category,
  categories,
  onClose,
}: {
  category?: Category;
  categories: Category[];
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const [form] = Form.useForm<Values>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const hasChildren = categories.some((other) => category && other.parentId === category.id);
  const parents = categories.filter((other) => !other.parentId && other.id !== category?.id);

  function submit({ name, parentId }: Values) {
    setError(undefined);
    startTransition(async () => {
      let result: CategoryResult;
      try {
        result = await saveCategoryAction({ id: category?.id, name, parentId: parentId ?? null });
      } catch (cause) {
        result = { message: describeActionError(cause, "Não foi possível salvar. Tente novamente.") };
      }
      if (result.message || result.fieldErrors) {
        setError(result.message);
        form.setFields([
          { name: "name", errors: result.fieldErrors?.name ?? [] },
          { name: "parentId", errors: result.fieldErrors?.parentId ?? [] },
        ]);
        return;
      }
      message.success("Categoria salva");
      onClose();
    });
  }

  return (
    <Modal
      open
      title={category ? "Editar categoria" : "Nova categoria"}
      okText="Salvar"
      confirmLoading={pending}
      onOk={form.submit}
      onCancel={onClose}
    >
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        initialValues={{ name: category?.name, parentId: category?.parentId ?? undefined }}
        onFinish={submit}
      >
        {error && <Alert type="error" showIcon title={error} className="mb-4" role="alert" />}
        <Form.Item
          name="name"
          label="Nome"
          rules={[{ required: true, whitespace: true, message: "Informe o nome" }]}
        >
          <Input maxLength={60} autoFocus />
        </Form.Item>
        <Form.Item
          name="parentId"
          label="Categoria principal"
          extra={
            hasChildren
              ? "Esta categoria tem subcategorias, por isso não pode pertencer a outra."
              : "Opcional. Deixe vazio para criar uma categoria principal."
          }
        >
          <Select
            allowClear
            disabled={hasChildren}
            placeholder="Nenhuma"
            options={parents.map(({ id, name }) => ({ value: id, label: name }))}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
