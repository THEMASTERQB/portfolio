import { useEffect, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fileToBase64, setFailureNoticeText } from "@hatch/space-sdk/client";
import { actionFields } from "@hatch/space-sdk/fields" with { type: "macro" };
import { PdfViewer } from "@hatch/space-sdk/pdf";
import type { Actions } from "../../server/src/actions";
import { api, type ApiResponse } from "./api";
import {
  buildPortfolioArchive,
  saveBlob,
  type ArchiveMode,
} from "./exportArchive";
import { SOURCE_FILES } from "./sourceSnapshot";

const FIELDS = actionFields<typeof Actions>();

setFailureNoticeText(
  (_error, message) =>
    `L'enregistrement a échoué${message ? ` : ${message}` : ""}. Réessaie dans un instant.`,
);

type Portfolio = ApiResponse<typeof api, "getPortfolio">;
type Project = Portfolio["projects"][number];
type ProjectDocument = Project["documents"][number];
type Skill = Portfolio["skills"][number];
type CompetencyCode = Project["competency"];
type Level = Skill["level"];

const COMPETENCIES: Array<{ code: CompetencyCode; label: string; short: string; color: string }> = [
  { code: "C1.1", label: "Gérer le patrimoine informatique", short: "Patrimoine", color: "#22d3ee" },
  { code: "C1.2", label: "Répondre aux incidents et aux demandes d'assistance et d'évolution", short: "Incidents & assistance", color: "#a3e635" },
  { code: "C1.3", label: "Développer la présence en ligne de l'organisation", short: "Présence en ligne", color: "#fb923c" },
  { code: "C1.4", label: "Travailler en mode projet", short: "Mode projet", color: "#f472b6" },
  { code: "C1.5", label: "Mettre à disposition des utilisateurs un service informatique", short: "Mise à disposition", color: "#a78bfa" },
  { code: "C1.6", label: "Organiser son développement professionnel", short: "Développement pro", color: "#facc15" },
];

function competencyMeta(code: CompetencyCode) {
  return COMPETENCIES.find((c) => c.code === code) ?? COMPETENCIES[0]!;
}

const LEVELS: Array<{ value: Level; label: string; segments: number }> = [
  { value: "notions", label: "Notions", segments: 1 },
  { value: "intermediaire", label: "Intermédiaire", segments: 2 },
  { value: "avance", label: "Avancé", segments: 3 },
  { value: "expert", label: "Expert", segments: 4 },
];

function levelMeta(level: Level) {
  return LEVELS.find((l) => l.value === level) ?? LEVELS[0]!;
}

const PAGES = [
  { id: "accueil", label: "Accueil" },
  { id: "profil", label: "Profil" },
  { id: "competences", label: "Compétences" },
  { id: "projets", label: "Projets" },
  { id: "parcours", label: "Stages & parcours" },
  { id: "veille", label: "Veille technologique" },
  { id: "contact", label: "Contact" },
] as const;
type PageId = (typeof PAGES)[number]["id"];

const MAX_FILE_BYTES = 10 * 1024 * 1024;

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Kio`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mio`;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? ""
    : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
}

/* ---------- Schéma de topologie réseau (remplace la photo) ---------- */

function NetworkTopology() {
  const node = (
    x: number,
    y: number,
    w: number,
    title: string,
    sub: string,
    color: string,
  ) => (
    <g key={title}>
      <rect x={x} y={y} width={w} height={52} rx={10} fill="#121c2e" stroke={color} strokeWidth={1.6} />
      <circle cx={x + 14} cy={y + 16} r={4} fill={color} className="node-pulse" />
      <text x={x + 26} y={y + 21} fill="#e8eef7" fontSize={13} fontWeight={700} fontFamily="ui-monospace, Menlo, monospace">
        {title}
      </text>
      <text x={x + 14} y={y + 40} fill="#93a5bd" fontSize={11} fontFamily="ui-monospace, Menlo, monospace">
        {sub}
      </text>
    </g>
  );
  const link = (d: string, color: string) => (
    <path key={d} d={d} fill="none" stroke={color} strokeWidth={2} className="link-flow" opacity={0.85} />
  );
  return (
    <figure
      className="rounded-2xl border p-3 sm:p-4"
      style={{ background: "var(--panel)", borderColor: "var(--panel-border)" }}
      aria-label="Schéma de topologie réseau : Internet et VPN, pare-feu pfSense, switch cœur, VLAN direction, VLAN postes et DMZ de supervision"
    >
      <figcaption
        className="mono mb-2 flex items-center justify-between text-[11px] tracking-[0.18em] uppercase"
        style={{ color: "var(--panel-dim)" }}
      >
        <span>Topologie — infrastructure type SISR</span>
        <span style={{ color: "#a3e635" }}>● en ligne</span>
      </figcaption>
      <svg viewBox="0 0 640 400" className="h-auto w-full" role="img" aria-hidden="true">
        {link("M320 62 V96", "#22d3ee")}
        {link("M320 148 V182", "#fb923c")}
        {link("M250 208 C180 240 130 252 118 282", "#f472b6")}
        {link("M320 234 V282", "#a3e635")}
        {link("M390 208 C460 240 510 252 522 282", "#a78bfa")}
        {node(230, 10, 180, "INTERNET / VPN", "accès distant sécurisé", "#22d3ee")}
        {node(230, 96, 180, "pfSense", "pare-feu · filtrage", "#fb923c")}
        {node(215, 182, 210, "SWITCH CŒUR", "VLAN 802.1Q · routage", "#facc15")}
        {node(28, 282, 180, "VLAN DIRECTION", "postes sensibles", "#f472b6")}
        {node(230, 282, 180, "VLAN POSTES", "utilisateurs · AD/GPO", "#a3e635")}
        {node(432, 282, 180, "DMZ / SUPERVISION", "Proxmox · Zabbix · GLPI", "#a78bfa")}
        <text x={320} y={372} textAnchor="middle" fill="#5b718c" fontSize={11} fontFamily="ui-monospace, Menlo, monospace">
          segmentation · supervision · sauvegarde
        </text>
      </svg>
    </figure>
  );
}

/* ---------- Petits éléments ---------- */

function SectionTitle({ kicker, title, children }: { kicker: string; title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <p className="mono text-[11px] font-bold tracking-[0.22em] uppercase" style={{ color: "var(--accent)" }}>
        {kicker}
      </p>
      <h2 className="mt-1 text-3xl font-extrabold tracking-tight text-[var(--text)] sm:text-4xl">{title}</h2>
      {children}
    </div>
  );
}

