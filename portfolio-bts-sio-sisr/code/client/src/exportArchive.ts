// Export « tout télécharger » : construit, directement dans le navigateur,
// une archive ZIP contenant le code source du portfolio, les documents
// téléversés dans chaque projet, une version HTML lisible hors ligne et
// les données au format JSON.
//
// Le ZIP est écrit à la main (méthode « store », sans compression) pour ne
// dépendre d'aucune bibliothèque externe : les documents (PDF, images…)
// sont déjà compressés, et le code source ne pèse que quelques dizaines
// de kilo-octets.

export type ArchiveMode = "tout" | "code" | "documents";

export interface ArchiveDocument {
  fileName: string;
  contentType: string;
  sizeBytes: number;
  url: string;
  createdAt: string;
}

export interface ArchiveProject {
  id: number;
  title: string;
  competency: string;
  period: string;
  context: string;
  description: string;
  technologies: string;
  documents: ArchiveDocument[];
}

export interface ArchiveData {
  profile: {
    name: string;
    role: string;
    city: string;
    email: string;
    school: string;
    tagline: string;
    about: string;
  };
  skills: Array<{ name: string; detail: string; level: string }>;
  projects: ArchiveProject[];
}

export interface ArchiveOptions {
  mode: ArchiveMode;
  sourceFiles: Array<{ path: string; content: string }>;
  competencyMeta: Record<string, { label: string; color: string }>;
  levelLabels: Record<string, string>;
  onProgress?: (message: string) => void;
}

export interface ArchiveResult {
  blob: Blob;
  fileName: string;
  documentCount: number;
  codeFileCount: number;
}

const ROOT = "portfolio-bts-sio-sisr";

/* ---------- Écriture ZIP (store, noms UTF-8) ---------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(data: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc = (crc >>> 8) ^ (CRC_TABLE[(crc ^ byte) & 0xff] ?? 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

interface ZipEntry {
  path: string;
  data: Uint8Array;
}

function createZipBlob(entries: ZipEntry[]): Blob {
  const encoder = new TextEncoder();
  const now = new Date();
  const dosTime =
    (now.getHours() << 11) | (now.getMinutes() << 5) | Math.floor(now.getSeconds() / 2);
  const dosDate =
    ((Math.max(1980, now.getFullYear()) - 1980) << 9) |
    ((now.getMonth() + 1) << 5) |
    now.getDate();

  const localChunks: BlobPart[] = [];
  const centralChunks: BlobPart[] = [];
  let offset = 0;
  let centralSize = 0;

  for (const entry of entries) {
    const nameBytes = encoder.encode(entry.path);
    const crc = crc32(entry.data);
    const size = entry.data.length;

    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true); // signature en-tête local
    local.setUint16(4, 20, true); // version nécessaire
    local.setUint16(6, 0x0800, true); // drapeau : noms en UTF-8
    local.setUint16(8, 0, true); // méthode 0 = store
    local.setUint16(10, dosTime, true);
    local.setUint16(12, dosDate, true);
    local.setUint32(14, crc, true);
    local.setUint32(18, size, true); // taille compressée
    local.setUint32(22, size, true); // taille originale
    local.setUint16(26, nameBytes.length, true);
    local.setUint16(28, 0, true); // pas de champ extra
    localChunks.push(local.buffer, nameBytes, entry.data);

    const central = new DataView(new ArrayBuffer(46));
    central.setUint32(0, 0x02014b50, true); // signature répertoire central
    central.setUint16(4, 20, true); // version d'origine
    central.setUint16(6, 20, true); // version nécessaire
    central.setUint16(8, 0x0800, true);
    central.setUint16(10, 0, true);
    central.setUint16(12, dosTime, true);
    central.setUint16(14, dosDate, true);
    central.setUint32(16, crc, true);
    central.setUint32(20, size, true);
    central.setUint32(24, size, true);
    central.setUint16(28, nameBytes.length, true);
    // 30..41 : extra, commentaire, disque, attributs internes = 0
    central.setUint32(38, 0, true); // attributs externes
    central.setUint32(42, offset, true); // position de l'en-tête local
    centralChunks.push(central.buffer, nameBytes);
    centralSize += 46 + nameBytes.length;

    offset += 30 + nameBytes.length + size;
  }

  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); // signature fin de répertoire
  end.setUint16(8, entries.length, true);
  end.setUint16(10, entries.length, true);
  end.setUint32(12, centralSize, true);
  end.setUint32(16, offset, true);

  return new Blob([...localChunks, ...centralChunks, end.buffer], {
    type: "application/zip",
  });
}

/* ---------- Noms de fichiers sûrs et sans doublons ---------- */

