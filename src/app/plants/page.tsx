import type { Metadata } from "next";
import { NotBuiltYet } from "@/components/ui/NotBuiltYet";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "My Plants" };

export default function Page() {
  return (
    <>
      <PageHeader title="My Plants" intro="Every plant you own, with its photo, room and care needs." />
      <NotBuiltYet day={2} planned={["Add, edit and delete plants", "Upload photos and give plants your own names", "Sort plants into rooms"]} />
    </>
  );
}
