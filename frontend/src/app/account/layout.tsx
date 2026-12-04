import type { Metadata } from "next";
import { AccountShell } from "@/components/account/AccountShell";
import { AuthProvider } from "@/components/auth/AuthProvider";

export const metadata: Metadata = {
  title: { default: "Account", template: "%s | Account" },
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <AccountShell>{children}</AccountShell>
    </AuthProvider>
  );
}