function sanitizeSegment(name: string, fallback: string): string {
  const cleaned = name
    .replace(/[/\\:*?"<>|\u0000-\u001f]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^[.\s]+|[.\s]+$/g, "")
    .slice(0, 90)
    .trim();
  return cleaned || fallback;
}

function dedupeFileName(fileName: string, used: Set<string>): string {
  if (!used.has(fileName.toLowerCase())) {
    used.add(fileName.toLowerCase());
    return fileName;
  }
  const dot = fileName.lastIndexOf(".");
  const base = dot > 0 ? fileName.slice(0, dot) : fileName;
  const ext = dot > 0 ? fileName.slice(dot) : "";
  let i = 2;
  let candidate = `${base} (${i})${ext}`;
  while (used.has(candidate.toLowerCase())) {
    i += 1;
    candidate = `${base} (${i})${ext}`;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

interface PlacedDocument {
  project: ArchiveProject;
  doc: ArchiveDocument;
  archivePath: string; // relatif à la racine de l'archive
}

function placeDocuments(data: ArchiveData): PlacedDocument[] {
  const placed: PlacedDocument[] = [];
  const folderOwners = new Map<string, number>();
  for (const project of data.projects) {
    let folder = `${project.competency} - ${sanitizeSegment(project.title, "Projet")}`;
    const owner = folderOwners.get(folder.toLowerCase());
    if (owner !== undefined && owner !== project.id) {
      folder = `${folder} (${project.id})`;
    }
    folderOwners.set(folder.toLowerCase(), project.id);
    const usedNames = new Set<string>();
    for (const doc of project.documents) {
      const fileName = dedupeFileName(sanitizeSegment(doc.fileName, "document"), usedNames);
      placed.push({ project, doc, archivePath: `documents/${folder}/${fileName}` });
    }
  }
  return placed;
}

/* ---------- Contenu lisible : HTML autonome, JSON, LISEZ-MOI ---------- */

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function encodePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

function buildStandaloneHtml(
  data: ArchiveData,
  placed: PlacedDocument[],
  options: ArchiveOptions,
): string {
  const { profile } = data;
  const skills = data.skills
    .map(
      (s) =>
        `<li><strong>${escapeHtml(s.name)}</strong>${s.detail ? ` — ${escapeHtml(s.detail)}` : ""} <span class="niveau">${escapeHtml(options.levelLabels[s.level] ?? s.level)}</span></li>`,
    )
    .join("\n");

  const competencyCodes = Object.keys(options.competencyMeta);
  const projectSections = competencyCodes
    .map((code) => {
      const meta = options.competencyMeta[code];
      const projects = data.projects.filter((p) => p.competency === code);
      if (!meta || projects.length === 0) return "";
      const articles = projects
        .map((project) => {
          const docs = placed.filter((p) => p.project.id === project.id);
          const docList =
            docs.length > 0
              ? `<p><strong>Documents :</strong></p><ul>${docs
                  .map(
                    (d) =>
                      `<li><a href="${escapeHtml(encodePath(d.archivePath))}">${escapeHtml(d.doc.fileName)}</a></li>`,
                  )
                  .join("")}</ul>`
              : `<p><em>Aucun document joint.</em></p>`;
          return `<article>
<h4>${escapeHtml(project.title)}</h4>
<p class="meta">${escapeHtml([project.period, project.context].filter(Boolean).join(" · "))}</p>
<p>${escapeHtml(project.description).replace(/\n/g, "<br>")}</p>
${project.technologies ? `<p class="meta">Technologies : ${escapeHtml(project.technologies)}</p>` : ""}
${docList}
</article>`;
        })
        .join("\n");
      return `<section>
<h3><span class="code" style="color:${escapeHtml(meta.color)}">${escapeHtml(code)}</span> — ${escapeHtml(meta.label)}</h3>
${articles}
</section>`;
    })
    .filter(Boolean)
    .join("\n");

  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Portfolio BTS SIO SISR — ${escapeHtml(profile.name)}</title>
<style>
  body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; margin: 0; background: #dfe7f2; color: #101c2e; line-height: 1.55; }
  header { background: #0b1220; color: #e8eef7; padding: 2.5rem 1.25rem; }
  header .contenu, main { max-width: 880px; margin: 0 auto; }
  main { padding: 1.5rem 1.25rem 3rem; }
  h1 { margin: 0 0 .25rem; font-size: 2.2rem; }
  h2 { margin-top: 2.25rem; }
  .role { color: #22d3ee; font-weight: 700; text-transform: uppercase; letter-spacing: .08em; font-size: .85rem; }
  .accroche { font-size: 1.1rem; }
  section, article { background: #f4f8fd; border: 1px solid #b9c9dc; border-radius: 14px; padding: 1rem 1.25rem; margin: 1rem 0; }
  article { background: #fff; }
  .meta { color: #4c6076; font-size: .9rem; }
  .niveau { background: #0b1220; color: #22d3ee; border-radius: 999px; padding: .1rem .6rem; font-size: .8rem; font-weight: 700; }
  a { color: #0369a1; }
  @media print { body { background: #fff; } section, article { break-inside: avoid; } }
</style>
</head>
<body>
<header><div class="contenu">
<p class="role">${escapeHtml(profile.role)}</p>
<h1>${escapeHtml(profile.name)}</h1>
<p class="accroche">${escapeHtml(profile.tagline)}</p>
<p>${escapeHtml([profile.school, profile.city, profile.email].filter(Boolean).join(" · "))}</p>
</div></header>
<main>
<h2>Profil</h2>
<p>${escapeHtml(profile.about).replace(/\n/g, "<br>")}</p>
<h2>Compétences techniques</h2>
<ul>
${skills}
</ul>
<h2>Projets par compétence (bloc 1)</h2>
${projectSections}
<p class="meta">Version hors ligne générée depuis le portfolio BTS SIO option SISR. Les liens vers les documents pointent vers le dossier « documents » de cette archive : garde la structure des dossiers telle quelle.</p>
</main>
</body>
</html>
`;
}

function buildDataJson(
  data: ArchiveData,
  placed: PlacedDocument[],
  options: ArchiveOptions,
): string {
  const payload = {
    exporteLe: new Date().toISOString(),
    profil: data.profile,
    competencesTechniques: data.skills.map((s) => ({
      nom: s.name,
      details: s.detail,
      niveau: options.levelLabels[s.level] ?? s.level,
    })),
    projets: data.projects.map((project) => ({
      titre: project.title,
      competence: project.competency,
      competenceLibelle: options.competencyMeta[project.competency]?.label ?? "",
      periode: project.period,
      contexte: project.context,
      description: project.description,
      technologies: project.technologies,
      documents: placed
        .filter((p) => p.project.id === project.id)
        .map((p) => ({
          nom: p.doc.fileName,
          type: p.doc.contentType,
          tailleOctets: p.doc.sizeBytes,
          ajouteLe: p.doc.createdAt,
          cheminDansArchive:
            options.mode === "code" ? null : p.archivePath,
        })),
    })),
  };
  return `${JSON.stringify(payload, null, 2)}\n`;
}

function buildReadme(
  data: ArchiveData,
  documentCount: number,
  options: ArchiveOptions,
): string {
  const date = new Date().toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const lines = [
    `Portfolio BTS SIO option SISR — ${data.profile.name}`,
    `Archive générée le ${date} depuis le bouton « Tout télécharger » du portfolio.`,
    "",
    "Contenu de cette archive :",
  ];
  if (options.mode !== "code") {
    lines.push(
      "- portfolio.html : version lisible hors ligne du portfolio (profil,",
      "  compétences, projets). Ouvre-la dans un navigateur ; ses liens vers",
      "  les preuves pointent vers le dossier documents/.",
      `- documents/ : les ${documentCount} document(s) téléversé(s) dans les projets,`,
      "  rangés par compétence (C1.1 à C1.6) puis par projet, dans leur format",
      "  d'origine.",
    );
  }
  lines.push(
    "- donnees/portfolio.json : toutes les données du portfolio (profil,",
    "  compétences, projets, liste des documents) au format JSON.",
  );
  if (options.mode !== "documents") {
    lines.push(
      `- code/ : le code source complet du site (${options.sourceFiles.length} fichiers).`,
      "  client/ = interface React + TypeScript (App.tsx contient les pages,",
      "  exportArchive.ts génère cette archive), server/ = actions et schéma",
      "  de la base de données, drizzle/ = migrations SQL.",
      "  Attention : ce code est celui d'une app Muse (il utilise le SDK",
      "  @hatch/space-sdk pour les données et les fichiers téléversés). Il ne",
      "  se déploie pas tel quel sur un hébergeur web classique sans adaptation,",
      "  mais il est entièrement lisible et réutilisable pour apprendre ou",
      "  reconstruire le site avec d'autres outils.",
    );
  }
  lines.push(
    "",
    "Conseils :",
    "- Garde cette archive comme sauvegarde, en plus des originaux de tes preuves.",
    "- Avant de transmettre des documents au jury, vérifie qu'ils ne contiennent",
    "  ni mots de passe, ni adresses IP publiques, ni données personnelles ou",
    "  d'entreprise non anonymisées.",
    "",
  );
  return lines.join("\n");
}

/* ---------- Assemblage de l'archive ---------- */

export async function buildPortfolioArchive(
  data: ArchiveData,
  options: ArchiveOptions,
): Promise<ArchiveResult> {
  const encoder = new TextEncoder();
  const entries: ZipEntry[] = [];
  const placed = placeDocuments(data);
  const includeDocuments = options.mode !== "code";
  const includeCode = options.mode !== "documents";

  if (includeDocuments) {
    let fetched = 0;
    for (const item of placed) {
      options.onProgress?.(
        `Récupération des documents (${fetched + 1}/${placed.length}) : ${item.doc.fileName}`,
      );
      let bytes: Uint8Array;
      try {
        const response = await fetch(item.doc.url);
        if (!response.ok) {
          throw new Error(`réponse ${response.status}`);
        }
        bytes = new Uint8Array(await response.arrayBuffer());
      } catch {
        throw new Error(
          `Impossible de récupérer « ${item.doc.fileName} » : l'archive n'a pas été créée, pour ne pas te donner un paquet incomplet. Réessaie dans un instant.`,
        );
      }
      entries.push({ path: `${ROOT}/${item.archivePath}`, data: bytes });
      fetched += 1;
    }
    entries.push({
      path: `${ROOT}/portfolio.html`,
      data: encoder.encode(buildStandaloneHtml(data, placed, options)),
    });
  }

  if (includeCode) {
    for (const file of options.sourceFiles) {
      entries.push({
        path: `${ROOT}/code/${file.path}`,
        data: encoder.encode(file.content),
      });
    }
  }

  entries.push({
    path: `${ROOT}/donnees/portfolio.json`,
    data: encoder.encode(buildDataJson(data, placed, options)),
  });
  entries.push({
    path: `${ROOT}/LISEZ-MOI.txt`,
    data: encoder.encode(buildReadme(data, placed.length, options)),
  });

  options.onProgress?.("Création de l'archive ZIP…");
  const blob = createZipBlob(entries);
  const today = new Date();
  const stamp = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
  const suffix =
    options.mode === "code" ? "-code" : options.mode === "documents" ? "-documents" : "";
  return {
    blob,
    fileName: `${ROOT}${suffix}-${stamp}.zip`,
    documentCount: includeDocuments ? placed.length : 0,
    codeFileCount: includeCode ? options.sourceFiles.length : 0,
  };
}

export function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
