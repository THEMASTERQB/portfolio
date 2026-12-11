import {
defineAction,
z,
type ActionsModule,
type Ctx,
} from "@hatch/space-sdk";
import { asc, eq } from "drizzle-orm";
import * as schema from "./schema";

const competencySchema = z.enum(schema.COMPETENCIES);
const levelSchema = z.enum(schema.LEVELS);

const profileSchema = z.object({
  name: z.string(),
  role: z.string(),
  city: z.string(),
  email: z.string(),
  school: z.string(),
  tagline: z.string(),
  about: z.string(),
});

const documentSchema = z.object({
  id: z.number(),
  fileName: z.string(),
  contentType: z.string(),
  sizeBytes: z.number(),
  url: z.string(),
  createdAt: z.string(),
});

const portfolioResponse = z.object({
  profile: profileSchema,
  skills: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      detail: z.string(),
      level: levelSchema,
    }),
  ),
  projects: z.array(
    z.object({
      id: z.number(),
      title: z.string(),
      competency: competencySchema,
      period: z.string(),
      context: z.string(),
      description: z.string(),
      technologies: z.string(),
      documents: z.array(documentSchema),
    }),
  ),
});

const okResponse = z.object({ ok: z.literal(true) });
const idResponse = z.object({ id: z.number() });

const profileFields = {
  name: z.string().trim().min(1, "Indique ton nom.").max(80),
  role: z.string().trim().min(1, "Indique ton intitulé.").max(120),
  city: z.string().trim().max(80),
  email: z.string().trim().max(120),
  school: z.string().trim().max(160),
  tagline: z.string().trim().max(240),
  about: z.string().trim().max(2000),
};

const projectFields = {
  title: z.string().trim().min(1, "Donne un titre au projet.").max(140),
  competency: competencySchema,
  period: z.string().trim().max(60),
  context: z.string().trim().max(300),
  description: z.string().trim().max(3000),
  technologies: z.string().trim().max(300),
};

// Exemples demandés par l'utilisateur (« modèle avec des exemples à
// modifier ») : insérés une seule fois, à la première ouverture, puis
// entièrement modifiables/supprimables dans l'interface.
async function seedExamplesIfEmpty(ctx: Ctx): Promise<void> {
  const db = ctx.db<typeof schema>();
  const existing = await db.select().from(schema.profile).limit(1);
  if (existing.length > 0) return;

  await db.insert(schema.profile).values({
    id: 1,
    name: "Alex Martin",
    role: "Étudiant en BTS SIO — option SISR",
    city: "Ta ville",
    email: "prenom.nom@exemple.fr",
    school: "Ton lycée / centre de formation",
    tagline:
      "Solutions d'infrastructure, systèmes et réseaux : administrer, sécuriser et faire évoluer un parc informatique.",
    about:
      "Présentation d'exemple à remplacer : parcours, ce qui t'a amené vers les systèmes et réseaux, tes qualités (rigueur, esprit d'analyse, sens du service) et ton objectif après le BTS (poursuite d'études, alternance, premier poste d'administrateur systèmes et réseaux…).",
  });

  const exampleSkills: Array<{
    name: string;
    detail: string;
    level: (typeof schema.LEVELS)[number];
  }> = [
    { name: "Windows Server & Active Directory", detail: "AD DS, GPO, DNS, DHCP, droits NTFS", level: "avance" },
    { name: "Réseaux", detail: "VLAN, routage, adressage IP, commutateurs", level: "avance" },
    { name: "Support & GLPI", detail: "Tickets, inventaire, assistance utilisateurs", level: "avance" },
    { name: "Linux", detail: "Debian, services, ligne de commande, SSH", level: "intermediaire" },
    { name: "Virtualisation", detail: "Proxmox VE, machines virtuelles, sauvegardes", level: "intermediaire" },
    { name: "Cybersécurité", detail: "pfSense, règles de pare-feu, VPN, durcissement", level: "intermediaire" },
    { name: "Supervision", detail: "Zabbix, alertes, tableaux de bord", level: "intermediaire" },
    { name: "Scripting", detail: "PowerShell et Bash pour automatiser les tâches", level: "notions" },
  ];
  for (const [i, s] of exampleSkills.entries()) {
    await db.insert(schema.skills).values({ ...s, sort: i });
  }

  const exampleProjects: Array<{
    title: string;
    competency: (typeof schema.COMPETENCIES)[number];
    period: string;
    context: string;
    description: string;
    technologies: string;
  }> = [
    {
      title: "Inventaire et gestion du parc avec GLPI",
      competency: "C1.1",
      period: "Exemple — 1re année",
      context: "TP / atelier de professionnalisation",
      description:
        "Exemple à remplacer : déploiement de GLPI, remontée automatique de l'inventaire des postes et serveurs, suivi des licences et du cycle de vie du matériel. Ajoute ici ta démarche, les difficultés rencontrées et le résultat obtenu, puis téléverse tes preuves (procédure, captures, compte rendu).",
      technologies: "GLPI, FusionInventory, MySQL",
    },
    {
      title: "Traitement des incidents et assistance utilisateurs",
      competency: "C1.2",
      period: "Exemple — stage",
      context: "Service support d'une organisation",
      description:
        "Exemple à remplacer : prise en charge de tickets (pannes, demandes d'évolution), diagnostic, résolution ou escalade, et suivi dans l'outil de ticketing. Décris un ou deux incidents marquants et comment tu les as résolus.",
      technologies: "GLPI (tickets), prise en main à distance",
    },
    {
      title: "Développement de la présence en ligne",
      competency: "C1.3",
      period: "Exemple — projet personnel ou stage",
      context: "Site vitrine d'une association ou d'une petite structure",
      description:
        "Exemple à remplacer : création ou refonte d'un site vitrine, hébergement, nom de domaine, référencement de base et respect des obligations légales (mentions légales, données personnelles).",
      technologies: "WordPress ou HTML/CSS, hébergement web",
    },
    {
      title: "Segmentation du réseau en VLAN, en mode projet",
      competency: "C1.4",
      period: "Exemple — 2e année",
      context: "Projet en équipe, atelier de professionnalisation",
      description:
        "Exemple à remplacer : analyse du besoin, planning (diagramme de Gantt), répartition des tâches, mise en place de VLAN (direction, postes, serveurs, DMZ) et routage inter-VLAN, tests et recette avec l'équipe.",
      technologies: "Commutateurs administrables, VLAN 802.1Q, pfSense",
    },
    {
      title: "Mise à disposition d'un annuaire Active Directory",
      competency: "C1.5",
      period: "Exemple — 2e année",
      context: "Infrastructure d'entreprise simulée",
      description:
        "Exemple à remplacer : installation d'un contrôleur de domaine, création des unités d'organisation, comptes et groupes, stratégies de groupe (GPO), partage de fichiers et déploiement auprès des utilisateurs avec documentation.",
      technologies: "Windows Server, AD DS, GPO, DNS/DHCP",
    },
    {
      title: "Organiser mon développement professionnel",
      competency: "C1.6",
      period: "Exemple — tout au long du BTS",
      context: "Veille, certifications et portfolio",
      description:
        "Exemple à remplacer : veille technologique régulière, préparation d'une certification (par exemple réseaux ou cybersécurité), participation à des événements, et construction de ce portfolio pour valoriser tes compétences.",
      technologies: "Veille (flux RSS, sites spécialisés), portfolio",
    },
  ];
  for (const [i, p] of exampleProjects.entries()) {
    await db.insert(schema.projects).values({ ...p, sort: i });
  }
}

