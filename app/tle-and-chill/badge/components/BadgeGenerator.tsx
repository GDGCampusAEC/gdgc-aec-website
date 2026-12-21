"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TLE_CHILL_CONFIG } from "@/lib/tleAndChill/config";
import {
  buildBaseCardCanvas,
  canvasToPngBlob,
  decodeAndDownsamplePhoto,
  loadBadgeAssets,
  renderBadgeCanvas,
  renderFrostBackdrop,
  renderStoryCanvas,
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
  const nameInputRef = useRef<HTMLInputElement>(null);
  const pickButtonRef = useRef<HTMLButtonElement>(null);
  const previewButtonRef = useRef<HTMLButtonElement>(null);
  const lastFocusRef = useRef<HTMLElement | null>(null);

  const assetsRef = useRef<BadgeAssets | null>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>(0);
  const revisionRef = useRef<number>(0);
  const toastTimerRef = useRef<number>(0);

  const [assets, setAssets] = useState<BadgeAssets | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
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

  // Load static frost background and resize listener
  useEffect(() => {
    const drawFrost = () => {
      if (frostCanvasRef.current) {
        renderFrostBackdrop(frostCanvasRef.current);
      }
    };
    drawFrost();
    window.addEventListener("resize", drawFrost);
    return () => window.removeEventListener("resize", drawFrost);
  }, []);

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
              Put a face to your Codeforces handle. Share your{" "}
              <span className={styles.nowrap}>TLE &amp; Chill</span> badge with
              fellow coders before contest day.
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
          <div className={styles.pass}>
            <div className={styles.strap} aria-hidden="true" />
            <div className={styles.case}>
              <canvas
                ref={badgeCanvasRef}
                width={TLE_CHILL_CONFIG.canvas.badgeWidth}
                height={TLE_CHILL_CONFIG.canvas.badgeHeight}
                className={styles.badgeCanvas}
                role="img"
                aria-label={badgeAriaLabel}
                onClick={() => openPreview("badge")}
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
