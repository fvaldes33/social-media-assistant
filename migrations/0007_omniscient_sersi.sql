-- Add new columns (will be populated by data migration script)
ALTER TABLE `posts` ADD `style` text;--> statement-breakpoint
ALTER TABLE `posts` ADD `media` text;

-- DROP statements moved to 0008_shiny_the_enforcers.sql (after data migration)
-- ALTER TABLE `posts` DROP COLUMN `image_style`;
-- ALTER TABLE `posts` DROP COLUMN `image_prompt`;
-- ALTER TABLE `posts` DROP COLUMN `text_card_variant`;