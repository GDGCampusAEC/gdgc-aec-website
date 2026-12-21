import { TLE_CHILL_CONFIG } from "./config";

export interface CropCoords {
  width: number;
  height: number;
  x: number;
  y: number;
  z: number;
}

export interface ClampedCrop {
  x: number;
  y: number;
  z: number;
  side: number;
  maxOffsetX: number;
  maxOffsetY: number;
}

export interface FittedName {
  lines: string[];
  size: number;
}

export interface FileValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Collapses repeated whitespace and trims a participant display name.
 */
export function normalizeName(raw: string): string {
  return String(raw ?? "").trim().replace(/\s+/g, " ");
}

/**
 * Strips leading '@' characters and surrounding whitespace from a handle.
 */
export function normalizeHandle(raw: string): string {
  return String(raw ?? "").trim().replace(/^@+/, "").trim();
}

/**
 * Validates photo MIME type and file size before decoding.
 */
export function validatePhotoFile(file: {
  type?: string;
  size: number;
}): FileValidationResult {
  const accepted = TLE_CHILL_CONFIG.upload.acceptedTypes as readonly string[];
  if (!file.type || !accepted.includes(file.type)) {
    return {
      valid: false,
      error: "Please choose a JPG, PNG or WebP file up to 10 MB.",
    };
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return {
      valid: false,
      error: "This file appears to be empty. Please try another photo.",
    };
  }
  if (file.size > TLE_CHILL_CONFIG.upload.maxBytes) {
    return {
      valid: false,
      error: "Please choose a JPG, PNG or WebP file up to 10 MB.",
    };
  }
  return { valid: true };
}

/**
 * Clamps zoom and pan offsets so the square crop never leaves uncovered edges.
 */
export function clampCrop(input: CropCoords): ClampedCrop {
  const width = Math.max(1, input.width);
  const height = Math.max(1, input.height);
  const z = Math.min(
    TLE_CHILL_CONFIG.upload.maxZoom,
    Math.max(TLE_CHILL_CONFIG.upload.minZoom, Number.isFinite(input.z) ? input.z : 1)
  );
  const side = Math.min(width, height) / z;
  const maxOffsetX = (width - side) / 2;
  const maxOffsetY = (height - side) / 2;
  const rawX = Number.isFinite(input.x) ? input.x : 0;
  const rawY = Number.isFinite(input.y) ? input.y : 0;
  const x = Math.max(-maxOffsetX, Math.min(maxOffsetX, rawX)) || 0;
  const y = Math.max(-maxOffsetY, Math.min(maxOffsetY, rawY)) || 0;
  return { x, y, z, side, maxOffsetX, maxOffsetY };
}

/**
 * Returns true when the cropped square source resolution is below the badge aperture (626 px).
 */
export function isSoftCrop(sourceSide: number): boolean {
  return sourceSide < TLE_CHILL_CONFIG.canvas.frame.size;
}

/**
 * Splits a string into user-perceived grapheme clusters so Indic scripts
 * (Hindi, Bengali, etc.) and emoji are never broken mid-cluster.
 */
export function segmentGraphemes(str: string): string[] {
  if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
    return Array.from(
      new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(str),
      (part) => part.segment
    );
  }
  return Array.from(str);
}

/**
 * Fits a participant name onto 1 line (94–66 px) or 2 balanced lines (61–46 px).
 * Returns null if the name cannot fit legibly within two lines.
 */
export function fitNameToLines(
  rawName: string,
  measureWidth: (text: string, size: number) => number,
  maxWidth = 946
): FittedName | null {
  const str = normalizeName(rawName);
  if (!str) return null;

  for (let size = 94; size >= 66; size -= 2) {
    if (measureWidth(str, size) < maxWidth) {
      return { lines: [str], size };
    }
  }

  const pieces = segmentGraphemes(str);
  let split: [string, string] | null = null;
  let bestScore = Infinity;

  for (let j = 1; j < pieces.length; j++) {
    const a = pieces.slice(0, j).join("").trim();
    const b = pieces.slice(j).join("").trim();
    if (!a || !b) continue;
    const w1 = measureWidth(a, 46);
    const w2 = measureWidth(b, 46);
    if (Math.max(w1, w2) >= maxWidth) continue;
    const isWordBoundary = pieces[j] === " " || pieces[j - 1] === " ";
    const score = Math.abs(w1 - w2) + (isWordBoundary ? 0 : 460);
    if (score < bestScore) {
      bestScore = score;
      split = [a, b];
    }
  }

  if (!split) return null;

  let size = 61;
  while (
    size > 46 &&
    Math.max(measureWidth(split[0], size), measureWidth(split[1], size)) > maxWidth
  ) {
    size--;
  }

  return { lines: split, size };
}

/**
 * Explains why export is disabled, or returns an empty string when ready to download.
 */
export function getExportDisabledReason(params: {
  ready: boolean;
  busy: boolean;
  hasPhoto: boolean;
  name: string;
  validName: boolean;
}): string {
  if (!params.ready || params.busy) return "Preparing your preview…";
  const trimmedName = normalizeName(params.name);
  if (!params.hasPhoto && !trimmedName) {
    return "Add your name and photo to download.";
  }
  if (!params.hasPhoto) return "Add your photo to download.";
  if (!trimmedName) return "Add your name to download.";
  return params.validName ? "" : "Shorten your display name to download.";
}

/**
 * Returns the exact output pixel dimensions for each export format.
 */
export function getExportDimensions(format: "badge" | "story"): {
  width: number;
  height: number;
  filename: string;
} {
  if (format === "story") {
    return {
      width: TLE_CHILL_CONFIG.canvas.storyWidth,
      height: TLE_CHILL_CONFIG.canvas.storyHeight,
      filename: "TLE-Chill-Story.png",
    };
  }
  return {
    width: TLE_CHILL_CONFIG.canvas.badgeWidth,
    height: TLE_CHILL_CONFIG.canvas.badgeHeight,
    filename: "TLE-Chill-Badge.png",
  };
}
