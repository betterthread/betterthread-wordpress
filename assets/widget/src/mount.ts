import { postScore, type HostError } from "./check.ts";
import { ensureStyles } from "./styles.ts";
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
  root.className = "comment-coach";
  root.setAttribute("aria-live", "polite");

  let busy = false;
  let bypassCheck = false;

  const setBusy = (next: boolean): void => {
    busy = next;
    root.dataset.busy = next ? "true" : "false";
  };

  const clearUi = (): void => {
    root.replaceChildren();
  };

  const renderWaiting = (): void => {
    clearUi();
    const status = document.createElement("p");
    status.className = "comment-coach-status";
    status.textContent = "Checking your comment…";
    root.appendChild(status);
  };

  const renderDecision = (response: ScoreResponse): boolean => {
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

  const acceptPost = async (): Promise<void> => {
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

  const runCheck = async (): Promise<void> => {
    if (busy) {
      return;
    }
    const comment = elements.textarea.value.trim();
    if (!comment) {
      return;
    }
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
    if (renderDecision(result.response)) {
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
