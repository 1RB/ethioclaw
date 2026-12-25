import {
  addNumbers,
  CARDS,
  type CardKind,
  type CardStatus,
  type Cue,
  EMAIL_BODY,
  LEADS_TO,
  type LineId,
  LINES,
  type Reaction,
} from "./sample-script";

export interface MeItem {
  id: number;
  kind: "me";
  text: string;
  /** Null for what was there from the start. */
  line: LineId | null;
  leadsTo: CardKind | null;
  isUnsent: boolean;
  alreadyDone: string | null;
  hasThumb: boolean;
}

export interface ThemItem {
  id: number;
  kind: "them";
  text: string;
  reaction: Reaction | null;
}

export interface CardItem {
  id: number;
  kind: "card";
  card: CardKind;
  status: CardStatus;
  body: string;
  isEdited: boolean;
}

export type ChatItem = MeItem | ThemItem | CardItem;

export interface ChatState {
  items: ChatItem[];
  cues: Cue[];
  nextId: number;
}

export type ChatAction =
  | { type: "send"; line: LineId }
  | { type: "answer" }
  | { type: "decide"; id: number; isApproved: boolean; body: string }
  | { type: "settle" }
  | { type: "react"; id: number; reaction: Reaction }
  | { type: "unsend"; id: number }
  | { type: "restart" };

const MINE = {
  kind: "me",
  isUnsent: false,
  alreadyDone: null,
  hasThumb: false,
} as const;

/** It starts at the card, because that is what the section is about. */
export const INITIAL_STATE: ChatState = {
  items: [
    { ...MINE, id: 2, text: "did priya reply?", line: null, leadsTo: null },
    {
      id: 3,
      kind: "them",
      text: "Yes. She asks if today's 3 pm call can move to Thursday, same time. You're free then.",
      reaction: null,
    },
    { ...MINE, id: 4, text: LINES.yes, line: "yes", leadsTo: "email" },
    {
      id: 5,
      kind: "card",
      card: "email",
      status: "pending",
      body: EMAIL_BODY,
      isEdited: false,
    },
  ],
  cues: [],
  nextId: 6,
};

const isLive = (items: ChatItem[], line: LineId) =>
  items.some(
    (item) => item.kind === "me" && item.line === line && !item.isUnsent,
  );

function getCard(items: ChatItem[], card: CardKind): CardItem | undefined {
  return [...items]
    .reverse()
    .find(
      (item): item is CardItem =>
        item.kind === "card" &&
        item.card === card &&
        item.status !== "withdrawn" &&
        item.status !== "replaced",
    );
}

/** What fits now, the likeliest first. */
export function getLines({ items, cues }: ChatState): LineId[] {
  const email = getCard(items, "email");
  const isDecided =
    email !== undefined && ["done", "skipped"].includes(email.status);
  const has = (line: LineId) => isLive(items, line);
  const lines: LineId[] = [];

  if (!has("yes")) lines.push("yes");
  if (
    has("yes") &&
    !has("numbers") &&
    (email?.status === "pending" || cues.includes("yes"))
  ) {
    lines.push("numbers");
  }
  if (email?.status === "done" && !has("event")) lines.push("event");
  if (!has("rest")) lines.push("rest");
  if (has("rest") && isDecided && !has("thanks")) lines.push("thanks");
  return lines;
}

