CREATE TABLE "avis" (
	"id" serial PRIMARY KEY NOT NULL,
	"profil" text NOT NULL,
	"note" integer NOT NULL,
	"message" text NOT NULL,
	"mois_experience" text,
	"prenom" text,
	"commune" text,
	"email" text,
	"reference" text,
	"publiable" boolean DEFAULT false NOT NULL,
	"statut" text DEFAULT 'a_lire' NOT NULL,
	"motif_refus" text,
	"reponse" text,
	"publie_le" timestamp,
	"traite_par_id" text,
	"empreinte_ip" text,
	"score_spam" integer,
	"cree_le" timestamp DEFAULT now() NOT NULL,
	"maj_le" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "avis" ADD CONSTRAINT "avis_traite_par_id_user_id_fk" FOREIGN KEY ("traite_par_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;