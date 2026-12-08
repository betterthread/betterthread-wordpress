// Built from assets/widget/src by scripts/sync-widget.sh.
"use strict";
var BetterThreadWidget = (() => {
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

  // packages/widget/src/submit-form.ts
  function submitNativeForm(form) {
    const proto = Object.getPrototypeOf(form);
    if (proto && typeof proto.requestSubmit === "function") {
      proto.requestSubmit.call(form);
      return;
    }
    if (proto && typeof proto.submit === "function") {
      proto.submit.call(form);
    }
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
    const useNativeSubmit = Boolean(elements.form);
    root.className = "comment-coach";
    root.setAttribute("aria-live", "polite");
    let busy = false;
    let bypassCheck = false;
    let externalActions = [];
    let scoredCommentText = null;
    const editorListenRoot = resolveEditorListenRoot(elements);
    const currentCommentText = () => readCommentText(elements, findEditables(elements));
    const postAnywayButtons = () => {
      const found = [];
      for (const el of externalActions) {
        if (el instanceof HTMLButtonElement && el.classList.contains("comment-coach-post-anyway")) {
          found.push(el);
        }
      }
      for (const el of root.querySelectorAll(".comment-coach-post-anyway")) {
        if (el instanceof HTMLButtonElement && !found.includes(el)) {
          found.push(el);
        }
      }
      return found;
    };
    const setPostAnywayEnabled = (enabled) => {
      for (const button of postAnywayButtons()) {
        button.disabled = !enabled;
        button.setAttribute("aria-disabled", enabled ? "false" : "true");
      }
    };
    const syncPostAnywayEnabled = () => {
      const enabled = !busy && scoredCommentText !== null && currentCommentText() === scoredCommentText;
      setPostAnywayEnabled(enabled);
      if (scoredCommentText !== null && !enabled && currentCommentText() !== scoredCommentText) {
        for (const node of root.querySelectorAll(
          ".comment-coach-messages, .comment-coach-similar"
        )) {
          node.remove();
        }
      }
    };
    const setBusy = (next) => {
      busy = next;
      root.dataset.busy = next ? "true" : "false";
      syncPostAnywayEnabled();
    };
    const clearUi = () => {
      for (const el of externalActions) {
        el.remove();
      }
      externalActions = [];
      root.replaceChildren();
    };
    const onEditorActivity = (event) => {
      if (scoredCommentText === null || busy) {
        return;
      }
      if (!isCommentEditorTarget(event.target, elements)) {
        return;
      }
      setPostAnywayEnabled(false);
      const sync = () => {
        syncPostAnywayEnabled();
      };
      queueMicrotask(sync);
      setTimeout(sync, 0);
    };
    const renderWaiting = () => {
      clearUi();
      const status = document.createElement("p");
      status.className = "comment-coach-status";
      status.textContent = "Checking your comment\u2026";
      root.appendChild(status);
    };
    const renderDecision = (response, scoredText) => {
      const view = decideView(response);
      if (view.silent) {
        clearUi();
        scoredCommentText = scoredText;
        return true;
      }
      clearUi();
      scoredCommentText = scoredText;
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
      const showPostAgain = view.showPostAgain && !useNativeSubmit;
      if (showPostAgain || view.showPostAnyway) {
        const actions = document.createElement("div");
        actions.className = "comment-coach-actions";
        if (showPostAgain) {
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
          const placed = useNativeSubmit && elements.form ? placeBesideSubmit(elements.form, anyway) : false;
          if (placed) {
            externalActions.push(anyway);
          } else {
            actions.appendChild(anyway);
          }
        }
        if (actions.childNodes.length > 0) {
          root.appendChild(actions);
        }
      }
      return false;
    };
    const acceptPost = async () => {
      if (scoredCommentText !== null) {
        const current = currentCommentText();
        if (current !== scoredCommentText) {
          setPostAnywayEnabled(false);
          scoredCommentText = null;
          void runCheck();
          return;
        }
        writeCommentText(elements, findEditables(elements), scoredCommentText);
      }
      const comment = elements.textarea.value;
      scoredCommentText = null;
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
      submitNativeForm(elements.form);
    };
    const runCheck = async () => {
      if (busy) {
        return;
      }
      const comment = currentCommentText();
      if (!comment) {
        return;
      }
      elements.textarea.value = comment;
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
        scoredCommentText = null;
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
      if (renderDecision(result.response, comment)) {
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
    const editorActivityEvents = [
      "beforeinput",
      "input",
      "keyup",
      "paste",
      "cut"
    ];
    for (const name of editorActivityEvents) {
      editorListenRoot.addEventListener(name, onEditorActivity, true);
    }
    if (options.onPost) {
      renderPostButton();
    } else if (elements.form) {
      elements.form.addEventListener("submit", onSubmit);
    }
    return {
      unmount() {
        for (const name of editorActivityEvents) {
          editorListenRoot.removeEventListener(name, onEditorActivity, true);
        }
        if (elements.form) {
          elements.form.removeEventListener("submit", onSubmit);
        }
        clearUi();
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
  function findNativeSubmit(form) {
    const controls = Array.from(form.elements);
    for (const control of controls) {
      if (!(control instanceof HTMLElement)) {
        continue;
      }
      if (control instanceof HTMLInputElement && control.type === "submit") {
        return control;
      }
      if (control instanceof HTMLButtonElement) {
        const type = control.type || "submit";
        if (type === "submit") {
          return control;
        }
      }
    }
    return void 0;
  }
  function placeBesideSubmit(form, action) {
    const submit = findNativeSubmit(form);
    if (!submit) {
      return false;
    }
    submit.insertAdjacentElement("beforebegin", action);
    return true;
  }
  function resolveEditorListenRoot(elements) {
    return elements.form ?? elements.textarea.closest(".jetpack-comments") ?? elements.textarea.parentElement ?? elements.textarea;
  }
  function findEditables(elements) {
    const scope = elements.form ?? elements.textarea.closest(".jetpack-comments") ?? elements.textarea.parentElement;
    if (!scope) {
      return [];
    }
    return Array.from(
      scope.querySelectorAll(
        '[contenteditable="true"], [contenteditable=""], [role="textbox"]'
      )
    ).filter((node) => {
      if (!(node instanceof HTMLElement)) {
        return false;
      }
      if (node === elements.textarea) {
        return false;
      }
      return node.isContentEditable || node.getAttribute("role") === "textbox";
    });
  }
  function isCommentEditorTarget(target, elements) {
    if (!(target instanceof Node)) {
      return false;
    }
    if (target === elements.textarea || elements.textarea.contains(target)) {
      return true;
    }
    const scope = elements.form ?? elements.textarea.closest(".jetpack-comments") ?? elements.textarea.parentElement;
    if (!scope?.contains(target)) {
      return false;
    }
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    if (target.isContentEditable || target.getAttribute("role") === "textbox") {
      return true;
    }
    return Boolean(
      target.closest(
        '[contenteditable="true"], [contenteditable=""], [role="textbox"]'
      )
    );
  }
  function readCommentText(elements, editables) {
    if (editables.length > 0) {
      const fromEditor = editables.map((node) => (node.innerText ?? node.textContent ?? "").trim()).filter((text) => text.length > 0).join("\n").trim();
      if (fromEditor.length > 0) {
        return fromEditor;
      }
    }
    return elements.textarea.value.trim();
  }
  function writeCommentText(elements, editables, text) {
    elements.textarea.value = text;
    for (const editable of editables) {
      if (editable.getAttribute("role") === "textbox" && !editable.isContentEditable) {
        continue;
      }
      editable.textContent = text;
    }
  }
  return __toCommonJS(index_exports);
})();
