import { ReactNode } from "react";
import { AuthProvider } from "../lib/auth";

export const metadata = {
  title: "Task Manager",
  description: "A sample task management application",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif" }}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
