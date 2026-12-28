import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/forms/AuthForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { link } from "@/components/ui/styles";
import { getUser } from "@/server/session";

export const metadata = { title: "Create an account" };

export default async function Page() {
  if (await getUser()) redirect("/");
  return (
    <div className="max-w-md">
      <PageHeader title="Create an account" intro="Keep your plants and their history in one place." />
      <AuthForm mode="register" />
      <p className="mt-4">Already have an account? <Link className={link} href="/login">Log in</Link></p>
    </div>
  );
}
