import type { Metadata } from "next";
import { NotBuiltYet } from "@/components/ui/NotBuiltYet";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Profile and Settings" };

export default function Page() {
  return (
    <>
      <PageHeader title="Profile and Settings" intro="Your account, location and preferences." />
      <NotBuiltYet day={2} planned={["Register, log in and reset your password", "Set your location and units", "Choose which reminders you get"]} />
    </>
  );
}
