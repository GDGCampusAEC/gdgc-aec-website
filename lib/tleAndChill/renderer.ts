import { TLE_CHILL_CONFIG } from "./config";
import { clampCrop, fitNameToLines, normalizeHandle, normalizeName } from "./utils";

export interface PhotoCropState {
  img: HTMLCanvasElement;
  x: number;
  y: number;
  z: number;
}

export interface BadgeAssets {
  peaks: HTMLImageElement;
  penguin: HTMLImageElement;
  logo: HTMLImageElement;
}

const { colors, fonts, canvas: dims } = TLE_CHILL_CONFIG;
const { frame } = dims;

type Ctx2D = CanvasRenderingContext2D;

function roundRect(
  g: Ctx2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string | CanvasGradient
) {
  g.fillStyle = fill;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fill();
}

function dot(g: Ctx2D, x: number, y: number, r: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}

function linearV(
  g: Ctx2D,
  y1: number,
  y2: number,
  stops: Array<[number, string]>
): CanvasGradient {
  const grad = g.createLinearGradient(0, y1, 0, y2);
  for (const [stop, color] of stops) {
    grad.addColorStop(stop, color);
  }
  return grad;
}

function setFont(
  g: Ctx2D,
  size: number,
  weight: number,
  face: string,
  letterSpacingPx = 0
) {
  g.font = `${weight} ${size}px ${face}`;
  if ("letterSpacing" in g) {
    (g as Ctx2D & { letterSpacing: string }).letterSpacing = `${letterSpacingPx}px`;
  }
}

function drawText(
  g: Ctx2D,
  str: string,
  x: number,
  y: number,
  px: number,
  weight = 600,
  color: string = colors.navy,
  face: string = fonts.sansStack,
  letterSpacingPx = 0,
  align: CanvasTextAlign = "center",
  maxWidth = 1050
) {
  g.save();
  setFont(g, px, weight, face, letterSpacingPx);
  g.fillStyle = color;
  g.textAlign = align;
  g.fillText(str, x, y, maxWidth);
  g.restore();
}

export function drawSnowflake(
  g: Ctx2D,
  x: number,
  y: number,
  r: number,
  opacity = 1,
  color: string = colors.white,
  rotation = 0.13
) {
  g.save();
  g.translate(x, y);
  g.rotate(rotation);
  g.scale(r / 100, r / 100);
  g.globalAlpha = opacity;
  g.lineWidth = 4.2;
  g.lineJoin = "round";
  g.lineCap = "round";
  g.strokeStyle = color;
  g.fillStyle = color;
  const arm = new Path2D(
    "M0 0V-99 M-10-86L0-75 10-86 M-18-74L0-56 18-74 M-23-60L0-39 23-60 M-17-42L0-25 17-42 M-6-92L0-99 6-92 M0-23L20-34 20-11 M0-12L12-21 12-7"
  );
  for (let i = 0; i < 6; i++) {
    g.stroke(arm);
    g.rotate(Math.PI / 3);
  }
  g.restore();
}

function drawCover(
  g: Ctx2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  horizontalAlign = 0.5
) {
  const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
  const sw = w / s;
  const sh = h / s;
  g.drawImage(
    img,
    (img.naturalWidth - sw) * horizontalAlign,
    (img.naturalHeight - sh) / 2,
    sw,
    sh,
    x,
    y,
    w,
    h
  );
}

/**
 * Draws the static frost crystal overlay behind the badge page UI.
 */
export function renderFrostBackdrop(canvas: HTMLCanvasElement) {
  const g = canvas.getContext("2d");
  if (!g) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const scale = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.clearRect(0, 0, w, h);

  const marks: Array<[number, number, number, number]> =
    w <= 920
      ? [
          [0.025, 0.36, 47, 0.8],
          [0.92, 0.25, 27, 0.96],
          [0.94, 0.63, 53, 0.93],
          [0.03, 0.73, 18, 0.94],
        ]
      : [
          [0.017, 0.225, 54, 0.86],
          [0.539, 0.168, 28, 0.85],
          [0.532, 0.545, 51, 0.94],
          [0.98, 0.284, 77, 0.84],
          [0.951, 0.535, 24, 0.98],
          [0.468, 0.906, 25, 0.91],
          [0.056, 0.791, 38, 0.94],
        ];

  marks.forEach(([px, py, r, opacity], idx) => {
    drawSnowflake(
      g,
      w * px,
      h * py,
      r * (w < 1100 ? 0.82 : 1),
      opacity,
      colors.white,
      idx * 1.32 + 0.22
    );
  });

  let seed = 1937;
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const count = w > 920 ? 165 : 68;
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = rand();
    dot(g, x, y, 1 + r ** 3 * 3, `rgba(255,255,255,${0.3 + r * 0.58})`);
  }
}

