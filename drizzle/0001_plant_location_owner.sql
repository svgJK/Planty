-- A plant may only sit in a room that belongs to the plant's owner.
-- Deleting the room clears location_id only (column list needs PostgreSQL 15+).
ALTER TABLE "plants"
  ADD CONSTRAINT "plants_location_same_owner_fk"
  FOREIGN KEY ("location_id", "owner_id")
  REFERENCES "locations" ("id", "user_id")
  ON DELETE SET NULL ("location_id");
