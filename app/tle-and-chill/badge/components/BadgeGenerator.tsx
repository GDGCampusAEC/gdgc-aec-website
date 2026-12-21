"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TLE_CHILL_CONFIG } from "@/lib/tleAndChill/config";
import {
  buildBaseCardCanvas,
  canvasToPngBlob,
  decodeAndDownsamplePhoto,
  loadBadgeAssets,
  renderBadgeCanvas,
  renderStoryCanvas,
  startSnowfallBackdrop,
  triggerBlobDownload,
  type BadgeAssets,
  type PhotoCropState,
} from "@/lib/tleAndChill/renderer";
import {
  getExportDimensions,
  getExportDisabledReason,
  normalizeHandle,
  normalizeName,
  validatePhotoFile,
} from "@/lib/tleAndChill/utils";
import { BadgeHeader } from "./BadgeHeader";
import { BadgeIcon } from "./BadgeIcons";
import { CropDialog } from "./CropDialog";
import { ParticipantFields } from "./ParticipantFields";
import { PreviewDialog } from "./PreviewDialog";
import styles from "../badge.module.css";

function SteelClip() {
  return (
    <svg className={styles.clip} aria-hidden="true" viewBox="0 0 92 100">
      <defs>
        <linearGradient id="tle-steel" x2="1" y2="0.27">
          <stop stopColor="#72889c" />
          <stop offset="0.09" stopColor="#f9fcff" />
          <stop offset="0.22" stopColor="#b3c6d4" />
          <stop offset="0.43" stopColor="#fff" />
          <stop offset="0.7" stopColor="#9dafc1" />
          <stop offset="0.9" stopColor="#e6eff9" />
          <stop offset="1" stopColor="#7288a1" />
        </linearGradient>
        <linearGradient id="tle-bar" x2="0" y2="1">
          <stop stopColor="#344760" />
          <stop offset="0.18" stopColor="#d9e8f5" />
          <stop offset="0.38" stopColor="#fff" />
          <stop offset="0.65" stopColor="#8198ab" />
          <stop offset="0.9" stopColor="#3b5470" />
          <stop offset="1" stopColor="#a4b6ca" />
        </linearGradient>
        <radialGradient id="tle-stud" cx="0.34" cy="0.23" r="0.75">
          <stop stopColor="#fff" />
          <stop offset="0.7" stopColor="#b6c6d6" />
          <stop offset="1" stopColor="#53677e" />
        </radialGradient>
      </defs>
      <rect
        x="4"
        y="2"
        width="84"
        height="32"
        rx="5"
        fill="url(#tle-steel)"
        stroke="#8097b1"
      />
      <rect x="10" y="7" width="72" height="18" rx="2" fill="#1746a9" />
      <rect x="4" y="23" width="84" height="12" rx="4" fill="url(#tle-bar)" />
      <path
        d="M25 30h42v44Q67 98 46 98T25 74Z"
        fill="url(#tle-steel)"
        stroke="#72859a"
        strokeWidth="1.6"
      />
      <path
        d="M28 35v39q0 19 18 21"
        fill="none"
        stroke="white"
        strokeWidth="2"
      />
      <rect x="20" y="26" width="52" height="14" rx="5" fill="url(#tle-bar)" />
      <circle
        cx="46"
        cy="64"
        r="10"
        fill="url(#tle-stud)"
        stroke="#718699"
      />
    </svg>
  );
}

