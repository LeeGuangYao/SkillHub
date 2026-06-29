import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: "Skill Hub",
  description: "个人 Codex 工作流说明管理"
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
