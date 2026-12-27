import type { Metadata } from "next";
import { NotBuiltYet } from "@/components/ui/NotBuiltYet";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Community" };

export default function Page() {
  return (
    <>
      <PageHeader title="Community" intro="Share progress and ask other plant owners." />
      <NotBuiltYet day={6} planned={["Post photos and questions", "Comment, like and follow", "Report posts that break the rules"]} />
    </>
  );
}
