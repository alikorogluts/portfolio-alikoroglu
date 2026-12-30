"use client";
import { useEffect } from "react";
export function WeeklyVisit() {
  useEffect(() => {
    if (navigator.doNotTrack === "1" || navigator.webdriver) return;
    const record = (body?: string) =>
      void fetch("/api/visit", {
        method: "POST",
        body,
        credentials: "omit",
        keepalive: true,
      }).catch(() => undefined);
    record();
    if (!("IntersectionObserver" in window)) return;
    const timers = new Map<Element, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          clearTimeout(timers.get(e.target));
          if (e.isIntersecting && e.intersectionRatio >= 0.15) {
            timers.set(
              e.target,
              window.setTimeout(() => {
                if (document.visibilityState !== "visible") return;
                const name = e.target.getAttribute("data-chat-project");
                if (name) record(name);
                observer.unobserve(e.target);
              }, 1000),
            );
          }
        }
      },
      { threshold: [0, 0.15] },
    );
    document
      .querySelectorAll("#projects [data-chat-project]")
      .forEach((el) => observer.observe(el));
    return () => {
      observer.disconnect();
      timers.forEach((id) => clearTimeout(id));
    };
  }, []);
  return null;
}
