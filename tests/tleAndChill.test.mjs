import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function loadTsModule(relPath, cache = new Map()) {
  const fullPath = path.resolve(process.cwd(), relPath);
  if (cache.has(fullPath)) return cache.get(fullPath).exports;

  const source = fs.readFileSync(fullPath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
    fileName: fullPath,
  });

  const mod = { exports: {} };
  cache.set(fullPath, mod);

  const localRequire = (specifier) => {
    if (specifier.startsWith(".")) {
      const target = path.resolve(path.dirname(fullPath), specifier + ".ts");
      return loadTsModule(path.relative(process.cwd(), target), cache);
    }
    throw new Error(`Unexpected import: ${specifier}`);
  };

  vm.runInThisContext(`(function(require, module, exports){${outputText}\n})`, {
    filename: fullPath,
  })(localRequire, mod, mod.exports);

  return mod.exports;
}

const {
  clampCrop,
  fitNameToLines,
  getExportDimensions,
  getExportDisabledReason,
  isSoftCrop,
  normalizeHandle,
  normalizeName,
  segmentGraphemes,
  validatePhotoFile,
} = loadTsModule("lib/tleAndChill/utils.ts");

test("normalizeName trims and collapses repeated whitespace", () => {
  assert.equal(normalizeName("  Hrithik   Burnwal \n "), "Hrithik Burnwal");
  assert.equal(normalizeName("   "), "");
});

test("normalizeHandle strips leading @ signs and surrounding whitespace", () => {
  assert.equal(normalizeHandle("  @@@tourist "), "tourist");
  assert.equal(normalizeHandle("@"), "");
  assert.equal(normalizeHandle("   "), "");
});

test("validatePhotoFile accepts valid JPG/PNG/WebP under 10 MB", () => {
  assert.equal(validatePhotoFile({ type: "image/jpeg", size: 1024 }).valid, true);
  assert.equal(validatePhotoFile({ type: "image/png", size: 10 * 1024 * 1024 }).valid, true);
  assert.equal(validatePhotoFile({ type: "image/webp", size: 500000 }).valid, true);
});

test("validatePhotoFile rejects unsupported types, empty, and oversized files", () => {
  assert.equal(validatePhotoFile({ type: "image/gif", size: 1024 }).valid, false);
  assert.equal(validatePhotoFile({ type: "application/pdf", size: 1024 }).valid, false);
  assert.equal(validatePhotoFile({ type: "image/png", size: 0 }).valid, false);
  assert.equal(
    validatePhotoFile({ type: "image/jpeg", size: 10 * 1024 * 1024 + 1 }).valid,
    false
  );
});

test("clampCrop keeps landscape, portrait, and square images edge-covered", () => {
  const land = clampCrop({ width: 2000, height: 1000, x: 9999, y: -9999, z: 1 });
  assert.equal(land.side, 1000);
  assert.equal(land.x, 500);
  assert.equal(land.y, 0);

  const port = clampCrop({ width: 1000, height: 2000, x: -9999, y: 9999, z: 2 });
  assert.equal(port.side, 500);
  assert.equal(port.x, -250);
  assert.equal(port.y, 750);

  const lowZ = clampCrop({ width: 1000, height: 1000, x: 0, y: 0, z: 0.2 });
  assert.equal(lowZ.z, 1);
  const highZ = clampCrop({ width: 1000, height: 1000, x: 0, y: 0, z: 8 });
  assert.equal(highZ.z, 3);
});

test("isSoftCrop flags crops smaller than 626 px", () => {
  assert.equal(isSoftCrop(625), true);
  assert.equal(isSoftCrop(626), false);
  assert.equal(isSoftCrop(1200), false);
});

test("fitNameToLines fits short names on one line and wraps long names cleanly", () => {
  const measure = (text, size) => text.length * size * 0.56;

  const short = fitNameToLines("Hrithik Burnwal", measure);
  assert.ok(short);
  assert.equal(short.lines.length, 1);
  assert.equal(short.lines[0], "Hrithik Burnwal");

  const long = fitNameToLines("Aaravindhan Subramanian Chatterjee", measure);
  assert.ok(long);
  assert.equal(long.lines.length, 2);
  assert.ok(long.size >= 46 && long.size <= 61);

  const tooLong = fitNameToLines("X".repeat(120), measure);
  assert.equal(tooLong, null);
});

test("segmentGraphemes preserves Hindi and Bengali grapheme clusters", () => {
  const hindi = "प्रिया";
  const clusters = segmentGraphemes(hindi);
  assert.equal(clusters.join(""), hindi);
  assert.ok(clusters.length < Array.from(hindi).length);

  const bengali = "শ্রীতমা";
  const bClusters = segmentGraphemes(bengali);
  assert.equal(bClusters.join(""), bengali);
  assert.ok(bClusters.length < Array.from(bengali).length);
});

test("getExportDisabledReason explains every incomplete state", () => {
  assert.equal(
    getExportDisabledReason({ ready: false, busy: false, hasPhoto: false, name: "", validName: true }),
    "Preparing your preview…"
  );
  assert.equal(
    getExportDisabledReason({ ready: true, busy: false, hasPhoto: false, name: "", validName: true }),
    "Add your name and photo to download."
  );
  assert.equal(
    getExportDisabledReason({ ready: true, busy: false, hasPhoto: false, name: "Riya", validName: true }),
    "Add your photo to download."
  );
  assert.equal(
    getExportDisabledReason({ ready: true, busy: false, hasPhoto: true, name: "   ", validName: true }),
    "Add your name to download."
  );
  assert.equal(
    getExportDisabledReason({ ready: true, busy: false, hasPhoto: true, name: "Riya", validName: false }),
    "Shorten your display name to download."
  );
  assert.equal(
    getExportDisabledReason({ ready: true, busy: false, hasPhoto: true, name: "Riya", validName: true }),
    ""
  );
});

test("getExportDimensions matches 4:5 badge and 9:16 story specs", () => {
  assert.deepEqual(getExportDimensions("badge"), {
    width: 1080,
    height: 1350,
    filename: "TLE-Chill-Badge.png",
  });
  assert.deepEqual(getExportDimensions("story"), {
    width: 1080,
    height: 1920,
    filename: "TLE-Chill-Story.png",
  });
});