function CompetencyBadge({ code }: { code: CompetencyCode }) {
  const meta = competencyMeta(code);
  return (
    <span
      className="mono inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold tracking-wide"
      style={{ borderColor: meta.color, color: meta.color, background: "var(--panel)" }}
    >
      <span className="h-2 w-2 rounded-full" style={{ background: meta.color }} aria-hidden="true" />
      {meta.code} · {meta.short}
    </span>
  );
}

function LevelSegments({ level }: { level: Level }) {
  const meta = levelMeta(level);
  return (
    <span className="inline-flex items-center gap-2">
      <span className="inline-flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="h-2.5 w-5 rounded-sm"
            style={{ background: i <= meta.segments ? "var(--accent)" : "var(--border)" }}
          />
        ))}
      </span>
      <span className="mono text-xs font-bold tracking-wide text-[var(--text)] uppercase">{meta.label}</span>
    </span>
  );
}

const inputClass =
  "w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-base text-[var(--text)] outline-none focus:border-[var(--accent)]";
const labelClass = "mono mb-1 block text-[11px] font-bold tracking-[0.14em] uppercase text-[var(--dim)]";

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className="max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-[var(--bg)] p-5 pb-safe sm:rounded-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h3 className="text-xl font-extrabold tracking-tight text-[var(--text)]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="mono shrink-0 rounded-lg border border-[var(--border)] px-3 py-1.5 text-sm font-bold text-[var(--text)]"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- Documents d'un projet : téléversement direct ---------- */

function DocumentRow({ doc }: { doc: ProjectDocument }) {
  const queryClient = useQueryClient();
  const [preview, setPreview] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const remove = useMutation({
    mutationFn: () => api.deleteDocument({ id: doc.id }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["portfolio"] }),
    onError: (e) => setError(e instanceof Error ? e.message : "Suppression impossible."),
  });
  const isPdf = doc.contentType === "application/pdf";
  const isImage = doc.contentType.startsWith("image/");
  const canPreview = isPdf || isImage;

  return (
    <li className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          className="mono rounded-md px-2 py-1 text-[10px] font-bold tracking-wider uppercase"
          style={{ background: "var(--panel)", color: "#22d3ee" }}
          aria-hidden="true"
        >
          {(doc.fileName.split(".").pop() ?? "doc").slice(0, 5)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-[var(--text)]">{doc.fileName}</span>
          <span className="mono block text-[11px] text-[var(--dim)]">
            {formatSize(doc.sizeBytes)} · ajouté le {formatDate(doc.createdAt)}
          </span>
        </span>
        {canPreview && (
          <button
            type="button"
            onClick={() => setPreview((v) => !v)}
            aria-label={`${preview ? "Masquer" : "Aperçu de"} ${doc.fileName}`}
            className="mono rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-bold text-[var(--text)]"
          >
            {preview ? "Masquer" : "Aperçu"}
          </button>
        )}
        <a
          href={doc.url}
          download={doc.fileName}
          aria-label={`Télécharger ${doc.fileName}`}
          className="mono inline-flex min-h-9 items-center rounded-lg px-3 py-1.5 text-xs font-bold"
          style={{ background: "var(--accent)", color: "var(--on-accent)" }}
        >
          Télécharger
        </a>
        {confirmDelete ? (
          <button
            type="button"
            disabled={remove.isPending}
            onClick={() => remove.mutate()}
            aria-label={`Confirmer la suppression de ${doc.fileName}`}
            className="mono rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white"
          >
            {remove.isPending ? "Suppression…" : "Confirmer ?"}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            aria-label={`Supprimer ${doc.fileName}`}
            className="mono rounded-lg border border-[var(--border)] px-3 py-1.5 text-xs font-bold text-red-500"
          >
            Supprimer
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="mt-2 text-sm text-red-500">
          {error}
        </p>
      )}
      {preview && isImage && (
        <img src={doc.url} alt={`Aperçu de ${doc.fileName}`} className="mt-3 max-h-96 w-full rounded-lg object-contain" />
      )}
      {preview && isPdf && (
        <div className="mt-3 overflow-hidden rounded-lg border border-[var(--border)]">
          <PdfViewer
            src={doc.url}
            ariaLabel={`Aperçu PDF de ${doc.fileName}`}
            labels={{
              loading: "Chargement du PDF…",
              loadError: "Impossible d'afficher ce PDF. Utilise le bouton Télécharger.",
              pageError: "Impossible d'afficher cette page.",
              previousPage: "Page précédente",
              nextPage: "Page suivante",
              pageIndicator: (page, total) => `Page ${page} sur ${total}`,
              navigationAriaLabel: "Navigation dans le PDF",
              pageAriaLabel: (page, total) => `Page ${page} sur ${total} de ${doc.fileName}`,
            }}
          />
        </div>
      )}
    </li>
  );
}

