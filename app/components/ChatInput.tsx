"use client";

import { useRef, useEffect } from "react";

export default function ChatInput({
  value,
  onChange,
  onSend,
  onStop,
  isStreaming,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  onStop: () => void;
  isStreaming: boolean;
  disabled?: boolean;
}) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 200) + "px";
  }, [value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isStreaming && value.trim()) onSend();
    }
  };

  return (
    <div className="w-full max-w-[760px] mx-auto px-4 pb-4">
      <div className="flex items-end gap-2 bg-cosmo-bubble/90 backdrop-blur-md border border-cosmo-border rounded-2xl shadow-[0_0_0_1px_rgba(79,142,247,0.04)] px-3 py-2.5 focus-within:border-cosmo-accent/60 focus-within:shadow-[0_0_18px_rgba(79,142,247,0.15)] transition-all">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message Advanced Cosmo AI..."
          rows={1}
          disabled={disabled}
          className="flex-1 resize-none bg-transparent outline-none text-[15px] leading-relaxed max-h-[200px] py-1.5 px-1 placeholder:text-cosmo-subtext disabled:opacity-60"
        />
        {isStreaming ? (
          <button
            onClick={onStop}
            className="shrink-0 w-9 h-9 rounded-full bg-cosmo-text text-cosmo-bg flex items-center justify-center hover:opacity-90 transition-opacity"
            title="Stop generating"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <rect x="5" y="5" width="14" height="14" rx="2" />
            </svg>
          </button>
        ) : (
          <button
            onClick={onSend}
            disabled={!value.trim() || disabled}
            className="shrink-0 w-9 h-9 rounded-full bg-cosmo-accent text-white flex items-center justify-center hover:bg-cosmo-accentDark transition-colors disabled:opacity-40 disabled:hover:bg-cosmo-accent"
            title="Send message"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M12 19V5M5 12l7-7 7 7"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
      </div>
      <div className="text-center text-xs text-cosmo-subtext mt-2">
        Advanced Cosmo AI can make mistakes. Consider checking important information.
      </div>
    </div>
  );
}
