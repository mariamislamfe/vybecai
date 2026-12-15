import type { Metadata } from "next";
import { redirect } from "next/navigation";
import LoginForm from "@/components/admin/LoginForm";
import Logo from "@/components/store/Logo";
import { getAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Dashboard sign in", robots: { index: false, follow: false } };

export default async function AdminLogin() {
  if (await getAdmin()) redirect("/admin");
  return (
    <main className="grid min-h-dvh place-items-center bg-paper p-6">
      <div className="w-full max-w-sm rounded-3xl border border-line bg-white p-8 shadow-sm">
        <Logo size={30} />
        <p className="eyebrow mt-3 text-muted">Dashboard</p>
        <LoginForm />
      </div>
    </main>
  );
}
