// Génère client/src/sourceSnapshot.ts : une copie texte de chaque fichier
// source du portfolio, embarquée dans l'app pour que le bouton
// « Tout télécharger » puisse mettre le code complet dans l'archive ZIP.
//
// Lancé automatiquement à chaque build (voir client/build.mjs) afin que
// l'archive contienne toujours le code actuel. Peut aussi être lancé à la
// main : bun scripts/generate-source-snapshot.mjs

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

// Tous les fichiers qui composent le site. sourceSnapshot.ts lui-même est
// représenté par un talon explicatif : il contient une copie de tous les
// autres fichiers, l'inclure en entier reviendrait à doubler l'archive.
const FILES = [
  "space.json",
  "package.json",
  "tsconfig.base.json",
  "client/index.html",
  "client/build.mjs",
  "client/tsconfig.json",
  "client/src/main.tsx",
  "client/src/App.tsx",
  "client/src/api.ts",
  "client/src/exportArchive.ts",
  "client/src/sourceSnapshot.ts",
  "client/src/theme.css",
  "client/src/globals.d.ts",
  "server/tsconfig.json",
  "server/src/actions.ts",
  "server/src/schema.ts",
  "drizzle/0001_initial.sql",
  "drizzle/0002_portfolio_projects_documents.sql",
  "scripts/generate-source-snapshot.mjs",
];

const SNAPSHOT_STUB = `// Fichier généré automatiquement à chaque build par
// scripts/generate-source-snapshot.mjs : il contient une copie texte de
// chaque fichier source du portfolio, pour que le bouton
// « Tout télécharger » puisse inclure le code complet dans l'archive ZIP.
// Dans l'archive, ce fichier est remplacé par ce talon (sinon il
// contiendrait une copie de tout le code, lui-même compris). Le vrai
// fichier est régénéré au prochain build : ne le modifie pas à la main.

export const SOURCE_FILES: Array<{ path: string; content: string }> = [];
`;

export function generateSourceSnapshot() {
  const entries = FILES.map((path) => ({
    path,
    content:
      path === "client/src/sourceSnapshot.ts"
        ? SNAPSHOT_STUB
        : readFileSync(join(root, path), "utf8"),
  }));
  const output = `// Fichier généré automatiquement par scripts/generate-source-snapshot.mjs
// (lancé à chaque build). Ne pas modifier à la main : il contient une
// copie texte de chaque fichier source, embarquée pour l'archive
// téléchargeable « code + documents ».

export const SOURCE_FILES: Array<{ path: string; content: string }> = ${JSON.stringify(entries, null, 2)};
`;
  writeFileSync(join(root, "client/src/sourceSnapshot.ts"), output);
}

if (import.meta.main) {
  generateSourceSnapshot();
  console.log("client/src/sourceSnapshot.ts régénéré.");
}
