import { sql } from "drizzle-orm";
import {
  boolean, check, date, doublePrecision, foreignKey, index, integer, jsonb, pgEnum,
  pgTable, primaryKey, text, timestamp, unique, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";

/* ── Enums ───────────────────────────────────────────────── */
export const unitSystem = pgEnum("unit_system", ["metric", "imperial"]);
export const experience = pgEnum("experience_level", ["beginner", "intermediate", "expert"]);
export const lightLevel = pgEnum("light_level", ["low", "medium", "bright_indirect", "direct"]);
export const lightSource = pgEnum("light_source", ["sensor", "camera_estimate", "manual"]);
export const placement = pgEnum("placement", ["indoor", "outdoor"]);
export const potMaterial = pgEnum("pot_material", ["terracotta", "ceramic", "plastic", "metal", "wood", "fabric", "other"]);
export const soilType = pgEnum("soil_type", ["all_purpose", "succulent", "orchid_bark", "aroid", "peat_based", "coco_coir", "garden", "other"]);
export const maturity = pgEnum("maturity", ["seedling", "young", "mature"]);
export const dryDown = pgEnum("dry_down", ["keep_moist", "top_dry", "half_dry", "fully_dry"]);
export const toxicity = pgEnum("toxicity", ["toxic", "non_toxic", "unknown"]);
export const taskType = pgEnum("task_type", ["water", "fertilize", "mist", "prune", "repot", "clean_leaves", "soil_check", "pest_check", "custom"]);
export const taskStatus = pgEnum("task_status", ["pending", "done", "skipped", "missed"]);
export const soilCondition = pgEnum("soil_condition", ["dry", "moist", "wet"]);
export const confidence = pgEnum("confidence", ["low", "medium", "high"]);
export const diagnosisStatus = pgEnum("diagnosis_status", ["open", "recovering", "resolved"]);
export const journalKind = pgEnum("journal_kind", ["note", "milestone", "growth", "repot", "health"]);
export const postKind = pgEnum("post_kind", ["experience", "question", "tip"]);
export const reportStatus = pgEnum("report_status", ["open", "dismissed", "actioned"]);
export const shareRole = pgEnum("share_role", ["viewer", "caretaker", "editor"]);

/* ── Column helpers ──────────────────────────────────────── */
const id = () => uuid("id").primaryKey().defaultRandom();
const ts = (name: string) => timestamp(name, { withTimezone: true });
const createdAt = () => ts("created_at").notNull().defaultNow();
const updatedAt = () => ts("updated_at").notNull().defaultNow().$onUpdate(() => new Date());
const userRef = (name = "user_id") => text(name).notNull().references(() => user.id, { onDelete: "cascade" });

/* ── Auth (column names follow Better Auth's core schema) ── */
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  userId: userRef(),
  token: text("token").notNull().unique(),
  expiresAt: ts("expires_at").notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("session_user_idx").on(t.userId)]);

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  userId: userRef(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: ts("access_token_expires_at"),
  refreshTokenExpiresAt: ts("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("account_user_idx").on(t.userId)]);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: ts("expires_at").notNull(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("verification_identifier_idx").on(t.identifier)]);

/* ── Preferences ─────────────────────────────────────────── */
export const userPreferences = pgTable("user_preferences", {
  userId: userRef().primaryKey(),
  units: unitSystem("units").notNull().default("metric"),
  timezone: text("timezone").notNull().default("UTC"),
  locationLabel: text("location_label"),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  experience: experience("experience").notNull().default("beginner"),
  pushEnabled: boolean("push_enabled").notNull().default(false),
  reminderHour: integer("reminder_hour").notNull().default(9),
  onboardedAt: ts("onboarded_at"),
  updatedAt: updatedAt(),
}, (t) => [
  check("reminder_hour_range", sql`${t.reminderHour} between 0 and 23`),
  check("latitude_range", sql`${t.latitude} between -90 and 90`),
  check("longitude_range", sql`${t.longitude} between -180 and 180`),
]);

/** Kept apart from preferences so no user-editable form can grant it. */
export const moderators = pgTable("moderators", { userId: userRef().primaryKey(), createdAt: createdAt() });

/* ── Species, rooms, plants ──────────────────────────────── */
export const plantSpecies = pgTable("plant_species", {
  id: id(),
  slug: text("slug").notNull().unique(),
  scientificName: text("scientific_name").notNull().unique(),
  commonNames: text("common_names").array().notNull().default(sql`'{}'::text[]`),
  family: text("family"),
  category: text("category"),
  description: text("description"),
  lightMin: lightLevel("light_min"),
  lightMax: lightLevel("light_max"),
  dryDown: dryDown("dry_down"),
  typicalDryDays: integer("typical_dry_days"),
  fertilizeEveryDays: integer("fertilize_every_days"),
  humidityMin: integer("humidity_min"),
  tempMinC: integer("temp_min_c"),
  tempMaxC: integer("temp_max_c"),
  soil: soilType("soil"),
  difficulty: experience("difficulty"),
  toxicityPets: toxicity("toxicity_pets").notNull().default("unknown"),
  toxicityNote: text("toxicity_note"),
  careNotes: text("care_notes"),
  sources: jsonb("sources").$type<{ title: string; url: string }[]>().notNull().default([]),
  createdAt: createdAt(),
});

export const locations = pgTable("locations", {
  id: id(),
  userId: userRef(),
  name: text("name").notNull(),
  placement: placement("placement").notNull().default("indoor"),
  light: lightLevel("light"),
  humidity: integer("humidity"),
  temperatureC: doublePrecision("temperature_c"),
  createdAt: createdAt(),
}, (t) => [
  unique("locations_user_name_uq").on(t.userId, t.name),
  unique("locations_id_user_uq").on(t.id, t.userId),
  check("location_humidity_range", sql`${t.humidity} between 0 and 100`),
]);

export const plants = pgTable("plants", {
  id: id(),
  ownerId: userRef("owner_id"),
  speciesId: uuid("species_id").references(() => plantSpecies.id, { onDelete: "set null" }),
  /** FK to (locations.id, locations.user_id) lives in a custom migration. */
  locationId: uuid("location_id"),
  nickname: text("nickname").notNull(),
  acquiredOn: date("acquired_on"),
  potDiameterCm: doublePrecision("pot_diameter_cm"),
  potHeightCm: doublePrecision("pot_height_cm"),
  potMaterial: potMaterial("pot_material"),
  soil: soilType("soil"),
  hasDrainage: boolean("has_drainage"),
  maturity: maturity("maturity"),
  heightCm: doublePrecision("height_cm"),
  notes: text("notes"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index("plants_owner_idx").on(t.ownerId),
  unique("plants_id_owner_uq").on(t.id, t.ownerId),
  check("nickname_not_blank", sql`length(trim(${t.nickname})) > 0`),
  check("pot_positive", sql`${t.potDiameterCm} > 0 and ${t.potHeightCm} > 0`),
]);

export const plantPhotos = pgTable("plant_photos", {
  id: id(),
  plantId: uuid("plant_id").notNull().references(() => plants.id, { onDelete: "cascade" }),
  uploadedBy: text("uploaded_by").references(() => user.id, { onDelete: "set null" }),
  storageKey: text("storage_key").notNull().unique(),
  mime: text("mime").notNull(),
  width: integer("width"),
  height: integer("height"),
  bytes: integer("bytes").notNull(),
  isCover: boolean("is_cover").notNull().default(false),
  takenAt: ts("taken_at").notNull().defaultNow(),
}, (t) => [
  index("photos_plant_idx").on(t.plantId, t.takenAt),
  uniqueIndex("one_cover_per_plant").on(t.plantId).where(sql`${t.isCover}`),
]);

/* ── Care engine ─────────────────────────────────────────── */
export const careSchedules = pgTable("care_schedules", {
  id: id(),
  plantId: uuid("plant_id").notNull().references(() => plants.id, { onDelete: "cascade" }),
  type: taskType("type").notNull(),
  customTitle: text("custom_title"),
  computedIntervalDays: integer("computed_interval_days"),
  manualIntervalDays: integer("manual_interval_days"),
  /** Learned from postpones and soil reports; 1 = no correction. */
  adjustment: doublePrecision("adjustment").notNull().default(1),
  nextDueOn: date("next_due_on").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex("one_schedule_per_type").on(t.plantId, t.type).where(sql`${t.type} <> 'custom'`),
  check("custom_needs_title", sql`${t.type} <> 'custom' or ${t.customTitle} is not null`),
  check("intervals_positive", sql`${t.computedIntervalDays} > 0 and ${t.manualIntervalDays} > 0`),
  check("adjustment_bounds", sql`${t.adjustment} between 0.5 and 2`),
]);

export const careTasks = pgTable("care_tasks", {
  id: id(),
  scheduleId: uuid("schedule_id").notNull().references(() => careSchedules.id, { onDelete: "cascade" }),
  plantId: uuid("plant_id").notNull().references(() => plants.id, { onDelete: "cascade" }),
  type: taskType("type").notNull(),
  title: text("title").notNull(),
  dueOn: date("due_on").notNull(),
  snoozedUntil: date("snoozed_until"),
  status: taskStatus("status").notNull().default("pending"),
  assigneeId: text("assignee_id").references(() => user.id, { onDelete: "set null" }),
  createdAt: createdAt(),
}, (t) => [
  unique("task_once_per_due_date").on(t.scheduleId, t.dueOn),
  index("tasks_plant_status_idx").on(t.plantId, t.status, t.dueOn),
  index("tasks_assignee_idx").on(t.assigneeId, t.status),
]);

export const taskCompletions = pgTable("task_completions", {
  id: id(),
  taskId: uuid("task_id").references(() => careTasks.id, { onDelete: "set null" }),
  plantId: uuid("plant_id").notNull().references(() => plants.id, { onDelete: "cascade" }),
  type: taskType("type").notNull(),
  completedBy: text("completed_by").references(() => user.id, { onDelete: "set null" }),
  completedAt: ts("completed_at").notNull().defaultNow(),
  note: text("note"),
}, (t) => [
  index("completions_plant_idx").on(t.plantId, t.completedAt),
  uniqueIndex("one_completion_per_task").on(t.taskId),
]);

export const soilObservations = pgTable("soil_observations", {
  id: id(),
  plantId: uuid("plant_id").notNull().references(() => plants.id, { onDelete: "cascade" }),
  observedBy: text("observed_by").references(() => user.id, { onDelete: "set null" }),
  condition: soilCondition("condition").notNull(),
  observedAt: ts("observed_at").notNull().defaultNow(),
}, (t) => [index("soil_plant_idx").on(t.plantId, t.observedAt)]);

/* ── Notifications ───────────────────────────────────────── */
export const notifications = pgTable("notifications", {
  id: id(),
  userId: userRef(),
  taskId: uuid("task_id").references(() => careTasks.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  body: text("body").notNull(),
  dedupeKey: text("dedupe_key").notNull(),
  readAt: ts("read_at"),
  pushedAt: ts("pushed_at"),
  createdAt: createdAt(),
}, (t) => [
  unique("notification_dedupe").on(t.userId, t.dedupeKey),
  index("notifications_user_idx").on(t.userId, t.createdAt),
]);

export const pushSubscriptions = pgTable("push_subscriptions", {
  id: id(),
  userId: userRef(),
  endpoint: text("endpoint").notNull().unique(),
  p256dh: text("p256dh").notNull(),
  auth: text("auth").notNull(),
  createdAt: createdAt(),
});

/* ── Light ───────────────────────────────────────────────── */
export const lightReadings = pgTable("light_readings", {
  id: id(),
  locationId: uuid("location_id").notNull().references(() => locations.id, { onDelete: "cascade" }),
  userId: userRef(),
  source: lightSource("source").notNull(),
  lux: doublePrecision("lux"),
  level: lightLevel("level").notNull(),
  takenAt: ts("taken_at").notNull().defaultNow(),
}, (t) => [
  // Only a real sensor may record a lux figure.
  check("lux_only_from_sensor", sql`(${t.source} = 'sensor' and ${t.lux} is not null and ${t.lux} >= 0) or (${t.source} <> 'sensor' and ${t.lux} is null)`),
]);

/* ── Health ──────────────────────────────────────────────── */
export const diagnoses = pgTable("diagnoses", {
  id: id(),
  userId: userRef(),
  plantId: uuid("plant_id").references(() => plants.id, { onDelete: "cascade" }),
  symptoms: text("symptoms").notNull(),
  photoId: uuid("photo_id").references(() => plantPhotos.id, { onDelete: "set null" }),
  provider: text("provider").notNull(),
  status: diagnosisStatus("status").notNull().default("open"),
  createdAt: createdAt(),
}, (t) => [index("diagnoses_user_idx").on(t.userId, t.createdAt)]);

export const diagnosisFindings = pgTable("diagnosis_findings", {
  id: id(),
  diagnosisId: uuid("diagnosis_id").notNull().references(() => diagnoses.id, { onDelete: "cascade" }),
  rank: integer("rank").notNull(),
  condition: text("condition").notNull(),
  confidence: confidence("confidence").notNull(),
  evidence: text("evidence").notNull(),
  causes: text("causes").notNull(),
  nextSteps: text("next_steps").notNull(),
  needsExpert: boolean("needs_expert").notNull().default(false),
}, (t) => [unique("finding_rank_uq").on(t.diagnosisId, t.rank)]);

export const treatmentPlans = pgTable("treatment_plans", {
  id: id(),
  diagnosisId: uuid("diagnosis_id").notNull().unique().references(() => diagnoses.id, { onDelete: "cascade" }),
  prevention: text("prevention").notNull(),
  followUpEveryDays: integer("follow_up_every_days"),
  createdAt: createdAt(),
});

export const treatmentSteps = pgTable("treatment_steps", {
  id: id(),
  planId: uuid("plan_id").notNull().references(() => treatmentPlans.id, { onDelete: "cascade" }),
  position: integer("position").notNull(),
  instruction: text("instruction").notNull(),
  dueOn: date("due_on"),
  doneAt: ts("done_at"),
}, (t) => [unique("step_position_uq").on(t.planId, t.position)]);

/* ── Journal ─────────────────────────────────────────────── */
export const journalEntries = pgTable("journal_entries", {
  id: id(),
  plantId: uuid("plant_id").notNull().references(() => plants.id, { onDelete: "cascade" }),
  authorId: text("author_id").references(() => user.id, { onDelete: "set null" }),
  kind: journalKind("kind").notNull(),
  body: text("body"),
  heightCm: doublePrecision("height_cm"),
  photoId: uuid("photo_id").references(() => plantPhotos.id, { onDelete: "set null" }),
  occurredOn: date("occurred_on").notNull(),
  createdAt: createdAt(),
}, (t) => [index("journal_plant_idx").on(t.plantId, t.occurredOn)]);

/* ── Community ───────────────────────────────────────────── */
export const posts = pgTable("posts", {
  id: id(),
  authorId: userRef("author_id"),
  kind: postKind("kind").notNull().default("experience"),
  body: text("body").notNull(),
  hiddenAt: ts("hidden_at"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index("posts_feed_idx").on(t.createdAt),
  index("posts_author_idx").on(t.authorId),
  check("post_length", sql`length(trim(${t.body})) between 1 and 5000`),
]);

export const postPhotos = pgTable("post_photos", {
  id: id(),
  postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  storageKey: text("storage_key").notNull().unique(),
  mime: text("mime").notNull(),
  bytes: integer("bytes").notNull(),
});

export const comments = pgTable("comments", {
  id: id(),
  postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  authorId: userRef("author_id"),
  body: text("body").notNull(),
  hiddenAt: ts("hidden_at"),
  createdAt: createdAt(),
}, (t) => [
  index("comments_post_idx").on(t.postId, t.createdAt),
  check("comment_length", sql`length(trim(${t.body})) between 1 and 2000`),
]);

export const likes = pgTable("likes", {
  userId: userRef(),
  postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.postId] })]);

export const follows = pgTable("follows", {
  followerId: userRef("follower_id"),
  followeeId: userRef("followee_id"),
  createdAt: createdAt(),
}, (t) => [
  primaryKey({ columns: [t.followerId, t.followeeId] }),
  check("no_self_follow", sql`${t.followerId} <> ${t.followeeId}`),
]);

export const reports = pgTable("reports", {
  id: id(),
  reporterId: userRef("reporter_id"),
  postId: uuid("post_id").references(() => posts.id, { onDelete: "cascade" }),
  commentId: uuid("comment_id").references(() => comments.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  status: reportStatus("status").notNull().default("open"),
  createdAt: createdAt(),
}, (t) => [
  check("exactly_one_target", sql`num_nonnulls(${t.postId}, ${t.commentId}) = 1`),
  uniqueIndex("one_report_per_post").on(t.reporterId, t.postId),
  uniqueIndex("one_report_per_comment").on(t.reporterId, t.commentId),
]);

/* ── Collections and Care Share ──────────────────────────── */
export const collections = pgTable("collections", {
  id: id(),
  ownerId: userRef("owner_id"),
  name: text("name").notNull(),
  includesAllPlants: boolean("includes_all_plants").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [
  unique("collections_id_owner_uq").on(t.id, t.ownerId),
  index("collections_owner_idx").on(t.ownerId),
]);

export const collectionPlants = pgTable("collection_plants", {
  collectionId: uuid("collection_id").notNull(),
  plantId: uuid("plant_id").notNull(),
  ownerId: text("owner_id").notNull(),
}, (t) => [
  primaryKey({ columns: [t.collectionId, t.plantId] }),
  // Both sides must share one owner, so nobody can share a plant that is not theirs.
  foreignKey({ columns: [t.collectionId, t.ownerId], foreignColumns: [collections.id, collections.ownerId] }).onDelete("cascade"),
  foreignKey({ columns: [t.plantId, t.ownerId], foreignColumns: [plants.id, plants.ownerId] }).onDelete("cascade"),
  index("collection_plants_plant_idx").on(t.plantId),
]);

export const collectionMembers = pgTable("collection_members", {
  collectionId: uuid("collection_id").notNull().references(() => collections.id, { onDelete: "cascade" }),
  userId: userRef(),
  role: shareRole("role").notNull(),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.collectionId, t.userId] }), index("members_user_idx").on(t.userId)]);

export const invitations = pgTable("invitations", {
  id: id(),
  collectionId: uuid("collection_id").notNull().references(() => collections.id, { onDelete: "cascade" }),
  email: text("email").notNull(),
  role: shareRole("role").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: ts("expires_at").notNull(),
  acceptedAt: ts("accepted_at"),
  createdAt: createdAt(),
});

/* ── Guides ──────────────────────────────────────────────── */
export const guides = pgTable("guides", {
  id: id(),
  slug: text("slug").notNull().unique(),
  topic: text("topic").notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  steps: jsonb("steps").$type<{ title: string; body: string }[]>().notNull(),
  safety: text("safety"),
  updatedAt: updatedAt(),
});
