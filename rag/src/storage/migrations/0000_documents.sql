CREATE TABLE "rag"."documents" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"source" text NOT NULL,
	"updated" timestamp with time zone NOT NULL,
	"raw" "bytea" NOT NULL,
	"processed_markdown" text NOT NULL
);
