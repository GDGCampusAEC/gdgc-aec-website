import styles from "../badge.module.css";

type IconName =
  | "cal"
  | "external"
  | "frost"
  | "up"
  | "portrait"
  | "sun"
  | "frame"
  | "at"
  | "down"
  | "phone"
  | "lock"
  | "expand"
  | "x"
  | "crop";

export function BadgeIcon({
  name,
  className,
}: {
  name: IconName;
  className?: string;
}) {
  const cls = className ? `${styles.icon} ${className}` : styles.icon;

  return (
    <svg viewBox="0 0 24 24" className={cls} aria-hidden="true">
      {name === "cal" && (
        <>
          <rect x="3" y="5" width="18" height="16" rx="3" />
          <path d="M7 3v4m10-4v4M3 10h18M8 14h.2m3.8 0h.2m3.8 0h.2M8 17h.2m3.8 0h.2" />
        </>
      )}
      {name === "external" && <path d="M5 19 19 5M6 5h13v13" />}
      {name === "frost" && (
        <path d="M12 2v20M9 4l3 3 3-3M9 20l3-3 3 3M3 7l18 10M3.5 10.5l4.1-1.1-1-4M17.4 18.6l-1-4 4.1-1.1M21 7 3 17M20.5 10.5l-4.1-1.1 1-4M6.6 18.6l1-4-4.1-1.1" />
      )}
      {name === "up" && (
        <path d="M12 15V3m-5 5 5-5 5 5M4 14v4a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4" />
      )}
      {name === "portrait" && (
        <>
          <circle cx="12" cy="7.8" r="4.1" />
          <path d="M4.7 20.2c0-7.3 14.6-7.3 14.6 0" />
        </>
      )}
      {name === "sun" && (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        </>
      )}
      {name === "frame" && (
        <>
          <path d="M4 9V5a1 1 0 0 1 1-1h4m6 0h4a1 1 0 0 1 1 1v4m0 6v4a1 1 0 0 1-1 1h-4m-6 0H5a1 1 0 0 1-1-1v-4" />
          <circle cx="12" cy="12" r="3.5" />
        </>
      )}
      {name === "at" && (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M16 8v5.5c0 4 5.5 2.8 5.5-1.5a9.5 9.5 0 1 0-4.6 8.1" />
        </>
      )}
      {name === "down" && (
        <path d="M12 3v12m-5-5 5 5 5-5M3.5 15v3A2.5 2.5 0 0 0 6 20.5h12a2.5 2.5 0 0 0 2.5-2.5v-3" />
      )}
      {name === "phone" && (
        <>
          <rect x="5" y="2" width="14" height="20" rx="3" />
          <path d="M10 18.6h4" />
        </>
      )}
      {name === "lock" && (
        <>
          <rect x="5" y="10" width="14" height="11" rx="2.5" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v3" />
        </>
      )}
      {name === "expand" && <path d="M4 9V4h5M4 15v5h5M15 4h5v5M15 20h5v-5" />}
      {name === "x" && <path d="m6 6 12 12M18 6 6 18" />}
      {name === "crop" && <path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14" />}
    </svg>
  );
}