interface SnowFlake {
  x: number;
  y: number;
  r: number;
  vy: number;
  driftBase: number;
  swayAmp1: number;
  swayFreq1: number;
  swayPhase1: number;
  swayAmp2: number;
  swayFreq2: number;
  swayPhase2: number;
  opacity: number;
  isCrystal: boolean;
  angle: number;
  vAngle: number;
}

/**
 * Starts a slow, organic, non-repetitive snowfall canvas animation behind the page UI.
 * Respects `prefers-reduced-motion` (falls back to static frost) and pauses when hidden.
 */
export function startSnowfallBackdrop(canvas: HTMLCanvasElement): () => void {
  const g = canvas.getContext("2d");
  if (!g) return () => {};

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reducedMotion.matches) {
    renderFrostBackdrop(canvas);
    return () => {};
  }

  let w = window.innerWidth;
  let h = window.innerHeight;
  let dpr = Math.min(2, window.devicePixelRatio || 1);
  let rafId = 0;
  let lastTime = performance.now();
  let elapsed = 0;
  let active = true;

  const randomBetween = (min: number, max: number) =>
    min + Math.random() * (max - min);

  const createFlake = (scatterY: boolean): SnowFlake => {
    const depth = Math.random(); // 0 = far/tiny/slow, 1 = closer/larger/faster
    const isCrystal = depth > 0.88 && Math.random() < 0.35;
    return {
      x: Math.random() * (w + 80) - 40,
      y: scatterY ? Math.random() * (h + 40) - 20 : -randomBetween(8, 36),
      r: isCrystal
        ? randomBetween(6, 13)
        : 0.9 + depth * depth * 3.1,
      vy: 11 + depth * 28 + randomBetween(-2, 3),
      driftBase: randomBetween(-5, 5),
      swayAmp1: randomBetween(8, 26) * (0.5 + depth * 0.7),
      swayFreq1: randomBetween(0.28, 0.75),
      swayPhase1: Math.random() * Math.PI * 2,
      swayAmp2: randomBetween(3, 12),
      swayFreq2: randomBetween(0.75, 1.55),
      swayPhase2: Math.random() * Math.PI * 2,
      opacity: isCrystal
        ? randomBetween(0.45, 0.82)
        : 0.28 + depth * 0.54 + randomBetween(-0.08, 0.08),
      isCrystal,
      angle: Math.random() * Math.PI * 2,
      vAngle: randomBetween(-0.32, 0.32),
    };
  };

  let flakes: SnowFlake[] = [];

  const getStaticMarks = (): Array<[number, number, number, number]> =>
    w <= 920
      ? [
          [0.025, 0.36, 47, 0.76],
          [0.92, 0.25, 27, 0.92],
          [0.94, 0.63, 53, 0.88],
          [0.03, 0.73, 18, 0.9],
        ]
      : [
          [0.017, 0.225, 54, 0.84],
          [0.539, 0.168, 28, 0.82],
          [0.532, 0.545, 51, 0.9],
          [0.98, 0.284, 77, 0.8],
          [0.951, 0.535, 24, 0.94],
          [0.468, 0.906, 25, 0.88],
          [0.056, 0.791, 38, 0.9],
        ];

  const resize = () => {
    w = window.innerWidth;
    h = window.innerHeight;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const targetCount = w > 920 ? 105 : 46;
    if (flakes.length === 0) {
      flakes = Array.from({ length: targetCount }, () => createFlake(true));
    } else if (flakes.length < targetCount) {
      while (flakes.length < targetCount) flakes.push(createFlake(true));
    } else if (flakes.length > targetCount) {
      flakes.length = targetCount;
    }
  };

  resize();

  const drawFrame = (now: number) => {
    if (!active) return;

    if (document.hidden) {
      lastTime = now;
      rafId = requestAnimationFrame(drawFrame);
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;

    g.clearRect(0, 0, w, h);

    // Keep the delicate edge frost crystals anchored in place
    const staticMarks = getStaticMarks();
    staticMarks.forEach(([px, py, r, opacity], idx) => {
      drawSnowflake(
        g,
        w * px,
        h * py,
        r * (w < 1100 ? 0.82 : 1),
        opacity,
        colors.white,
        idx * 1.32 + 0.22
      );
    });

    // Slowly shifting valley breeze so motion feels natural and never loops
    const globalWind =
      Math.sin(elapsed * 0.13) * 6.5 + Math.sin(elapsed * 0.047) * 4.5;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const sway =
        Math.sin(elapsed * f.swayFreq1 + f.swayPhase1) * f.swayAmp1 +
        Math.sin(elapsed * f.swayFreq2 + f.swayPhase2) * f.swayAmp2;

      f.y += f.vy * dt;
      f.x += (globalWind + f.driftBase) * dt;
      const drawX = f.x + sway;

      // Softly fade near top & bottom borders
      let edgeFade = 1;
      if (f.y < 36) edgeFade = Math.max(0, (f.y + 12) / 48);
      else if (f.y > h - 60) edgeFade = Math.max(0, (h - f.y) / 60);

      const alpha = Math.max(0, Math.min(1, f.opacity * edgeFade));

      if (f.isCrystal) {
        f.angle += f.vAngle * dt;
        drawSnowflake(g, drawX, f.y, f.r, alpha, colors.white, f.angle);
      } else {
        dot(g, drawX, f.y, f.r, `rgba(255,255,255,${alpha.toFixed(3)})`);
      }

      // Respawn with fresh randomized parameters so patterns never repeat
      if (f.y > h + 24) {
        flakes[i] = createFlake(false);
      } else if (f.x < -70) {
        f.x = w + 50;
      } else if (f.x > w + 70) {
        f.x = -50;
      }
    }

    rafId = requestAnimationFrame(drawFrame);
  };

  rafId = requestAnimationFrame(drawFrame);
  window.addEventListener("resize", resize);

  return () => {
    active = false;
    cancelAnimationFrame(rafId);
    window.removeEventListener("resize", resize);
  };
}