async function loadPortfolio(ctx: Ctx): Promise<z.infer<typeof portfolioResponse>> {
  await seedExamplesIfEmpty(ctx);
  const db = ctx.db<typeof schema>();
  const [profileRow] = await db.select().from(schema.profile).limit(1);
  const skillRows = await db.select().from(schema.skills).orderBy(asc(schema.skills.sort), asc(schema.skills.id));
  const projectRows = await db.select().from(schema.projects).orderBy(asc(schema.projects.sort), asc(schema.projects.id));
  const docRows = await db.select().from(schema.documents).orderBy(asc(schema.documents.id));

  const documents = await Promise.all(
    docRows.map(async (d) => ({
      id: d.id,
      projectId: d.projectId,
      fileName: d.fileName,
      contentType: d.contentType,
      sizeBytes: d.sizeBytes,
      url: await ctx.blobs.getUrl(d.blobKey),
      createdAt: d.createdAt.toISOString(),
    })),
  );

  return {
    profile: profileRow
      ? {
          name: profileRow.name,
          role: profileRow.role,
          city: profileRow.city,
          email: profileRow.email,
          school: profileRow.school,
          tagline: profileRow.tagline,
          about: profileRow.about,
        }
      : { name: "", role: "", city: "", email: "", school: "", tagline: "", about: "" },
    skills: skillRows.map((s) => ({ id: s.id, name: s.name, detail: s.detail, level: s.level })),
    projects: projectRows.map((p) => ({
      id: p.id,
      title: p.title,
      competency: p.competency,
      period: p.period,
      context: p.context,
      description: p.description,
      technologies: p.technologies,
      documents: documents
        .filter((d) => d.projectId === p.id)
        .map(({ projectId: _projectId, ...rest }) => rest),
    })),
  };
}

