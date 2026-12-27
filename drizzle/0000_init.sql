CREATE TYPE "public"."checkin_trend" AS ENUM('better', 'same', 'worse');--> statement-breakpoint
CREATE TYPE "public"."confidence" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TYPE "public"."diagnosis_status" AS ENUM('open', 'recovering', 'resolved');--> statement-breakpoint
CREATE TYPE "public"."dry_down" AS ENUM('keep_moist', 'top_dry', 'half_dry', 'fully_dry');--> statement-breakpoint
CREATE TYPE "public"."experience_level" AS ENUM('beginner', 'intermediate', 'expert');--> statement-breakpoint
CREATE TYPE "public"."journal_kind" AS ENUM('note', 'milestone', 'growth', 'repot', 'health');--> statement-breakpoint
CREATE TYPE "public"."light_level" AS ENUM('low', 'medium', 'bright_indirect', 'direct');--> statement-breakpoint
CREATE TYPE "public"."light_source" AS ENUM('sensor', 'camera_estimate', 'manual');--> statement-breakpoint
CREATE TYPE "public"."maturity" AS ENUM('seedling', 'young', 'mature');--> statement-breakpoint
CREATE TYPE "public"."placement" AS ENUM('indoor', 'outdoor');--> statement-breakpoint
CREATE TYPE "public"."post_kind" AS ENUM('experience', 'question', 'tip');--> statement-breakpoint
CREATE TYPE "public"."pot_material" AS ENUM('terracotta', 'ceramic', 'plastic', 'metal', 'wood', 'fabric', 'other');--> statement-breakpoint
CREATE TYPE "public"."report_status" AS ENUM('open', 'dismissed', 'actioned');--> statement-breakpoint
CREATE TYPE "public"."share_role" AS ENUM('viewer', 'caretaker', 'editor');--> statement-breakpoint
CREATE TYPE "public"."soil_condition" AS ENUM('dry', 'moist', 'wet');--> statement-breakpoint
CREATE TYPE "public"."soil_type" AS ENUM('all_purpose', 'succulent', 'orchid_bark', 'aroid', 'peat_based', 'coco_coir', 'garden', 'other');--> statement-breakpoint
CREATE TYPE "public"."task_status" AS ENUM('pending', 'done', 'skipped', 'missed');--> statement-breakpoint
CREATE TYPE "public"."task_type" AS ENUM('water', 'fertilize', 'mist', 'prune', 'repot', 'clean_leaves', 'soil_check', 'pest_check', 'custom');--> statement-breakpoint
CREATE TYPE "public"."toxicity" AS ENUM('toxic', 'non_toxic', 'unknown');--> statement-breakpoint
CREATE TYPE "public"."unit_system" AS ENUM('metric', 'imperial');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "care_schedules" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plant_id" uuid NOT NULL,
	"type" "task_type" NOT NULL,
	"custom_title" text,
	"computed_interval_days" integer,
	"manual_interval_days" integer,
	"adjustment" double precision DEFAULT 1 NOT NULL,
	"assignee_id" text,
	"next_due_on" date NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schedules_id_plant_uq" UNIQUE("id","plant_id"),
	CONSTRAINT "custom_needs_title" CHECK ("care_schedules"."type" <> 'custom' or "care_schedules"."custom_title" is not null),
	CONSTRAINT "intervals_positive" CHECK ("care_schedules"."computed_interval_days" > 0 and "care_schedules"."manual_interval_days" > 0),
	CONSTRAINT "adjustment_bounds" CHECK ("care_schedules"."adjustment" between 0.5 and 2)
);
--> statement-breakpoint
CREATE TABLE "care_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"schedule_id" uuid NOT NULL,
	"plant_id" uuid NOT NULL,
	"type" "task_type" NOT NULL,
	"title" text NOT NULL,
	"due_on" date NOT NULL,
	"snoozed_until" date,
	"status" "task_status" DEFAULT 'pending' NOT NULL,
	"assignee_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tasks_id_plant_uq" UNIQUE("id","plant_id")
);
--> statement-breakpoint
CREATE TABLE "collection_members" (
	"collection_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"role" "share_role" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collection_members_collection_id_user_id_pk" PRIMARY KEY("collection_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "collection_plants" (
	"collection_id" uuid NOT NULL,
	"plant_id" uuid NOT NULL,
	"owner_id" text NOT NULL,
	CONSTRAINT "collection_plants_collection_id_plant_id_pk" PRIMARY KEY("collection_id","plant_id")
);
--> statement-breakpoint
CREATE TABLE "collections" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"includes_all_plants" boolean DEFAULT false NOT NULL,
	"is_public" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "collections_id_owner_uq" UNIQUE("id","owner_id"),
	CONSTRAINT "public_is_hand_picked" CHECK (not ("collections"."is_public" and "collections"."includes_all_plants"))
);
--> statement-breakpoint
CREATE TABLE "comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"post_id" uuid NOT NULL,
	"author_id" text NOT NULL,
	"body" text NOT NULL,
	"hidden_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "comment_length" CHECK (length(trim("comments"."body")) between 1 and 2000)
);
--> statement-breakpoint
CREATE TABLE "diagnoses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"plant_id" uuid,
	"symptoms" text NOT NULL,
	"provider" text NOT NULL,
	"status" "diagnosis_status" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "diagnoses_id_user_uq" UNIQUE("id","user_id")
);
--> statement-breakpoint
CREATE TABLE "diagnosis_checkins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"diagnosis_id" uuid NOT NULL,
	"author_id" text,
	"trend" "checkin_trend" NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "diagnosis_findings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"diagnosis_id" uuid NOT NULL,
	"rank" integer NOT NULL,
	"condition" text NOT NULL,
	"confidence" "confidence" NOT NULL,
	"evidence" text NOT NULL,
	"causes" text NOT NULL,
	"next_steps" text NOT NULL,
	"needs_expert" boolean DEFAULT false NOT NULL,
	CONSTRAINT "finding_rank_uq" UNIQUE("diagnosis_id","rank")
);
--> statement-breakpoint
CREATE TABLE "diagnosis_images" (
	"diagnosis_id" uuid NOT NULL,
	"image_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	CONSTRAINT "diagnosis_images_diagnosis_id_image_id_pk" PRIMARY KEY("diagnosis_id","image_id")
);
--> statement-breakpoint
CREATE TABLE "follows" (
	"follower_id" text NOT NULL,
	"followee_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "follows_follower_id_followee_id_pk" PRIMARY KEY("follower_id","followee_id"),
	CONSTRAINT "no_self_follow" CHECK ("follows"."follower_id" <> "follows"."followee_id")
);
--> statement-breakpoint
CREATE TABLE "guides" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"topic" text NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"steps" jsonb NOT NULL,
	"safety" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guides_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "identifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"image_id" uuid NOT NULL,
	"provider" text NOT NULL,
	"results" jsonb NOT NULL,
	"chosen_name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "images" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"uploaded_by" text,
	"storage_key" text NOT NULL,
	"mime" text NOT NULL,
	"width" integer,
	"height" integer,
	"bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "images_storage_key_unique" UNIQUE("storage_key"),
	CONSTRAINT "images_id_uploader_uq" UNIQUE("id","uploaded_by"),
	CONSTRAINT "image_type" CHECK ("images"."mime" in ('image/jpeg', 'image/png', 'image/webp')),
	CONSTRAINT "image_size" CHECK ("images"."bytes" > 0)
);
--> statement-breakpoint
CREATE TABLE "invitations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"collection_id" uuid NOT NULL,
	"email" text NOT NULL,
	"role" "share_role" NOT NULL,
	"token_hash" text NOT NULL,
	"invited_by" text,
	"expires_at" timestamp with time zone NOT NULL,
	"accepted_at" timestamp with time zone,
	"revoked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "invitations_token_hash_unique" UNIQUE("token_hash")
);
--> statement-breakpoint
CREATE TABLE "journal_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plant_id" uuid NOT NULL,
	"author_id" text,
	"kind" "journal_kind" NOT NULL,
	"body" text,
	"height_cm" double precision,
	"photo_id" uuid,
	"occurred_on" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "light_readings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"source" "light_source" NOT NULL,
	"lux" double precision,
	"level" "light_level" NOT NULL,
	"taken_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lux_only_from_sensor" CHECK (("light_readings"."source" = 'sensor' and "light_readings"."lux" is not null and "light_readings"."lux" >= 0) or ("light_readings"."source" <> 'sensor' and "light_readings"."lux" is null))
);
--> statement-breakpoint
CREATE TABLE "likes" (
	"user_id" text NOT NULL,
	"post_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "likes_user_id_post_id_pk" PRIMARY KEY("user_id","post_id")
);
--> statement-breakpoint
CREATE TABLE "locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"placement" "placement" DEFAULT 'indoor' NOT NULL,
	"light" "light_level",
	"humidity" integer,
	"temperature_c" double precision,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "locations_user_name_uq" UNIQUE("user_id","name"),
	CONSTRAINT "locations_id_user_uq" UNIQUE("id","user_id"),
	CONSTRAINT "location_humidity_range" CHECK ("locations"."humidity" between 0 and 100)
);
--> statement-breakpoint
CREATE TABLE "moderators" (
	"user_id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"task_id" uuid,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"dedupe_key" text NOT NULL,
	"read_at" timestamp with time zone,
	"pushed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notification_dedupe" UNIQUE("user_id","dedupe_key")
);
--> statement-breakpoint
CREATE TABLE "plant_photos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plant_id" uuid NOT NULL,
	"image_id" uuid NOT NULL,
	"is_cover" boolean DEFAULT false NOT NULL,
	"taken_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plant_photos_image_id_unique" UNIQUE("image_id"),
	CONSTRAINT "plant_photos_id_plant_uq" UNIQUE("id","plant_id")
);
--> statement-breakpoint
CREATE TABLE "plant_species" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"scientific_name" text NOT NULL,
	"common_names" text[] DEFAULT '{}'::text[] NOT NULL,
	"family" text,
	"category" text,
	"description" text,
	"light_min" "light_level",
	"light_max" "light_level",
	"dry_down" "dry_down",
	"typical_dry_days" integer,
	"fertilize_every_days" integer,
	"humidity_min" integer,
	"temp_min_c" integer,
	"temp_max_c" integer,
	"soil" "soil_type",
	"difficulty" "experience_level",
	"toxicity_pets" "toxicity" DEFAULT 'unknown' NOT NULL,
	"toxicity_note" text,
	"mature_height_cm" integer,
	"mature_spread_cm" integer,
	"care_notes" text,
	"sources" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plant_species_slug_unique" UNIQUE("slug"),
	CONSTRAINT "plant_species_scientific_name_unique" UNIQUE("scientific_name"),
	CONSTRAINT "species_light_order" CHECK ("plant_species"."light_min" <= "plant_species"."light_max"),
	CONSTRAINT "species_temp_order" CHECK ("plant_species"."temp_min_c" <= "plant_species"."temp_max_c"),
	CONSTRAINT "species_humidity_range" CHECK ("plant_species"."humidity_min" between 0 and 100),
	CONSTRAINT "species_positive" CHECK ("plant_species"."typical_dry_days" > 0 and "plant_species"."fertilize_every_days" > 0 and "plant_species"."mature_height_cm" > 0 and "plant_species"."mature_spread_cm" > 0)
);
--> statement-breakpoint
CREATE TABLE "plants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"species_id" uuid,
	"location_id" uuid,
	"nickname" text NOT NULL,
	"scientific_name" text,
	"common_name" text,
	"acquired_on" date,
	"pot_diameter_cm" double precision,
	"pot_height_cm" double precision,
	"pot_material" "pot_material",
	"soil" "soil_type",
	"has_drainage" boolean,
	"maturity" "maturity",
	"height_cm" double precision,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "plants_id_owner_uq" UNIQUE("id","owner_id"),
	CONSTRAINT "nickname_not_blank" CHECK (length(trim("plants"."nickname")) > 0),
	CONSTRAINT "pot_positive" CHECK ("plants"."pot_diameter_cm" > 0 and "plants"."pot_height_cm" > 0)
);
--> statement-breakpoint
CREATE TABLE "post_photos" (
	"post_id" uuid NOT NULL,
	"image_id" uuid NOT NULL,
	"author_id" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "post_photos_post_id_image_id_pk" PRIMARY KEY("post_id","image_id")
);
--> statement-breakpoint
CREATE TABLE "posts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" text NOT NULL,
	"kind" "post_kind" DEFAULT 'experience' NOT NULL,
	"body" text NOT NULL,
	"hidden_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "posts_id_author_uq" UNIQUE("id","author_id"),
	CONSTRAINT "post_length" CHECK (length(trim("posts"."body")) between 1 and 5000)
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"user_id" text PRIMARY KEY NOT NULL,
	"handle" text NOT NULL,
	"bio" text,
	CONSTRAINT "profiles_handle_unique" UNIQUE("handle"),
	CONSTRAINT "handle_format" CHECK ("profiles"."handle" ~ '^[a-z0-9_]{3,30}$'),
	CONSTRAINT "bio_length" CHECK (length("profiles"."bio") <= 300)
);
--> statement-breakpoint
CREATE TABLE "push_subscriptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "push_subscriptions_endpoint_unique" UNIQUE("endpoint")
);
--> statement-breakpoint
CREATE TABLE "reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reporter_id" text NOT NULL,
	"post_id" uuid,
	"comment_id" uuid,
	"reason" text NOT NULL,
	"status" "report_status" DEFAULT 'open' NOT NULL,
	"resolved_by" text,
	"resolved_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "exactly_one_target" CHECK (num_nonnulls("reports"."post_id", "reports"."comment_id") = 1)
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"token" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "soil_observations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plant_id" uuid NOT NULL,
	"observed_by" text,
	"condition" "soil_condition" NOT NULL,
	"observed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "task_completions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid,
	"plant_id" uuid NOT NULL,
	"type" "task_type" NOT NULL,
	"completed_by" text,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"note" text
);
--> statement-breakpoint
CREATE TABLE "treatment_plans" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"diagnosis_id" uuid NOT NULL,
	"prevention" text NOT NULL,
	"follow_up_every_days" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "treatment_plans_diagnosis_id_unique" UNIQUE("diagnosis_id")
);
--> statement-breakpoint
CREATE TABLE "treatment_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"plan_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"instruction" text NOT NULL,
	"due_on" date,
	"done_at" timestamp with time zone,
	CONSTRAINT "step_position_uq" UNIQUE("plan_id","position")
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"user_id" text PRIMARY KEY NOT NULL,
	"units" "unit_system" DEFAULT 'metric' NOT NULL,
	"timezone" text DEFAULT 'UTC' NOT NULL,
	"location_label" text,
	"latitude" double precision,
	"longitude" double precision,
	"experience" "experience_level" DEFAULT 'beginner' NOT NULL,
	"push_enabled" boolean DEFAULT false NOT NULL,
	"reminder_hour" integer DEFAULT 9 NOT NULL,
	"muted_task_types" "task_type"[] DEFAULT '{}'::task_type[] NOT NULL,
	"onboarded_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reminder_hour_range" CHECK ("user_preferences"."reminder_hour" between 0 and 23),
	CONSTRAINT "latitude_range" CHECK ("user_preferences"."latitude" between -90 and 90),
	CONSTRAINT "longitude_range" CHECK ("user_preferences"."longitude" between -180 and 180)
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_schedules" ADD CONSTRAINT "care_schedules_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "public"."plants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_schedules" ADD CONSTRAINT "care_schedules_assignee_id_user_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_tasks" ADD CONSTRAINT "care_tasks_assignee_id_user_id_fk" FOREIGN KEY ("assignee_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "care_tasks" ADD CONSTRAINT "tasks_schedule_same_plant_fk" FOREIGN KEY ("schedule_id","plant_id") REFERENCES "public"."care_schedules"("id","plant_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_members" ADD CONSTRAINT "collection_members_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_members" ADD CONSTRAINT "collection_members_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_plants" ADD CONSTRAINT "collection_plants_collection_owner_fk" FOREIGN KEY ("collection_id","owner_id") REFERENCES "public"."collections"("id","owner_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collection_plants" ADD CONSTRAINT "collection_plants_plant_owner_fk" FOREIGN KEY ("plant_id","owner_id") REFERENCES "public"."plants"("id","owner_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "collections" ADD CONSTRAINT "collections_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "comments" ADD CONSTRAINT "comments_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnoses" ADD CONSTRAINT "diagnoses_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnoses" ADD CONSTRAINT "diagnoses_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "public"."plants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnosis_checkins" ADD CONSTRAINT "diagnosis_checkins_diagnosis_id_diagnoses_id_fk" FOREIGN KEY ("diagnosis_id") REFERENCES "public"."diagnoses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnosis_checkins" ADD CONSTRAINT "diagnosis_checkins_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnosis_findings" ADD CONSTRAINT "diagnosis_findings_diagnosis_id_diagnoses_id_fk" FOREIGN KEY ("diagnosis_id") REFERENCES "public"."diagnoses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnosis_images" ADD CONSTRAINT "diagnosis_images_diagnosis_fk" FOREIGN KEY ("diagnosis_id","user_id") REFERENCES "public"."diagnoses"("id","user_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnosis_images" ADD CONSTRAINT "diagnosis_images_own_image_fk" FOREIGN KEY ("image_id","user_id") REFERENCES "public"."images"("id","uploaded_by") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follows" ADD CONSTRAINT "follows_follower_id_user_id_fk" FOREIGN KEY ("follower_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "follows" ADD CONSTRAINT "follows_followee_id_user_id_fk" FOREIGN KEY ("followee_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "identifications" ADD CONSTRAINT "identifications_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "identifications" ADD CONSTRAINT "identifications_own_image_fk" FOREIGN KEY ("image_id","user_id") REFERENCES "public"."images"("id","uploaded_by") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "images" ADD CONSTRAINT "images_uploaded_by_user_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_collection_id_collections_id_fk" FOREIGN KEY ("collection_id") REFERENCES "public"."collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitations" ADD CONSTRAINT "invitations_invited_by_user_id_fk" FOREIGN KEY ("invited_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "public"."plants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "journal_entries" ADD CONSTRAINT "journal_entries_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "light_readings" ADD CONSTRAINT "light_readings_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "light_readings" ADD CONSTRAINT "light_readings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "likes" ADD CONSTRAINT "likes_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "likes" ADD CONSTRAINT "likes_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "locations" ADD CONSTRAINT "locations_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moderators" ADD CONSTRAINT "moderators_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_task_id_care_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."care_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plant_photos" ADD CONSTRAINT "plant_photos_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "public"."plants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plant_photos" ADD CONSTRAINT "plant_photos_image_id_images_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."images"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plants" ADD CONSTRAINT "plants_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "plants" ADD CONSTRAINT "plants_species_id_plant_species_id_fk" FOREIGN KEY ("species_id") REFERENCES "public"."plant_species"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_photos" ADD CONSTRAINT "post_photos_post_fk" FOREIGN KEY ("post_id","author_id") REFERENCES "public"."posts"("id","author_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "post_photos" ADD CONSTRAINT "post_photos_own_image_fk" FOREIGN KEY ("image_id","author_id") REFERENCES "public"."images"("id","uploaded_by") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "posts" ADD CONSTRAINT "posts_author_id_user_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "push_subscriptions" ADD CONSTRAINT "push_subscriptions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_user_id_fk" FOREIGN KEY ("reporter_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_post_id_posts_id_fk" FOREIGN KEY ("post_id") REFERENCES "public"."posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_comment_id_comments_id_fk" FOREIGN KEY ("comment_id") REFERENCES "public"."comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reports" ADD CONSTRAINT "reports_resolved_by_user_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "soil_observations" ADD CONSTRAINT "soil_observations_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "public"."plants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "soil_observations" ADD CONSTRAINT "soil_observations_observed_by_user_id_fk" FOREIGN KEY ("observed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_completions" ADD CONSTRAINT "task_completions_plant_id_plants_id_fk" FOREIGN KEY ("plant_id") REFERENCES "public"."plants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "task_completions" ADD CONSTRAINT "task_completions_completed_by_user_id_fk" FOREIGN KEY ("completed_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treatment_plans" ADD CONSTRAINT "treatment_plans_diagnosis_id_diagnoses_id_fk" FOREIGN KEY ("diagnosis_id") REFERENCES "public"."diagnoses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "treatment_steps" ADD CONSTRAINT "treatment_steps_plan_id_treatment_plans_id_fk" FOREIGN KEY ("plan_id") REFERENCES "public"."treatment_plans"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "schedules_plant_idx" ON "care_schedules" USING btree ("plant_id");--> statement-breakpoint
CREATE INDEX "schedules_assignee_idx" ON "care_schedules" USING btree ("assignee_id");--> statement-breakpoint
CREATE UNIQUE INDEX "one_schedule_per_type" ON "care_schedules" USING btree ("plant_id","type") WHERE "care_schedules"."type" <> 'custom';--> statement-breakpoint
CREATE INDEX "tasks_schedule_idx" ON "care_tasks" USING btree ("schedule_id","plant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "one_pending_task_per_schedule" ON "care_tasks" USING btree ("schedule_id") WHERE "care_tasks"."status" = 'pending';--> statement-breakpoint
CREATE INDEX "tasks_plant_status_idx" ON "care_tasks" USING btree ("plant_id","status","due_on");--> statement-breakpoint
CREATE INDEX "tasks_assignee_idx" ON "care_tasks" USING btree ("assignee_id","status");--> statement-breakpoint
CREATE INDEX "members_user_idx" ON "collection_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "collection_plants_collection_idx" ON "collection_plants" USING btree ("collection_id","owner_id");--> statement-breakpoint
CREATE INDEX "collection_plants_plant_idx" ON "collection_plants" USING btree ("plant_id","owner_id");--> statement-breakpoint
CREATE INDEX "collections_owner_idx" ON "collections" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "comments_post_idx" ON "comments" USING btree ("post_id","created_at");--> statement-breakpoint
CREATE INDEX "comments_author_idx" ON "comments" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "diagnoses_user_idx" ON "diagnoses" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "diagnoses_plant_idx" ON "diagnoses" USING btree ("plant_id");--> statement-breakpoint
CREATE INDEX "checkins_diagnosis_idx" ON "diagnosis_checkins" USING btree ("diagnosis_id","created_at");--> statement-breakpoint
CREATE INDEX "checkins_author_idx" ON "diagnosis_checkins" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "diagnosis_images_diagnosis_idx" ON "diagnosis_images" USING btree ("diagnosis_id","user_id");--> statement-breakpoint
CREATE INDEX "diagnosis_images_image_idx" ON "diagnosis_images" USING btree ("image_id","user_id");--> statement-breakpoint
CREATE INDEX "follows_followee_idx" ON "follows" USING btree ("followee_id");--> statement-breakpoint
CREATE INDEX "identifications_user_idx" ON "identifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "identifications_image_idx" ON "identifications" USING btree ("image_id","user_id");--> statement-breakpoint
CREATE INDEX "images_uploader_idx" ON "images" USING btree ("uploaded_by");--> statement-breakpoint
CREATE INDEX "invitations_collection_idx" ON "invitations" USING btree ("collection_id");--> statement-breakpoint
CREATE INDEX "invitations_inviter_idx" ON "invitations" USING btree ("invited_by");--> statement-breakpoint
CREATE UNIQUE INDEX "one_open_invitation" ON "invitations" USING btree ("collection_id",lower("email")) WHERE "invitations"."accepted_at" is null and "invitations"."revoked_at" is null;--> statement-breakpoint
CREATE INDEX "journal_plant_idx" ON "journal_entries" USING btree ("plant_id","occurred_on");--> statement-breakpoint
CREATE INDEX "journal_photo_idx" ON "journal_entries" USING btree ("photo_id","plant_id");--> statement-breakpoint
CREATE INDEX "journal_author_idx" ON "journal_entries" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "light_location_idx" ON "light_readings" USING btree ("location_id","taken_at");--> statement-breakpoint
CREATE INDEX "light_user_idx" ON "light_readings" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "likes_post_idx" ON "likes" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "notifications_user_idx" ON "notifications" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "notifications_task_idx" ON "notifications" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "photos_plant_idx" ON "plant_photos" USING btree ("plant_id","taken_at");--> statement-breakpoint
CREATE UNIQUE INDEX "one_cover_per_plant" ON "plant_photos" USING btree ("plant_id") WHERE "plant_photos"."is_cover";--> statement-breakpoint
CREATE INDEX "plants_owner_idx" ON "plants" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "plants_species_idx" ON "plants" USING btree ("species_id");--> statement-breakpoint
CREATE INDEX "plants_location_idx" ON "plants" USING btree ("location_id","owner_id");--> statement-breakpoint
CREATE INDEX "post_photos_post_idx" ON "post_photos" USING btree ("post_id","author_id");--> statement-breakpoint
CREATE INDEX "post_photos_image_idx" ON "post_photos" USING btree ("image_id","author_id");--> statement-breakpoint
CREATE INDEX "posts_feed_idx" ON "posts" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "posts_author_idx" ON "posts" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "push_user_idx" ON "push_subscriptions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "reports_post_idx" ON "reports" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "reports_comment_idx" ON "reports" USING btree ("comment_id");--> statement-breakpoint
CREATE INDEX "reports_resolver_idx" ON "reports" USING btree ("resolved_by");--> statement-breakpoint
CREATE UNIQUE INDEX "one_report_per_post" ON "reports" USING btree ("reporter_id","post_id");--> statement-breakpoint
CREATE UNIQUE INDEX "one_report_per_comment" ON "reports" USING btree ("reporter_id","comment_id");--> statement-breakpoint
CREATE INDEX "session_user_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "soil_plant_idx" ON "soil_observations" USING btree ("plant_id","observed_at");--> statement-breakpoint
CREATE INDEX "soil_user_idx" ON "soil_observations" USING btree ("observed_by");--> statement-breakpoint
CREATE INDEX "completions_plant_idx" ON "task_completions" USING btree ("plant_id","completed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "one_completion_per_task" ON "task_completions" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "completions_task_idx" ON "task_completions" USING btree ("task_id","plant_id");--> statement-breakpoint
CREATE INDEX "completions_user_idx" ON "task_completions" USING btree ("completed_by");--> statement-breakpoint
CREATE INDEX "verification_identifier_idx" ON "verification" USING btree ("identifier");