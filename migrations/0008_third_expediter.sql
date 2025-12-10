-- Custom SQL migration file, put your code below! --

-- Data migration: Transform old schema to new discriminated union format

-- For ai-photo posts: convert to ai-image with prompt
UPDATE `posts`
SET
  `style` = 'ai-image',
  `media` = json_object(
    'type', 'ai-image',
    'prompt', `image_prompt`
  )
WHERE `image_style` = 'ai-photo';

-- For text-card posts: convert to text-card with variant, heading, and optional subheading
UPDATE `posts`
SET
  `style` = 'text-card',
  `media` = json_object(
    'type', 'text-card',
    'variant', COALESCE(`text_card_variant`, 'clean-authority'),
    'heading', `image_prompt`
  )
WHERE `image_style` = 'text-card';

-- Drop old columns after data migration
ALTER TABLE `posts` DROP COLUMN `image_style`;--> statement-breakpoint
ALTER TABLE `posts` DROP COLUMN `image_prompt`;--> statement-breakpoint
ALTER TABLE `posts` DROP COLUMN `text_card_variant`;