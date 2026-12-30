import { z } from "zod";
import { LABELS } from "./labels";

const blankToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : (v ?? null));
const text = (max: number) => z.preprocess(blankToNull, z.string().trim().max(max, `Use at most ${max} characters`).nullable());
const required = (label: string, max: number) =>
  z.string({ error: `Enter ${label}` }).trim().min(1, `Enter ${label}`).max(max, `Use at most ${max} characters`);
const number = (min: number, max: number) =>
  z.preprocess(blankToNull, z.coerce.number({ error: "Enter a number" }).min(min, `Must be at least ${min}`).max(max, `Must be at most ${max}`).nullable());
const oneOf = <K extends keyof typeof LABELS>(group: K) =>
  z.enum(Object.keys(LABELS[group]) as [keyof (typeof LABELS)[K] & string], { error: "Choose one of the options" });
const optionalOneOf = <K extends keyof typeof LABELS>(group: K) => z.preprocess(blankToNull, oneOf(group).nullable());

const isRealDate = (value: string) => {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
};
/** The latest calendar date anywhere on Earth right now. */
const latestToday = () => new Date(Date.now() + 14 * 3_600_000).toISOString().slice(0, 10);
const pastDate = z.preprocess(blankToNull, z.string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the format YYYY-MM-DD")
  .refine(isRealDate, "That date does not exist")
  .refine((v) => v <= latestToday(), "The date cannot be in the future")
  .nullable());

/* Sizes and temperatures arrive in the user's units; limits are generous for both. */
export const plantSchema = z.object({
  nickname: required("a name for your plant", 80),
  speciesId: z.preprocess(blankToNull, z.uuid("Choose a plant from the list").nullable()),
  commonName: text(120),
  scientificName: text(120),
  locationId: z.preprocess(blankToNull, z.uuid("Choose a room from the list").nullable()),
  acquiredOn: pastDate,
  potDiameter: number(1, 500),
  potHeight: number(1, 500),
  potMaterial: optionalOneOf("potMaterial"),
  soil: optionalOneOf("soil"),
  hasDrainage: z.preprocess(blankToNull, z.enum(["yes", "no"]).nullable()),
  maturity: optionalOneOf("maturity"),
  height: number(1, 5000),
  notes: text(2000),
});
export type PlantInput = z.output<typeof plantSchema>;

export const roomSchema = z.object({
  name: required("a room name", 60),
  placement: oneOf("placement"),
  light: optionalOneOf("light"),
  humidity: number(0, 100),
  temperature: number(-40, 140),
});
export type RoomInput = z.output<typeof roomSchema>;

export const journalSchema = z.object({
  kind: oneOf("journalKind"),
  occurredOn: pastDate.refine((v) => v !== null, "Enter the date"),
  body: text(2000),
  height: number(1, 5000),
  photoId: z.preprocess(blankToNull, z.uuid("Choose a photo from the list").nullable()),
});
export type JournalInput = z.output<typeof journalSchema>;

export const collectionSchema = z.object({ name: required("a collection name", 60) });
export type CollectionInput = z.output<typeof collectionSchema>;

const isTimeZone = (value: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: value });
    return true;
  } catch {
    return false;
  }
};

export const preferencesSchema = z.object({
  units: oneOf("units"),
  experience: oneOf("experience"),
  timezone: z.string().refine(isTimeZone, "Choose a time zone from the list"),
  locationLabel: text(120),
  latitude: number(-90, 90),
  longitude: number(-180, 180),
  reminderHour: z.coerce.number().int().min(0).max(23),
}).refine((v) => (v.latitude === null) === (v.longitude === null), { path: ["latitude"], error: "Enter both latitude and longitude, or neither" });
export type PreferencesInput = z.output<typeof preferencesSchema>;

export const accountSchema = z.object({
  name: required("your name", 80),
  handle: z.preprocess((v) => (typeof v === "string" && v.trim() ? v.trim().toLowerCase() : null),
    z.string().regex(/^[a-z0-9_]{3,30}$/, "Use 3 to 30 letters, numbers or underscores").nullable()),
  bio: text(300),
}).refine((v) => v.handle !== null || v.bio === null, { path: ["handle"], error: "Choose a username to show a bio" });
export type AccountInput = z.output<typeof accountSchema>;
