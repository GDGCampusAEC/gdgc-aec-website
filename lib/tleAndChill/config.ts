export const TLE_CHILL_CONFIG = {
  eventName: "TLE & Chill",
  editionLabel: "TLE & Chill · Winter 2026",
  eventType: "Individual competitive programming contest",
  chapterName: "GDG on Campus AEC",
  chapterPrefix: "GDG on Campus",
  chapterSuffix: "AEC",
  venueShortTop: "Asansol",
  venueShortBottom: "Engineering College",
  venueFull: "Asansol Engineering College",
  dateLong: "23 December 2026",
  dateShort: "23 Dec 2026",
  timeRange: "10 AM – 4 PM IST",
  lumaUrl: "https://luma.com/e1bz39a7",
  siteUrl: "https://www.gdgcaec.com",
  siteLabel: "gdgcaec.com",
  pageTitle: "Make your badge · TLE & Chill · GDG on Campus AEC",
  routePath: "/tle-and-chill/badge",

  assets: {
    peaks: "/tle-and-chill/peaks.webp",
    penguin: "/tle-and-chill/penguin.webp",
    logo: "/tle-and-chill/gdg-logo.svg",
  },

  colors: {
    navy: "#0b254c",
    blue: "#155bd7",
    cobalt: "#1156d4",
    slate: "#36567e",
    white: "#ffffff",
  },

  fonts: {
    displayFamily: "TLEInstrument",
    sansFamily: "TLEDMSans",
    monoFamily: "TLEDMMono",
    displayStack:
      '"TLEInstrument","TLEDMSans","Noto Sans Devanagari","Noto Sans Bengali",system-ui,Arial,sans-serif',
    sansStack:
      '"TLEDMSans","Noto Sans Devanagari","Noto Sans Bengali",system-ui,Arial,sans-serif',
    monoStack: '"TLEDMMono",ui-monospace,SFMono-Regular,Menlo,monospace',
  },

  canvas: {
    badgeWidth: 1080,
    badgeHeight: 1350,
    storyWidth: 1080,
    storyHeight: 1920,
    cropPreviewSize: 760,
    thumbSize: 352,
    frame: {
      x: 227,
      y: 322,
      size: 626,
      radius: 46,
    },
  },

  upload: {
    acceptedTypes: ["image/jpeg", "image/png", "image/webp"] as const,
    maxBytes: 10 * 1024 * 1024, // 10 MB
    maxDecodedDimension: 2800,
    minZoom: 1,
    maxZoom: 3,
    zoomStep: 0.01,
    maxNameLength: 80,
    maxHandleLength: 25,
  },
} as const;

export const ACCEPTED_IMAGE_ACCEPT_ATTR =
  TLE_CHILL_CONFIG.upload.acceptedTypes.join(",");
