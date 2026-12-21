"use client";

import { useEffect, useRef, useState } from "react";
import {
  canvasToPngBlob,
  renderStoryCanvas,
  triggerBlobDownload,
  type BadgeAssets,
} from "@/lib/tleAndChill/renderer";
import { getExportDimensions } from "@/lib/tleAndChill/utils";
import { BadgeIcon } from "./BadgeIcons";
import styles from "../badge.module.css";

interface PreviewDialogProps {
  isOpen: boolean;
  format: "badge" | "story";
  onFormatChange: (format: "badge" | "story") => void;
  onClose: () => void;
  badgeCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  assets: BadgeAssets | null;
  disabledReason: string;
  badgeAriaLabel: string;
}

interface PreviewState {
  imageUrl: string;
  canShare: boolean;
  canDownload: boolean;
  hintOverride: string;
}

const EMPTY_PREVIEW: PreviewState = {
  imageUrl: "",
  canShare: false,
  canDownload: false,
  hintOverride: "",
};

export function PreviewDialog({
  isOpen,
  format,
  onFormatChange,
  onClose,
  badgeCanvasRef,
  assets,
  disabledReason,
  badgeAriaLabel,
}: PreviewDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileRef = useRef<File | null>(null);
  const [previewState, setPreviewState] = useState<PreviewState>(EMPTY_PREVIEW);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (!isOpen) {
      fileRef.current = null;
      if (dialog.open) dialog.close();
      return;
    }

    if (!dialog.open) {
      dialog.showModal();
    }

    let cancelled = false;
    let objectUrl = "";
    const { filename } = getExportDimensions(format);

    const badgeCanvas = badgeCanvasRef.current;
    if (!badgeCanvas || !assets) return;

    const outputCanvas =
      format === "story"
        ? renderStoryCanvas(badgeCanvas, assets)
        : badgeCanvas;

    canvasToPngBlob(outputCanvas)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);

        if (disabledReason) {
          fileRef.current = null;
          setPreviewState({
            imageUrl: objectUrl,
            canShare: false,
            canDownload: false,
            hintOverride: "",
          });
          return;
        }

        const file = new File([blob], filename, { type: "image/png" });
        fileRef.current = file;

        const shareSupported =
          typeof navigator !== "undefined" &&
          typeof navigator.share === "function" &&
          typeof navigator.canShare === "function" &&
          navigator.canShare({ files: [file] });

        setPreviewState({
          imageUrl: objectUrl,
          canShare: shareSupported,
          canDownload: true,
          hintOverride: "",
        });
      })
      .catch(() => {
        if (!cancelled) {
          fileRef.current = null;
          setPreviewState({
            imageUrl: "",
            canShare: false,
            canDownload: false,
            hintOverride: "Unable to load preview. Please try again.",
          });
        }
      });

    return () => {
      cancelled = true;
      fileRef.current = null;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [isOpen, format, badgeCanvasRef, assets, disabledReason]);

  const { width, height } = getExportDimensions(format);
  const displayedHint =
    previewState.hintOverride ||
    disabledReason ||
    `${width} × ${height} px · PNG`;

  const handleDownload = () => {
    const file = fileRef.current;
    if (!file) return;
    triggerBlobDownload(file, file.name);
    setPreviewState((prev) => ({
      ...prev,
      hintOverride: "If the download didn’t start, press and hold the image to save it.",
    }));
  };

  const handleShare = async () => {
    const file = fileRef.current;
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: "TLE & Chill" });
    } catch (err) {
      if (err instanceof Error && err.name !== "AbortError") {
        setPreviewState((prev) => ({
          ...prev,
          hintOverride: "Sharing unavailable. Save the PNG to share it manually.",
        }));
      }
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDialogElement>) => {
    const dialog = dialogRef.current;
    if (!dialog || e.target !== dialog) return;
    const b = dialog.getBoundingClientRect();
    if (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    ) {
      onClose();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className={`${styles.dialog} ${styles.viewerDialog}`}
      aria-labelledby="tle-view-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
    >
      <div className={styles.popbar}>
        <h2 id="tle-view-title">Your preview</h2>
        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Close preview"
          onClick={onClose}
        >
          <BadgeIcon name="x" />
        </button>
      </div>

      <div className={styles.format} role="group" aria-label="Choose preview format">
        <button
          type="button"
          className={styles.switchBtn}
          aria-pressed={format === "badge"}
          onClick={() => onFormatChange("badge")}
        >
          Badge · 4:5
        </button>
        <button
          type="button"
          className={styles.switchBtn}
          aria-pressed={format === "story"}
          onClick={() => onFormatChange("story")}
        >
          Story · 9:16
        </button>
      </div>

      <div className={styles.viewImageWrap}>
        {isOpen && previewState.imageUrl && (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={previewState.imageUrl}
            alt={
              format === "story" ? "TLE & Chill Story preview" : badgeAriaLabel
            }
            className={styles.viewImage}
          />
        )}
      </div>

      <div className={styles.viewerActions}>
        <button
          type="button"
          className={`${styles.btn} ${styles.primaryBtn}`}
          disabled={!isOpen || !previewState.canDownload}
          onClick={handleDownload}
        >
          <BadgeIcon name="down" />
          <span>Download PNG</span>
        </button>
        {isOpen && previewState.canShare && (
          <button
            type="button"
            className={`${styles.btn} ${styles.secondaryBtn}`}
            onClick={handleShare}
          >
            Share
          </button>
        )}
      </div>

      <p className={styles.notice} role="status">
        {displayedHint}
      </p>
    </dialog>
  );
}
