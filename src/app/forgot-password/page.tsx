import Link from "next/link";
import { AuthForm } from "@/components/forms/AuthForm";
import { PageHeader } from "@/components/ui/PageHeader";
import { link } from "@/components/ui/styles";
import { mailAvailable } from "@/server/mail";

export const metadata = { title: "Reset your password" };

export default function Page() {
  return (
    <div className="max-w-md">
      <PageHeader title="Reset your password" intro="We email you a link to choose a new one." />
      {mailAvailable() ? <AuthForm mode="forgot" /> : <p role="status">Password reset is not set up on this server, because no email service is configured.</p>}
      <p className="mt-4"><Link className={link} href="/login">Back to log in</Link></p>
    </div>
  );
}
