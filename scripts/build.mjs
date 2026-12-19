import { mkdir, cp, access, writeFile } from "node:fs/promises";
import {fileURLToPath} from 'node:url';
import {addNav} from './add-mode-nav.mjs';
import {secureSite} from './secure-site.mjs';
const root = new URL("../", import.meta.url);
for (const f of [
  "vendor/vision_bundle.mjs",
  "vendor/hand_landmarker.task",
  "vendor/wasm/vision_wasm_internal.wasm",
])
  await access(new URL(f, root));
await mkdir(new URL("dist/", root), { recursive: true });
for (const f of ["index.html", "style.css", "dark-theme.css", "posture.html", "posture.css", "gait.html", "gait.css", "dynamic.html", "dynamic.css", "navigation.css", "viewer3d.css", "tapping.html", "tapping.css", "assets", "src", "vendor", "docs"])
  await cp(new URL(f, root), new URL("dist/" + f, root), { recursive: true });
for(const f of ['gait.html','posture.html','dynamic.html','tapping.html'])await addNav(fileURLToPath(new URL('dist/'+f,root)));
await writeFile(new URL("dist/.nojekyll", root), "");
await secureSite(fileURLToPath(new URL('dist/',root)));
console.log("Construction terminée : dist/");
