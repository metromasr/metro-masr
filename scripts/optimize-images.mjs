// Shrink the pictures the site serves. Each photo gets a 640px-wide copy next
// to it (what a phone downloads) and the original is capped at 1280px, so a
// 1 MB source photo stops reaching phones. Idempotent: a picture that already
// has its -640 copy is skipped, so a run only touches what just arrived.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, renameSync, statSync } from "node:fs";
import path from "node:path";

const DIRS = ["public/wire/img", "public/img"];
const FULL_MAX = 1280;
const FULL_QUALITY = 80;
const SMALL_WIDTH = 640;
const SMALL_QUALITY = 78;

function tool() {
  for (const candidate of ["magick", "convert"]) {
    try {
      execFileSync(candidate, ["-version"], { stdio: "ignore" });
      return candidate;
    } catch {
      /* try the next one */
    }
  }
  return null;
}

function dimensions(bin, file) {
  try {
    const out = execFileSync(bin, ["identify", "-format", "%w %h", file], { encoding: "utf8" });
    const [w, h] = out.trim().split(/\s+/).map(Number);
    return { w, h };
  } catch {
    return null;
  }
}

const bin = tool();
if (!bin) {
  console.log("no ImageMagick on this machine - leaving pictures as they are");
  process.exit(0);
}

let touched = 0;
let saved = 0;
let seen = 0;

for (const dir of DIRS) {
  if (!existsSync(dir)) continue;
  for (const name of readdirSync(dir)) {
    if (!/\.jpe?g$/i.test(name)) continue;
    if (/-640\.jpg$/i.test(name)) continue;
    const file = path.join(dir, name);
    const small = file.replace(/\.jpe?g$/i, "-640.jpg");
    const src = statSync(file);
    seen += 1;
    if (existsSync(small) && statSync(small).mtimeMs >= src.mtimeMs) continue;

    const before = src.size;
    const dim = dimensions(bin, file);

    // the phone copy
    const smallArgs = [file, "-auto-orient", "-resize", `${SMALL_WIDTH}x>`, "-strip", "-interlace", "Plane", "-quality", String(SMALL_QUALITY), small];
    try {
      execFileSync(bin, smallArgs, { stdio: "ignore" });
    } catch (err) {
      console.log("skip", file, String(err).slice(0, 80));
      continue;
    }

    // cap the full size when it is bigger than a screen needs
    if (dim && dim.w > FULL_MAX) {
      const tmp = `${file}.tmp.jpg`;
      try {
        execFileSync(bin, [file, "-auto-orient", "-resize", `${FULL_MAX}x>`, "-strip", "-interlace", "Plane", "-quality", String(FULL_QUALITY), tmp], { stdio: "ignore" });
        renameSync(tmp, file);
      } catch {
        /* keep the original */
      }
    } else if (before > 220_000) {
      const tmp = `${file}.tmp.jpg`;
      try {
        execFileSync(bin, [file, "-strip", "-interlace", "Plane", "-quality", String(FULL_QUALITY), tmp], { stdio: "ignore" });
        renameSync(tmp, file);
      } catch {
        /* keep the original */
      }
    }

    const after = statSync(file).size + statSync(small).size;
    saved += Math.max(0, before - statSync(file).size);
    touched += 1;
    if (touched <= 5) console.log(`${file}: ${(before / 1024).toFixed(0)}KB -> ${(statSync(file).size / 1024).toFixed(0)}KB (+ ${(statSync(small).size / 1024).toFixed(0)}KB small)`);
    void after;
  }
}

console.log(`pictures: ${seen} seen, ${touched} optimised, ${(saved / 1e6).toFixed(1)} MB removed from the full-size set`);