/**
 * Loads an image element cleanly and waits for decode.
 */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    img
      .decode()
      .then(() => resolve(img))
      .catch(reject);
  });
}

/**
 * Loads local images and font faces before the first card render.
 */
export async function loadBadgeAssets(): Promise<BadgeAssets> {
  const [peaks, penguin, logo] = await Promise.all([
    loadImage(TLE_CHILL_CONFIG.assets.peaks),
    loadImage(TLE_CHILL_CONFIG.assets.penguin),
    loadImage(TLE_CHILL_CONFIG.assets.logo),
    document.fonts?.load(`700 80px "${fonts.displayFamily}"`),
    document.fonts?.load(`600 40px "${fonts.sansFamily}"`),
    document.fonts?.load(`400 36px "${fonts.monoFamily}"`),
  ]);

  return { peaks, penguin, logo };
}

/**
 * Decodes a user-selected File (respecting EXIF orientation when supported)
 * and downsamples it in memory to at most 2800 px on the longest side.
 */
export async function decodeAndDownsamplePhoto(
  file: File
): Promise<HTMLCanvasElement> {
  const maxDim = TLE_CHILL_CONFIG.upload.maxDecodedDimension;

  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, {
        imageOrientation: "from-image",
      });
      try {
        if (!bitmap.width || !bitmap.height) {
          throw new Error("Invalid image dimensions");
        }
        const ratio = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
        const buffer = document.createElement("canvas");
        buffer.width = Math.max(1, Math.round(bitmap.width * ratio));
        buffer.height = Math.max(1, Math.round(bitmap.height * ratio));
        const g = buffer.getContext("2d");
        if (!g) throw new Error("Canvas unavailable");
        g.imageSmoothingQuality = "high";
        g.drawImage(bitmap, 0, 0, buffer.width, buffer.height);
        return buffer;
      } finally {
        bitmap.close();
      }
    } catch {
      // Fall back to HTMLImageElement decode for browsers that reject options
    }
  }

  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    if (!img.naturalWidth || !img.naturalHeight) {
      throw new Error("Invalid image dimensions");
    }
    const ratio = Math.min(
      1,
      maxDim / Math.max(img.naturalWidth, img.naturalHeight)
    );
    const buffer = document.createElement("canvas");
    buffer.width = Math.max(1, Math.round(img.naturalWidth * ratio));
    buffer.height = Math.max(1, Math.round(img.naturalHeight * ratio));
    const g = buffer.getContext("2d");
    if (!g) throw new Error("Canvas unavailable");
    g.imageSmoothingQuality = "high";
    g.drawImage(img, 0, 0, buffer.width, buffer.height);
    return buffer;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/**
 * Draws a cropped square portrait (or default red-scarf penguin).
 */
