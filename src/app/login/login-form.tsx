"use client";

import { Alert, Button, Form, Input } from "antd";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { TOO_MANY_REQUESTS } from "@/lib/messages";
import { login, type LoginResult } from "./actions";

type Values = { email: string; password: string };

export function LoginForm() {
  const [form] = Form.useForm<Values>();
  const [message, setMessage] = useState<string>();
  const [pending, startTransition] = useTransition();

  function submit(values: Values) {
    setMessage(undefined);
    startTransition(async () => {
      let result: LoginResult;
      try {
        result = await login(values);
      } catch (error) {
        unstable_rethrow(error);
        const limited = error instanceof Error && error.message === TOO_MANY_REQUESTS;
        result = { message: limited ? TOO_MANY_REQUESTS : "Não foi possível entrar. Tente novamente." };
      }
      setMessage(result?.message);
      form.setFields([
        { name: "email", errors: result?.fieldErrors?.email ?? [] },
        { name: "password", errors: result?.fieldErrors?.password ?? [] },
      ]);
    });
  }

  return (
    <Form form={form} layout="vertical" requiredMark={false} onFinish={submit}>
      {message && <Alert type="error" showIcon title={message} className="mb-4" role="alert" />}
      <Form.Item
        name="email"
        label="Email"
        validateTrigger="onBlur"
        rules={[
          { required: true, message: "Informe o email" },
          {
            type: "email",
            transform: (value?: string) => value?.trim(),
            message: "Informe um email válido",
          },
        ]}
      >
        <Input type="text" inputMode="email" autoComplete="username" autoFocus />
      </Form.Item>
      <Form.Item
        name="password"
        label="Senha"
        rules={[{ required: true, message: "Informe a senha" }]}
      >
        <Input.Password autoComplete="current-password" maxLength={128} />
      </Form.Item>
      <Button type="primary" htmlType="submit" block loading={pending}>
        Entrar
      </Button>
    </Form>
  );
}
