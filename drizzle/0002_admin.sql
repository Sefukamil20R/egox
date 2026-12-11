CREATE TABLE `admin_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`created_at` integer NOT NULL,
	`expires_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `admin_sessions_expires_idx` ON `admin_sessions` (`expires_at`);--> statement-breakpoint
CREATE TABLE `record_edits` (
	`id` text PRIMARY KEY NOT NULL,
	`record_type` text NOT NULL,
	`record_id` text NOT NULL,
	`changed_at` integer NOT NULL,
	`fields` text NOT NULL,
	CONSTRAINT "record_edits_record_type_valid" CHECK("record_edits"."record_type" IN ('project', 'tree'))
);
--> statement-breakpoint
CREATE INDEX `record_edits_record_idx` ON `record_edits` (`record_type`,`record_id`,`changed_at`);--> statement-breakpoint
PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_status_changes` (
	`id` text PRIMARY KEY NOT NULL,
	`record_type` text NOT NULL,
	`record_id` text NOT NULL,
	`from_status` text,
	`to_status` text NOT NULL,
	`changed_at` integer NOT NULL,
	`note` text,
	`source` text DEFAULT 'update' NOT NULL,
	CONSTRAINT "status_changes_record_type_valid" CHECK("__new_status_changes"."record_type" IN ('project', 'tree')),
	CONSTRAINT "status_changes_source_valid" CHECK("__new_status_changes"."source" IN ('created', 'update', 'visit', 'correction'))
);
--> statement-breakpoint
INSERT INTO `__new_status_changes`("id", "record_type", "record_id", "from_status", "to_status", "changed_at", "note", "source") SELECT "id", "record_type", "record_id", "from_status", "to_status", "changed_at", "note", CASE "record_type" WHEN 'tree' THEN 'visit' ELSE 'update' END FROM `status_changes`;--> statement-breakpoint
DROP TABLE `status_changes`;--> statement-breakpoint
ALTER TABLE `__new_status_changes` RENAME TO `status_changes`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE INDEX `status_changes_record_idx` ON `status_changes` (`record_type`,`record_id`,`changed_at`);--> statement-breakpoint
CREATE INDEX `status_changes_changed_at_idx` ON `status_changes` (`changed_at`);