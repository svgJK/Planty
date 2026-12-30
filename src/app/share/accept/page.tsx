import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";
import { button, card, link } from "@/components/ui/styles";
import { getUser } from "@/server/session";
import { findInvitation } from "@/server/sharing";
import { acceptAction } from "../actions";

export const metadata: Metadata = { title: "Invitation", robots: { index: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const token = String((await searchParams).token ?? "");
  const [user, found] = await Promise.all([getUser(), findInvitation(token)]);
  return (
    <div className="max-w-md">
      <PageHeader title="Invitation" intro="Care Share" />
      <div className={card}>
        {!found ? (
          <p>This invitation is no longer valid. It may have been used, withdrawn or be more than 7 days old. Ask for a new one.</p>
        ) : !user ? (
          <p>
            {found.ownerName} invited you to help with their plants. <Link href="/login" className={link}>Sign in</Link> or{" "}
            <Link href="/register" className={link}>create an account</Link> with the address the invitation was sent to, then open this link again.
          </p>
        ) : user.email.toLowerCase() !== found.email ? (
          <p>This invitation was sent to a different address than the one you are signed in with. Sign in with the invited address and open the link again.</p>
        ) : (
          <>
            <p className="mb-4">{found.ownerName} invited you to <strong>{found.collectionName}</strong> as {found.role}.</p>
            <form action={acceptAction.bind(null, token)}><button className={button.primary}>Accept invitation</button></form>
          </>
        )}
      </div>
    </div>
  );
}
