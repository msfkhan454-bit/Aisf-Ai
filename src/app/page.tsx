"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

const transport = new DefaultChatTransport({ api: "/api/chat" });
type Theme = "system" | "light" | "dark";
const themeChangeEvent = "asif-ai-theme-change";
const colorSchemeQuery = "(prefers-color-scheme: dark)";

function subscribeToTheme(onChange: () => void) {
  window.addEventListener(themeChangeEvent, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(themeChangeEvent, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getThemeSnapshot(): Theme {
  try {
    const savedTheme = window.localStorage.getItem("asif-ai-theme");
    if (savedTheme === "light" || savedTheme === "dark") return savedTheme;
  } catch {
    // Use the system theme when local storage is unavailable.
  }
  return "system";
}

function getSystemThemeSnapshot() {
  return window.matchMedia(colorSchemeQuery).matches;
}

function subscribeToSystemTheme(onChange: () => void) {
  const colorScheme = window.matchMedia(colorSchemeQuery);
  colorScheme.addEventListener("change", onChange);
  return () => colorScheme.removeEventListener("change", onChange);
}

export default function Home() {
  const [input, setInput] = useState("");
  const [sessionTheme, setSessionTheme] = useState<Theme | null>(null);
  const savedTheme = useSyncExternalStore(subscribeToTheme, getThemeSnapshot, () => "system");
  const systemPrefersDark = useSyncExternalStore(
    subscribeToSystemTheme,
    getSystemThemeSnapshot,
    () => false,
  );
  const theme = sessionTheme ?? savedTheme;
  const latestMessageRef = useRef<HTMLDivElement>(null);
  const { messages, sendMessage, status, error, clearError, stop } = useChat({
    transport,
  });

  const isBusy = status === "submitted" || status === "streaming";
  const activeTheme = theme === "system"
    ? systemPrefersDark ? "dark" : "light"
    : theme;

  useEffect(() => {
    latestMessageRef.current?.scrollIntoView({ block: "end" });
  }, [messages, status]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = input.trim();

    if (!text || isBusy) return;

    clearError();
    sendMessage({ text });
    setInput("");
  }

  function toggleTheme() {
    const nextTheme = activeTheme === "dark" ? "light" : "dark";
    setSessionTheme(nextTheme);

    try {
      window.localStorage.setItem("asif-ai-theme", nextTheme);
    } catch {
      // Keep the selected theme in React state for this session.
    }
    window.dispatchEvent(new Event(themeChangeEvent));
  }

  return (
    <main className="chat-shell" data-theme={theme}>
      <header className="topbar">
        <Link className="brand" href="/" aria-label="Asif AI home">
          <span className="brand-mark" aria-hidden="true">
            A
          </span>
          <span>Asif AI</span>
        </Link>
        <div className="header-actions">
          <span className="model-label">
            <span className="status-dot" />
          Groq · GPT OSS 20B
          </span>
          <button
            className="theme-toggle"
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${activeTheme === "dark" ? "light" : "dark"} mode`}
            title={`Switch to ${activeTheme === "dark" ? "light" : "dark"} mode`}
          >
            {activeTheme === "dark" ? (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
              </svg>
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                <path d="M20.4 15.2A8.5 8.5 0 0 1 8.8 3.6 8.5 8.5 0 1 0 20.4 15.2Z" />
              </svg>
            )}
          </button>
        </div>
      </header>

      <section className="conversation" aria-label="Chat conversation">
        {messages.length === 0 ? (
          <div className="welcome">
            <span className="welcome-icon" aria-hidden="true">
              ✳
            </span>
            <p className="eyebrow">YOUR AI CHAT, POWERED BY GROQ</p>
            <h1>What can I help you with?</h1>
            <p className="welcome-copy">
              Ask a question, explore an idea, or get help with a task.
            </p>
            <div className="suggestions" aria-label="Try asking">
              <button
                type="button"
                onClick={() => setInput("Explain a tricky idea in simple terms")}
              >
                <span aria-hidden="true">✳</span> Explain something simply
              </button>
              <button
                type="button"
                onClick={() => setInput("Help me brainstorm a few ideas")}
              >
                <span aria-hidden="true">↗</span> Brainstorm ideas
              </button>
              <button
                type="button"
                onClick={() => setInput("Help me write a clear message")}
              >
                <span aria-hidden="true">✎</span> Help me write
              </button>
            </div>
          </div>
        ) : (
          <div className="message-list" aria-live="polite" aria-relevant="additions text">
            {messages.map((message) => (
              <article
                className={`message-row ${message.role === "user" ? "user-row" : "assistant-row"}`}
                key={message.id}
              >
                {message.role === "assistant" && (
                  <span className="assistant-mark" aria-hidden="true">
                    A
                  </span>
                )}
                <div className="message-content">
                  {message.parts.map((part, index) =>
                    part.type === "text" ? (
                      <p key={`${message.id}-${index}`}>{part.text}</p>
                    ) : null,
                  )}
                </div>
              </article>
            ))}
            {status === "submitted" && (
              <div className="message-row assistant-row" role="status">
                <span className="assistant-mark" aria-hidden="true">
                  A
                </span>
                <div className="typing-indicator" aria-label="Groq is thinking">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}
            {error && (
              <div className="error-banner" role="alert">
                <div>
                  <strong>That message didn’t go through.</strong>
                  <p>{error.message || "Check your connection and try again."}</p>
                </div>
                <button type="button" onClick={clearError} aria-label="Dismiss error">
                  ×
                </button>
              </div>
            )}
            <div ref={latestMessageRef} aria-hidden="true" />
          </div>
        )}
      </section>

      <footer className="composer-area">
        <form className="composer" onSubmit={handleSubmit}>
          <textarea
            aria-label="Message Asif AI"
            placeholder="Message Asif AI…"
            rows={1}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          {isBusy ? (
            <button className="send-button stop-button" type="button" onClick={stop} aria-label="Stop response">
              <span aria-hidden="true">■</span>
            </button>
          ) : (
            <button
              className="send-button"
              type="submit"
              disabled={!input.trim()}
              aria-label="Send message"
            >
              <span aria-hidden="true">↑</span>
            </button>
          )}
        </form>
        <p className="footnote">AI can make mistakes. Check important information.</p>
      </footer>
    </main>
  );
}
