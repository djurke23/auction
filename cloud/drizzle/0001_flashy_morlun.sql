CREATE TABLE `bidders` (
	`owner` text PRIMARY KEY NOT NULL,
	`handle` text NOT NULL,
	`slug` text NOT NULL,
	`look` integer NOT NULL,
	`xp` integer DEFAULT 0 NOT NULL,
	`games` integer DEFAULT 0 NOT NULL,
	`wins` integer DEFAULT 0 NOT NULL,
	`won` integer DEFAULT 0 NOT NULL,
	`best` integer DEFAULT 0 NOT NULL,
	`gain` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `bidders_slug_unique` ON `bidders` (`slug`);--> statement-breakpoint
CREATE INDEX `bidder_xp` ON `bidders` (`xp`);--> statement-breakpoint
CREATE INDEX `bidder_wins` ON `bidders` (`wins`);--> statement-breakpoint
CREATE INDEX `bidder_best` ON `bidders` (`best`);--> statement-breakpoint
CREATE TABLE `bidder_devices` (
	`digest` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`expires` integer NOT NULL,
	`pending` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `device_owner` ON `bidder_devices` (`owner`);--> statement-breakpoint
CREATE INDEX `device_expiry` ON `bidder_devices` (`expires`);--> statement-breakpoint
CREATE TABLE `rivals` (
	`owner` text NOT NULL,
	`slug` text NOT NULL,
	PRIMARY KEY(`owner`, `slug`)
);
