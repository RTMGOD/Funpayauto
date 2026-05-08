CREATE TABLE `active_lots` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`funpayLotId` varchar(64) NOT NULL,
	`title` varchar(255),
	`price` float,
	`categoryId` varchar(64),
	`categoryName` varchar(128),
	`isActive` boolean DEFAULT true,
	`lastSynced` timestamp DEFAULT (now()),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `active_lots_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `activity_log` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` enum('raise','publish','error','auth','lot_edit','chat','system') NOT NULL,
	`title` varchar(255) NOT NULL,
	`message` text,
	`metadata` json,
	`isError` boolean DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `activity_log_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `funpay_accounts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`goldenKey` text NOT NULL,
	`username` varchar(128),
	`funpayUserId` varchar(64),
	`balance` varchar(64),
	`isOnline` boolean DEFAULT false,
	`lastChecked` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `funpay_accounts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `lots_library` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int,
	`title` varchar(255) NOT NULL,
	`description` text NOT NULL,
	`category` varchar(128) NOT NULL,
	`subcategory` varchar(128),
	`tags` text,
	`defaultMinPrice` float DEFAULT 0.5,
	`defaultMaxPrice` float DEFAULT 5,
	`isBuiltIn` boolean DEFAULT false,
	`isActive` boolean DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `lots_library_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `publish_jobs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`status` enum('pending','running','completed','failed') DEFAULT 'pending',
	`totalLots` int DEFAULT 0,
	`publishedLots` int DEFAULT 0,
	`failedLots` int DEFAULT 0,
	`categoryId` varchar(64),
	`categoryName` varchar(128),
	`minPrice` float,
	`maxPrice` float,
	`delaySeconds` int DEFAULT 5,
	`config` json,
	`startedAt` timestamp,
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `publish_jobs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `raise_schedules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`categoryId` varchar(64) NOT NULL,
	`categoryName` varchar(128),
	`intervalMinutes` int NOT NULL DEFAULT 60,
	`isEnabled` boolean DEFAULT true,
	`lastRaisedAt` timestamp,
	`nextRaiseAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `raise_schedules_id` PRIMARY KEY(`id`)
);
