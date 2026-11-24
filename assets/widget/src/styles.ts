const STYLE_ID = "comment-coach-styles";

const CSS = `
.comment-coach {
  --comment-coach-ink: #16161f;
  --comment-coach-muted: #5c5c72;
  --comment-coach-accent: #4f8cff;
  --comment-coach-warning: #d97706;
  --comment-coach-danger: #b91c1c;
  --comment-coach-space: 0.75rem;
  --comment-coach-radius: 8px;
  --comment-coach-font: inherit;
  color: var(--comment-coach-ink);
  font-family: var(--comment-coach-font);
  font-size: 0.95rem;
  line-height: 1.5;
  box-sizing: border-box;
  margin-top: var(--comment-coach-space);
  padding: var(--comment-coach-space) 1rem;
}

.comment-coach-status {
  color: var(--comment-coach-muted);
  margin: 0 0 var(--comment-coach-space);
}

.comment-coach-messages {
  list-style: disc;
  margin: 0 0 var(--comment-coach-space);
  padding-left: 1.25rem;
}

.comment-coach-message {
  margin: 0.25rem 0;
}

.comment-coach-message-advisory {
  color: var(--comment-coach-warning);
}

.comment-coach-message-blocking {
  color: var(--comment-coach-danger);
}

.comment-coach-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-bottom: var(--comment-coach-space);
}

.comment-coach-post-again,
.comment-coach-post-anyway,
.comment-coach-post {
  appearance: none;
  background: transparent;
  border: 1px solid var(--comment-coach-accent);
  border-radius: var(--comment-coach-radius);
  color: var(--comment-coach-accent);
  cursor: pointer;
  font: inherit;
  padding: 0.4rem 0.75rem;
}

.comment-coach-post-again:focus-visible,
.comment-coach-post-anyway:focus-visible,
.comment-coach-post:focus-visible,
.comment-coach-similar:focus-visible {
  outline: 2px solid var(--comment-coach-accent);
  outline-offset: 2px;
}

.comment-coach-post-anyway {
  border-color: var(--comment-coach-danger);
  color: var(--comment-coach-danger);
  margin-inline-end: 0.5rem;
}

.comment-coach-post-anyway:disabled,
.comment-coach-post-anyway[aria-disabled="true"] {
  cursor: not-allowed;
  opacity: 0.45;
  pointer-events: none;
}

.comment-coach-similar {
  color: var(--comment-coach-accent);
  display: inline-block;
  margin-bottom: var(--comment-coach-space);
}

.comment-coach[data-busy="true"] .comment-coach-post,
.comment-coach[data-busy="true"] .comment-coach-post-again,
.comment-coach[data-busy="true"] .comment-coach-post-anyway {
  cursor: wait;
  opacity: 0.7;
  pointer-events: none;
}
`;

export function ensureStyles(): void {
  if (typeof document === "undefined") {
    return;
  }
  if (document.getElementById(STYLE_ID)) {
    return;
  }
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS;
  document.head.appendChild(style);
}
