"use client";

import { Conversation } from "../lib/types";

export default function Sidebar({
  conversations,
  activeId,
  onSelect,
  onNewChat,
  onDelete,
  collapsed,
  onToggleCollapse,
}: {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
}) {
  return (
    <div
      className={`h-full flex flex-col bg-cosmo-sidebar/80 backdrop-blur-xl border-r border-cosmo-border transition-all duration-200 ${
        collapsed ? "w-[64px]" : "w-[280px]"
      }`}
    >
      <div className="flex items-center justify-between px-3 py-3">
        {!collapsed && (
          <div className="flex items-center gap-2 px-1">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-cosmo-accent to-cosmo-glow flex items-center justify-center text-white font-semibold text-sm shadow-[0_0_12px_rgba(79,142,247,0.55)]">
              C
            </div>
            <span className="font-semibold text-[15px] tracking-tight">
              Advanced Cosmo AI
            </span>
          </div>
        )}
        <button
          onClick={onToggleCollapse}
          className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-cosmo-border/60 text-cosmo-subtext"
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
            <path
              d="M4 6h16M4 12h16M4 18h16"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      <div className="px-3 mt-1">
        <button
          onClick={onNewChat}
          className={`w-full flex items-center gap-2 rounded-lg border border-cosmo-border bg-cosmo-bg/60 hover:bg-cosmo-border/50 hover:border-cosmo-accent/50 transition-colors text-sm font-medium py-2.5 ${
            collapsed ? "justify-center px-0" : "px-3"
          }`}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 5v14M5 12h14"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          {!collapsed && <span>New chat</span>}
        </button>
      </div>

      {!collapsed && (
        <div className="flex-1 overflow-y-auto mt-4 px-2 pb-3">
          <div className="text-xs font-medium text-cosmo-subtext px-2 mb-1.5">
            Recent
          </div>
          <div className="flex flex-col gap-0.5">
            {conversations.length === 0 && (
              <div className="text-xs text-cosmo-subtext px-2 py-2">
                No conversations yet
              </div>
            )}
            {conversations.map((c) => (
              <div
                key={c.id}
                onClick={() => onSelect(c.id)}
                className={`group flex items-center justify-between gap-1 rounded-md px-2.5 py-2 text-sm cursor-pointer transition-colors ${
                  activeId === c.id
                    ? "bg-cosmo-accent/15 text-cosmo-text font-medium"
                    : "hover:bg-cosmo-border/60 text-cosmo-text/90"
                }`}
              >
                <span className="truncate">{c.title || "New chat"}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(c.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-cosmo-subtext hover:text-cosmo-accentDark shrink-0"
                  title="Delete conversation"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                    <path
                      d="M6 6l12 12M18 6L6 18"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {!collapsed && (
        <div className="px-3 py-3 border-t border-cosmo-border">
          <div className="flex items-center gap-2 px-1.5 py-1.5 rounded-md hover:bg-cosmo-border/60 cursor-default">
            <div className="w-7 h-7 rounded-full bg-cosmo-accent/25 text-cosmo-accent flex items-center justify-center text-xs font-semibold border border-cosmo-accent/40">
              U
            </div>
            <span className="text-sm text-cosmo-subtext">Your account</span>
          </div>
        </div>
      )}
    </div>
  );
}