export function drawSquarePhoto(
  g: Ctx2D,
  state: PhotoCropState | null,
  penguin: HTMLImageElement,
  x: number,
  y: number,
  size: number
) {
  if (!state) {
    drawCover(g, penguin, x, y, size, size);
    return;
  }
  const clamped = clampCrop({
    width: state.img.width,
    height: state.img.height,
    x: state.x,
    y: state.y,
    z: state.z,
  });
  state.x = clamped.x;
  state.y = clamped.y;
  state.z = clamped.z;

  roundRect(g, x, y, size, size, 0, "#daeefe");
  g.drawImage(
    state.img,
    (state.img.width - clamped.side) / 2 - clamped.x,
    (state.img.height - clamped.side) / 2 - clamped.y,
    clamped.side,
    clamped.side,
    x,
    y,
    size,
    size
  );
}

/**
 * Builds the static 1080 × 1350 base card layer (backdrop, logo, title, frame rim, footer).
 */
export function buildBaseCardCanvas(assets: BadgeAssets): HTMLCanvasElement {
  const base = document.createElement("canvas");
  base.width = dims.badgeWidth;
  base.height = dims.badgeHeight;
  const g = base.getContext("2d");
  if (!g) return base;

  g.imageSmoothingQuality = "high";
  roundRect(g, 0, 0, 1080, 1350, 0, colors.white);
  g.drawImage(assets.peaks, 0, 95, 1080, 900);
  roundRect(
    g,
    0,
    90,
    1080,
    940,
    0,
    linearV(g, 90, 1030, [
      [0, "#f8fdff"],
      [0.22, "#eaf8ffbc"],
      [0.47, "#c4e5ff44"],
      [0.7, "#c1e4ff18"],
      [0.84, "#f0f9ff9c"],
      [0.97, "#ffffff"],
      [1, "#ffffff"],
    ])
  );
  roundRect(g, 0, 0, 1080, 96, 0, "#f8fdff");

  for (let i = 0; i < 55; i++) {
    dot(
      g,
      (i * 607 + 74) % 1080,
      150 + ((i * i * 97) % 711),
      2 + (i % 5),
      "#ffffffbb"
    );
  }

  drawSnowflake(g, 69, 299, 83, 0.91, colors.white, 0.15);
  drawSnowflake(g, 982, 398, 115, 0.95, colors.white, 0.35);
  drawSnowflake(g, 145, 553, 49, 0.93, colors.white, -0.2);
  drawSnowflake(g, 967, 750, 36, 0.93, colors.white, 0.13);
  drawSnowflake(g, 842, 87, 44, 0.63, colors.white, 0.22);

  // Lanyard slot
  roundRect(
    g,
    434,
    28,
    212,
    34,
    17,
    linearV(g, 28, 63, [
      [0, "#668caa"],
      [0.22, "#91b8d6"],
      [0.95, "#b8d9f0"],
      [1, colors.white],
    ])
  );

  // GDG mark + chapter name
  const label = TLE_CHILL_CONFIG.chapterName;
  setFont(g, 43, 620, fonts.sansStack, -1.1);
  const left = (1080 - g.measureText(label).width - 122) / 2;
  g.drawImage(assets.logo, left, 101, 102, 52.65);
  drawText(g, label, left + 122, 143, 43, 620, colors.navy, fonts.sansStack, -1.1, "left");

  // Event title with cobalt ampersand
  const parts: Array<[string, string]> = [
    ["TLE", colors.navy],
    [" & ", colors.blue],
    ["Chill", colors.navy],
  ];
  setFont(g, 137, 700, fonts.displayStack, -5.2);
  let xpos =
    (1080 - parts.reduce((sum, [str]) => sum + g.measureText(str).width, 0)) / 2;
  for (const [str, color] of parts) {
    drawText(g, str, xpos, 276, 137, 700, color, fonts.displayStack, -5.2, "left");
    xpos += g.measureText(str).width;
  }

  // White portrait rim with soft shadow
  g.save();
  g.shadowColor = "#0a437644";
  g.shadowBlur = 30;
  g.shadowOffsetY = 13;
  roundRect(g, frame.x - 12, frame.y - 12, 650, 650, 58, colors.white);
  g.restore();

  // Perforated divider + side notches
  g.save();
  g.strokeStyle = "#aec7de";
  g.lineWidth = 3;
  g.setLineDash([12, 10]);
  g.beginPath();
  g.moveTo(24, 1179);
  g.lineTo(1056, 1179);
  g.stroke();
  g.restore();
  for (const x of [0, 1080]) {
    dot(g, x, 1179, 24, "#cce5f8");
  }

  // Aligned date & venue info blocks
  roundRect(g, 486, 1217, 2, 85, 1, "#c7dced");
  g.save();
  g.lineCap = "round";
  g.lineJoin = "round";
  g.lineWidth = 4.5;
  g.strokeStyle = colors.blue;
  g.stroke(
    new Path2D(
      "M67 1242h41q6 0 6 6v36q0 6-6 6H67q-6 0-6-6v-36q0-6 6-6M61 1256h53M74 1234v14m25-14v14M75 1267h2m10 0h2m10 0h2m-26 10h2m10 0h2"
    )
  );
  g.stroke(
    new Path2D(
      "M563 1292Q537 1265 537 1254a26 26 0 1 1 52 0Q589 1265 563 1292Z"
    )
  );
  g.beginPath();
  g.arc(563, 1254, 9, 0, Math.PI * 2);
  g.stroke();
  g.restore();

  drawText(
    g,
    TLE_CHILL_CONFIG.dateShort,
    142,
    1253,
    48,
    720,
    colors.navy,
    fonts.sansStack,
    -1.8,
    "left",
    320
  );
  drawText(
    g,
    TLE_CHILL_CONFIG.timeRange,
    143,
    1303,
    37,
    540,
    colors.slate,
    fonts.sansStack,
    -0.3,
    "left",
    320
  );
  drawText(
    g,
    TLE_CHILL_CONFIG.venueShortTop,
    615,
    1253,
    48,
    720,
    colors.navy,
    fonts.sansStack,
    -1.8,
    "left",
    427
  );
  drawText(
    g,
    TLE_CHILL_CONFIG.venueShortBottom,
    615,
    1303,
    37,
    540,
    colors.slate,
    fonts.sansStack,
    -0.5,
    "left",
    427
  );

  return base;
}

