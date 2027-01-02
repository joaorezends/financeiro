"use client";

import { Alert, Button, DatePicker, Descriptions, Form, Input, Modal, Select } from "antd";
import dayjs, { type Dayjs } from "dayjs";
import "dayjs/locale/pt-br";
import { useEffect, useState, useTransition } from "react";
import { describeActionError } from "@/lib/action-error";
import type { Category } from "@/lib/categories";
import { describeAmountError, formatAmount, parseAmount } from "@/lib/money";
import { registerExpenseAction, registerIncomeAction, type TransactionResult } from "./actions";

dayjs.locale("pt-br");

const DATE_FORMAT = "DD/MM/YYYY";

type Values = { amount: string; occurredOn: Dayjs; categoryId?: string; description?: string };

const KINDS = {
  expense: { noun: "gasto", submit: "Lançar gasto", done: "Gasto lançado", action: registerExpenseAction },
  income: { noun: "ganho", submit: "Lançar ganho", done: "Ganho lançado", action: registerIncomeAction },
};

/** Cada categoria principal seguida das suas: "Lazer", "Lazer / Restaurante". */
function toOptions(categories: Category[]) {
  return categories
    .filter((category) => !category.parentId)
    .flatMap((parent) => [
      { value: parent.id, label: parent.name },
      ...categories
        .filter((child) => child.parentId === parent.id)
        .map((child) => ({ value: child.id, label: `${parent.name} / ${child.name}` })),
    ]);
}

/** Sem `categories`, o campo de categoria não aparece. */
export function TransactionForm({
  kind,
  categories,
}: {
  kind: keyof typeof KINDS;
  categories?: Category[];
}) {
  const texts = KINDS[kind];
  const [form] = Form.useForm<Values>();
  // Identifica o lançamento; só muda após o sucesso, para o reenvio não duplicar.
  const [id, setId] = useState(() => crypto.randomUUID());
  const [reviewing, setReviewing] = useState<Values>();
  const [error, setError] = useState<string>();
  const [success, setSuccess] = useState<string>();
  const [pending, startTransition] = useTransition();
  const options = categories && toOptions(categories);

  // O dia é o do navegador; o servidor pode estar em outro fuso.
  useEffect(() => form.setFieldValue("occurredOn", dayjs()), [form]);

  const summary = reviewing && {
    amount: formatAmount(parseAmount(reviewing.amount)!),
    occurredOn: reviewing.occurredOn.format(DATE_FORMAT),
    category: options?.find((option) => option.value === reviewing.categoryId)?.label,
    description: reviewing.description?.trim(),
  };

  function review(values: Values) {
    setError(undefined);
    setSuccess(undefined);
    setReviewing(values);
  }

  function confirm() {
    if (!reviewing || !summary) return;
    setError(undefined);
    startTransition(async () => {
      let result: TransactionResult;
      try {
        result = await texts.action({
          ...reviewing,
          id,
          occurredOn: reviewing.occurredOn.format("YYYY-MM-DD"),
        });
      } catch (cause) {
        result = {
          message: describeActionError(
            cause,
            "Não foi possível confirmar o lançamento. Tente novamente: ele não será duplicado.",
          ),
        };
      }
      if (result.message) {
        setError(result.message);
        return;
      }
      setReviewing(undefined);
      if (result.fieldErrors) {
        const { amount, occurredOn, categoryId, description } = result.fieldErrors;
        form.setFields([
          { name: "amount", errors: amount ? [amount] : [] },
          { name: "occurredOn", errors: occurredOn ? [occurredOn] : [] },
          { name: "categoryId", errors: categoryId ? [categoryId] : [] },
          { name: "description", errors: description ? [description] : [] },
        ]);
        return;
      }
      const category = summary.category ? `, na categoria ${summary.category}` : "";
      setSuccess(`${summary.amount} em ${summary.occurredOn}${category}.`);
      setId(crypto.randomUUID());
      form.resetFields();
      form.setFieldValue("occurredOn", dayjs());
    });
  }

  return (
    <>
      {success && (
        <Alert type="success" showIcon title={texts.done} description={success} className="mb-4" />
      )}
      <Form form={form} layout="vertical" requiredMark={false} onFinish={review}>
        <Form.Item
          name="amount"
          label="Valor"
          validateTrigger="onBlur"
          rules={[
            {
              validator: async (_, value?: string) => {
                const message = value?.trim() ? describeAmountError(value) : "Informe o valor";
                if (message) throw new Error(message);
              },
            },
          ]}
        >
          <Input prefix="R$" inputMode="decimal" autoComplete="off" placeholder="0,00" />
        </Form.Item>
        <Form.Item
          name="occurredOn"
          label="Data"
          rules={[{ required: true, message: "Informe a data" }]}
        >
          <DatePicker
            format={DATE_FORMAT}
            minDate={dayjs("1900-01-01")}
            maxDate={dayjs("2100-12-31")}
            className="w-full"
          />
        </Form.Item>
        {options && (
          <Form.Item
            name="categoryId"
            label="Categoria"
            rules={[{ required: true, message: "Escolha a categoria" }]}
          >
            <Select showSearch={{ optionFilterProp: "label" }} placeholder="Escolha" options={options} />
          </Form.Item>
        )}
        <Form.Item name="description" label="Descrição (opcional)">
          <Input maxLength={200} autoComplete="off" />
        </Form.Item>
        <Button type="primary" htmlType="submit" block>
          Revisar lançamento
        </Button>
      </Form>
      <Modal
        open={Boolean(reviewing)}
        title={`Confirmar ${texts.noun}`}
        okText={texts.submit}
        cancelText="Voltar"
        confirmLoading={pending}
        cancelButtonProps={{ disabled: pending }}
        closable={!pending}
        mask={{ closable: false }}
        onOk={confirm}
        onCancel={() => setReviewing(undefined)}
      >
        {error && <Alert type="error" showIcon title={error} className="mb-4" role="alert" />}
        <Descriptions
          column={1}
          size="small"
          items={[
            { key: "amount", label: "Valor", children: summary?.amount },
            { key: "occurredOn", label: "Data", children: summary?.occurredOn },
            ...(options
              ? [{ key: "category", label: "Categoria", children: summary?.category }]
              : []),
            { key: "description", label: "Descrição", children: summary?.description || "Sem descrição" },
          ]}
        />
        <p className="mt-4">
          Confira os dados: depois de lançado, o {texts.noun} não pode ser alterado nem excluído.
        </p>
      </Modal>
    </>
  );
}
