"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Message } from "../lib/types";

export default function MessageBubble({
  message,
  isStreaming,
}: {
  message: Message;
  isStreaming?: boolean;
}) {
  const isUser = message.role === "user";

  return (
    <div
      className={`flex gap-3 w-full animate-fadeIn ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      {!isUser && (
        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cosmo-accent to-cosmo-glow flex items-center justify-center text-white text-xs font-semibold shrink-0 mt-0.5 shadow-[0_0_10px_rgba(79,142,247,0.5)]">
          C
        </div>
      )}

      <div
        className={`max-w-[720px] rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed ${
          isUser
            ? "bg-cosmo-userBubble text-cosmo-text rounded-tr-sm border border-cosmo-accent/20"
            : "bg-cosmo-bubble text-cosmo-text rounded-tl-sm shadow-sm border border-cosmo-border/70"
        }`}
      >
        {message.content ? (
          <div className="prose-cosmo">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {message.content}
            </ReactMarkdown>
          </div>
        ) : isStreaming ? (
          <div className="flex gap-1 py-1">
            <span className="w-1.5 h-1.5 rounded-full bg-cosmo-subtext animate-pulseDot [animation-delay:0s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-cosmo-subtext animate-pulseDot [animation-delay:0.2s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-cosmo-subtext animate-pulseDot [animation-delay:0.4s]" />
          </div>
        ) : null}
      </div>

      {isUser && (
        <div className="w-7 h-7 rounded-full bg-cosmo-accent/25 text-cosmo-accent border border-cosmo-accent/40 flex items-center justify-center text-xs font-semibold shrink-0 mt-0.5">
          U
        </div>
      )}
    </div>
  );
}
