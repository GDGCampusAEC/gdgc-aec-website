import Link from "next/link";
import { TLE_CHILL_CONFIG } from "@/lib/tleAndChill/config";
import { BadgeIcon } from "./BadgeIcons";
import styles from "../badge.module.css";

export function BadgeHeader() {
  return (
    <header className={styles.header}>
      <div className={styles.top}>
        <Link href="/" className={styles.brand} aria-label="GDG on Campus AEC home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={TLE_CHILL_CONFIG.assets.logo}
            alt=""
            className={styles.brandLogo}
            width={49}
            height={25}
          />
          <span>
            {TLE_CHILL_CONFIG.chapterPrefix}{" "}
            <span className={styles.brandSuffix}>
              {TLE_CHILL_CONFIG.chapterSuffix}
            </span>
          </span>
        </Link>

        <div className={styles.topright}>
          <div className={styles.when}>
            <BadgeIcon name="cal" />
            <span>{TLE_CHILL_CONFIG.dateLong}</span>
          </div>
          <i className={styles.divider} aria-hidden="true" />
          <a
            href={TLE_CHILL_CONFIG.lumaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.external}
          >
            <span>Event details</span>
            <BadgeIcon name="external" />
          </a>
        </div>
      </div>
    </header>
  );
}
