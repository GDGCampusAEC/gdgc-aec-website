"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TLE_CHILL_CONFIG } from "@/lib/tleAndChill/config";
import { drawSquarePhoto, type PhotoCropState } from "@/lib/tleAndChill/renderer";
import { clampCrop, isSoftCrop } from "@/lib/tleAndChill/utils";
import { BadgeIcon } from "./BadgeIcons";
import styles from "../badge.module.css";

interface CropDialogProps {
  isOpen: boolean;
  initialCrop: PhotoCropState | null;
  penguinAsset: HTMLImageElement | null;
  onApply: (crop: PhotoCropState) => void;
  onCancel: () => void;
}

interface PointerSample {
  cx: number;
  cy: number;
  d: number;
}

function getSample(fingers: Map<number, [number, number]>): PointerSample {
  const points = Array.from(fingers.values());
  const [x, y] = points[0];
  const [u, v] = points[1] || points[0];
  return { cx: (x + u) / 2, cy: (y + v) / 2, d: Math.hypot(x - u, y - v) };
}

export function CropDialog({
  isOpen,
  initialCrop,
  penguinAsset,
  onApply,
  onCancel,
}: CropDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const draftRef = useRef<PhotoCropState | null>(null);
  const fingersRef = useRef<Map<number, [number, number]>>(new Map());
  const gestureRef = useRef<PointerSample | null>(null);

  const [zoom, setZoom] = useState(1);
  const [warningText, setWarningText] = useState("");
  const [isSoft, setIsSoft] = useState(false);

  const paintCrop = useCallback(() => {
    const canvas = canvasRef.current;
    const draft = draftRef.current;
    if (!canvas || !draft || !penguinAsset) return;

    const g = canvas.getContext("2d");
    if (!g) return;
    g.imageSmoothingQuality = "high";
    drawSquarePhoto(g, draft, penguinAsset, 0, 0, canvas.width);

    const showGrid =
      fingersRef.current.size > 0 ||
      (typeof canvas.matches === "function" && canvas.matches(":focus-visible"));
    if (showGrid) {
      g.save();
      g.strokeStyle = "#ffffffad";
      g.lineWidth = 2;
      g.beginPath();
      for (let i = 1; i <= 2; i++) {
        const p = (canvas.width * i) / 3;
        g.moveTo(p, 0);
        g.lineTo(p, canvas.height);
        g.moveTo(0, p);
        g.lineTo(canvas.width, p);
      }
      g.stroke();
      g.restore();
    }

    const clamped = clampCrop({
      width: draft.img.width,
      height: draft.img.height,
      x: draft.x,
      y: draft.y,
      z: draft.z,
    });
    const soft = isSoftCrop(clamped.side);
    setIsSoft(soft);
    setWarningText(
      soft
        ? "Soft crop · Aim for at least 626 × 626 px."
        : `Square crop · ${Math.floor(clamped.side)} × ${Math.floor(clamped.side)} px`
    );
    setZoom(clamped.z);
  }, [penguinAsset]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && initialCrop) {
      draftRef.current = { ...initialCrop };
      fingersRef.current.clear();
      gestureRef.current = null;
      if (!dialog.open) {
        dialog.showModal();
      }
      paintCrop();
    } else {
      if (dialog.open) {
        dialog.close();
      }
      draftRef.current = null;
      fingersRef.current.clear();
      gestureRef.current = null;
      const canvas = canvasRef.current;
      canvas?.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [isOpen, initialCrop, paintCrop]);

  const pointerXY = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [
      (e.clientX - rect.left) / rect.width - 0.5,
      (e.clientY - rect.top) / rect.height - 0.5,
    ];
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!draftRef.current || fingersRef.current.size > 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    fingersRef.current.set(e.pointerId, pointerXY(e));
    gestureRef.current = getSample(fingersRef.current);
    paintCrop();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const draft = draftRef.current;
    const gesture = gestureRef.current;
    if (!draft || !gesture || !fingersRef.current.has(e.pointerId)) return;

    fingersRef.current.set(e.pointerId, pointerXY(e));
    const next = getSample(fingersRef.current);
    const prevClamped = clampCrop({
      width: draft.img.width,
      height: draft.img.height,
      x: draft.x,
      y: draft.y,
      z: draft.z,
    });

    if (gesture.d > 0.01) {
      draft.z = Math.min(
        TLE_CHILL_CONFIG.upload.maxZoom,
        Math.max(
          TLE_CHILL_CONFIG.upload.minZoom,
          (draft.z * next.d) / gesture.d
        )
      );
    }
    const side = Math.min(draft.img.width, draft.img.height) / draft.z;
    draft.x += next.cx * side - gesture.cx * prevClamped.side;
    draft.y += next.cy * side - gesture.cy * prevClamped.side;
    gestureRef.current = next;
    paintCrop();
  };

  const handleLostPointerCapture = (e: React.PointerEvent<HTMLCanvasElement>) => {
    fingersRef.current.delete(e.pointerId);
    gestureRef.current = fingersRef.current.size
      ? getSample(fingersRef.current)
      : null;
    paintCrop();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const deltas: Record<string, [number, number]> = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    };
    const delta = deltas[e.key];
    const draft = draftRef.current;
    if (!delta || !draft) return;

    e.preventDefault();
    const clamped = clampCrop({
      width: draft.img.width,
      height: draft.img.height,
      x: draft.x,
      y: draft.y,
      z: draft.z,
    });
    const step = clamped.side * (e.shiftKey ? 0.06 : 0.014);
    draft.x += delta[0] * step;
    draft.y += delta[1] * step;
    paintCrop();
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
      onCancel();
    }
  };

  const handleReset = () => {
    if (!draftRef.current) return;
    draftRef.current.x = 0;
    draftRef.current.y = 0;
    draftRef.current.z = 1;
    paintCrop();
  };

  const handleZoomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!draftRef.current) return;
    draftRef.current.z = Number(e.target.value);
    paintCrop();
  };

  const handleApply = () => {
    if (!draftRef.current) return;
    const draft = draftRef.current;
    const clamped = clampCrop({
      width: draft.img.width,
      height: draft.img.height,
      x: draft.x,
      y: draft.y,
      z: draft.z,
    });
    onApply({
      img: draft.img,
      x: clamped.x,
      y: clamped.y,
      z: clamped.z,
    });
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="tle-crop-title"
      aria-describedby="tle-crop-instructions"
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      onClick={handleBackdropClick}
    >
      <div className={styles.popbar}>
        <h2 id="tle-crop-title">Frame your photo</h2>
        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Close photo editor"
          onClick={onCancel}
        >
          <BadgeIcon name="x" />
        </button>
      </div>
      <p className={styles.help} id="tle-crop-instructions">
        Drag or use the arrow keys to center your face. Pinch or use the slider
        to zoom.
      </p>
      <canvas
        ref={canvasRef}
        className={styles.cropCanvas}
        width={TLE_CHILL_CONFIG.canvas.cropPreviewSize}
        height={TLE_CHILL_CONFIG.canvas.cropPreviewSize}
        tabIndex={0}
        role="group"
        aria-label="Square photo crop"
        aria-describedby="tle-crop-instructions"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onLostPointerCapture={handleLostPointerCapture}
        onFocus={paintCrop}
        onBlur={paintCrop}
        onKeyDown={handleKeyDown}
      />
      <div className={styles.rangeRow}>
        <label htmlFor="tle-crop-zoom">Zoom</label>
        <input
          id="tle-crop-zoom"
          type="range"
          className={styles.rangeInput}
          min={TLE_CHILL_CONFIG.upload.minZoom}
          max={TLE_CHILL_CONFIG.upload.maxZoom}
          step={TLE_CHILL_CONFIG.upload.zoomStep}
          value={zoom}
          onChange={handleZoomChange}
        />
        <output className={styles.pctOutput} htmlFor="tle-crop-zoom">
          {Math.round(zoom * 100)}%
        </output>
      </div>
      <p
        className={`${styles.cropWarning} ${isSoft ? styles.cropWarningLow : ""}`}
        role="status"
      >
        {warningText}
      </p>
      <div className={styles.editActions}>
        <button
          type="button"
          className={`${styles.linkBtn} ${styles.editReset}`}
          onClick={handleReset}
        >
          Reset
        </button>
        <button
          type="button"
          className={`${styles.btn} ${styles.secondaryBtn}`}
          onClick={onCancel}
        >
          Cancel
        </button>
        <button
          type="button"
          className={`${styles.btn} ${styles.primaryBtn}`}
          onClick={handleApply}
        >
          Use photo
        </button>
      </div>
    </dialog>
  );
}
