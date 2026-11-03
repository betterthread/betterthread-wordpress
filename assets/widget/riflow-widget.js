"use strict";
var RiFlowWidget = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // packages/widget/src/index.ts
  var index_exports = {};
  __export(index_exports, {
    decideView: () => decideView,
    mount: () => mount,
    postScore: () => postScore
  });

  // packages/widget/src/check.ts
  var SCORE_TIMEOUT_MS = 8e3;
  async function postScore(input) {
    const fetchImpl = input.fetch ?? globalThis.fetch.bind(globalThis);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), SCORE_TIMEOUT_MS);
    const onAbort = () => controller.abort();
    input.signal?.addEventListener("abort", onAbort);
    try {
      const response = await fetchImpl(input.scoreUrl, {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json"
        },
        body: JSON.stringify(input.body),
        signal: controller.signal
      });
      const data = await response.json().catch(() => void 0);
      if (!response.ok) {
        return { ok: false, error: readHostError(data) };
      }
      if (!isScoreResponse(data)) {
        return { ok: false };
      }
      return { ok: true, response: data };
    } catch {
      return { ok: false };
    } finally {
      clearTimeout(timeout);
      input.signal?.removeEventListener("abort", onAbort);
    }
  }
  function readHostError(data) {
    if (!data || typeof data !== "object") {
      return void 0;
    }
    const body = data;
    const error = {};
    if (typeof body.code === "string") {
      error.code = body.code;
    }
    if (typeof body.message === "string") {
      error.message = body.message;
    }
    return error.code !== void 0 || error.message !== void 0 ? error : void 0;
  }
  function isScoreResponse(data) {
    if (!data || typeof data !== "object") {
      return false;
    }
    const body = data;
    if (body.outcome !== "passed" && body.outcome !== "warning" && body.outcome !== "failed") {
      return false;
    }
    if (body.enforcement !== "shadow" && body.enforcement !== "enforce") {
      return false;
    }
    return Array.isArray(body.criteria);
  }

  // packages/widget/src/styles.ts
  var STYLE_ID = "comment-coach-styles";
  var CSS = `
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
  margin-top: var(--comment-coach-space);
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
  function ensureStyles() {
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

  // packages/widget/src/view.ts
  function decideView(response) {
    if (response.enforcement === "shadow") {
      return {
        silent: true,
        allowPost: true,
        showMessages: false,
        showPostAgain: false,
        showPostAnyway: false,
        messages: []
      };
    }
    const failed = response.criteria.filter((item) => item.result === "failed");
    const messages = failed.flatMap((item) => {
      if (typeof item.message !== "string" || item.message.length === 0) {
        return [];
      }
      return [{ text: item.message, advisory: item.advisory }];
    });
    const similar = failed.find(
      (item) => typeof item.similarCommentId === "string" && item.similarCommentId.length > 0
    )?.similarCommentId;
    if (response.outcome === "passed") {
      return {
        silent: true,
        allowPost: true,
        showMessages: false,
        showPostAgain: false,
        showPostAnyway: false,
        messages: []
      };
    }
    if (response.outcome === "failed") {
      return {
        silent: false,
        allowPost: false,
        showMessages: true,
        showPostAgain: true,
        showPostAnyway: false,
        messages,
        similarCommentId: similar
      };
    }
    return {
      silent: false,
      allowPost: false,
      showMessages: true,
      showPostAgain: true,
      showPostAnyway: true,
      messages,
      similarCommentId: similar
    };
  }

  // packages/widget/src/mount.ts
  function mount(options) {
    if (!options.form && !options.onPost) {
      throw new Error("Pass form or onPost.");
    }
    if (options.form && options.onPost) {
      throw new Error("Pass form or onPost, not both.");
    }
    ensureStyles();
    const elements = resolveElements(options);
    const root = elements.root;
    root.className = "comment-coach";
    root.setAttribute("aria-live", "polite");
    let busy = false;
    let bypassCheck = false;
    const setBusy = (next) => {
      busy = next;
      root.dataset.busy = next ? "true" : "false";
    };
    const clearUi = () => {
      root.replaceChildren();
    };
    const renderWaiting = () => {
      clearUi();
      const status = document.createElement("p");
      status.className = "comment-coach-status";
      status.textContent = "Checking your comment\u2026";
      root.appendChild(status);
    };
    const renderDecision = (response) => {
      const view = decideView(response);
      if (view.silent) {
        clearUi();
        return true;
      }
      clearUi();
      if (view.showMessages && view.messages.length > 0) {
        const list = document.createElement("ul");
        list.className = "comment-coach-messages";
        for (const message of view.messages) {
          const item = document.createElement("li");
          item.className = message.advisory ? "comment-coach-message comment-coach-message-advisory" : "comment-coach-message comment-coach-message-blocking";
          item.textContent = message.text;
          list.appendChild(item);
        }
        root.appendChild(list);
      }
      if (view.similarCommentId) {
        const href = resolveSimilarUrl(options.similarCommentUrl, view.similarCommentId);
        if (href) {
          const link = document.createElement("a");
          link.className = "comment-coach-similar";
          link.href = href;
          link.textContent = "Reply to this instead";
          root.appendChild(link);
        }
      }
      if (view.showPostAgain || view.showPostAnyway) {
        const actions = document.createElement("div");
        actions.className = "comment-coach-actions";
        if (view.showPostAgain) {
          const again = document.createElement("button");
          again.type = "button";
          again.className = "comment-coach-post-again";
          again.textContent = "Post again";
          again.addEventListener("click", () => {
            void runCheck();
          });
          actions.appendChild(again);
        }
        if (view.showPostAnyway) {
          const anyway = document.createElement("button");
          anyway.type = "button";
          anyway.className = "comment-coach-post-anyway";
          anyway.textContent = "Post anyway";
          anyway.addEventListener("click", () => {
            void acceptPost();
          });
          actions.appendChild(anyway);
        }
        root.appendChild(actions);
      }
      return false;
    };
    const acceptPost = async () => {
      const comment = elements.textarea.value;
      if (options.onPost) {
        clearUi();
        await options.onPost(comment);
        renderPostButton();
        return;
      }
      if (!elements.form) {
        return;
      }
      bypassCheck = true;
      clearUi();
      elements.form.submit();
    };
    const runCheck = async () => {
      if (busy) {
        return;
      }
      const comment = elements.textarea.value.trim();
      if (!comment) {
        return;
      }
      setBusy(true);
      renderWaiting();
      let token;
      try {
        token = options.getToken ? await options.getToken() : void 0;
      } catch {
        token = void 0;
      }
      const result = await postScore({
        scoreUrl: options.scoreUrl,
        body: {
          commentText: comment,
          contextId: options.contextId,
          ...token ? { token } : {}
        },
        fetch: options.fetch
      });
      setBusy(false);
      if (!result.ok) {
        clearUi();
        renderPostButton();
        if (result.error) {
          options.onError?.(result.error);
        }
        return;
      }
      options.onScore?.(result.response, {
        commentText: comment,
        contextId: options.contextId
      });
      if (renderDecision(result.response)) {
        await acceptPost();
      }
    };
    const onSubmit = (event) => {
      if (bypassCheck) {
        bypassCheck = false;
        return;
      }
      event.preventDefault();
      void runCheck();
    };
    const renderPostButton = () => {
      if (!options.onPost) {
        return;
      }
      const postButton = document.createElement("button");
      postButton.type = "button";
      postButton.className = "comment-coach-post";
      postButton.textContent = "Post";
      postButton.addEventListener("click", () => {
        void runCheck();
      });
      root.appendChild(postButton);
    };
    if (options.onPost) {
      renderPostButton();
    } else if (elements.form) {
      elements.form.addEventListener("submit", onSubmit);
    }
    return {
      unmount() {
        if (elements.form) {
          elements.form.removeEventListener("submit", onSubmit);
        }
        root.replaceChildren();
        root.remove();
      }
    };
  }
  function resolveElements(options) {
    const textarea = resolveTextarea(options.textarea);
    const form = options.form === void 0 ? void 0 : resolveForm(options.form, textarea);
    const target = options.target === void 0 ? void 0 : typeof options.target === "string" ? queryElement(options.target) : options.target;
    const root = document.createElement("div");
    if (target) {
      target.appendChild(root);
    } else {
      textarea.insertAdjacentElement("afterend", root);
    }
    return { textarea, form, root };
  }
  function resolveTextarea(value) {
    if (typeof value !== "string") {
      return value;
    }
    const element = document.querySelector(value);
    if (!(element instanceof HTMLTextAreaElement)) {
      throw new Error(`No textarea matched ${value}.`);
    }
    return element;
  }
  function resolveForm(value, textarea) {
    if (typeof value !== "string") {
      return value;
    }
    const element = document.querySelector(value);
    if (element instanceof HTMLFormElement) {
      return element;
    }
    if (textarea.form) {
      return textarea.form;
    }
    throw new Error(`No form matched ${value}.`);
  }
  function queryElement(selector) {
    const element = document.querySelector(selector);
    if (!(element instanceof HTMLElement)) {
      throw new Error(`No element matched ${selector}.`);
    }
    return element;
  }
  function resolveSimilarUrl(template, id) {
    if (!template) {
      return void 0;
    }
    if (typeof template === "function") {
      return template(id);
    }
    return template.replaceAll("{id}", encodeURIComponent(id));
  }
  return __toCommonJS(index_exports);
})();