function ProjectDocuments({ project }: { project: Project }) {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState<string[]>([]);
  const [errors, setErrors] = useState<string[]>([]);

  async function uploadFiles(files: FileList | File[]) {
    const list = Array.from(files);
    if (list.length === 0) return;
    setErrors([]);
    for (const file of list) {
      if (file.size > MAX_FILE_BYTES) {
        setErrors((prev) => [...prev, `« ${file.name} » dépasse 10 Mio : fichier non envoyé.`]);
        continue;
      }
      setUploading((prev) => [...prev, file.name]);
      try {
        const { dataBase64 } = await fileToBase64(file);
        await api.uploadDocument({
          projectId: project.id,
          fileName: file.name,
          contentType: file.type || "application/octet-stream",
          dataBase64,
        });
        await queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      } catch (e) {
        setErrors((prev) => [
          ...prev,
          `« ${file.name} » : ${e instanceof Error ? e.message : "envoi impossible."}`,
        ]);
      } finally {
        setUploading((prev) => prev.filter((n) => n !== file.name));
      }
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragOver(false);
    void uploadFiles(e.dataTransfer.files);
  }

  return (
    <section aria-label={`Documents du projet ${project.title}`} className="mt-6">
      <h4 className="mono text-xs font-bold tracking-[0.18em] text-[var(--dim)] uppercase">
        Documents & preuves ({project.documents.length})
      </h4>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={onDrop}
        className="mt-3 rounded-xl border-2 border-dashed p-5 text-center transition-colors"
        style={{
          borderColor: dragOver ? "var(--accent)" : "var(--border)",
          background: dragOver ? "var(--surface2)" : "transparent",
        }}
      >
        <p className="font-semibold text-[var(--text)]">Téléverse tes documents pour ce projet</p>
        <p className="mt-1 text-sm text-[var(--dim)]">
          Compte rendu, procédure, captures d'écran, schéma réseau… PDF, images, Word, Excel, PowerPoint, ZIP —
          10 Mio maximum par fichier. Glisse-dépose tes fichiers ici, ou :
        </p>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="mono mt-3 rounded-lg px-4 py-2 text-sm font-bold"
          style={{ background: "var(--accent)", color: "var(--on-accent)" }}
        >
          Choisir des fichiers
        </button>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          className="sr-only"
          aria-label={`Téléverser des documents pour le projet ${project.title}`}
          onChange={(e) => {
            if (e.target.files) void uploadFiles(e.target.files);
            e.target.value = "";
          }}
        />
        {uploading.map((name) => (
          <p key={name} role="status" className="mono mt-2 text-xs text-[var(--dim)]">
            Envoi de « {name} »…
          </p>
        ))}
        {errors.map((message) => (
          <p key={message} role="alert" className="mt-2 text-sm text-red-500">
            {message}
          </p>
        ))}
      </div>

      {project.documents.length === 0 ? (
        <p className="mt-3 text-sm text-[var(--dim)]">
          Aucun document pour l'instant. Ajoute tes preuves : elles resteront enregistrées dans ce portfolio.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {project.documents.map((doc) => (
            <DocumentRow key={doc.id} doc={doc} />
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------- Formulaires ---------- */

function ProjectForm({
  initial,
  defaultCompetency,
  onDone,
}: {
  initial?: Project;
  defaultCompetency: CompetencyCode;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [competency, setCompetency] = useState<CompetencyCode>(initial?.competency ?? defaultCompetency);
  const [period, setPeriod] = useState(initial?.period ?? "");
  const [context, setContext] = useState(initial?.context ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [technologies, setTechnologies] = useState(initial?.technologies ?? "");
  const [error, setError] = useState("");

  const save = useMutation({
    mutationFn: async () => {
      const fields = { title: title.trim(), competency, period, context, description, technologies };
      return initial ? await api.updateProject({ id: initial.id, ...fields }) : await api.createProject(fields);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      onDone();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Enregistrement impossible."),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Donne un titre au projet.");
      return;
    }
    setError("");
    save.mutate();
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="project-title" className={labelClass}>Titre du projet</label>
        <input id="project-title" {...FIELDS.createProject.title} className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. : Mise en place d'un serveur de fichiers" />
      </div>
      <div>
        <label htmlFor="project-competency" className={labelClass}>Compétence du bloc 1 à valider</label>
        <select
          id="project-competency"
          className={inputClass}
          value={competency}
          onChange={(e) => setCompetency(e.target.value as CompetencyCode)}
        >
          {COMPETENCIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.code} — {c.label}
            </option>
          ))}
        </select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="project-period" className={labelClass}>Période</label>
          <input id="project-period" {...FIELDS.createProject.period} className={inputClass} value={period} onChange={(e) => setPeriod(e.target.value)} placeholder="Ex. : Stage 2e année, mars 2026" />
        </div>
        <div>
          <label htmlFor="project-context" className={labelClass}>Contexte</label>
          <input id="project-context" {...FIELDS.createProject.context} className={inputClass} value={context} onChange={(e) => setContext(e.target.value)} placeholder="Ex. : Atelier de professionnalisation" />
        </div>
      </div>
      <div>
        <label htmlFor="project-description" className={labelClass}>Description (démarche, difficultés, résultat)</label>
        <textarea id="project-description" {...FIELDS.createProject.description} className={`${inputClass} min-h-32`} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div>
        <label htmlFor="project-technologies" className={labelClass}>Technologies utilisées</label>
        <input id="project-technologies" {...FIELDS.createProject.technologies} className={inputClass} value={technologies} onChange={(e) => setTechnologies(e.target.value)} placeholder="Ex. : Windows Server, AD DS, GPO" />
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-500">{error}</p>
      )}
      <button
        type="submit"
        disabled={save.isPending}
        className="mono w-full rounded-lg px-4 py-2.5 font-bold disabled:opacity-60"
        style={{ background: "var(--accent)", color: "var(--on-accent)" }}
      >
        {save.isPending ? "Enregistrement…" : initial ? "Enregistrer le projet" : "Ajouter le projet"}
      </button>
    </form>
  );
}

function ProfileForm({ profile, onDone }: { profile: Portfolio["profile"]; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState(profile);
  const [error, setError] = useState("");
  const save = useMutation({
    mutationFn: () => api.updateProfile(form),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["portfolio"] });
      onDone();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Enregistrement impossible."),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!form.name.trim()) {
      setError("Indique ton nom.");
      return;
    }
    if (!form.role.trim()) {
      setError("Indique ton intitulé (ex. : Étudiant en BTS SIO — option SISR).");
      return;
    }
    setError("");
    save.mutate();
  }

  const field = (
    key: keyof Portfolio["profile"],
    label: string,
    placeholder?: string,
  ) => (
    <div key={key}>
      <label htmlFor={`profile-${key}`} className={labelClass}>{label}</label>
      <input
        id={`profile-${key}`}
        {...FIELDS.updateProfile[key]}
        className={inputClass}
        value={form[key]}
        placeholder={placeholder}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
      />
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        {field("name", "Nom et prénom", "Ex. : Léa Dupont")}
        {field("role", "Intitulé", "Étudiant(e) en BTS SIO — option SISR")}
        {field("city", "Ville")}
        {field("email", "E-mail de contact")}
      </div>
      {field("school", "Établissement")}
      {field("tagline", "Phrase d'accroche (page d'accueil)")}
      <div>
        <label htmlFor="profile-about" className={labelClass}>Présentation (page Profil)</label>
        <textarea
          id="profile-about"
          {...FIELDS.updateProfile.about}
          className={`${inputClass} min-h-32`}
          value={form.about}
          onChange={(e) => setForm((f) => ({ ...f, about: e.target.value }))}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-500">{error}</p>
      )}
      <button
        type="submit"
        disabled={save.isPending}
        className="mono w-full rounded-lg px-4 py-2.5 font-bold disabled:opacity-60"
        style={{ background: "var(--accent)", color: "var(--on-accent)" }}
      >
        {save.isPending ? "Enregistrement…" : "Enregistrer mes informations"}
      </button>
    </form>
  );
}

/* ---------- Pages (une par rubrique) ---------- */

function coverage(data: Portfolio) {
  return COMPETENCIES.map((meta) => {
    const projects = data.projects.filter((p) => p.competency === meta.code);
    const docs = projects.reduce((n, p) => n + p.documents.length, 0);
    return { meta, projects: projects.length, docs, covered: projects.length > 0 && docs > 0 };
  });
}

