"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { formValues, parseForm, rejected, type FormState } from "@/lib/forms";
import { plantSchema, roomSchema } from "@/lib/validation";
import { addIdentifiedPlant, identifyPlant } from "@/server/identify";
import { InvalidImage, MAX_UPLOAD_BYTES } from "@/server/images";
import { addPhoto, removePhoto, setCover } from "@/server/photos";
import { createPlant, deletePlant, updatePlant } from "@/server/plants";
import { getPreferences } from "@/server/preferences";
import { deleteRoom, saveRoom } from "@/server/rooms";
import { requireUser } from "@/server/session";

export async function createPlantAction(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data: input, errors } = parseForm(plantSchema, data);
  if (!input) return rejected(state, data, errors);
  const id = await createPlant(user.id, input, (await getPreferences(user.id)).units);
  if (!id) return rejected(state, data, { locationId: "Choose one of your rooms" });
  redirect(`/plants/${id}`);
}

export async function identifiedPlantAction(identificationId: string, state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data: input, errors } = parseForm(plantSchema, data);
  if (!input) return rejected(state, data, errors);
  const id = await addIdentifiedPlant(user.id, identificationId, input, (await getPreferences(user.id)).units);
  if (!id) return rejected(state, data, { form: "That could not be added. Identify the photo again." });
  redirect(`/plants/${id}`);
}

const PROBLEMS = {
  unavailable: "Identification is not set up on this server.",
  no_match: "No plant was recognised. Try a closer, sharper photo of a leaf or flower.",
  busy: "The identification service has reached its limit for now. Try again later.",
  limit: "You have used today's 20 identifications. Try again tomorrow.",
  failed: "The identification service could not be reached. Try again.",
};

export async function identifyAction(state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const file = data.get("photo");
  const fail = (photo: string): FormState => ({ attempt: state.attempt + 1, errors: { photo } });
  if (!(file instanceof File) || file.size === 0) return fail("Choose a photo to identify");
  if (file.size > MAX_UPLOAD_BYTES) return fail("Photos can be at most 8 MB");
  let result;
  try {
    result = await identifyPlant(user.id, Buffer.from(await file.arrayBuffer()));
  } catch (error) {
    if (error instanceof InvalidImage) return fail(error.message);
    throw error;
  }
  if (result.status !== "ok") return fail(PROBLEMS[result.status]);
  redirect(`/identify/${result.id}`);
}

export async function updatePlantAction(plantId: string, state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data: input, errors } = parseForm(plantSchema, data);
  if (!input) return rejected(state, data, errors);
  const result = await updatePlant(user.id, plantId, input, (await getPreferences(user.id)).units);
  if (result === "bad_room") return rejected(state, data, { locationId: "Choose a room from the list" });
  if (result === "not_found") return rejected(state, data, { form: "You cannot edit this plant." });
  redirect(`/plants/${plantId}`);
}

export async function deletePlantAction(plantId: string) {
  const user = await requireUser();
  await deletePlant(user.id, plantId);
  redirect("/plants");
}

export async function addPhotoAction(plantId: string, state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const file = data.get("photo");
  const fail = (photo: string): FormState => ({ attempt: state.attempt + 1, errors: { photo } });
  if (!(file instanceof File) || file.size === 0) return fail("Choose a photo to upload");
  if (file.size > MAX_UPLOAD_BYTES) return fail("Photos can be at most 8 MB");
  try {
    if (!(await addPhoto(user.id, plantId, Buffer.from(await file.arrayBuffer())))) return fail("You cannot add photos to this plant.");
  } catch (error) {
    if (error instanceof InvalidImage) return fail(error.message);
    throw error;
  }
  revalidatePath(`/plants/${plantId}`);
  return { attempt: state.attempt + 1, message: "Photo added." };
}

export async function coverAction(plantId: string, photoId: string) {
  const user = await requireUser();
  await setCover(user.id, photoId);
  revalidatePath(`/plants/${plantId}`);
}

export async function removePhotoAction(plantId: string, photoId: string) {
  const user = await requireUser();
  await removePhoto(user.id, photoId);
  revalidatePath(`/plants/${plantId}`);
}

export async function roomAction(roomId: string | null, state: FormState, data: FormData): Promise<FormState> {
  const user = await requireUser();
  const { data: input, errors } = parseForm(roomSchema, data);
  if (!input) return rejected(state, data, errors);
  const result = await saveRoom(user.id, input, (await getPreferences(user.id)).units, roomId ?? undefined);
  if (result === "name_taken") return rejected(state, data, { name: "You already have a room with that name" });
  if (result === "not_found") return rejected(state, data, { form: "That room no longer exists." });
  revalidatePath("/plants/rooms");
  return { attempt: state.attempt + 1, message: roomId ? "Room saved." : "Room added.", values: roomId ? formValues(data) : undefined };
}

export async function deleteRoomAction(roomId: string) {
  const user = await requireUser();
  await deleteRoom(user.id, roomId);
  revalidatePath("/plants/rooms");
}
