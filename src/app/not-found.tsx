import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";

export default function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" intro="That address does not match anything in Planty." />
      <Link href="/" className="font-semibold text-leaf underline">Go to Home</Link>
    </>
  );
}
