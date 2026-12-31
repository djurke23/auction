CREATE TABLE `deals` (
	`id` text PRIMARY KEY NOT NULL,
	`sender` text NOT NULL,
	`recipient` text NOT NULL,
	`offer` integer NOT NULL,
	`want` integer NOT NULL,
	`expires` integer NOT NULL,
	`claim` text
);
--> statement-breakpoint
CREATE INDEX `outgoing` ON `deals` (`sender`);--> statement-breakpoint
CREATE INDEX `incoming` ON `deals` (`recipient`);--> statement-breakpoint
CREATE TABLE `history` (
	`owner` text NOT NULL,
	`match` text NOT NULL,
	`ended` integer NOT NULL,
	`data` text NOT NULL,
	PRIMARY KEY(`owner`, `match`)
);
--> statement-breakpoint
CREATE INDEX `recent` ON `history` (`owner`,`ended`);--> statement-breakpoint
ALTER TABLE `bidders` ADD `elo` integer DEFAULT 1200 NOT NULL;--> statement-breakpoint
ALTER TABLE `bidders` ADD `materials` integer DEFAULT 0 NOT NULL;