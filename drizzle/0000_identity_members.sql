CREATE TABLE "identity_hub_roles" (
	"user_id" uuid NOT NULL,
	"role" text NOT NULL,
	"granted_by" uuid,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "identity_hub_roles_user_id_role_pk" PRIMARY KEY("user_id","role")
);
--> statement-breakpoint
CREATE TABLE "identity_members" (
	"user_id" uuid PRIMARY KEY NOT NULL,
	"matricule" text NOT NULL,
	"name" text NOT NULL,
	"batch" text,
	"specialization" text,
	"status" text DEFAULT 'ACTIVE' NOT NULL,
	"roles" text[] DEFAULT '{}' NOT NULL,
	"last_sign_in_at" timestamp with time zone,
	"synced_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "identity_members_matricule_unique" UNIQUE("matricule")
);
--> statement-breakpoint
ALTER TABLE "identity_hub_roles" ADD CONSTRAINT "identity_hub_roles_user_id_identity_members_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."identity_members"("user_id") ON DELETE cascade ON UPDATE no action;