/**
 * Draws the full 1080 × 1350 participant badge card and returns whether the name fits.
 */
export function renderBadgeCanvas(
  canvas: HTMLCanvasElement,
  base: HTMLCanvasElement,
  assets: BadgeAssets,
  photo: PhotoCropState | null,
  rawName: string,
  rawHandle: string
): { validName: boolean; ariaLabel: string } {
  const c = canvas.getContext("2d");
  if (!c) return { validName: true, ariaLabel: "TLE & Chill badge preview" };

  c.drawImage(base, 0, 0);
  c.save();
  c.imageSmoothingQuality = "high";
  c.beginPath();
  c.roundRect(frame.x, frame.y, frame.size, frame.size, frame.radius);
  c.clip();
  drawSquarePhoto(c, photo, assets.penguin, frame.x, frame.y, frame.size);
  c.restore();

  // Cobalt PARTICIPANT pill
  c.save();
  c.shadowColor = "#174cab44";
  c.shadowBlur = 13;
  c.shadowOffsetY = 7;
  roundRect(
    c,
    332,
    904,
    416,
    78,
    39,
    linearV(c, 904, 982, [
      [0, "#206feb"],
      [1, "#0b51cd"],
    ])
  );
  c.restore();
  drawSnowflake(c, 380, 943, 19, 1, colors.white, 0);
  drawSnowflake(c, 700, 943, 19, 1, colors.white, 0);
  drawText(c, "PARTICIPANT", 540, 956, 35, 700, colors.white, fonts.sansStack, 4, "center", 268);

  const name = normalizeName(rawName);
  const handle = normalizeHandle(rawHandle);
  const displayName = name || "Your name";

  const fitted = fitNameToLines(displayName, (txt, sz) => {
    setFont(c, sz, 720, fonts.sansStack, -sz * 0.041);
    return c.measureText(txt).width;
  });

  const validName = Boolean(fitted);
  const { lines, size } = fitted || { lines: ["Your name"], size: 92 };

  if (lines.length === 1) {
    drawText(
      c,
      lines[0],
      540,
      (handle ? 1046 : 1075) + size * 0.34,
      size,
      720,
      colors.navy,
      fonts.sansStack,
      -size * 0.041
    );
  } else {
    const shift = handle ? 0 : 19;
    drawText(
      c,
      lines[0],
      540,
      1042 + shift,
      size,
      720,
      colors.navy,
      fonts.sansStack,
      -size * 0.041
    );
    drawText(
      c,
      lines[1],
      540,
      1104 + shift,
      size,
      720,
      colors.navy,
      fonts.sansStack,
      -size * 0.041
    );
  }

  if (handle) {
    drawText(
      c,
      `@${handle}`,
      540,
      1149,
      41,
      400,
      colors.blue,
      fonts.monoStack,
      -0.6,
      "center",
      910
    );
  }

  return {
    validName,
    ariaLabel: `TLE & Chill, ${displayName}${handle ? `, @${handle}` : ""}, participant. For sharing only.`,
  };
}