export function BadgeGenerator() {
  const frostCanvasRef = useRef<HTMLCanvasElement>(null);
  const badgeCanvasRef = useRef<HTMLCanvasElement>(null);
  const passRef = useRef<HTMLDivElement>(null);
  const strapRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const pickButtonRef = useRef<HTMLButtonElement>(null);
  const previewButtonRef = useRef<HTMLButtonElement>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);

  const assetsRef = useRef<BadgeAssets | null>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>(0);
  const physicsRafRef = useRef<number>(0);
  const dragSuppressClickRef = useRef<boolean>(false);
  const lastFlipAtRef = useRef<number>(0);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    lastClientX: number;
    lastClientY: number;
    lastTime: number;
    moved: boolean;
    x: number;
    y: number;
    vx: number;
    vy: number;
    angle: number;
    vAngle: number;
  }>({
    active: false,
    pointerId: -1,
    startClientX: 0,
    startClientY: 0,
    lastClientX: 0,
    lastClientY: 0,
    lastTime: 0,
    moved: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    angle: 3,
    vAngle: 0,
  });
  const revisionRef = useRef<number>(0);
  const toastTimerRef = useRef<number>(0);

  const [assets, setAssets] = useState<BadgeAssets | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [isDesktopInteractive, setIsDesktopInteractive] = useState(false);
  const [isDraggingPass, setIsDraggingPass] = useState(false);
  const [isFlippingCase, setIsFlippingCase] = useState(false);
  const [photo, setPhoto] = useState<PhotoCropState | null>(null);
  const [name, setName] = useState("");
  const [handle, setHandle] = useState("");
  const [validName, setValidName] = useState(true);
  const [badgeAriaLabel, setBadgeAriaLabel] = useState(
    "Your TLE and Chill badge preview"
  );
  const [uploadStatus, setUploadStatus] = useState("");
  const [toast, setToast] = useState("");

  const [cropOpen, setCropOpen] = useState(false);
  const [pendingCrop, setPendingCrop] = useState<PhotoCropState | null>(null);

  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewFormat, setPreviewFormat] = useState<"badge" | "story">("badge");

  const showToast = useCallback((message: string) => {
    window.clearTimeout(toastTimerRef.current);
    setToast(message);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 3500);
  }, []);

  // Organic slow snowfall backdrop (falls back to static frost on reduced motion)
  useEffect(() => {
    const canvas = frostCanvasRef.current;
    if (!canvas) return;
    const stopSnow = startSnowfallBackdrop(canvas);

    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let restart = stopSnow;
    const handleMotionChange = () => {
      restart();
      restart = startSnowfallBackdrop(canvas);
    };
    motionQuery.addEventListener("change", handleMotionChange);

    return () => {
      motionQuery.removeEventListener("change", handleMotionChange);
      restart();
    };
  }, []);

  // Desktop-only interactive lanyard drag/stretch/swing physics gate
  useEffect(() => {
    const desktopQuery = window.matchMedia(
      "(min-width: 921px) and (pointer: fine)"
    );
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const updateCapability = () => {
      const enabled = desktopQuery.matches && !motionQuery.matches;
      setIsDesktopInteractive(enabled);
      if (!enabled) {
        cancelAnimationFrame(physicsRafRef.current);
        if (passRef.current) {
          passRef.current.style.transform = "";
          passRef.current.style.animation = "";
        }
        if (strapRef.current) {
          strapRef.current.style.transform = "";
        }
      }
    };

    const frame = requestAnimationFrame(updateCapability);
    desktopQuery.addEventListener("change", updateCapability);
    motionQuery.addEventListener("change", updateCapability);
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(physicsRafRef.current);
      desktopQuery.removeEventListener("change", updateCapability);
      motionQuery.removeEventListener("change", updateCapability);
    };
  }, []);

  const applyPassTransform = useCallback(
    (x: number, y: number, angleDeg: number) => {
      const passEl = passRef.current;
      const strapEl = strapRef.current;
      if (!passEl) return;

      // Slight organic elongation on hard pulls while keeping the card crisp
      const stretch = Math.max(-0.025, Math.min(0.045, y / 4200));
      const scaleY = 1 + stretch;
      const scaleX = 1 - stretch * 0.45;
      passEl.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) rotate(${angleDeg.toFixed(2)}deg) scale(${scaleX.toFixed(4)}, ${scaleY.toFixed(4)})`;

      if (strapEl) {
        // Point the lanyard straight from the moving clip up to a fixed ceiling anchor
        const anchorDistY = 520;
        const dx = -x;
        const dy = anchorDistY + y;
        const dist = Math.hypot(dx, dy);
        const worldStrapAngle = 3 + (Math.atan2(dx, dy) * 180) / Math.PI;
        const strapLocalAngle = worldStrapAngle - angleDeg;
        const strapScaleY = Math.max(0.82, Math.min(1.85, dist / anchorDistY));
        strapEl.style.transform = `rotate(${strapLocalAngle.toFixed(2)}deg) scaleY(${strapScaleY.toFixed(4)})`;
      }
    },
    []
  );

  const runSpringLoop = useCallback(() => {
    cancelAnimationFrame(physicsRafRef.current);
    let lastTimestamp = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.032, (now - lastTimestamp) / 1000);
      lastTimestamp = now;

      const s = dragStateRef.current;
      if (s.active) return;

      const restAngle = 3;

      // Fluent, stretchy, bouncy spring-pendulum (low damping for lively jumps & swings)
      const kx = 128;
      const dx = 5.4;
      const ky = 235;
      const dy = 7.2;
      const kAngle = 112;
      const dAngle = 3.7;

      const ax = -kx * s.x - dx * s.vx;
      const ay = -ky * s.y - dy * s.vy;
      // Strong coupling makes horizontal rebound whip naturally into pendulum swings
      const torque =
        -kAngle * (s.angle - restAngle) - dAngle * s.vAngle - ax * 0.017;

      s.vx += ax * dt;
      s.vy += ay * dt;
      s.vAngle += torque * dt;

      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.angle += s.vAngle * dt;

      applyPassTransform(s.x, s.y, s.angle);

      const settled =
        Math.abs(s.x) < 0.15 &&
        Math.abs(s.y) < 0.15 &&
        Math.abs(s.vx) < 0.45 &&
        Math.abs(s.vy) < 0.45 &&
        Math.abs(s.angle - restAngle) < 0.06 &&
        Math.abs(s.vAngle) < 0.25;

      if (settled) {
        s.x = 0;
        s.y = 0;
        s.vx = 0;
        s.vy = 0;
        s.angle = restAngle;
        s.vAngle = 0;
        applyPassTransform(0, 0, restAngle);
        return;
      }

      physicsRafRef.current = requestAnimationFrame(step);
    };

    physicsRafRef.current = requestAnimationFrame(step);
  }, [applyPassTransform]);

  // Soft elastic resistance so pulling feels smooth and grounded
  const rubberBand = (offset: number, limit: number) => {
    const sign = offset < 0 ? -1 : 1;
    const abs = Math.abs(offset);
    return sign * limit * (1 - Math.exp(-abs / limit));
  };

  const handlePassPointerEnter = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      !isDesktopInteractive ||
      e.pointerType !== "mouse" ||
      dragStateRef.current.active ||
      isFlippingCase
    ) {
      return;
    }
    const now = performance.now();
    if (now - lastFlipAtRef.current < 1200) return;
    lastFlipAtRef.current = now;
    setIsFlippingCase(true);
  };

  const handlePassPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDesktopInteractive || e.button !== 0 || e.pointerType !== "mouse") {
      return;
    }

    setIsFlippingCase(false);
    cancelAnimationFrame(physicsRafRef.current);
    if (passRef.current) {
      passRef.current.style.animation = "none";
    }

    const s = dragStateRef.current;
    s.active = true;
    s.pointerId = e.pointerId;
    s.startClientX = e.clientX;
    s.startClientY = e.clientY;
    s.lastClientX = e.clientX;
    s.lastClientY = e.clientY;
    s.lastTime = performance.now();
    s.moved = false;
    s.vx = 0;
    s.vy = 0;
    s.vAngle = 0;

    dragSuppressClickRef.current = false;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDraggingPass(true);
  };

  const handlePassPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = dragStateRef.current;
    if (!s.active || e.pointerId !== s.pointerId) return;

    const rawDx = e.clientX - s.startClientX;
    const rawDy = e.clientY - s.startClientY;
    if (Math.hypot(rawDx, rawDy) >= 6) {
      s.moved = true;
    }

    const now = performance.now();
    const dt = Math.max(0.004, (now - s.lastTime) / 1000);
    const targetX = rubberBand(rawDx, 260);
    const targetY = rawDy >= 0 ? rubberBand(rawDy, 220) : rubberBand(rawDy, 95);

    const instVx = (targetX - s.x) / dt;
    const instVy = (targetY - s.y) / dt;
    s.lastClientX = e.clientX;
    s.lastClientY = e.clientY;
    s.lastTime = now;

    // Fluent, responsive drag tracking with smooth fling velocity capture
    s.x = targetX;
    s.y = targetY;
    s.vx = s.vx * 0.45 + instVx * 0.55;
    s.vy = s.vy * 0.45 + instVy * 0.55;

    const anchorAngle = (Math.atan2(-s.x, 520 + s.y) * 180) / Math.PI;
    const speedTilt = Math.max(-12, Math.min(12, -s.vx * 0.009));
    s.angle = 3 + anchorAngle * 0.92 + speedTilt;

    applyPassTransform(s.x, s.y, s.angle);
  };

  const handlePassPointerRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    const s = dragStateRef.current;
    if (!s.active || e.pointerId !== s.pointerId) return;

    s.active = false;
    s.pointerId = -1;
    setIsDraggingPass(false);

    if (s.moved) {
      dragSuppressClickRef.current = true;
      // Preserve lively momentum & add a playful swing kick on release
      s.vx = Math.max(-1600, Math.min(1600, s.vx * 0.85));
      s.vy = Math.max(-1600, Math.min(1600, s.vy * 0.85));
      s.vAngle = Math.max(-280, Math.min(280, -s.x * 0.55 - s.vx * 0.14));
      runSpringLoop();
    } else {
      s.x = 0;
      s.y = 0;
      s.angle = 3;
      applyPassTransform(0, 0, 3);
    }
  };

  // Prevent browser from opening dragged files dropped outside the tile
  useEffect(() => {
    const preventFileDrop = (ev: DragEvent) => {
      if (ev.dataTransfer?.types?.includes("Files")) {
        ev.preventDefault();
      }
    };
    document.addEventListener("dragover", preventFileDrop);
    document.addEventListener("drop", preventFileDrop);
    return () => {
      document.removeEventListener("dragover", preventFileDrop);
      document.removeEventListener("drop", preventFileDrop);
    };
  }, []);

  // Load fonts + images and construct reusable base card canvas
  useEffect(() => {
    let active = true;
    loadBadgeAssets()
      .then((loaded) => {
        if (!active) return;
        assetsRef.current = loaded;
        baseCanvasRef.current = buildBaseCardCanvas(loaded);
        setAssets(loaded);
        setReady(true);
      })
      .catch(() => {
        if (active) {
          setUploadStatus(
            "The badge artwork could not load. Please refresh or try a current browser."
          );
        }
      });

    return () => {
      active = false;
      cancelAnimationFrame(rafRef.current);
      window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Coalesced high-resolution badge redraw via requestAnimationFrame
  const scheduleRedraw = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      const canvas = badgeCanvasRef.current;
      const base = baseCanvasRef.current;
      const loaded = assetsRef.current;
      if (!canvas || !base || !loaded) return;

      const result = renderBadgeCanvas(
        canvas,
        base,
        loaded,
        photo,
        name,
        handle
      );
      setValidName(result.validName);
      setBadgeAriaLabel(result.ariaLabel);
    });
  }, [photo, name, handle]);

  useEffect(() => {
    if (ready) {
      scheduleRedraw();
    }
  }, [ready, scheduleRedraw]);

  const disabledReason = getExportDisabledReason({
    ready,
    busy,
    hasPhoto: Boolean(photo),
    name,
    validName,
  });
  const canDownload = !disabledReason;
  const requiredHint =
    ready && !busy && Boolean(photo) !== Boolean(normalizeName(name))
      ? disabledReason
      : "";
  const nameError = validName
    ? ""
    : "Choose a shorter display name so it fits on two lines.";

  const handleSelectFile = async (file: File | undefined) => {
    if (!file || cropOpen || previewOpen) return;
    const key = ++revisionRef.current;
    setBusy(false);

    const validation = validatePhotoFile(file);
    if (!validation.valid) {
      setUploadStatus(
        validation.error || "Please choose a JPG, PNG or WebP file up to 10 MB."
      );
      return;
    }

    lastFocusRef.current = document.activeElement as HTMLElement | null;
    setBusy(true);
    setUploadStatus("Opening photo…");

    try {
      const decodedCanvas = await decodeAndDownsamplePhoto(file);
      if (key !== revisionRef.current) return;
      setUploadStatus("");
      setPendingCrop({ img: decodedCanvas, x: 0, y: 0, z: 1 });
      setCropOpen(true);
    } catch {
      if (key === revisionRef.current) {
        setUploadStatus(
          "Could not open the photo. Please try another image."
        );
      }
    } finally {
      if (key === revisionRef.current) {
        setBusy(false);
      }
    }
  };

  const handleEditCrop = () => {
    if (!photo) return;
    lastFocusRef.current = document.activeElement as HTMLElement | null;
    setPendingCrop({ ...photo });
    setCropOpen(true);
  };

  const handleCropApply = (nextCrop: PhotoCropState) => {
    setPhoto(nextCrop);
    setCropOpen(false);
    setPendingCrop(null);
    setUploadStatus("");
    window.setTimeout(() => {
      if (!normalizeName(name)) {
        nameInputRef.current?.focus();
      } else {
        (lastFocusRef.current || pickButtonRef.current)?.focus();
      }
    }, 0);
  };

  const handleCropCancel = () => {
    setCropOpen(false);
    setPendingCrop(null);
    window.setTimeout(() => {
      (lastFocusRef.current || pickButtonRef.current)?.focus();
    }, 0);
  };

  const handleRemovePhoto = () => {
    revisionRef.current++;
    setBusy(false);
    setPhoto(null);
    setUploadStatus("");
    pickButtonRef.current?.focus();
  };

  const handleSave = async (format: "badge" | "story") => {
    const canvas = badgeCanvasRef.current;
    const base = baseCanvasRef.current;
    const loaded = assetsRef.current;
    if (!canvas || !base || !loaded) return;

    renderBadgeCanvas(canvas, base, loaded, photo, name, handle);
    if (disabledReason) return;

    try {
      const output =
        format === "story" ? renderStoryCanvas(canvas, loaded) : canvas;
      const blob = await canvasToPngBlob(output);
      const { filename } = getExportDimensions(format);
      triggerBlobDownload(blob, filename);
      showToast(format === "story" ? "Story PNG prepared." : "Badge PNG prepared.");
    } catch {
      setUploadStatus("Could not download. Open the preview to save the image.");
    }
  };

  const openPreview = (format: "badge" | "story" = "badge") => {
    if (!ready || busy) return;
    lastFocusRef.current = document.activeElement as HTMLElement | null;
    setPreviewFormat(format);
    setPreviewOpen(true);
  };

  const closePreview = () => {
    setPreviewOpen(false);
    window.setTimeout(() => {
      (lastFocusRef.current || previewButtonRef.current)?.focus();
    }, 0);
  };

  return (
    <div className={styles.root}>
      <div className={styles.backdrop} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={TLE_CHILL_CONFIG.assets.peaks}
          alt=""
          className={styles.peaks}
        />
      </div>
      <canvas
        ref={frostCanvasRef}
        className={styles.frost}
        aria-hidden="true"
      />

      <BadgeHeader />

      <main className={styles.main}>
        <section className={styles.leftCol} aria-labelledby="tle-badge-heading">
          <div className={styles.intro}>
            <div className={styles.eyebrow}>
              <BadgeIcon name="frost" />
              <span>TLE &amp; Chill</span>
              <i className={styles.eyebrowRule} aria-hidden="true" />
              <span>Winter 2026</span>
            </div>
            <h1 id="tle-badge-heading" className={styles.heading}>
              Make your <em className={styles.headingAccent}>badge.</em>
            </h1>
            <p className={styles.lead}>
              Make it count before contest day. Drop your{" "}
              <span className={styles.nowrap}>TLE &amp; Chill</span> badge on
              your socials and let the squad know you&apos;re in.
            </p>
          </div>

          <ParticipantFields
            photo={photo}
            penguinAsset={assets?.penguin ?? null}
            name={name}
            handle={handle}
            nameError={nameError}
            uploadStatus={uploadStatus}
            requiredHint={requiredHint}
            disabledReason={disabledReason}
            canDownload={canDownload}
            nameInputRef={nameInputRef}
            pickButtonRef={pickButtonRef}
            onSelectFile={handleSelectFile}
            onEditCrop={handleEditCrop}
            onRemovePhoto={handleRemovePhoto}
            onNameChange={setName}
            onHandleChange={setHandle}
            onHandleBlur={() => setHandle((prev) => normalizeHandle(prev))}
            onDownloadBadge={() => handleSave("badge")}
            onDownloadStory={() => handleSave("story")}
            onOpenMobilePreview={() => openPreview("badge")}
          />

          <p className={styles.note}>
            For sharing only.{" "}
            <span className={styles.nowrap}>
              Use your{" "}
              <a
                href={TLE_CHILL_CONFIG.lumaUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Luma approval
              </a>{" "}
              for entry.
            </span>
          </p>
        </section>

        <figure className={styles.figure}>
          <div
            ref={passRef}
            className={`${styles.pass} ${
              isDesktopInteractive ? styles.passInteractive : ""
            } ${isDraggingPass ? styles.passDragging : ""}`}
            onPointerEnter={handlePassPointerEnter}
            onPointerDown={handlePassPointerDown}
            onPointerMove={handlePassPointerMove}
            onPointerUp={handlePassPointerRelease}
            onPointerCancel={handlePassPointerRelease}
            onLostPointerCapture={handlePassPointerRelease}
          >
            <div ref={strapRef} className={styles.strap} aria-hidden="true" />
            <div
              className={`${styles.case} ${
                isFlippingCase ? styles.caseFlip : ""
              }`}
              onAnimationEnd={() => setIsFlippingCase(false)}
            >
              <canvas
                ref={badgeCanvasRef}
                width={TLE_CHILL_CONFIG.canvas.badgeWidth}
                height={TLE_CHILL_CONFIG.canvas.badgeHeight}
                className={styles.badgeCanvas}
                role="img"
                aria-label={badgeAriaLabel}
                onClick={() => {
                  if (dragSuppressClickRef.current) {
                    dragSuppressClickRef.current = false;
                    return;
                  }
                  openPreview("badge");
                }}
              />
            </div>
            <SteelClip />
          </div>
          <button
            ref={previewButtonRef}
            type="button"
            className={styles.popBtn}
            disabled={!ready || busy}
            onClick={() => openPreview("badge")}
          >
            <BadgeIcon name="expand" />
            <span>Preview badge</span>
          </button>
        </figure>
      </main>

      <CropDialog
        isOpen={cropOpen}
        initialCrop={pendingCrop}
        penguinAsset={assets?.penguin ?? null}
        onApply={handleCropApply}
        onCancel={handleCropCancel}
      />

      <PreviewDialog
        isOpen={previewOpen}
        format={previewFormat}
        onFormatChange={setPreviewFormat}
        onClose={closePreview}
        badgeCanvasRef={badgeCanvasRef}
        assets={assets}
        disabledReason={disabledReason}
        badgeAriaLabel={badgeAriaLabel}
      />

      {toast && (
        <div className={styles.toast} role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
