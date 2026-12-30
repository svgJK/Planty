"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { parseForm, rejected, type FormState } from "@/lib/forms";
import { collectionSchema, journalSchema } from "@/lib/validation";
import { addToCollection, createCollection, deleteCollection, removeFromCollection } from "@/server/collections";
import { addEntry, deleteEntry } from "@/server/journal";
import { getPreferences } from "@/server/preferences";
import { requireUser } from "@/server/session";

const PROBLEMS = {
  forbidden: { form: "You cannot add to this plant's journal." },
  empty: { body: "Write something, add a height or choose a photo" },
  no_height: { height: "Enter the height you measured" },
  bad_photo: { photoId: "Choose one of this plant's photos" },
} as const;

export async function addEntryAction(plantId: string, state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data: input, errors } = parseForm(journalSchema, data);
  if (!input) return rejected(state, data, errors);
  const result = await addEntry(user.id, plantId, input, (await getPreferences(user.id)).units);
  if (result !== "ok") return rejected(state, data, { ...PROBLEMS[result] });
  revalidatePath(`/plants/${plantId}/journal`);
  return { attempt: state.attempt + 1, message: "Added to the journal." };
}

export async function deleteEntryAction(plantId: string, entryId: string) {
  await deleteEntry((await requireUser()).id, entryId);
  revalidatePath(`/plants/${plantId}/journal`);
}

export async function createCollectionAction(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data: input, errors } = parseForm(collectionSchema, data);
  if (!input) return rejected(state, data, errors);
  redirect(`/plants/collections/${await createCollection(user.id, input)}`);
}

export async function addToCollectionAction(collectionId: string, state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!(await addToCollection(user.id, collectionId, String(data.get("plantId") ?? "")))) {
    return rejected(state, data, { plantId: "Choose one of your plants" });
  }
  revalidatePath(`/plants/collections/${collectionId}`);
  return { attempt: state.attempt + 1 };
}

export async function removeFromCollectionAction(collectionId: string, plantId: string) {
  await removeFromCollection((await requireUser()).id, collectionId, plantId);
  revalidatePath(`/plants/collections/${collectionId}`);
}

export async function deleteCollectionAction(collectionId: string) {
  await deleteCollection((await requireUser()).id, collectionId);
  redirect("/plants/collections");
}
