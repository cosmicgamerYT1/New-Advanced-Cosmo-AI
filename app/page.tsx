"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Sidebar from "./components/Sidebar";
import MessageBubble from "./components/MessageBubble";
import ChatInput from "./components/ChatInput";
import ModelSelector from "./components/ModelSelector";
import { Conversation, Message, ModelChoice } from "./lib/types";

const STORAGE_KEY = "cosmo-ai-conversations";

function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export default function Home() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [model, setModel] = useState<ModelChoice>("balanced");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const hydrated = useRef(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed: Conversation[] = JSON.parse(raw);
        setConversations(parsed);
        if (parsed.length > 0) setActiveId(parsed[0].id);
      }
    } catch {
      // ignore corrupt storage
    }
    hydrated.current = true;
  }, []);

  // Persist to localStorage whenever conversations change
  useEffect(() => {
    if (!hydrated.current) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(conversations));
  }, [conversations]);

  const activeConversation = conversations.find((c) => c.id === activeId) ?? null;

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeConversation?.messages.length, activeConversation?.messages]);

  const createNewChat = useCallback(() => {
    const newConvo: Conversation = {
      id: uid(),
      title: "",
      messages: [],
      createdAt: Date.now(),
    };
    setConversations((prev) => [newConvo, ...prev]);
    setActiveId(newConvo.id);
    setInput("");
    setError(null);
  }, []);

  const deleteConversation = useCallback(
    (id: string) => {
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        setActiveId(null);
      }
    },
    [activeId]
  );

  const updateConversation = useCallback(
    (id: string, updater: (c: Conversation) => Conversation) => {
      setConversations((prev) => prev.map((c) => (c.id === id ? updater(c) : c)));
    },
    []
  );

  const handleSend = useCallback(async () => {
    const text = input.trim();
    if (!text || isStreaming) return;

    setError(null);
    let convoId = activeId;
    let workingConvo = activeConversation;

    // Create a conversation on the fly if none is active
    if (!convoId || !workingConvo) {
      const newConvo: Conversation = {
        id: uid(),
        title: text.slice(0, 48),
        messages: [],
        createdAt: Date.now(),
      };
      setConversations((prev) => [newConvo, ...prev]);
      convoId = newConvo.id;
      workingConvo = newConvo;
      setActiveId(convoId);
    }

    const userMsg: Message = { id: uid(), role: "user", content: text };
    const assistantMsg: Message = { id: uid(), role: "assistant", content: "" };

    updateConversation(convoId, (c) => ({
      ...c,
      title: c.title || text.slice(0, 48),
      messages: [...c.messages, userMsg, assistantMsg],
    }));

    setInput("");
    setIsStreaming(true);

    const history = [...workingConvo.messages, userMsg].map((m) => ({
      role: m.role,
      content: m.content,
    }));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history, model }),
        signal: controller.signal,
      });

      if (!res.ok || !res.body) {
        const errData = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(errData.error || `Request failed (${res.status})`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });

        updateConversation(convoId, (c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === assistantMsg.id ? { ...m, content: accumulated } : m
          ),
        }));
      }
    } catch (err: any) {
      if (err.name !== "AbortError") {
        setError(err.message || "Something went wrong. Please try again.");
        updateConversation(convoId, (c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === assistantMsg.id && !m.content
              ? { ...m, content: "_Sorry, I couldn't generate a response. Please try again._" }
              : m
          ),
        }));
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }, [input, isStreaming, activeId, activeConversation, model, updateConversation]);

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
  }, []);

  return (
    <div className="flex h-screen w-full overflow-hidden">
      <Sidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={setActiveId}
        onNewChat={createNewChat}
        onDelete={deleteConversation}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
      />

      <div className="flex-1 flex flex-col h-full bg-transparent">
        <div className="flex items-center justify-between px-5 py-3 border-b border-cosmo-border/60 backdrop-blur-sm">
          <ModelSelector value={model} onChange={setModel} />
        </div>

        <div className="flex-1 overflow-y-auto">
          {!activeConversation || activeConversation.messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center px-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cosmo-accent to-cosmo-glow flex items-center justify-center text-white text-2xl font-semibold mb-5 shadow-[0_0_30px_rgba(79,142,247,0.45)]">
                C
              </div>
              <h1 className="text-3xl font-semibold mb-2 text-center bg-gradient-to-r from-white via-[#cfe0ff] to-[#b7aefc] bg-clip-text text-transparent">
                Welcome to Advanced Cosmo AI
              </h1>
              <p className="text-cosmo-subtext text-center max-w-md mb-6">
                Ask me anything — I can help with writing, analysis, code, brainstorming, and more.
              </p>
              <div className="w-full max-w-[560px]">
                <ChatInput
                  value={input}
                  onChange={setInput}
                  onSend={handleSend}
                  onStop={handleStop}
                  isStreaming={isStreaming}
                />
              </div>
            </div>
          ) : (
            <div className="max-w-[820px] mx-auto px-4 py-6 flex flex-col gap-5">
              {activeConversation.messages.map((m) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  isStreaming={isStreaming && m.role === "assistant" && !m.content}
                />
              ))}
              {error && (
                <div className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2 max-w-[720px]">
                  {error}
                </div>
              )}
              <div ref={bottomRef} />
            </div>
          )}
        </div>

        {activeConversation && activeConversation.messages.length > 0 && (
          <ChatInput
            value={input}
            onChange={setInput}
            onSend={handleSend}
            onStop={handleStop}
            isStreaming={isStreaming}
          />
        )}
      </div>
    </div>
  );
}
