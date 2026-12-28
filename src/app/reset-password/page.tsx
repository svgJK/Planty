import Link from "next/link";
import { AuthForm } from "@/components/forms/AuthForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { link } from "@/components/ui/styles";

export const metadata = { title: "Choose a new password" };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string; error?: string }> }) {
  const { token, error } = await searchParams;
  return (
    <div className="max-w-md">
      <PageHeader title="Choose a new password" intro="Other devices will be signed out." />
      {token && !error ? <AuthForm mode="reset" token={token} /> : (
        <p role="alert">This reset link is invalid or has expired. <Link className={link} href="/forgot-password">Ask for a new one</Link>.</p>
      )}
    </div>
  );
}
