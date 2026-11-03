export type ScoreResult = "passed" | "failed";

export type CriterionResult = {
  criterion: string;
  score: number;
  threshold: number;
  result: ScoreResult;
  advisory: boolean;
  message?: string;
  similarCommentId?: string;
};

export type ScoreResponse = {
  outcome: "passed" | "warning" | "failed";
  enforcement: "shadow" | "enforce";
  criteria: CriterionResult[];
};

export type CoachMessage = {
  text: string;
  advisory: boolean;
};

export type ViewDecision = {
  silent: boolean;
  allowPost: boolean;
  showMessages: boolean;
  showPostAgain: boolean;
  showPostAnyway: boolean;
  messages: CoachMessage[];
  similarCommentId?: string;
};

export function decideView(response: ScoreResponse): ViewDecision {
  if (response.enforcement === "shadow") {
    return {
      silent: true,
      allowPost: true,
      showMessages: false,
      showPostAgain: false,
      showPostAnyway: false,
      messages: [],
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
    (item) => typeof item.similarCommentId === "string" && item.similarCommentId.length > 0,
  )?.similarCommentId;

  if (response.outcome === "passed") {
    return {
      silent: true,
      allowPost: true,
      showMessages: false,
      showPostAgain: false,
      showPostAnyway: false,
      messages: [],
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
      similarCommentId: similar,
    };
  }

  return {
    silent: false,
    allowPost: false,
    showMessages: true,
    showPostAgain: true,
    showPostAnyway: true,
    messages,
    similarCommentId: similar,
  };
}
