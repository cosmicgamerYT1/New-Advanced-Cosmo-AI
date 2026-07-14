"use client";

import { useState, useRef, useEffect } from "react";
import { ModelChoice } from "../lib/types";

const OPTIONS: { id: ModelChoice; label: string; desc: string }[] = [
  { id: "capable", label: "Cosmo Galaxy", desc: "Strongest reasoning & coding — default" },
  { id: "balanced", label: "Cosmo Nebula", desc: "Balanced — smart and fast" },
  { id: "fast", label: "Cosmo Nova", desc: "Fastest — quick answers" },
];

export default function ModelSelector({
  value,
  onChange,
}: {
  value: ModelChoice;
  onChange: (v: ModelChoice) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const current = OPTIONS.find((o) => o.id === value) ?? OPTIONS[1];

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-cosmo-border/60 text-[14px] font-medium transition-colors"
      >
        <span>{current.label}</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
          <path
            d="M6 9l6 6 6-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {open && (
        <div className="absolute top-full left-0 mt-1.5 w-64 bg-cosmo-bubble border border-cosmo-border rounded-xl shadow-lg py-1.5 z-20 animate-fadeIn">
          {OPTIONS.map((opt) => (
            <button
              key={opt.id}
              onClick={() => {
                onChange(opt.id);
                setOpen(false);
              }}
              className={`w-full text-left px-3.5 py-2 hover:bg-cosmo-border/50 transition-colors ${
                opt.id === value ? "bg-cosmo-accent/10" : ""
              }`}
            >
              <div className="text-[14px] font-medium">{opt.label}</div>
              <div className="text-xs text-cosmo-subtext">{opt.desc}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
