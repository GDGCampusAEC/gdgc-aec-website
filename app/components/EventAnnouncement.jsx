"use client";

import Script from "next/script";
import { useRef } from "react";

const EVENT_URL = "https://luma.com/event/evt-WKX91dJYnrq9y8r";
const MESSAGE = "✦ UPCOMING EVENT — REGISTRATIONS OPEN — JOIN GDGC —";

function AnnouncementGroup() {
  return (
    <span
      className="flex w-max shrink-0 items-center px-3 whitespace-nowrap font-sans text-[0.7rem] font-semibold tracking-[0.12em] transition-[filter] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:brightness-110 group-focus-visible:brightness-110 motion-reduce:transition-none sm:px-5 sm:text-[0.78rem]"
      aria-hidden="true"
    >
      {[0, 1, 2].map((copy) => (
        <span className="inline-flex shrink-0 items-center gap-3 px-3 sm:gap-4 sm:px-5" key={copy}>
          <span>{MESSAGE}</span>
          <span className="inline-flex items-center gap-1 rounded-full !bg-white px-2.5 py-1 !text-[#202124] shadow-sm transition-[transform,box-shadow,background-color] duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:scale-[1.04] group-hover:!bg-gray-100 group-hover:shadow-lg group-focus-visible:-translate-y-0.5 group-focus-visible:scale-[1.04] group-focus-visible:!bg-gray-100 motion-reduce:transition-none">
            <span className="relative after:absolute after:bottom-0 after:left-0 after:h-px after:w-full after:origin-left after:scale-x-0 after:bg-[#3c75af] after:transition-transform after:duration-400 after:ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:after:scale-x-100 group-focus-visible:after:scale-x-100 motion-reduce:after:transition-none">Register in TLE &amp;  Chill</span>
            <span className="transition-transform duration-400 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-focus-visible:-translate-y-0.5 group-focus-visible:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true">↗</span>
          </span>
        </span>
      ))}
    </span>
  );
}

export default function EventAnnouncement() {
  const stripRef = useRef(null);

  function handlePointerMove(event) {
    const strip = stripRef.current;
    if (!strip || event.pointerType === "touch") return;

    const bounds = strip.getBoundingClientRect();
    strip.style.setProperty("--pointer-x", `${event.clientX - bounds.left}px`);
    strip.style.setProperty("--pointer-y", `${event.clientY - bounds.top}px`);
  }

  return (
    <>
      <aside
        ref={stripRef}
        onPointerMove={handlePointerMove}
        className="group relative z-[60] w-full rounded-none overflow-hidden border-y border-[#fbb03b]/25 bg-[#fffdf5] text-[#202124]"
        aria-label="Upcoming event announcement"
      >
        <a
          className="relative z-0 group luma-checkout--button flex min-h-[46px] items-center !rounded-none overflow-hidden !bg-[#111827] !text-white transition-colors duration-300 ease-out hover:!bg-[#1f2937] focus-visible:!bg-[#1f2937] no-underline outline-offset-[-3px] sm:min-h-[50px]"
          href={EVENT_URL}
          data-luma-action="checkout"
          data-luma-event-id="evt-WKX91dJYnrq9y8r"
          aria-label="Upcoming event. Registrations open. Join GDGC. Register in TLE and Chill."
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none"
            style={{ background: "radial-gradient(280px circle at var(--pointer-x, 50%) var(--pointer-y, 50%), rgba(255,255,255,0.2), transparent 72%)" }}
          />
          <span className="relative z-10 animate-marquee flex w-max shrink-0 motion-reduce:animate-none group-hover:[animation-play-state:paused] group-focus-visible:[animation-play-state:paused]">
            <AnnouncementGroup />
            <AnnouncementGroup />
          </span>
        </a>
      </aside>
      <Script
        id="luma-checkout"
        src="https://embed.lu.ma/checkout-button.js"
        strategy="afterInteractive"
      />
    </>
  );
}
