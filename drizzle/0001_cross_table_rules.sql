-- Rules Drizzle cannot express: "clear only this column" on delete (PostgreSQL 15+).

-- A plant may only sit in a room that belongs to the plant's owner.
ALTER TABLE "plants"
  ADD CONSTRAINT "plants_location_same_owner_fk"
  FOREIGN KEY ("location_id", "owner_id") REFERENCES "locations" ("id", "user_id")
  ON DELETE SET NULL ("location_id");
--> statement-breakpoint
-- A completion may only point at a task of the same plant.
ALTER TABLE "task_completions"
  ADD CONSTRAINT "completions_task_same_plant_fk"
  FOREIGN KEY ("task_id", "plant_id") REFERENCES "care_tasks" ("id", "plant_id")
  ON DELETE SET NULL ("task_id");
--> statement-breakpoint
-- A journal entry may only show a photo of its own plant.
ALTER TABLE "journal_entries"
  ADD CONSTRAINT "journal_photo_same_plant_fk"
  FOREIGN KEY ("photo_id", "plant_id") REFERENCES "plant_photos" ("id", "plant_id")
  ON DELETE SET NULL ("photo_id");
--> statement-breakpoint
-- "Only your own image" is checked at commit, so deleting an account (which clears
-- images.uploaded_by and removes the user's posts in one go) can finish first.
ALTER TABLE "post_photos" ALTER CONSTRAINT "post_photos_own_image_fk" DEFERRABLE INITIALLY DEFERRED;
--> statement-breakpoint
ALTER TABLE "diagnosis_images" ALTER CONSTRAINT "diagnosis_images_own_image_fk" DEFERRABLE INITIALLY DEFERRED;
--> statement-breakpoint
ALTER TABLE "identifications" ALTER CONSTRAINT "identifications_own_image_fk" DEFERRABLE INITIALLY DEFERRED;
