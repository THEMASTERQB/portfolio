// Client bundle for the space.
//
// Bundling is owned by the SDK so every space produces an identical
// production-mode React bundle. See @hatch/space-sdk/build for the
// canonical Bun.build() configuration (entrypoint, outdir, NODE_ENV
// define, asset naming, tailwind plugin).

import { buildClient } from "@hatch/space-sdk/build";
import { generateSourceSnapshot } from "../scripts/generate-source-snapshot.mjs";

// Rafraîchit la copie texte du code source embarquée pour l'archive
// téléchargeable « code + documents ». En cas d'échec (dossier en lecture
// seule…), on garde la copie déjà présente plutôt que de casser le build.
try {
  generateSourceSnapshot();
} catch {
  // copie existante conservée
}

await buildClient();