function decodeBase64(dataBase64: string): Uint8Array {
  const binary = atob(dataBase64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export const Actions = {
  getPortfolio: defineAction({
    description:
      "Renvoie le profil, les compétences et les projets (avec leurs documents téléversés) du portfolio BTS SIO SISR.",
    request: z.object({}),
    response: portfolioResponse,
    async handler(ctx) {
      return loadPortfolio(ctx);
    },
  }),

  seedExamples: defineAction({
    description:
      "Insère les exemples de départ du modèle de portfolio si aucun contenu n'existe encore (sans effet sinon).",
    request: z.object({}),
    response: okResponse,
    async handler(ctx): Promise<z.infer<typeof okResponse>> {
      await seedExamplesIfEmpty(ctx);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  updateProfile: defineAction({
    description: "Met à jour les informations du profil affiché dans le portfolio.",
    request: z.object(profileFields),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      await seedExamplesIfEmpty(ctx);
      const db = ctx.db<typeof schema>();
      await db.update(schema.profile).set(args).where(eq(schema.profile.id, 1));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  addSkill: defineAction({
    description: "Ajoute une compétence technique avec son niveau (notions, intermédiaire, avancé ou expert).",
    request: z.object({
      name: z.string().trim().min(1, "Donne un nom à la compétence.").max(100),
      detail: z.string().trim().max(200),
      level: levelSchema,
    }),
    response: idResponse,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.skills);
      const [inserted] = await db
        .insert(schema.skills)
        .values({ ...args, sort: rows.length })
        .returning();
      if (!inserted) throw new Error("La compétence n'a pas pu être ajoutée.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateSkillLevel: defineAction({
    description: "Change le niveau d'une compétence (notions, intermédiaire, avancé ou expert).",
    request: z.object({ id: z.number().int().positive(), level: levelSchema }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.update(schema.skills).set({ level: args.level }).where(eq(schema.skills.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteSkill: defineAction({
    description: "Supprime une compétence technique du portfolio.",
    request: z.object({ id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.skills).where(eq(schema.skills.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  createProject: defineAction({
    description:
      "Crée un projet rattaché à l'une des 6 compétences du bloc 1 (C1.1 à C1.6) du BTS SIO.",
    request: z.object(projectFields),
    response: idResponse,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const rows = await db.select().from(schema.projects);
      const [inserted] = await db
        .insert(schema.projects)
        .values({ ...args, sort: rows.length })
        .returning();
      if (!inserted) throw new Error("Le projet n'a pas pu être créé.");
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  updateProject: defineAction({
    description: "Modifie un projet existant (titre, compétence C1.1–C1.6, contexte, description, technologies).",
    request: z.object({ id: z.number().int().positive(), ...projectFields }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const { id, ...fields } = args;
      const db = ctx.db<typeof schema>();
      await db.update(schema.projects).set(fields).where(eq(schema.projects.id, id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteProject: defineAction({
    description: "Supprime un projet ainsi que tous les documents qui lui sont rattachés.",
    request: z.object({ id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      const docs = await db
        .select()
        .from(schema.documents)
        .where(eq(schema.documents.projectId, args.id));
      for (const doc of docs) {
        await ctx.blobs.delete(doc.blobKey).catch(() => undefined);
      }
      await db.delete(schema.documents).where(eq(schema.documents.projectId, args.id));
      await db.delete(schema.projects).where(eq(schema.projects.id, args.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  uploadDocument: defineAction({
    description:
      "Téléverse un document (preuve : compte rendu, procédure, capture…) et le rattache à un projet du portfolio.",
    request: z.object({
      projectId: z.number().int().positive(),
      fileName: z.string().trim().min(1).max(200),
      contentType: z.string().trim().max(120),
      // 10 Mio max côté interface ; la chaîne base64 fait ~4/3 de la taille.
      dataBase64: z.string().min(1).max(14_500_000),
    }),
    response: idResponse,
    async handler(ctx, args) {
      const db = ctx.db<typeof schema>();
      const [project] = await db
        .select()
        .from(schema.projects)
        .where(eq(schema.projects.id, args.projectId))
        .limit(1);
      if (!project) throw new Error("Ce projet n'existe plus.");
      const bytes = decodeBase64(args.dataBase64);
      if (bytes.length > 10 * 1024 * 1024) {
        throw new Error("Fichier trop volumineux : 10 Mio maximum.");
      }
      const ext = args.fileName.includes(".")
        ? args.fileName.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10)
        : "";
      const blobKey = `docs/${args.projectId}/${crypto.randomUUID()}${ext ? `.${ext}` : ""}`;
      const contentType = args.contentType || "application/octet-stream";
      await ctx.blobs.put(blobKey, bytes, { contentType });
      const [inserted] = await db
        .insert(schema.documents)
        .values({
          projectId: args.projectId,
          fileName: args.fileName,
          contentType,
          sizeBytes: bytes.length,
          blobKey,
        })
        .returning();
      if (!inserted) {
        await ctx.blobs.delete(blobKey).catch(() => undefined);
        throw new Error("Le document n'a pas pu être enregistré.");
      }
      ctx.invalidateQueries();
      return { id: inserted.id };
    },
  }),

  deleteDocument: defineAction({
    description: "Supprime un document téléversé d'un projet.",
    request: z.object({ id: z.number().int().positive() }),
    response: okResponse,
    async handler(ctx, args): Promise<z.infer<typeof okResponse>> {
      const db = ctx.db<typeof schema>();
      const [doc] = await db
        .select()
        .from(schema.documents)
        .where(eq(schema.documents.id, args.id))
        .limit(1);
      if (doc) {
        await ctx.blobs.delete(doc.blobKey).catch(() => undefined);
        await db.delete(schema.documents).where(eq(schema.documents.id, args.id));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
