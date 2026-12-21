"use client";

import { useEffect, useRef, useState } from "react";
import {
  ACCEPTED_IMAGE_ACCEPT_ATTR,
  TLE_CHILL_CONFIG,
} from "@/lib/tleAndChill/config";
import { drawSquarePhoto, type PhotoCropState } from "@/lib/tleAndChill/renderer";
import { clampCrop, isSoftCrop } from "@/lib/tleAndChill/utils";
import { BadgeIcon } from "./BadgeIcons";
import styles from "../badge.module.css";

interface ParticipantFieldsProps {
  photo: PhotoCropState | null;
  penguinAsset: HTMLImageElement | null;
  name: string;
  handle: string;
  nameError: string;
  uploadStatus: string;
  requiredHint: string;
  disabledReason: string;
  canDownload: boolean;
  nameInputRef: React.RefObject<HTMLInputElement | null>;
  pickButtonRef: React.RefObject<HTMLButtonElement | null>;
  onSelectFile: (file: File | undefined) => void;
  onEditCrop: () => void;
  onRemovePhoto: () => void;
  onNameChange: (value: string) => void;
  onHandleChange: (value: string) => void;
  onHandleBlur: () => void;
  onDownloadBadge: () => void;
  onDownloadStory: () => void;
  onOpenMobilePreview: () => void;
}

