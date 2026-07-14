"use client";

import { useState, useMemo, memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Message } from "../lib/types";

// Matches the marker the AI is instructed to emit when generating an image,
// e.g. [[GENERATE_IMAGE: a robot exploring a blue nebula, 3D render style]]
const IMAGE_MARKER = /\[\[GENERATE_IMAGE:\s*([^\]]+)\]\]/g;

function hashSeed(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash) % 1_000_000;
}

/** Converts any [[GENERATE_IMAGE: ...]] markers in the text into real
 * markdown image syntax pointing at Pollinations' free, keyless image API,
 * so they render as actual pictures through the normal markdown pipeline. */
function preprocessContent(content: string, messageId: string): string {
  return content.replace(IMAGE_MARKER, (_match, promptRaw: string) => {
    const prompt = promptRaw.trim();
    const seed = hashSeed(messageId + prompt);
    const params = new URLSearchParams({
      model: "flux",
      width: "1024",
      height: "1024",
      seed: String(seed),
      safe: "nsfw", // filters sexual/violent content server-side
    });
    const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
      prompt
    )}?${params.toString()}`;
    return `![${prompt.replace(/[\[\]]/g, "")}](${url})`;
  });
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // clipboard API unavailable; fail silently
        }
      }}
      className="text-xs text-cosmo-subtext hover:text-cosmo-text transition-colors flex items-center gap-1"
    >
      {copied ? (
        <>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <path
              d="M5 13l4 4L19 7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Copied
        </>
      ) : (
        <>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none">
            <rect x="9" y="9" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.8" />
            <path
              d="M5 15V5a2 2 0 012-2h10"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          Copy
        </>
      )}
    </button>
  );
}

function GeneratedImage({ src, alt }: { src: string; alt: string }) {
  const [loaded, setLoaded] = useState(false);
  const [errored, setErrored] = useState(false);

  if (errored) {
    return (
      <div className="text-sm text-cosmo-subtext border border-cosmo-border rounded-xl px-4 py-3 my-1">
        Couldn't load the generated image. Try asking again.
      </div>
    );
  }

  return (
    <span className="block my-2">
      <span className="relative block max-w-[420px] rounded-xl overflow-hidden border border-cosmo-border bg-cosmo-bubble/60">
        {!loaded && (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 py-16 text-cosmo-subtext text-sm">
            <span className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cosmo-accent animate-pulseDot [animation-delay:0s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-cosmo-accent animate-pulseDot [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-cosmo-accent animate-pulseDot [animation-delay:0.4s]" />
            </span>
            Generating image…
          </span>
        )}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          onLoad={() => setLoaded(true)}
          onError={() => setErrored(true)}
          className={`w-full h-auto block transition-opacity duration-300 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      </span>
      {alt && (
        <span className="block text-xs text-cosmo-subtext mt-1.5 italic">{alt}</span>
      )}
    </span>
  );
}

function MessageBubble({
  message,
  isStreaming,
}: {
  message: Message;
  isStreaming?: boolean;
}) {
  const isUser = message.role === "user";

  const processedContent = useMemo(
    () => preprocessContent(message.content, message.id),
    [message.content, message.id]
  );

  return (
    <div
      className={`flex gap-3 w-full animate-fadeIn ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      {!isUser && (
        <img
          src="/cosmo-avatar.png"
          alt="Advanced Cosmo AI"
          className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5 shadow-[0_0_10px_rgba(79,142,247,0.5)]"
        />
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
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                img({ src, alt }) {
                  if (!src) return null;
                  return <GeneratedImage src={src} alt={alt ?? ""} />;
                },
                code({ className, children, ...props }: any) {
                  const match = /language-(\w+)/.exec(className || "");
                  const codeText = String(children).replace(/\n$/, "");
                  const isBlock = Boolean(match) || codeText.includes("\n");

                  if (!isBlock) {
                    return (
                      <code className={className} {...props}>
                        {children}
                      </code>
                    );
                  }

                  return (
                    <div className="rounded-lg overflow-hidden my-2 border border-cosmo-border">
                      <div className="flex items-center justify-between px-3 py-1.5 bg-[#0d0f1a] border-b border-cosmo-border">
                        <span className="text-xs text-cosmo-subtext font-mono">
                          {match?.[1] ?? "code"}
                        </span>
                        <CopyButton text={codeText} />
                      </div>
                      <SyntaxHighlighter
                        language={match?.[1] ?? "text"}
                        style={vscDarkPlus}
                        customStyle={{
                          margin: 0,
                          padding: "0.9em 1em",
                          background: "#060812",
                          fontSize: "0.85em",
                        }}
                      >
                        {codeText}
                      </SyntaxHighlighter>
                    </div>
                  );
                },
              }}
            >
              {processedContent}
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

export default memo(MessageBubble);