function HomePage({
  data,
  go,
  onDownloadAll,
}: {
  data: Portfolio;
  go: (page: PageId) => void;
  onDownloadAll: () => void;
}) {
  const cov = coverage(data);
  const coveredCount = cov.filter((c) => c.covered).length;
  const totalDocs = data.projects.reduce((n, p) => n + p.documents.length, 0);
  return (
    <div>
      <div className="grid items-start gap-8 lg:grid-cols-2">
        <div>
          <p className="mono text-[11px] font-bold tracking-[0.22em] uppercase" style={{ color: "var(--accent)" }}>
            Portfolio · Épreuve E4 — Bloc 1
          </p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-[var(--text)] sm:text-5xl">
            {data.profile.name}
          </h1>
          <p className="mono mt-2 text-sm font-bold tracking-wide text-[var(--dim)] uppercase">
            {data.profile.role}
          </p>
          <p className="mt-4 text-lg leading-relaxed text-[var(--text)]">{data.profile.tagline}</p>
          <p className="mt-2 text-sm text-[var(--dim)]">
            {data.profile.school}
            {data.profile.city ? ` · ${data.profile.city}` : ""}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => go("projets")}
              className="mono rounded-lg px-5 py-2.5 font-bold"
              style={{ background: "var(--accent)", color: "var(--on-accent)" }}
            >
              Voir mes projets
            </button>
            <button
              type="button"
              onClick={() => go("competences")}
              className="mono rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 font-bold text-[var(--text)]"
            >
              Mes compétences
            </button>
            <button
              type="button"
              onClick={onDownloadAll}
              aria-label="Télécharger tout le portfolio : code source et documents"
              className="mono rounded-lg border border-[var(--border)] bg-[var(--surface)] px-5 py-2.5 font-bold text-[var(--text)]"
            >
              ↓ Tout télécharger (code + documents)
            </button>
          </div>
          <dl className="mt-8 grid grid-cols-3 gap-3">
            {[
              { value: `${coveredCount}/6`, label: "compétences avec preuve" },
              { value: String(data.projects.length), label: "projets présentés" },
              { value: String(totalDocs), label: "documents téléversés" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-center">
                <dd className="mono text-2xl font-extrabold text-[var(--text)]">{stat.value}</dd>
                <dt className="mt-0.5 text-[11px] leading-tight text-[var(--dim)]">{stat.label}</dt>
              </div>
            ))}
          </dl>
        </div>
        <NetworkTopology />
      </div>

      <section aria-label="Couverture des 6 compétences" className="mt-10">
        <h2 className="mono text-xs font-bold tracking-[0.18em] text-[var(--dim)] uppercase">
          Les 6 compétences du bloc 1 à valider
        </h2>
        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cov.map(({ meta, projects, docs, covered }) => (
            <li key={meta.code}>
              <button
                type="button"
                onClick={() => go("projets")}
                aria-label={`Voir les projets de la compétence ${meta.code} ${meta.label}`}
                className="w-full rounded-xl border bg-[var(--surface)] p-4 text-left"
                style={{ borderColor: "var(--border)", borderTop: `4px solid ${meta.color}` }}
              >
                <span className="mono text-sm font-extrabold" style={{ color: meta.color }}>
                  {meta.code}
                </span>
                <span className="mt-1 block font-semibold text-[var(--text)]">{meta.label}</span>
                <span className="mono mt-2 block text-[11px] text-[var(--dim)]">
                  {projects} projet{projects > 1 ? "s" : ""} · {docs} document{docs > 1 ? "s" : ""} ·{" "}
                  {covered ? "preuve jointe ✓" : projects > 0 ? "preuve à ajouter" : "à compléter"}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function ProfilePage({ data }: { data: Portfolio }) {
  return (
    <div>
      <SectionTitle kicker="Rubrique 02" title="Profil" />
      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
          <h3 className="text-2xl font-extrabold text-[var(--text)]">{data.profile.name}</h3>
          <p className="mono mt-1 text-xs font-bold tracking-wide text-[var(--dim)] uppercase">{data.profile.role}</p>
          <p className="mt-4 leading-relaxed whitespace-pre-line text-[var(--text)]">{data.profile.about}</p>
        </div>
        <div className="space-y-4">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h3 className="mono text-xs font-bold tracking-[0.18em] text-[var(--dim)] uppercase">Informations</h3>
            <dl className="mt-3 space-y-2 text-sm">
              {[
                ["Formation", "BTS SIO — option SISR"],
                ["Établissement", data.profile.school],
                ["Ville", data.profile.city],
                ["E-mail", data.profile.email],
              ]
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4">
                    <dt className="text-[var(--dim)]">{k}</dt>
                    <dd className="text-right font-semibold break-all text-[var(--text)]">{v}</dd>
                  </div>
                ))}
            </dl>
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <h3 className="mono text-xs font-bold tracking-[0.18em] text-[var(--dim)] uppercase">
              Ce que vise l'option SISR
            </h3>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-[var(--text)]">
              <li>Administrer des serveurs et des services réseau</li>
              <li>Sécuriser une infrastructure (pare-feu, VPN, droits d'accès)</li>
              <li>Superviser et maintenir un parc en condition opérationnelle</li>
              <li>Assister les utilisateurs et traiter les incidents</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function SkillsPage({ data }: { data: Portfolio }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [detail, setDetail] = useState("");
  const [level, setLevel] = useState<Level>("notions");
  const [error, setError] = useState("");
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: ["portfolio"] });

  const changeLevel = useMutation({
    mutationFn: (args: { id: number; level: Level }) => api.updateSkillLevel(args),
    onSuccess: invalidate,
    onError: (e) => setError(e instanceof Error ? e.message : "Changement impossible."),
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.deleteSkill({ id }),
    onSuccess: invalidate,
    onError: (e) => setError(e instanceof Error ? e.message : "Suppression impossible."),
  });
  const add = useMutation({
    mutationFn: () => api.addSkill({ name: name.trim(), detail, level }),
    onSuccess: () => {
      setName("");
      setDetail("");
      setLevel("notions");
      invalidate();
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Ajout impossible."),
  });

  return (
    <div>
      <SectionTitle kicker="Rubrique 03" title="Compétences techniques">
        <p className="mt-2 max-w-2xl text-[var(--dim)]">
          Niveaux en toutes lettres, sans pourcentages :{" "}
          <strong className="text-[var(--text)]">Notions → Intermédiaire → Avancé → Expert</strong>. Change ton
          niveau avec le menu de chaque compétence.
        </p>
      </SectionTitle>
      {error && (
        <p role="alert" className="mb-4 text-sm text-red-500">{error}</p>
      )}
      <ul className="grid gap-3 sm:grid-cols-2">
        {data.skills.map((skill) => (
          <li key={skill.id} className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold text-[var(--text)]">{skill.name}</h3>
              <button
                type="button"
                onClick={() => remove.mutate(skill.id)}
                aria-label={`Supprimer la compétence ${skill.name}`}
                className="mono shrink-0 rounded-md border border-[var(--border)] px-2 py-1 text-[11px] font-bold text-red-500"
              >
                Supprimer
              </button>
            </div>
            {skill.detail && <p className="mt-1 text-sm text-[var(--dim)]">{skill.detail}</p>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
              <LevelSegments level={skill.level} />
              <label className="sr-only" htmlFor={`level-${skill.id}`}>
                Niveau de {skill.name}
              </label>
              <select
                id={`level-${skill.id}`}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface2)] px-2 py-1.5 text-sm text-[var(--text)]"
                value={skill.level}
                onChange={(e) => changeLevel.mutate({ id: skill.id, level: e.target.value as Level })}
              >
                {LEVELS.map((l) => (
                  <option key={l.value} value={l.value}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </li>
        ))}
      </ul>

      <form
        className="mt-6 rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) {
            setError("Donne un nom à la compétence à ajouter.");
            return;
          }
          setError("");
          add.mutate();
        }}
      >
        <h3 className="font-bold text-[var(--text)]">Ajouter une compétence</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_170px_auto] sm:items-end">
          <div>
            <label htmlFor="new-skill-name" className={labelClass}>Compétence</label>
            <input id="new-skill-name" {...FIELDS.addSkill.name} className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex. : Sauvegarde Veeam" />
          </div>
          <div>
            <label htmlFor="new-skill-detail" className={labelClass}>Détails</label>
            <input id="new-skill-detail" {...FIELDS.addSkill.detail} className={inputClass} value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="Outils, notions…" />
          </div>
          <div>
            <label htmlFor="new-skill-level" className={labelClass}>Niveau</label>
            <select id="new-skill-level" className={inputClass} value={level} onChange={(e) => setLevel(e.target.value as Level)}>
              {LEVELS.map((l) => (
                <option key={l.value} value={l.value}>{l.label}</option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            disabled={add.isPending}
            className="mono rounded-lg px-4 py-2.5 font-bold disabled:opacity-60"
            style={{ background: "var(--accent)", color: "var(--on-accent)" }}
          >
            Ajouter
          </button>
        </div>
      </form>
    </div>
  );
}

function ProjectsPage({ data }: { data: Portfolio }) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<CompetencyCode | "toutes">("toutes");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [editing, setEditing] = useState<Project | null>(null);
  const [creating, setCreating] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");

  const selected = data.projects.find((p) => p.id === selectedId) ?? null;
  const visible = filter === "toutes" ? data.projects : data.projects.filter((p) => p.competency === filter);
  const cov = coverage(data);

  const removeProject = useMutation({
    mutationFn: (id: number) => api.deleteProject({ id }),
    onSuccess: () => {
      setSelectedId(null);
      setConfirmDelete(false);
      void queryClient.invalidateQueries({ queryKey: ["portfolio"] });
    },
    onError: (e) => setError(e instanceof Error ? e.message : "Suppression impossible."),
  });

  return (
    <div>
      <SectionTitle kicker="Rubrique 04 · Épreuve du portfolio" title="Projets par compétence">
        <p className="mt-2 max-w-2xl text-[var(--dim)]">
          Une catégorie pour chacune des 6 compétences du bloc 1 à valider. Ouvre un projet pour téléverser ses
          documents de preuve directement dans le site.
        </p>
      </SectionTitle>

      <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filtrer les projets par compétence">
        <button
          type="button"
          onClick={() => setFilter("toutes")}
          aria-pressed={filter === "toutes"}
          className="mono rounded-full border px-3.5 py-2 text-xs font-bold"
          style={
            filter === "toutes"
              ? { background: "var(--accent)", color: "var(--on-accent)", borderColor: "var(--accent)" }
              : { borderColor: "var(--border)", color: "var(--text)", background: "var(--surface)" }
          }
        >
          Toutes ({data.projects.length})
        </button>
        {cov.map(({ meta, projects, covered }) => (
          <button
            key={meta.code}
            type="button"
            onClick={() => setFilter(meta.code)}
            aria-pressed={filter === meta.code}
            aria-label={`Filtrer : ${meta.code} ${meta.label}`}
            className="mono rounded-full border px-3.5 py-2 text-xs font-bold"
            style={
              filter === meta.code
                ? { background: meta.color, color: "#0b1220", borderColor: meta.color }
                : { borderColor: meta.color, color: "var(--text)", background: "var(--surface)" }
            }
          >
            <span aria-hidden="true" className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: filter === meta.code ? "#0b1220" : meta.color }} />
            {meta.code} · {meta.short} ({projects}){covered ? " ✓" : ""}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setCreating(true)}
          className="mono ml-auto rounded-full px-4 py-2 text-xs font-bold"
          style={{ background: "var(--accent)", color: "var(--on-accent)" }}
        >
          + Nouveau projet
        </button>
      </div>

      {filter !== "toutes" && (
        <p className="mb-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)]">
          <strong style={{ color: competencyMeta(filter).color }}>{filter}</strong> — {competencyMeta(filter).label}
        </p>
      )}

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-8 text-center">
          <p className="font-semibold text-[var(--text)]">Aucun projet dans cette catégorie pour l'instant.</p>
          <p className="mt-1 text-sm text-[var(--dim)]">Ajoute une réalisation qui prouve cette compétence.</p>
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="mono mt-4 rounded-lg px-4 py-2 font-bold"
            style={{ background: "var(--accent)", color: "var(--on-accent)" }}
          >
            + Ajouter un projet
          </button>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {visible.map((project) => {
            const meta = competencyMeta(project.competency);
            return (
              <li
                key={project.id}
                className="flex flex-col rounded-2xl border bg-[var(--surface)] p-5"
                style={{ borderColor: "var(--border)", borderTop: `4px solid ${meta.color}` }}
              >
                <CompetencyBadge code={project.competency} />
                <h3 className="mt-3 text-lg leading-snug font-extrabold text-[var(--text)]">{project.title}</h3>
                <p className="mono mt-1 text-[11px] tracking-wide text-[var(--dim)] uppercase">
                  {[project.period, project.context].filter(Boolean).join(" · ")}
                </p>
                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-[var(--dim)]">{project.description}</p>
                {project.technologies && (
                  <p className="mono mt-3 text-[11px] text-[var(--dim)]">{project.technologies}</p>
                )}
                <div className="mt-4 flex items-center justify-between gap-3">
                  <span className="mono text-xs font-bold text-[var(--dim)]">
                    {project.documents.length} document{project.documents.length > 1 ? "s" : ""}
                    {project.documents.length === 0 ? " — preuve à ajouter" : " ✓"}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedId(project.id);
                      setConfirmDelete(false);
                      setError("");
                    }}
                    aria-label={`Ouvrir le projet ${project.title} et ses documents`}
                    className="mono rounded-lg px-4 py-2 text-sm font-bold"
                    style={{ background: meta.color, color: "#0b1220" }}
                  >
                    Ouvrir & documents
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {selected && (
        <Modal title={selected.title} onClose={() => setSelectedId(null)}>
          <CompetencyBadge code={selected.competency} />
          <p className="mt-2 text-sm font-semibold text-[var(--text)]">
            {selected.competency} — {competencyMeta(selected.competency).label}
          </p>
          <p className="mono mt-1 text-[11px] tracking-wide text-[var(--dim)] uppercase">
            {[selected.period, selected.context].filter(Boolean).join(" · ")}
          </p>
          <p className="mt-4 leading-relaxed whitespace-pre-line text-[var(--text)]">{selected.description}</p>
          {selected.technologies && (
            <p className="mono mt-3 text-xs text-[var(--dim)]">Technologies : {selected.technologies}</p>
          )}

          <ProjectDocuments project={selected} />

          {error && (
            <p role="alert" className="mt-4 text-sm text-red-500">{error}</p>
          )}
          <div className="mt-6 flex flex-wrap gap-2 border-t border-[var(--border)] pt-4">
            <button
              type="button"
              onClick={() => setEditing(selected)}
              className="mono rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-bold text-[var(--text)]"
            >
              Modifier le projet
            </button>
            {confirmDelete ? (
              <button
                type="button"
                disabled={removeProject.isPending}
                onClick={() => removeProject.mutate(selected.id)}
                className="mono rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white"
              >
                {removeProject.isPending ? "Suppression…" : "Confirmer la suppression (documents inclus)"}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="mono rounded-lg border border-[var(--border)] px-4 py-2 text-sm font-bold text-red-500"
              >
                Supprimer le projet
              </button>
            )}
          </div>
        </Modal>
      )}

      {creating && (
        <Modal title="Nouveau projet" onClose={() => setCreating(false)}>
          <ProjectForm
            defaultCompetency={filter === "toutes" ? "C1.1" : filter}
            onDone={() => setCreating(false)}
          />
        </Modal>
      )}
      {editing && (
        <Modal title="Modifier le projet" onClose={() => setEditing(null)}>
          <ProjectForm initial={editing} defaultCompetency={editing.competency} onDone={() => setEditing(null)} />
        </Modal>
      )}
    </div>
  );
}

const PARCOURS = [
  {
    period: "Exemple — 2025 → 2027",
    title: "BTS SIO, option SISR",
    place: "Ton établissement",
    text: "Formation aux solutions d'infrastructure, systèmes et réseaux : administration, sécurité, supervision et support. À remplacer par ton parcours réel.",
  },
  {
    period: "Exemple — Stage de 2e année",
    title: "Stage en service informatique",
    place: "Entreprise / collectivité d'accueil",
    text: "Missions d'exemple : déploiement de postes, gestion des comptes, traitement de tickets, documentation. Décris ici tes missions et ce que tu en as retiré.",
  },
  {
    period: "Exemple — Stage de 1re année",
    title: "Découverte du support et du parc",
    place: "Entreprise / collectivité d'accueil",
    text: "Missions d'exemple : inventaire du matériel, installation de postes, assistance aux utilisateurs. À personnaliser.",
  },
  {
    period: "Exemple — Avant le BTS",
    title: "Baccalauréat",
    place: "Ton lycée",
    text: "Mentionne ton bac et tes spécialités, surtout si elles sont liées au numérique ou aux sciences.",
  },
];

function ParcoursPage() {
  return (
    <div>
      <SectionTitle kicker="Rubrique 05" title="Stages & parcours">
        <p className="mt-2 text-[var(--dim)]">Exemples à remplacer par ton parcours réel.</p>
      </SectionTitle>
      <ol className="relative ml-2 space-y-6 border-l-2 border-[var(--border)] pl-6">
        {PARCOURS.map((item) => (
          <li key={item.title} className="relative">
            <span
              aria-hidden="true"
              className="absolute top-1.5 -left-[31px] h-3 w-3 rounded-full border-2"
              style={{ background: "var(--accent)", borderColor: "var(--bg)" }}
            />
            <p className="mono text-[11px] font-bold tracking-[0.16em] uppercase" style={{ color: "var(--accent)" }}>
              {item.period}
            </p>
            <h3 className="mt-1 text-lg font-extrabold text-[var(--text)]">{item.title}</h3>
            <p className="text-sm font-semibold text-[var(--dim)]">{item.place}</p>
            <p className="mt-1 max-w-2xl leading-relaxed text-[var(--text)]">{item.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

const VEILLE = [
  {
    theme: "Cybersécurité",
    color: "#fb923c",
    text: "Exemple : suivre les alertes et recommandations de l'ANSSI, les failles critiques (CVE) et les bonnes pratiques de durcissement des serveurs et du pare-feu.",
    sources: "ANSSI (CERT-FR), sites spécialisés sécurité",
  },
  {
    theme: "Cloud & virtualisation",
    color: "#a78bfa",
    text: "Exemple : évolution des hyperviseurs (Proxmox, VMware), conteneurs, sauvegarde et reprise d'activité, hébergement souverain.",
    sources: "Blogs des éditeurs, presse informatique",
  },
  {
    theme: "Réseaux",
    color: "#22d3ee",
    text: "Exemple : Wi-Fi 7, segmentation et Zero Trust, supervision moderne, automatisation de la configuration des équipements.",
    sources: "Constructeurs réseau, communautés techniques",
  },
];

function VeillePage() {
  return (
    <div>
      <SectionTitle kicker="Rubrique 06" title="Veille technologique">
        <p className="mt-2 max-w-2xl text-[var(--dim)]">
          Exemple de démarche à personnaliser : trois thèmes suivis régulièrement, avec des sources identifiées et
          une synthèse réutilisable en stage comme en projet.
        </p>
      </SectionTitle>
      <ul className="grid gap-4 md:grid-cols-3">
        {VEILLE.map((item) => (
          <li
            key={item.theme}
            className="rounded-2xl border bg-[var(--surface)] p-5"
            style={{ borderColor: "var(--border)", borderTop: `4px solid ${item.color}` }}
          >
            <h3 className="text-lg font-extrabold text-[var(--text)]">{item.theme}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">{item.text}</p>
            <p className="mono mt-3 text-[11px] text-[var(--dim)]">Sources : {item.sources}</p>
          </li>
        ))}
      </ul>
      <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <h3 className="font-extrabold text-[var(--text)]">Ma méthode (exemple)</h3>
        <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[var(--text)]">
          <li>Collecter : flux RSS et alertes sur les thèmes ci-dessus, une fois par semaine.</li>
          <li>Trier : ne garder que ce qui touche aux systèmes, réseaux et à la sécurité.</li>
          <li>Synthétiser : une fiche courte par sujet (quoi, pourquoi, impact pour une PME).</li>
          <li>Partager : réutiliser ces fiches dans les projets et les stages.</li>
        </ol>
      </div>
    </div>
  );
}

function ContactPage({ data }: { data: Portfolio }) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  const email = data.profile.email;
  return (
    <div>
      <SectionTitle kicker="Rubrique 07" title="Contact" />
      <div className="max-w-xl rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
        <p className="text-lg font-extrabold text-[var(--text)]">{data.profile.name}</p>
        <p className="mono mt-1 text-xs font-bold tracking-wide text-[var(--dim)] uppercase">{data.profile.role}</p>
        <p className="mt-3 text-[var(--text)]">
          {data.profile.school}
          {data.profile.city ? ` · ${data.profile.city}` : ""}
        </p>
        {email && (
          <>
            <p className="mono mt-4 text-sm break-all text-[var(--text)]">{email}</p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href={`mailto:${email}?subject=${encodeURIComponent("Portfolio BTS SIO SISR")}`}
                className="mono inline-flex min-h-10 items-center rounded-lg px-5 py-2.5 font-bold"
                style={{ background: "var(--accent)", color: "var(--on-accent)" }}
              >
                Envoyer un e-mail
              </a>
              <button
                type="button"
                className="mono rounded-lg border border-[var(--border)] px-5 py-2.5 font-bold text-[var(--text)]"
                onClick={() => {
                  setCopyError("");
                  navigator.clipboard
                    .writeText(email)
                    .then(() => setCopied(true))
                    .catch(() => setCopyError("Copie impossible sur cet appareil : recopie l'adresse ci-dessus."));
                }}
              >
                {copied ? "Adresse copiée ✓" : "Copier l'adresse"}
              </button>
            </div>
            {copyError && (
              <p role="alert" className="mt-2 text-sm text-red-500">{copyError}</p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Tout télécharger : code + documents en une archive ZIP ---------- */

function DownloadAllModal({ data, onClose }: { data: Portfolio; onClose: () => void }) {
  const [busy, setBusy] = useState<ArchiveMode | null>(null);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const documents = data.projects.flatMap((p) => p.documents);
  const documentsSize = documents.reduce((n, d) => n + d.sizeBytes, 0);

  async function download(mode: ArchiveMode) {
    setBusy(mode);
    setError("");
    setDone("");
    setProgress("Préparation de l'archive…");
    try {
      const result = await buildPortfolioArchive(data, {
        mode,
        sourceFiles: SOURCE_FILES,
        competencyMeta: Object.fromEntries(
          COMPETENCIES.map((c) => [c.code, { label: c.label, color: c.color }]),
        ),
        levelLabels: Object.fromEntries(LEVELS.map((l) => [l.value, l.label])),
        onProgress: setProgress,
      });
      saveBlob(result.blob, result.fileName);
      setDone(
        `Archive « ${result.fileName} » téléchargée (${formatSize(result.blob.size)}) : ` +
          [
            result.codeFileCount > 0 ? `${result.codeFileCount} fichiers de code` : "",
            mode !== "code"
              ? `${result.documentCount} document${result.documentCount > 1 ? "s" : ""}`
              : "",
            "données JSON",
            mode !== "code" ? "version HTML hors ligne" : "",
          ]
            .filter(Boolean)
            .join(", ") +
          ".",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "La création de l'archive a échoué. Réessaie.");
    } finally {
      setBusy(null);
      setProgress("");
    }
  }

  const contents: Array<{ title: string; detail: string }> = [
    {
      title: `Code source complet (${SOURCE_FILES.length} fichiers)`,
      detail:
        "Interface React/TypeScript, actions serveur, schéma et migrations de la base de données — le code actuel du site, tel qu'il tourne ici.",
    },
    {
      title: `Tes documents (${documents.length} fichier${documents.length > 1 ? "s" : ""}${documents.length > 0 ? `, ${formatSize(documentsSize)}` : ""})`,
      detail:
        documents.length > 0
          ? "Toutes les preuves téléversées dans tes projets, dans leur format d'origine, rangées par compétence C1.1 à C1.6 puis par projet."
          : "Aucun document téléversé pour l'instant : le dossier documents/ sera créé dès que tu ajouteras des preuves à tes projets.",
    },
    {
      title: "Version HTML hors ligne + données JSON",
      detail:
        "Un portfolio.html lisible dans n'importe quel navigateur (liens vers tes documents inclus) et un fichier JSON avec toutes tes données.",
    },
  ];

  return (
    <Modal title="Tout télécharger : code + documents" onClose={onClose}>
      <p className="text-[var(--text)]">
        Une seule archive ZIP avec tout ton portfolio, générée sur ton appareil au moment du
        téléchargement — donc toujours à jour avec tes derniers documents.
      </p>
      <ul className="mt-4 space-y-3">
        {contents.map((item) => (
          <li
            key={item.title}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <p className="font-bold text-[var(--text)]">{item.title}</p>
            <p className="mt-1 text-sm text-[var(--dim)]">{item.detail}</p>
          </li>
        ))}
      </ul>

      <button
        type="button"
        disabled={busy !== null}
        onClick={() => void download("tout")}
        className="mono mt-5 w-full rounded-lg px-4 py-3 font-bold disabled:opacity-60"
        style={{ background: "var(--accent)", color: "var(--on-accent)" }}
      >
        {busy === "tout"
          ? "Création de l'archive…"
          : "↓ Télécharger tout (code + documents) en ZIP"}
      </button>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void download("code")}
          className="mono rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-bold text-[var(--text)] disabled:opacity-60"
        >
          {busy === "code" ? "Création…" : "Code seulement"}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => void download("documents")}
          className="mono rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5 text-sm font-bold text-[var(--text)] disabled:opacity-60"
        >
          {busy === "documents" ? "Création…" : "Documents seulement"}
        </button>
      </div>

      {progress && (
        <p role="status" className="mono mt-4 text-xs text-[var(--dim)]">
          {progress}
        </p>
      )}
      {done && (
        <p role="status" className="mt-4 text-sm font-semibold text-[var(--text)]">
          {done}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-500">
          {error}
        </p>
      )}
      <p className="mt-4 text-sm text-[var(--dim)]">
        Garde cette archive comme sauvegarde. Avant de transmettre tes documents au jury,
        vérifie qu'ils ne contiennent ni mots de passe, ni IP publiques, ni données non
        anonymisées.
      </p>
    </Modal>
  );
}

/* ---------- Coquille : navigation en haut, une page par rubrique ---------- */

function pageFromHash(): PageId {
  const hash = window.location.hash.replace("#", "");
  return PAGES.some((p) => p.id === hash) ? (hash as PageId) : "accueil";
}

export function App() {
  const [page, setPage] = useState<PageId>(() => pageFromHash());
  const [personalizing, setPersonalizing] = useState(false);
  const [downloadingAll, setDownloadingAll] = useState(false);

  const portfolio = useQuery({
    queryKey: ["portfolio"],
    queryFn: () => api.getPortfolio({}),
  });

  useEffect(() => {
    const onHash = () => setPage(pageFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  function go(next: PageId) {
    setPage(next);
    window.history.replaceState(null, "", `#${next}`);
  }

  // Revenir en haut à chaque changement de rubrique, quel que soit
  // l'élément qui défile dans la coquille Muse.
  useEffect(() => {
    window.scrollTo({ top: 0 });
    document.scrollingElement?.scrollTo({ top: 0 });
    document.querySelector(".hatch-space-root")?.scrollTo({ top: 0 });
  }, [page]);

  const data = portfolio.data;

  return (
    <div className="min-h-screen">
      <header
        className="sticky top-0 z-40 border-b pt-safe"
        style={{ background: "var(--panel)", borderColor: "var(--panel-border)" }}
      >
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 pt-3 pb-2">
          <button
            type="button"
            onClick={() => go("accueil")}
            aria-label="Retour à l'accueil du portfolio"
            className="mono flex items-center gap-2 text-left text-sm font-extrabold tracking-wide whitespace-nowrap"
            style={{ color: "var(--panel-text)" }}
          >
            <span aria-hidden="true" className="flex gap-1">
              {COMPETENCIES.map((c) => (
                <span key={c.code} className="h-3.5 w-1.5 rounded-full" style={{ background: c.color }} />
              ))}
            </span>
            BTS SIO · SISR
          </button>
          <span
            className="mono ml-auto hidden rounded-full border px-2.5 py-1 text-[10px] font-bold tracking-wider uppercase sm:inline-block"
            style={{ borderColor: "var(--panel-border)", color: "var(--panel-dim)" }}
          >
            Exemple à personnaliser
          </span>
          <button
            type="button"
            onClick={() => setDownloadingAll(true)}
            disabled={!data}
            aria-label="Télécharger tout le portfolio : code source et documents"
            className="mono ml-auto rounded-lg border px-3.5 py-2 text-xs font-bold whitespace-nowrap disabled:opacity-50 sm:ml-0"
            style={{ borderColor: "#22d3ee", color: "#22d3ee" }}
          >
            ↓ Tout télécharger
          </button>
          <button
            type="button"
            onClick={() => setPersonalizing(true)}
            disabled={!data}
            className="mono rounded-lg px-3.5 py-2 text-xs font-bold whitespace-nowrap disabled:opacity-50"
            style={{ background: "#22d3ee", color: "#06222b" }}
          >
            Personnaliser
          </button>
        </div>
        <nav aria-label="Rubriques du portfolio" className="mx-auto max-w-6xl px-2 pb-2">
          <ul className="flex flex-wrap gap-1">
            {PAGES.map((p, i) => {
              const active = page === p.id;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => go(p.id)}
                    aria-current={active ? "page" : undefined}
                    className="mono rounded-lg px-3 py-2 text-xs font-bold whitespace-nowrap"
                    style={
                      active
                        ? { background: "#22d3ee", color: "#06222b" }
                        : { color: "var(--panel-dim)" }
                    }
                  >
                    <span aria-hidden="true" className="mr-1.5 opacity-70">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {p.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 pb-safe">
        {portfolio.isPending && (
          <p role="status" className="mono py-16 text-center text-sm text-[var(--dim)]">
            Chargement du portfolio…
          </p>
        )}
        {portfolio.isError && (
          <div className="py-16 text-center">
            <p role="alert" className="font-semibold text-[var(--text)]">
              Le portfolio n'a pas pu être chargé.
            </p>
            <button
              type="button"
              onClick={() => void portfolio.refetch()}
              className="mono mt-4 rounded-lg px-4 py-2 font-bold"
              style={{ background: "var(--accent)", color: "var(--on-accent)" }}
            >
              Réessayer
            </button>
          </div>
        )}
        {data && page === "accueil" && (
          <HomePage data={data} go={go} onDownloadAll={() => setDownloadingAll(true)} />
        )}
        {data && page === "profil" && <ProfilePage data={data} />}
        {data && page === "competences" && <SkillsPage data={data} />}
        {data && page === "projets" && <ProjectsPage data={data} />}
        {data && page === "parcours" && <ParcoursPage />}
        {data && page === "veille" && <VeillePage />}
        {data && page === "contact" && <ContactPage data={data} />}
      </main>

      <footer className="mx-auto max-w-6xl px-4 pb-10">
        <p className="mono border-t border-[var(--border)] pt-4 text-[11px] tracking-wide text-[var(--dim)]">
          {data ? `${data.profile.name} · ` : ""}Portfolio BTS SIO option SISR — bloc 1, compétences C1.1 à C1.6
        </p>
      </footer>

      {personalizing && data && (
        <Modal title="Personnaliser mon portfolio" onClose={() => setPersonalizing(false)}>
          <ProfileForm profile={data.profile} onDone={() => setPersonalizing(false)} />
        </Modal>
      )}
      {downloadingAll && data && (
        <DownloadAllModal data={data} onClose={() => setDownloadingAll(false)} />
      )}
    </div>
  );
}
