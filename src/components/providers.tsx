"use client";

import { AntdRegistry } from "@ant-design/nextjs-registry";
import { App, ConfigProvider } from "antd";
import ptBR from "antd/locale/pt_BR";
import type { ReactNode } from "react";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AntdRegistry layer>
      <ConfigProvider
        locale={ptBR}
        theme={{ token: { fontFamily: "var(--font-geist-sans)" } }}
      >
        <App>{children}</App>
      </ConfigProvider>
    </AntdRegistry>
  );
}
