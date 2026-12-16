CREATE TABLE "media" (
	"path" text PRIMARY KEY NOT NULL,
	"data" "bytea" NOT NULL,
	"mime" text DEFAULT 'image/webp' NOT NULL,
	"bytes" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"reset_at" timestamp with time zone NOT NULL
);