export function ParticipantFields({
  photo,
  penguinAsset,
  name,
  handle,
  nameError,
  uploadStatus,
  requiredHint,
  disabledReason,
  canDownload,
  nameInputRef,
  pickButtonRef,
  onSelectFile,
  onEditCrop,
  onRemovePhoto,
  onNameChange,
  onHandleChange,
  onHandleBlur,
  onDownloadBadge,
  onDownloadStory,
  onOpenMobilePreview,
}: ParticipantFieldsProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const thumbCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  useEffect(() => {
    const canvas = thumbCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (photo && penguinAsset) {
      drawSquarePhoto(
        ctx,
        { ...photo },
        penguinAsset,
        0,
        0,
        canvas.width
      );
    }
  }, [photo, penguinAsset]);

  const photoIsSoft = photo
    ? isSoftCrop(
        clampCrop({
          width: photo.img.width,
          height: photo.img.height,
          x: photo.x,
          y: photo.y,
          z: photo.z,
        }).side
      )
    : false;

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className={styles.panel}>
      <div className={styles.photoRow}>
        <input
          ref={fileInputRef}
          type="file"
          accept={ACCEPTED_IMAGE_ACCEPT_ATTR}
          hidden
          onChange={(e) => {
            onSelectFile(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button
          ref={pickButtonRef}
          type="button"
          className={`${styles.pickBtn} ${photo ? styles.pickFilled : ""} ${
            isDragOver ? styles.pickBtnOver : ""
          }`}
          aria-label={photo ? "Edit photo crop" : "Upload photo"}
          aria-describedby={photo ? "tle-photo-state" : "tle-photo-guide"}
          onClick={() => (photo ? onEditCrop() : openFilePicker())}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragOver(true);
          }}
          onDragLeave={() => setIsDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragOver(false);
            onSelectFile(e.dataTransfer.files?.[0]);
          }}
        >
          {!photo && (
            <>
              <span className={styles.uploadIcon}>
                <BadgeIcon name="up" />
              </span>
              <strong>Upload photo</strong>
              <small>or drop it here</small>
            </>
          )}
          <canvas
            ref={thumbCanvasRef}
            width={TLE_CHILL_CONFIG.canvas.thumbSize}
            height={TLE_CHILL_CONFIG.canvas.thumbSize}
            className={styles.thumb}
            hidden={!photo}
          />
          {photo && (
            <span className={styles.editChip}>
              <BadgeIcon name="crop" />
              <span>Edit crop</span>
            </span>
          )}
        </button>

        {!photo ? (
          <div id="tle-photo-guide">
            <h2 className={styles.subhead}>Photo guidelines</h2>
            <ul className={styles.tips}>
              <li className={styles.tip}>
                <BadgeIcon name="portrait" />
                <span>Pick a sharp solo portrait.</span>
              </li>
              <li className={styles.tip}>
                <BadgeIcon name="sun" />
                <span>Face the camera in soft light.</span>
              </li>
              <li className={styles.tip}>
                <BadgeIcon name="frame" />
                <span>Leave room for a square crop.</span>
              </li>
            </ul>
            <div className={styles.meta}>JPG, PNG or WebP &nbsp;·&nbsp; 10 MB max</div>
          </div>
        ) : (
          <div id="tle-photo-state">
            <h2 className={styles.subhead}>Photo added</h2>
            <p className={styles.photoStateDesc}>
              {photoIsSoft
                ? "This crop may look soft. Try a larger photo or zoom out."
                : "Select your photo to adjust the crop."}
            </p>
            <div className={styles.controls}>
              <button
                type="button"
                className={styles.linkBtn}
                onClick={openFilePicker}
              >
                Replace
              </button>
              <button
                type="button"
                className={`${styles.linkBtn} ${styles.linkDanger}`}
                onClick={onRemovePhoto}
              >
                Remove
              </button>
            </div>
          </div>
        )}
      </div>

      {uploadStatus && (
        <div className={styles.inlineError} role="alert">
          {uploadStatus}
        </div>
      )}

      <label className={styles.label} htmlFor="tle-person-name">
        Full name
      </label>
      <div className={styles.field}>
        <BadgeIcon name="portrait" />
        <input
          ref={nameInputRef}
          id="tle-person-name"
          type="text"
          className={styles.input}
          autoComplete="name"
          placeholder="Name on your badge"
          required
          maxLength={TLE_CHILL_CONFIG.upload.maxNameLength}
          value={name}
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? "tle-name-error" : undefined}
          onChange={(e) => onNameChange(e.target.value)}
        />
      </div>
      {nameError && (
        <div id="tle-name-error" className={styles.inlineError} role="alert">
          {nameError}
        </div>
      )}

      <label className={styles.label} htmlFor="tle-cf-handle">
        Codeforces handle{" "}
        <span className={styles.labelOptional}>(optional)</span>
      </label>
      <div className={styles.field}>
        <BadgeIcon name="at" />
        <input
          id="tle-cf-handle"
          type="text"
          className={styles.input}
          maxLength={TLE_CHILL_CONFIG.upload.maxHandleLength}
          autoCapitalize="none"
          spellCheck={false}
          autoComplete="off"
          placeholder="Your handle"
          value={handle}
          onChange={(e) => onHandleChange(e.target.value)}
          onBlur={onHandleBlur}
        />
      </div>

      {requiredHint && (
        <div className={styles.requirement} aria-live="polite">
          {requiredHint}
        </div>
      )}

      <div className={styles.actions}>
        <button
          type="button"
          className={`${styles.btn} ${styles.primaryBtn} ${styles.downloadBtn}`}
          disabled={!canDownload}
          title={disabledReason || "Badge · 1080 × 1350 PNG"}
          onClick={onDownloadBadge}
        >
          <BadgeIcon name="down" />
          <span>Download badge</span>
        </button>
        <button
          type="button"
          className={`${styles.btn} ${styles.secondaryBtn} ${styles.storyBtn}`}
          disabled={!canDownload}
          title={disabledReason || "Story · 1080 × 1920 PNG"}
          onClick={onDownloadStory}
        >
          <BadgeIcon name="phone" />
          <span>Save story</span>
        </button>
      </div>

      {canDownload && (
        <button
          type="button"
          className={`${styles.linkBtn} ${styles.mobilePreviewBtn}`}
          onClick={onOpenMobilePreview}
        >
          <BadgeIcon name="expand" />
          <span>Check your badge &amp; story</span>
        </button>
      )}

      <div className={styles.privacy}>
        <BadgeIcon name="lock" />
        <span>Your photo stays on this device.</span>
      </div>
    </div>
  );
}
