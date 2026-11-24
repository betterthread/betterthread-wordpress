import { postScore, type HostError } from "./check.ts";
import { ensureStyles } from "./styles.ts";
import { submitNativeForm } from "./submit-form.ts";
import { decideView, type ScoreResponse } from "./view.ts";

export type MountOptions = {
  textarea: string | HTMLTextAreaElement;
  scoreUrl: string;
  contextId: string;
  form?: string | HTMLFormElement;
  onPost?: (comment: string) => void | Promise<void>;
  target?: string | HTMLElement;
  similarCommentUrl?: string | ((id: string) => string);
  getToken?: () => string | Promise<string | undefined>;
  onScore?: (
    response: ScoreResponse,
    request: { commentText: string; contextId: string },
  ) => void;
  onError?: (error: HostError) => void;
  fetch?: typeof fetch;
};

export type MountHandle = {
  unmount(): void;
};

type ResolvedElements = {
  textarea: HTMLTextAreaElement;
  form?: HTMLFormElement;
  root: HTMLElement;
};

export function mount(options: MountOptions): MountHandle {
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
  let externalActions: HTMLElement[] = [];
  /** Comment text last sent to score. Post anyway may only publish this snapshot. */
  let scoredCommentText: string | null = null;
  const editorListenRoot = resolveEditorListenRoot(elements);

  const currentCommentText = (): string =>
    readCommentText(elements, findEditables(elements));

  const postAnywayButtons = (): HTMLButtonElement[] => {
    const found: HTMLButtonElement[] = [];
    for (const el of externalActions) {
      if (
        el instanceof HTMLButtonElement &&
        el.classList.contains("comment-coach-post-anyway")
      ) {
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

  const setPostAnywayEnabled = (enabled: boolean): void => {
    for (const button of postAnywayButtons()) {
      button.disabled = !enabled;
      button.setAttribute("aria-disabled", enabled ? "false" : "true");
    }
  };

  const syncPostAnywayEnabled = (): void => {
    const enabled =
      !busy &&
      scoredCommentText !== null &&
      currentCommentText() === scoredCommentText;
    setPostAnywayEnabled(enabled);
    if (
      scoredCommentText !== null &&
      !enabled &&
      currentCommentText() !== scoredCommentText
    ) {
      for (const node of root.querySelectorAll(
        ".comment-coach-messages, .comment-coach-similar",
      )) {
        node.remove();
      }
    }
  };

  const setBusy = (next: boolean): void => {
    busy = next;
    root.dataset.busy = next ? "true" : "false";
    syncPostAnywayEnabled();
  };

  const clearUi = (): void => {
    for (const el of externalActions) {
      el.remove();
    }
    externalActions = [];
    root.replaceChildren();
  };

  /**
   * Jetpack (and similar) mount a contenteditable after us and often do not
   * mirror keystrokes into the textarea. Capture any editor activity.
   */
  const onEditorActivity = (event: Event): void => {
    if (scoredCommentText === null || busy) {
      return;
    }
    if (!isCommentEditorTarget(event.target, elements)) {
      return;
    }

    // Disable immediately so the control never looks usable mid-edit.
    setPostAnywayEnabled(false);

    const sync = (): void => {
      syncPostAnywayEnabled();
    };
    queueMicrotask(sync);
    // Jetpack sometimes updates the field after the current task.
    setTimeout(sync, 0);
  };

  const renderWaiting = (): void => {
    clearUi();
    const status = document.createElement("p");
    status.className = "comment-coach-status";
    status.textContent = "Checking your comment…";
    root.appendChild(status);
  };

  const renderDecision = (
    response: ScoreResponse,
    scoredText: string,
  ): boolean => {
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
        item.className = message.advisory
          ? "comment-coach-message comment-coach-message-advisory"
          : "comment-coach-message comment-coach-message-blocking";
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

    // Native form submit already re-scores; Post again only for onPost hosts.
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
        const placed =
          useNativeSubmit && elements.form
            ? placeBesideSubmit(elements.form, anyway)
            : false;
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

  const acceptPost = async (): Promise<void> => {
    // Post anyway is only valid for the text that produced the warning.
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

  const runCheck = async (): Promise<void> => {
    if (busy) {
      return;
    }
    const comment = currentCommentText();
    if (!comment) {
      return;
    }
    // Keep the hidden textarea aligned with the visible editor for submit.
    // Do not rewrite contenteditable here — Jetpack owns that DOM.
    elements.textarea.value = comment;
    setBusy(true);
    renderWaiting();
    let token: string | undefined;
    try {
      token = options.getToken ? await options.getToken() : undefined;
    } catch {
      token = undefined;
    }
    const result = await postScore({
      scoreUrl: options.scoreUrl,
      body: {
        commentText: comment,
        contextId: options.contextId,
        ...(token ? { token } : {}),
      },
      fetch: options.fetch,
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
      contextId: options.contextId,
    });
    if (renderDecision(result.response, comment)) {
      await acceptPost();
    }
  };

  const onSubmit = (event: Event): void => {
    if (bypassCheck) {
      bypassCheck = false;
      return;
    }
    event.preventDefault();
    void runCheck();
  };

  const renderPostButton = (): void => {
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
    "cut",
  ] as const;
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
    },
  };
}

function resolveElements(options: MountOptions): ResolvedElements {
  const textarea = resolveTextarea(options.textarea);
  const form =
    options.form === undefined ? undefined : resolveForm(options.form, textarea);
  const target =
    options.target === undefined
      ? undefined
      : typeof options.target === "string"
        ? queryElement(options.target)
        : options.target;
  const root = document.createElement("div");
  if (target) {
    target.appendChild(root);
  } else {
    textarea.insertAdjacentElement("afterend", root);
  }
  return { textarea, form, root };
}

function resolveTextarea(
  value: string | HTMLTextAreaElement,
): HTMLTextAreaElement {
  if (typeof value !== "string") {
    return value;
  }
  const element = document.querySelector(value);
  if (!(element instanceof HTMLTextAreaElement)) {
    throw new Error(`No textarea matched ${value}.`);
  }
  return element;
}

function resolveForm(
  value: string | HTMLFormElement,
  textarea: HTMLTextAreaElement,
): HTMLFormElement {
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

function queryElement(selector: string): HTMLElement {
  const element = document.querySelector(selector);
  if (!(element instanceof HTMLElement)) {
    throw new Error(`No element matched ${selector}.`);
  }
  return element;
}

function resolveSimilarUrl(
  template: MountOptions["similarCommentUrl"],
  id: string,
): string | undefined {
  if (!template) {
    return undefined;
  }
  if (typeof template === "function") {
    return template(id);
  }
  return template.replaceAll("{id}", encodeURIComponent(id));
}

function findNativeSubmit(form: HTMLFormElement): HTMLElement | undefined {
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
  return undefined;
}

/** Place the action immediately before the form's submit control. */
function placeBesideSubmit(
  form: HTMLFormElement,
  action: HTMLElement,
): boolean {
  const submit = findNativeSubmit(form);
  if (!submit) {
    return false;
  }
  submit.insertAdjacentElement("beforebegin", action);
  return true;
}

function resolveEditorListenRoot(elements: ResolvedElements): EventTarget {
  return (
    elements.form ??
    elements.textarea.closest(".jetpack-comments") ??
    elements.textarea.parentElement ??
    elements.textarea
  );
}

function findEditables(elements: ResolvedElements): HTMLElement[] {
  const scope =
    elements.form ??
    elements.textarea.closest(".jetpack-comments") ??
    elements.textarea.parentElement;
  if (!scope) {
    return [];
  }
  return Array.from(
    scope.querySelectorAll(
      '[contenteditable="true"], [contenteditable=""], [role="textbox"]',
    ),
  ).filter((node): node is HTMLElement => {
    if (!(node instanceof HTMLElement)) {
      return false;
    }
    if (node === elements.textarea) {
      return false;
    }
    return node.isContentEditable || node.getAttribute("role") === "textbox";
  });
}

function isCommentEditorTarget(
  target: EventTarget | null,
  elements: ResolvedElements,
): boolean {
  if (!(target instanceof Node)) {
    return false;
  }
  if (target === elements.textarea || elements.textarea.contains(target)) {
    return true;
  }
  const scope =
    elements.form ??
    elements.textarea.closest(".jetpack-comments") ??
    elements.textarea.parentElement;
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
      '[contenteditable="true"], [contenteditable=""], [role="textbox"]',
    ),
  );
}

function readCommentText(
  elements: ResolvedElements,
  editables: HTMLElement[],
): string {
  if (editables.length > 0) {
    const fromEditor = editables
      .map((node) => (node.innerText ?? node.textContent ?? "").trim())
      .filter((text) => text.length > 0)
      .join("\n")
      .trim();
    if (fromEditor.length > 0) {
      return fromEditor;
    }
  }
  return elements.textarea.value.trim();
}

function writeCommentText(
  elements: ResolvedElements,
  editables: HTMLElement[],
  text: string,
): void {
  elements.textarea.value = text;
  for (const editable of editables) {
    if (editable.getAttribute("role") === "textbox" && !editable.isContentEditable) {
      continue;
    }
    editable.textContent = text;
  }
}