/**
 * Composes the 1080 × 1920 vertical Story export using the exact rendered 1080 × 1350 card.
 */
export function renderStoryCanvas(
  badgeCanvas: HTMLCanvasElement,
  assets: BadgeAssets
): HTMLCanvasElement {
  const out = document.createElement("canvas");
  out.width = dims.storyWidth;
  out.height = dims.storyHeight;
  const g = out.getContext("2d");
  if (!g) return out;

  g.imageSmoothingQuality = "high";
  drawCover(g, assets.peaks, 0, 0, 1080, 1920, 0.81);
  roundRect(
    g,
    0,
    0,
    1080,
    1920,
    0,
    linearV(g, 0, 1920, [
      [0, "#daeeff34"],
      [0.52, "#ffffff17"],
      [0.84, "#f6fbffec"],
      [1, "#ffffffbe"],
    ])
  );

  drawSnowflake(g, 165, 275, 108, 0.94, colors.white, 0.13);
  drawSnowflake(g, 994, 187, 59, 0.89, colors.white, 0.13);
  drawSnowflake(g, 1039, 1050, 105, 0.97, colors.white, 0.13);
  drawSnowflake(g, 119, 1555, 50, 0.92, colors.white, 0.13);
  for (let i = 0; i < 86; i++) {
    dot(g, (i * 397) % 1080, (i * i * 713) % 1920, 2 + (i % 5), "#ffffffaa");
  }

  g.save();
  g.translate(540, 359);
  g.rotate(0.04);

  const strap = g.createLinearGradient(-65, 0, 65, 0);
  const strapStops: Array<[number, string]> = [
    [0, "#0f3b88"],
    [0.1, "#125dee"],
    [0.56, "#2467e5"],
    [0.95, "#1141b6"],
    [1, "#122f71"],
  ];
  for (const [t, co] of strapStops) strap.addColorStop(t, co);
  roundRect(g, -65, -495, 130, 471, 11, strap);
  drawSnowflake(g, 0, -186, 36, 0.97, colors.white, 0);

  // Clear sleeve + shadow
  g.save();
  g.shadowColor = "#0a305961";
  g.shadowBlur = 56;
  g.shadowOffsetY = 34;
  roundRect(g, -436, -16, 872, 1082, 62, "#f9fcffe6");
  g.restore();

  g.save();
  g.beginPath();
  g.roundRect(-420, 0, 840, 1050, 43);
  g.clip();
  g.drawImage(badgeCanvas, -420, 0, 840, 1050);
  g.restore();

  // Steel clip
  const metal = g.createLinearGradient(-57, 0, 57, 12);
  const metalStops: Array<[number, string]> = [
    [0, "#778799"],
    [0.24, "#f4faff"],
    [0.55, "#a9bed4"],
    [0.82, "#fff"],
    [1, "#718393"],
  ];
  for (const [t, col] of metalStops) metal.addColorStop(t, col);
  roundRect(g, -36, -50, 72, 89, 13, metal);
  roundRect(g, -69, -76, 138, 50, 9, metal);
  roundRect(g, -56, -67, 112, 24, 6, "#1246b1");
  dot(g, 0, 9, 12, "#748698");
  dot(g, -2, 7, 9, colors.white);
  g.restore();

  drawText(
    g,
    "See you at TLE & Chill!",
    540,
    1598,
    73,
    690,
    colors.navy,
    fonts.displayStack,
    -3.7
  );
  drawText(
    g,
    TLE_CHILL_CONFIG.siteLabel,
    540,
    1672,
    40,
    400,
    colors.blue,
    fonts.monoStack,
    -0.8
  );

  return out;
}

export function canvasToPngBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Export failed"));
    }, "image/png");
  });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
