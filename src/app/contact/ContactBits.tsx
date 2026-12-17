"use client";

import { useEffect, useState } from "react";
import { FiCheck, FiCopy } from "react-icons/fi";

/** Copies the address, for people whose mail lives in a browser tab and mailto: opens nothing. */
export function CopyEmail({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "copied" | "selected">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const t = setTimeout(() => setState("idle"), 2600);
    return () => clearTimeout(t);
  }, [state]);

  // The older copy command, for browsers or frames that refuse the Clipboard API.
  function legacyCopy() {
    const ta = document.createElement("textarea");
    ta.value = email;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;top:0;left:0;opacity:0;";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {}
    ta.remove();
    return ok;
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
      return setState("copied");
    } catch {}
    if (legacyCopy()) return setState("copied");
    // Nothing worked: select the address on the page so it can be copied by hand.
    const el = document.getElementById("contact-email");
    if (el) getSelection()?.selectAllChildren(el);
    setState("selected");
  }

  const label = state === "copied" ? "Copied" : state === "selected" ? "Address selected" : "Copy address";
  return (
    <button type="button" className="neo-btn neo-btn-ghost neo-copy" onClick={copy}>
      {state === "copied" ? <FiCheck aria-hidden /> : <FiCopy aria-hidden />}
      {label}
      <span className="sr-only" aria-live="polite">{state === "copied" ? "Email address copied" : state === "selected" ? "Email address selected" : ""}</span>
    </button>
  );
}

/** The time where I am, so nobody has to work out the time zone. Rendered after mount to match the reader's clock. */
export function LocalTime({ zone }: { zone: string }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 20_000);
    return () => clearInterval(t);
  }, []);

  if (!now) return <span className="neo-time">&nbsp;</span>;
  const time = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: zone }).format(now);
  const abbr = new Intl.DateTimeFormat("en-GB", { timeZone: zone, timeZoneName: "short" })
    .formatToParts(now)
    .find((p) => p.type === "timeZoneName")?.value;
  return (
    <span className="neo-time">
      <time dateTime={now.toISOString()}>{time}</time> local time{abbr ? ` (${abbr})` : ""}
    </span>
  );
}
