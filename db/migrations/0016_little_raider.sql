CREATE TABLE "textes_site" (
	"id" serial PRIMARY KEY NOT NULL,
	"portee" text NOT NULL,
	"original" text NOT NULL,
	"valeur" text NOT NULL,
	"modifie_par_id" text,
	"maj_le" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "textes_site_portee_original" UNIQUE("portee","original")
);
--> statement-breakpoint
ALTER TABLE "textes_site" ADD CONSTRAINT "textes_site_modifie_par_id_user_id_fk" FOREIGN KEY ("modifie_par_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;