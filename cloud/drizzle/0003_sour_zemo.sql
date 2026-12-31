CREATE TABLE `alerts` (
	`endpoint` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `alert_owner` ON `alerts` (`owner`);--> statement-breakpoint
CREATE TABLE `arena` (
	`id` text PRIMARY KEY NOT NULL,
	`data` text NOT NULL,
	`rev` integer NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `links` (
	`a` text NOT NULL,
	`b` text NOT NULL,
	`sender` text NOT NULL,
	`accepted` integer NOT NULL,
	`inviter` text,
	`code` text,
	`sent` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`a`, `b`)
);
--> statement-breakpoint
CREATE INDEX `link_b` ON `links` (`b`);--> statement-breakpoint
ALTER TABLE `bidders` ADD `coins` integer DEFAULT 250 NOT NULL;--> statement-breakpoint
ALTER TABLE `bidders` ADD `vault` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `bidders` ADD `loot` text DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE `bidders` ADD `style` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bidders` ADD `day` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bidders` ADD `lots` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bidders` ADD `buys` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bidders` ADD `finishes` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bidders` ADD `season` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bidders` ADD `points` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bidders` ADD `seen` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `bidders` ADD `cups` integer DEFAULT 0 NOT NULL;