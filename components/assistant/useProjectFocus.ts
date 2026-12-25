import { useEffect, useState } from "react";

export function useProjectFocus(active: boolean) {
  const [hint, setHint] = useState("");
  useEffect(() => {
    if (!active) return;
    const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-chat-project]"));
    let current = "", timer = 0, frame = 0;
    let preferred: Element | null = null;
    function measure() {
      frame = 0;
      let best = Infinity, next = "";
      for (const card of cards) {
        const {top, bottom, height} = card.getBoundingClientRect();
        const visible = Math.min(innerHeight, bottom) - Math.max(0, top);
        if (height <= 0 || visible < Math.min(height, innerHeight) * .55) continue;
        const score = card === preferred ? -1 : Math.abs((top + bottom - innerHeight) / 2);
        if (score < best) {
          best = score;
          next = card.dataset.chatProject || "";
        }
      }
      if (current === next) return;
      current = next;
      clearTimeout(timer);
      setHint("");
      if (next) timer = window.setTimeout(() => setHint(next), 2200);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    function prefer(event: Event) {
      const card = event.target instanceof Element && event.target.closest("[data-chat-project]");
      if (card && preferred !== card) { preferred = card; schedule(); }
    }
    schedule();
    window.addEventListener("scroll", schedule, {passive:true});
    window.addEventListener("resize", schedule);
    document.addEventListener("pointerover", prefer);
    document.addEventListener("focusin", prefer);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      document.removeEventListener("pointerover", prefer);
      document.removeEventListener("focusin", prefer);
    };
  }, [active]);
  return active ? hint : "";
}
