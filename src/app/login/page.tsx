import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/forms/AuthForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { link } from "@/components/ui/styles";
import { getUser } from "@/server/session";

export const metadata = { title: "Log in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ reset?: string }> }) {
  if (await getUser()) redirect("/");
  const reset = (await searchParams).reset === "done";
  return (
    <div className="max-w-md">
      <PageHeader title="Log in" intro={reset ? "Your password was changed. Log in with the new one." : "Welcome back."} />
      <AuthForm mode="login" />
      <p className="mt-4"><Link className={link} href="/forgot-password">Forgot your password?</Link></p>
      <p className="mt-2">New here? <Link className={link} href="/register">Create an account</Link></p>
    </div>
  );
}
