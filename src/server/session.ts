import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAuth } from "./auth";

export async function getUser() {
  const session = await getAuth().api.getSession({ headers: await headers() });
  return session?.user ?? null;
}

/** Call in every page and action that touches private data. */
export async function requireUser() {
  return (await getUser()) ?? redirect("/login");
}
