import { useMemo, useState } from "react";
import { THEMES } from "../constants";
import { useThemeStore } from "../store/useThemeStore";
import { Search, Send, X } from "lucide-react";
import { formatMessageTime } from "../lib/utils";

const PREVIEW_MESSAGES = [
  { id: 1, content: "Hey! How's it going?", isSent: false, time: "2026-01-01T12:00:00" },
  { id: 2, content: "I'm doing great! Just working on some new features.", isSent: true, time: "2026-01-01T12:02:00" },
];

/** Application settings page for live DaisyUI theme selection and preview. */
const SettingsPage = () => {
  const { theme, setTheme } = useThemeStore();
  const [themeQuery, setThemeQuery] = useState("");

  const filteredThemes = useMemo(() => {
    const q = themeQuery.trim().toLowerCase();
    return q ? THEMES.filter((t) => t.includes(q)) : THEMES;
  }, [themeQuery]);

  return (
    <div className="flex-1 container mx-auto px-3 sm:px-4 py-6 sm:py-10 max-w-5xl min-w-0">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold">Theme</h2>
              <span className="badge badge-primary badge-sm capitalize">{theme}</span>
            </div>
            <p className="text-sm text-base-content/70">Choose a theme for your chat interface</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="size-4 text-base-content/50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={themeQuery}
              onChange={(e) => setThemeQuery(e.target.value)}
              placeholder="Filter themes..."
              aria-label="Filter themes"
              className="input input-bordered input-sm h-10 sm:h-9 w-full pl-9 pr-10"
            />
            {themeQuery && (
              <button
                type="button"
                onClick={() => setThemeQuery("")}
                aria-label="Clear theme filter"
                className="absolute right-1 top-1/2 -translate-y-1/2 size-9 flex items-center justify-center rounded-md text-base-content/50 hover:text-base-content"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
        </div>

        {filteredThemes.length === 0 ? (
          <div className="text-center py-8 text-sm text-base-content/60 space-y-2">
            <p>No themes match &quot;{themeQuery.trim()}&quot;</p>
            <button
              type="button"
              onClick={() => setThemeQuery("")}
              className="link link-primary text-xs"
            >
              Show all {THEMES.length} themes
            </button>
          </div>
        ) : (
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
          {filteredThemes.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={theme === t}
              className={`
                group flex flex-col items-center gap-1.5 p-2 rounded-lg transition-colors
                ${theme === t ? "bg-base-200 ring-1 ring-primary/40" : "hover:bg-base-200/50"}
              `}
              onClick={() => setTheme(t)}
            >
              <div className="relative h-8 w-full rounded-md overflow-hidden" data-theme={t}>
                <div className="absolute inset-0 grid grid-cols-4 gap-px p-1">
                  <div className="rounded bg-primary"></div>
                  <div className="rounded bg-secondary"></div>
                  <div className="rounded bg-accent"></div>
                  <div className="rounded bg-neutral"></div>
                </div>
              </div>
              <span className="text-[11px] font-medium truncate w-full text-center">
                {t.charAt(0).toUpperCase() + t.slice(1)}
              </span>
            </button>
          ))}
        </div>
        )}

        {/* Preview Section */}
        <h3 className="text-lg font-semibold mb-3">Preview</h3>
        <div className="rounded-xl border border-base-300 overflow-hidden bg-base-100 shadow-lg">
          <div className="p-2.5 sm:p-4 bg-base-200">
            <div className="max-w-lg mx-auto">
              {/* Mock Chat UI */}
              <div className="bg-base-100 rounded-xl shadow-sm overflow-hidden">
                {/* Chat Header */}
                <div className="px-3 sm:px-4 py-3 border-b border-base-300 bg-base-100">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-content font-medium shrink-0">
                      J
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium text-sm truncate">John Doe</h3>
                      <p className="text-xs text-base-content/70">Online</p>
                    </div>
                  </div>
                </div>

                {/* Chat Messages */}
                <div className="p-3 sm:p-4 space-y-4 min-h-[200px] max-h-[200px] overflow-y-auto bg-base-100">
                  {PREVIEW_MESSAGES.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.isSent ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`
                          max-w-[85%] sm:max-w-[80%] rounded-xl p-3 shadow-sm
                          ${message.isSent ? "bg-primary text-primary-content" : "bg-base-200"}
                        `}
                      >
                        <p className="text-sm break-words">{message.content}</p>
                        <p
                          className={`
                            text-[10px] mt-1.5
                            ${message.isSent ? "text-primary-content/70" : "text-base-content/70"}
                          `}
                        >
                          {formatMessageTime(message.time)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Chat Input */}
                <div className="p-3 sm:p-4 border-t border-base-300 bg-base-100">
                  <div className="flex gap-2 min-w-0">
                    <input
                      type="text"
                      aria-label="Preview message input"
                      className="input input-bordered flex-1 min-w-0 text-sm h-10"
                      placeholder="Type a message..."
                      value="This is a preview"
                      readOnly
                    />
                    <button
                      type="button"
                      aria-label="Send preview message"
                      className="btn btn-primary h-10 min-h-0 shrink-0"
                    >
                      <Send size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default SettingsPage;