/** Everything that waits is one turn, as in the app. */
function answer({ items, cues, nextId }: ChatState): ChatState {
  const next = [...items];
  let id = nextId;
  const say = (text: string) =>
    next.push({ id: id++, kind: "them", text, reaction: null });
  const ask = (card: CardKind, body = "") =>
    next.push({
      id: id++,
      kind: "card",
      card,
      status: "pending",
      body,
      isEdited: false,
    });
  const update = (target: ChatItem, change: Partial<CardItem | MeItem>) => {
    const index = next.findIndex((item) => item.id === target.id);
    next[index] = { ...target, ...change } as ChatItem;
  };

  for (const cue of cues) {
    const email = getCard(next, "email");
    switch (cue) {
      case "yes":
        if (email?.status === "done") say("That one already went out.");
        else if (!email || email.status === "skipped") {
          ask(
            "email",
            cues.includes("numbers") ? addNumbers(EMAIL_BODY) : EMAIL_BODY,
          );
        }
        break;
      case "numbers":
        if (email?.status === "pending") {
          if (cues.includes("yes")) break;
          update(email, { status: "replaced" });
          ask("email", addNumbers(email.body));
        } else {
          say("The email was already decided, so the numbers aren't in it.");
        }
        break;
      case "event":
        ask("event");
        break;
      case "rest":
        say(
          getCard(next, "event")?.status === "done"
            ? "The dentist at 1:30, and Dana needs the signed contract by noon."
            : "The dentist at 1:30, then the call with Priya at 3. Dana needs the signed contract by noon.",
        );
        break;
      case "thanks": {
        const thanks = [...next]
          .reverse()
          .find((item) => item.kind === "me" && item.line === "thanks");
        if (thanks) update(thanks, { hasThumb: true });
        break;
      }
      case "email_sent":
        if (!isLive(next, "event")) {
          say(
            "The call is still on today in your calendar. Want me to move it?",
          );
        }
        break;
      case "email_skipped":
        say("Okay. Nothing went to Priya.");
        break;
      case "event_skipped":
        say("Okay, it stays where it is.");
        break;
    }
  }
  return { items: next, cues: [], nextId: id };
}

function unsend(state: ChatState, id: number): ChatState {
  const target = state.items.find((item) => item.id === id);
  if (target?.kind !== "me") return state;
  const { line, leadsTo: kind } = target;
  const card = kind && getCard(state.items, kind);
  const isDone = !!card && ["working", "done"].includes(card.status);

  return {
    ...state,
    // Without the addition, the first request still stands.
    cues: [
      ...state.cues.filter((cue) => cue !== line),
      ...(line === "numbers" &&
      card?.status === "pending" &&
      isLive(state.items, "yes")
        ? (["yes"] as const)
        : []),
    ],
    items: state.items.map((item) => {
      if (item === target) {
        return {
          ...target,
          isUnsent: true,
          alreadyDone: kind && isDone ? CARDS[kind].alreadyDone : null,
        };
      }
      return item === card && card.status === "pending"
        ? { ...card, status: "withdrawn" }
        : item;
    }),
  };
}

export function chatReducer(state: ChatState, action: ChatAction): ChatState {
  const { items, cues, nextId } = state;
  switch (action.type) {
    case "send":
      return {
        items: [
          ...items,
          {
            id: nextId,
            kind: "me",
            text: LINES[action.line],
            line: action.line,
            leadsTo: LEADS_TO[action.line] ?? null,
            isUnsent: false,
            alreadyDone: null,
            hasThumb: false,
          },
        ],
        cues: [...cues, action.line],
        nextId: nextId + 1,
      };
    case "answer":
      return answer(state);
    case "decide":
      // It may have been withdrawn while the answer was on its way
      if (
        getCard(items, "email")?.id !== action.id &&
        getCard(items, "event")?.id !== action.id
      )
        return state;
      return {
        ...state,
        items: items.map((item) =>
          item.id === action.id &&
          item.kind === "card" &&
          item.status === "pending"
            ? {
                ...item,
                status: action.isApproved ? "working" : "skipped",
                isEdited: item.isEdited || item.body !== action.body,
                body: action.body,
              }
            : item,
        ),
        cues: action.isApproved
          ? cues
          : [
              ...cues,
              getCard(items, "email")?.id === action.id
                ? "email_skipped"
                : "event_skipped",
            ],
      };
    case "settle": {
      const wasEmail = getCard(items, "email")?.status === "working";
      return {
        ...state,
        items: items.map((item) =>
          item.kind === "card" && item.status === "working"
            ? { ...item, status: "done" }
            : item,
        ),
        cues: wasEmail ? [...cues, "email_sent"] : cues,
      };
    }
    case "react":
      return {
        ...state,
        items: items.map((item) =>
          item.id === action.id && item.kind === "them"
            ? {
                ...item,
                reaction:
                  item.reaction === action.reaction ? null : action.reaction,
              }
            : item,
        ),
      };
    case "unsend":
      return unsend(state, action.id);
    case "restart":
      return { ...INITIAL_STATE };
  }
}
