// The collector can record a picture before its file exists, which shows up as
// a broken image on the site. Drop any picture whose file is not on disk, so a
// story either has a real picture or no picture at all.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = join(root, "public", "wire", "items.json");
const imgDir = join(root, "public", "wire", "img");

const data = JSON.parse(readFileSync(file, "utf8"));
let dropped = 0;
for (const item of data.items) {
  if (item.image && !existsSync(join(imgDir, `${item.id}.jpg`))) {
    delete item.image;
    delete item.imageCredit;
    delete item.imagePrompt;
    dropped += 1;
  }
}
writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
console.log(
  `prune-missing-images: dropped ${dropped}, ${data.items.filter((i) => i.image).length} stories with a picture`
);
