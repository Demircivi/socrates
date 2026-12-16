CREATE TABLE "rag"."chunks" (
	"id" text PRIMARY KEY NOT NULL,
	"document_id" text NOT NULL,
	"ordinal" integer NOT NULL,
	"text" text NOT NULL,
	"embedding" vector(1024) NOT NULL,
	CONSTRAINT "chunks_document_id_ordinal_unique" UNIQUE("document_id","ordinal")
);
--> statement-breakpoint
ALTER TABLE "rag"."chunks" ADD CONSTRAINT "chunks_document_id_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "rag"."documents"("id") ON DELETE cascade ON UPDATE no action;