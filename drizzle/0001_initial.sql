CREATE TYPE "user_role" AS ENUM ('admin', 'staff');
CREATE TYPE "event_status" AS ENUM ('draft', 'confirmed', 'completed', 'cancelled');
CREATE TYPE "attachment_kind" AS ENUM ('document', 'image');

CREATE TABLE "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" varchar(120) NOT NULL,
  "email" varchar(180) NOT NULL,
  "password_hash" text NOT NULL,
  "role" "user_role" DEFAULT 'staff' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX "users_email_unique" ON "users" ("email");

CREATE TABLE "sessions" (
  "id" text PRIMARY KEY NOT NULL,
  "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "sections" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" varchar(120) NOT NULL,
  "color" varchar(24) DEFAULT '#0b5cab' NOT NULL,
  "description" text,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX "sections_name_unique" ON "sections" ("name");

CREATE TABLE "events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" varchar(160) NOT NULL,
  "type" varchar(80) NOT NULL,
  "venue" varchar(160) NOT NULL,
  "starts_at" timestamp with time zone NOT NULL,
  "ends_at" timestamp with time zone NOT NULL,
  "description" text NOT NULL,
  "status" "event_status" DEFAULT 'draft' NOT NULL,
  "owner_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE restrict,
  "confirmed_by_id" uuid REFERENCES "users"("id") ON DELETE set null,
  "confirmed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "event_remarks" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" uuid NOT NULL REFERENCES "events"("id") ON DELETE cascade,
  "section_id" uuid NOT NULL REFERENCES "sections"("id") ON DELETE restrict,
  "body" text NOT NULL,
  "author_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE restrict,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "event_attachments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" uuid NOT NULL REFERENCES "events"("id") ON DELETE cascade,
  "name" varchar(240) NOT NULL,
  "kind" "attachment_kind" NOT NULL,
  "bytes" integer NOT NULL,
  "mime_type" varchar(120) NOT NULL,
  "cloudinary_public_id" text NOT NULL,
  "created_by_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE restrict,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE UNIQUE INDEX "event_attachments_cloudinary_public_id_unique"
  ON "event_attachments" ("cloudinary_public_id");

CREATE TABLE "audit_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "actor_id" uuid REFERENCES "users"("id") ON DELETE set null,
  "action" varchar(120) NOT NULL,
  "entity_type" varchar(80) NOT NULL,
  "entity_id" uuid,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
