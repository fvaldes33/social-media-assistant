CREATE TABLE `brand_config` (
	`id` integer PRIMARY KEY DEFAULT 1 NOT NULL,
	`name` text NOT NULL,
	`persona` text NOT NULL,
	`audience` text NOT NULL,
	`voice_adjectives` text NOT NULL,
	`content_pillars` text NOT NULL,
	`topics` text NOT NULL,
	`banned_phrases` text NOT NULL,
	`post_count_per_day` integer DEFAULT 3 NOT NULL,
	`primary_color` text DEFAULT '#000000' NOT NULL,
	`secondary_color` text DEFAULT '#666666' NOT NULL,
	`tertiary_color` text DEFAULT '#999999' NOT NULL,
	`created_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL,
	`updated_at` integer DEFAULT (cast(unixepoch('subsecond') * 1000 as integer)) NOT NULL
);
--> statement-breakpoint
