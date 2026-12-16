-- Trigram matching for the discovery search (typo-tolerant). Neon ships pg_trgm.
CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
CREATE TABLE "discovery_entries" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"handle" text NOT NULL,
	"name" text NOT NULL,
	"matricule" text NOT NULL,
	"batch" text,
	"specialization" text,
	"headline" text,
	"city" text,
	"country" text,
	"available" boolean DEFAULT false NOT NULL,
	"open_to" text[] DEFAULT '{}' NOT NULL,
	"skills" text[] DEFAULT '{}' NOT NULL,
	"skill_slugs" text[] DEFAULT '{}' NOT NULL,
	"search_text" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "outbox_events" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"processed_at" timestamp with time zone,
	"attempts" integer DEFAULT 0 NOT NULL,
	"last_error" text
);
--> statement-breakpoint
CREATE INDEX "discovery_entries_search_idx" ON "discovery_entries" USING gin ("search_text" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "discovery_entries_batch_idx" ON "discovery_entries" USING btree ("batch");--> statement-breakpoint
CREATE INDEX "discovery_entries_specialization_idx" ON "discovery_entries" USING btree ("specialization");--> statement-breakpoint
CREATE INDEX "outbox_events_pending_idx" ON "outbox_events" USING btree ("processed_at","id");