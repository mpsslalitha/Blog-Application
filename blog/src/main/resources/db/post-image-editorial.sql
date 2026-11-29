-- Editorial image metadata for existing databases.
-- Hibernate ddl-auto=update also adds these columns. Run this script when
-- post_images already has rows and a NOT NULL add would fail.
-- It is idempotent and does not drop data.

ALTER TABLE post_images ADD COLUMN IF NOT EXISTS display_order integer DEFAULT 0;
ALTER TABLE post_images ADD COLUMN IF NOT EXISTS is_cover_image boolean DEFAULT false;

UPDATE post_images SET display_order = 0 WHERE display_order IS NULL;
UPDATE post_images SET is_cover_image = false WHERE is_cover_image IS NULL;

ALTER TABLE post_images ALTER COLUMN display_order SET DEFAULT 0;
ALTER TABLE post_images ALTER COLUMN is_cover_image SET DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS post_images_one_cover
    ON post_images (post_id)
    WHERE is_cover_image = true;
