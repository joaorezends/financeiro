"use client";

import { Alert, App, Form, Input, Modal, Select } from "antd";
import { useState, useTransition } from "react";
import { describeActionError } from "@/lib/action-error";
import type { Budget } from "@/lib/budgets";
import { describeAmountError } from "@/lib/money";
import { type BudgetResult, createBudgetAction, updateBudgetAmountAction } from "./actions";
import { formatMonth } from "./query";

type Values = { categoryId: string; amount: string };

/** Cria um orçamento no mês, ou altera o valor do que vier em `budget`. */
export function BudgetModal({
  budget,
  month,
  available,
  onClose,
}: {
  budget?: Budget;
  month: string;
  available: { value: string; label: string }[];
  onClose: () => void;
}) {
  const { message } = App.useApp();
  const [form] = Form.useForm<Values>();
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  // Fixas: a recusa de um repetido atualiza a tela e tiraria a opção já escolhida.
  const [options] = useState(available);

  function submit({ categoryId, amount }: Values) {
    setError(undefined);
    startTransition(async () => {
      let result: BudgetResult;
      try {
        result = budget
          ? await updateBudgetAmountAction({ id: budget.id, amount })
          : await createBudgetAction({ categoryId, month, amount });
      } catch (cause) {
        result = { message: describeActionError(cause, "Não foi possível salvar. Tente novamente.") };
      }
      if (result.message || result.fieldErrors) {
        setError(result.message);
        form.setFields([
          { name: "categoryId", errors: result.fieldErrors?.categoryId ?? [] },
          { name: "amount", errors: result.fieldErrors?.amount ?? [] },
        ]);
        return;
      }
      message.success("Orçamento salvo");
      onClose();
    });
  }

  return (
    <Modal
      open
      title={`${budget ? "Alterar orçamento" : "Novo orçamento"} de ${formatMonth(month)}`}
      okText="Salvar"
      confirmLoading={pending}
      onOk={form.submit}
      onCancel={onClose}
    >
      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        // O banco devolve "800.00"; o campo usa o formato brasileiro.
        initialValues={{ amount: budget?.amount.replace(".", ",") }}
        onFinish={submit}
      >
        {error && <Alert type="error" showIcon title={error} className="mb-4" role="alert" />}
        {budget ? (
          <p className="mb-4">Categoria: {budget.category}</p>
        ) : (
          <Form.Item
            name="categoryId"
            label="Categoria"
            rules={[{ required: true, message: "Escolha a categoria" }]}
          >
            <Select
              showSearch={{ optionFilterProp: "label" }}
              placeholder="Escolha"
              notFoundContent="Nenhuma categoria sem orçamento neste mês"
              options={options}
            />
          </Form.Item>
        )}
        <Form.Item
          name="amount"
          label="Valor"
          validateTrigger="onBlur"
          rules={[
            {
              validator: async (_, value?: string) => {
                const problem = value?.trim()
                  ? describeAmountError(value, { allowZero: true })
                  : "Informe o valor";
                if (problem) throw new Error(problem);
              },
            },
          ]}
        >
          <Input
            prefix="R$"
            inputMode="decimal"
            autoComplete="off"
            placeholder="0,00"
            autoFocus={Boolean(budget)}
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
