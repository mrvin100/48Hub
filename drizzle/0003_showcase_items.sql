CREATE TABLE "showcase_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"source" text NOT NULL,
	"external_key" text NOT NULL,
	"url" text NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"language" text,
	"stars" integer DEFAULT 0 NOT NULL,
	"topics" text[] DEFAULT '{}' NOT NULL,
	"homepage" text,
	"pushed_at" timestamp with time zone,
	"archived" boolean DEFAULT false NOT NULL,
	"visible" boolean DEFAULT true NOT NULL,
	"available" boolean DEFAULT true NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "discovery_entries" ADD COLUMN "projects" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "showcase_items_owner_key_idx" ON "showcase_items" USING btree ("user_id","source","external_key");--> statement-breakpoint
CREATE INDEX "showcase_items_synced_idx" ON "showcase_items" USING btree ("synced_at");