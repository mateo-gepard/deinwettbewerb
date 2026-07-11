"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { PassMark } from "@/components/pass-mark";
import type { CompetitionCategory } from "@/lib/types";

type RegisterSample = {
  id: string;
  name: string;
  format: string;
};

export function HomeRegister({
  categories,
  samples,
}: {
  categories: CompetitionCategory[];
  samples: Record<string, RegisterSample>;
}) {
  const orbitId = useId();
  const topicRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const [activeId, setActiveId] = useState(categories[0]?.id ?? "");
  const active = categories.find((category) => category.id === activeId) ?? categories[0];
  const activeIndex = Math.max(0, categories.findIndex((category) => category.id === active?.id));
  const sample = active ? samples[active.id] : undefined;

  if (!active) return null;

  function activateTopic(index: number) {
    const category = categories[index];
    if (!category) return;

    setActiveId(category.id);
    topicRefs.current[index]?.focus();
  }

  function handleTopicKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;

    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % categories.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + categories.length) % categories.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = categories.length - 1;
    }

    if (nextIndex === null) return;

    event.preventDefault();
    activateTopic(nextIndex);
  }

  const panelId = `${orbitId}-result`;

  return (
    <section
      className="home-orbit"
      aria-label="Match-Mobilé"
      aria-describedby={`${orbitId}-description`}
      style={{
        "--home-orbit-color": active.color,
        "--home-orbit-tint": active.tint,
        "--home-orbit-active-index": activeIndex,
      } as CSSProperties}
    >
      <p className="home-orbit__sr-only" id={`${orbitId}-description`}>
        Person oder Projekt, Interesse und verfügbare Zeit werden für die Auswahl zusammengeführt. Wähle
        einen der neun Themenpunkte, um einen passenden Beispielwettbewerb zu sehen.
      </p>

      <p className="home-orbit__caption">3 Angaben · 1 passender Wettbewerb</p>

      <svg
        className="home-orbit__drawing"
        viewBox="0 0 640 640"
        aria-hidden="true"
        focusable="false"
      >
        <circle className="home-orbit__ring home-orbit__ring--inner" cx="345" cy="320" r="108" />
        <path className="home-orbit__tether home-orbit__tether--person" d="M142 170C234 170 252 276 313 307" />
        <path className="home-orbit__tether home-orbit__tether--interest" d="M126 320H307" />
        <path className="home-orbit__tether home-orbit__tether--time" d="M142 470C234 470 252 364 313 333" />
        <path className="home-orbit__tether home-orbit__tether--result" d="M377 320C430 320 470 295 532 320" />
        <path className="home-orbit__direction" d="m514 311 12 9-12 9" />
        <circle className="home-orbit__anchor" cx="345" cy="320" r="28" />
        <circle className="home-orbit__pin home-orbit__pin--person" cx="142" cy="170" r="5" />
        <circle className="home-orbit__pin home-orbit__pin--interest" cx="126" cy="320" r="5" />
        <circle className="home-orbit__pin home-orbit__pin--time" cx="142" cy="470" r="5" />
        <circle className="home-orbit__pin home-orbit__pin--result" cx="532" cy="320" r="5" />
      </svg>

      <div
        className="home-orbit__satellite home-orbit__satellite--person"
        style={{ top: "26.5625%", left: "22.1875%" }}
      >
        <span>Person</span>
      </div>
      <div
        className="home-orbit__satellite home-orbit__satellite--interest"
        style={{ top: "50%", left: "19.6875%" }}
      >
        <span>Interesse</span>
      </div>
      <div
        className="home-orbit__satellite home-orbit__satellite--time"
        style={{ top: "73.4375%", left: "22.1875%" }}
      >
        <span>Zeit</span>
      </div>

      <div className="home-orbit__center" style={{ top: "50%", left: "53.90625%" }}>
        <PassMark className="home-orbit__mark" label="Zentrale Passmarke" />
      </div>

      <div
        className="home-orbit__topics"
        role="tablist"
        aria-label="Themenpfad auswählen"
        aria-orientation="horizontal"
        style={{ top: "50%", left: "53.90625%" }}
      >
        {categories.map((category, index) => {
          const isActive = active.id === category.id;

          return (
            <button
              className={`home-orbit__topic${isActive ? " is-active" : ""}`}
              id={`${orbitId}-${category.id}-topic`}
              key={category.id}
              ref={(node) => {
                topicRefs.current[index] = node;
              }}
              type="button"
              role="tab"
              tabIndex={isActive ? 0 : -1}
              aria-controls={panelId}
              aria-label={category.label}
              aria-selected={isActive}
              onClick={() => setActiveId(category.id)}
              onKeyDown={(event) => handleTopicKeyDown(event, index)}
              style={{
                "--home-orbit-angle": `${categories.length > 1 ? 30 + index * (300 / (categories.length - 1)) : 180}deg`,
                "--home-orbit-topic-color": category.color,
                "--home-orbit-topic-tint": category.tint,
              } as CSSProperties}
            >
              <span className="home-orbit__topic-dot" aria-hidden="true" />
            </button>
          );
        })}
      </div>

      <article
        className="home-orbit__flag"
        id={panelId}
        role="tabpanel"
        aria-labelledby={`${orbitId}-${active.id}-topic`}
        aria-live="polite"
        style={{ top: "50%", left: "83.125%" }}
      >
        <Link
          className="home-orbit__flag-link"
          href={sample?.id ? `/wettbewerb/${sample.id}` : "/register"}
        >
          <strong className="home-orbit__flag-name" key={active.id}>
            {sample?.name ?? active.label}
          </strong>
          <span className="home-orbit__flag-tab">{active.short}</span>
          <span className="home-orbit__flag-arrow" aria-hidden="true">↗</span>
          <span className="home-orbit__sr-only">Wettbewerbsdetails öffnen</span>
        </Link>
      </article>
    </section>
  );
}
