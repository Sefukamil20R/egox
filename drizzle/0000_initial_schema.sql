CREATE TABLE `monitoring_events` (
	`id` text PRIMARY KEY NOT NULL,
	`tree_id` text NOT NULL,
	`observed_on` text NOT NULL,
	`condition` text NOT NULL,
	`note` text NOT NULL,
	`recorded_by` text NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`tree_id`) REFERENCES `trees`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "monitoring_condition_valid" CHECK("monitoring_events"."condition" IN ('planted', 'establishing', 'healthy', 'needs_attention', 'lost'))
);
--> statement-breakpoint
CREATE INDEX `monitoring_tree_date_idx` ON `monitoring_events` (`tree_id`,`observed_on`);--> statement-breakpoint
CREATE TABLE `projects` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`summary` text NOT NULL,
	`description` text NOT NULL,
	`category` text NOT NULL,
	`status` text NOT NULL,
	`region` text NOT NULL,
	`locality` text NOT NULL,
	`latitude` real NOT NULL,
	`longitude` real NOT NULL,
	`start_date` text,
	`end_date` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT "projects_category_valid" CHECK("projects"."category" IN ('reforestation', 'agroforestry', 'watershed_restoration', 'urban_greening', 'clean_energy', 'climate_education')),
	CONSTRAINT "projects_status_valid" CHECK("projects"."status" IN ('planned', 'in_progress', 'completed', 'paused')),
	CONSTRAINT "projects_region_valid" CHECK("projects"."region" IN ('Addis Ababa', 'Afar', 'Amhara', 'Benishangul-Gumuz', 'Central Ethiopia', 'Dire Dawa', 'Gambela', 'Harari', 'Oromia', 'Sidama', 'Somali', 'South Ethiopia', 'South West Ethiopia Peoples''', 'Tigray')),
	CONSTRAINT "projects_latitude_range" CHECK("projects"."latitude" BETWEEN 3.4 AND 14.9),
	CONSTRAINT "projects_longitude_range" CHECK("projects"."longitude" BETWEEN 33 AND 48)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `projects_slug_unique` ON `projects` (`slug`);--> statement-breakpoint
CREATE INDEX `projects_status_idx` ON `projects` (`status`);--> statement-breakpoint
CREATE INDEX `projects_category_idx` ON `projects` (`category`);--> statement-breakpoint
CREATE TABLE `status_changes` (
	`id` text PRIMARY KEY NOT NULL,
	`record_type` text NOT NULL,
	`record_id` text NOT NULL,
	`from_status` text,
	`to_status` text NOT NULL,
	`changed_at` integer NOT NULL,
	`note` text,
	CONSTRAINT "status_changes_record_type_valid" CHECK("status_changes"."record_type" IN ('project', 'tree'))
);
--> statement-breakpoint
CREATE INDEX `status_changes_record_idx` ON `status_changes` (`record_type`,`record_id`,`changed_at`);--> statement-breakpoint
CREATE TABLE `trees` (
	`id` text PRIMARY KEY NOT NULL,
	`public_id` text NOT NULL,
	`project_id` text,
	`species` text NOT NULL,
	`common_name` text,
	`planted_on` text NOT NULL,
	`region` text NOT NULL,
	`locality` text NOT NULL,
	`latitude` real NOT NULL,
	`longitude` real NOT NULL,
	`contributor_name` text NOT NULL,
	`status` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE restrict,
	CONSTRAINT "trees_status_valid" CHECK("trees"."status" IN ('planted', 'establishing', 'healthy', 'needs_attention', 'lost')),
	CONSTRAINT "trees_region_valid" CHECK("trees"."region" IN ('Addis Ababa', 'Afar', 'Amhara', 'Benishangul-Gumuz', 'Central Ethiopia', 'Dire Dawa', 'Gambela', 'Harari', 'Oromia', 'Sidama', 'Somali', 'South Ethiopia', 'South West Ethiopia Peoples''', 'Tigray')),
	CONSTRAINT "trees_latitude_range" CHECK("trees"."latitude" BETWEEN 3.4 AND 14.9),
	CONSTRAINT "trees_longitude_range" CHECK("trees"."longitude" BETWEEN 33 AND 48)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `trees_public_id_unique` ON `trees` (`public_id`);--> statement-breakpoint
CREATE INDEX `trees_project_idx` ON `trees` (`project_id`);