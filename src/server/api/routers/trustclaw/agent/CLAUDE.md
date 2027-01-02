# TrustClaw Agent

## Overview

This is the AI agent runtime for TrustClaw. It orchestrates Anthropic Claude calls with Composio tools (external service integrations) and custom tools (memory, scheduling), while managing the context window through a 3-layer system adapted from [pi-mono](https://github.com/nicholasgasior/pi-mono) and [OpenClaw](https://github.com/nicholasgasior/openclaw).

Two entry points: `conversation/start-run.ts` answers what waits in a conversation (web, Telegram, reactions, decided approvals), and `conversation/run-scheduled.ts` runs scheduled tasks beside it.

## How a message is answered

```
POST /api/chat, telegram-webhook, ensureAnswered(), cron tick
    |
    |  one locked transaction (conversation/with-instance-lock.ts):
    |    store the message as a row that needs a reply
    |    claimConversation(): is a run alive? then it will answer
    v
dispatchRun(instanceId, runId)   on the worker if there is one, or else here
    |
    v
startRun(instanceId, runId)  ->  runConversation(): until nothing waits
    |
    |  waitForQuiet()   a short window, longer while they are typing
    |  takeTurn()       everything waiting becomes one turn with one reply row
    |  runTurn()        context, tools, model; ends early for newer messages
    |  deliver          Telegram, notification
    v
release the conversation in the same transaction that finds nothing waiting,
then memory flush and compaction
```

A message is a database row before anyone hears that it arrived. A run belongs to no request: it goes on when the tab closes, and Redis only carries the live stream to other processes.

### Rules that must hold

| Rule | Where |
|------|-------|
| Changes to messages, replies, notes and claims happen under `withInstanceLock` | `conversation/with-instance-lock.ts` |
| One run per conversation. It is stale 45s after its last heartbeat, and whoever takes over clears `runId` on its replies | `conversation/claim-conversation.ts`, `run-status.ts` |
| A call that changes something is stored before it starts, by a write that fails once `runId` is not ours. If that write fails, the call doesn't run | `run-recorder.ts` |
| A stop, a newer message or the time limit lets a running change finish, and starts no other. A running read is left at once | `conversation/turn-control.ts` |
| A reply that did something is never rerun. `didAct()` decides, for everyone | `conversation/did-act.ts` |
| A turn takes the strictest guard of its messages, and passes it on to its continuations | `conversation/take-turn.ts`, `queue-note.ts` |
| A run goes to the worker or runs here, never both: taking it back changes the run's id, and only if no reply of that run exists yet | `conversation/dispatch-run.ts` |
| A run asks `isRunOver(deadline)` before each step, which is also true once the worker is being updated | `~/server/worker/run-deadline.ts` |
| Notes have an id made from their reason, so the same thing is queued once | `conversation/queue-note.ts` |
| A connect card's request goes on once, only from the newest card for its app and within an hour | `routers/toolkits/continue-after-connect.ts` |
| Every model comes from `resolveModel(modelId, budget)`, so every call counts | `~/server/clients/ai-model.ts` |
| Reactions never approve anything | `conversation/does-reaction-start-turn.ts` |
| A yes runs one stored request, whether tapped or typed: `decideRequest` with its hash, then `runDecided`. Nothing else sets an approval to executing | `approvals/decide-request.ts`, `run-decided.ts` |
| A typed yes counts only in a message they wrote in this turn, for a card they had seen before it, and only if a separate model call that sees nothing but those words and the cards agrees. Anything unclear or broken is a no | `approvals/find-agreeable.ts`, `check-agreement.ts` |
| A corrected request can use the yes of the same message only if it replaces a card they saw, and every change, also of what it presses, is one they asked for. Each replaced card vouches for one request, stored as its `agreedCardId`, also if that one failed or was decided by a tap | `approvals/describe-changes.ts`, `decide-request.ts` |
| For a message from Telegram, a card counts as seen once a reply with it was delivered there, not once it was made | `approvals/find-agreeable.ts` |
| A waiting card holds up nothing. The assistant goes on after each one that ran, also while others wait | `approvals/continue-after-approvals.ts` |

`guard` is `none`, `ask` (changes are held for approval even in auto mode) or `strict` (also no memories, schedules or other lasting changes of its own). A tapped suggestion and a panel's refresh are `strict`, since an email may have shaped them.

Everything new that lets the assistant act has to hold its changes with `gateTools`. A message that the user didn't write themselves, such as a tap or something forwarded, needs a `contextNote`, or its words could approve something.

After a typed yes the running reply goes on by itself. The note that would start another one is stored as answered by it (`continuedBy`), and waits again if that reply is cut short.

## Daily limit

`../ai-limit/` keeps what someone's model calls cost today (UTC), in millionths of a dollar, for them and for everyone together. The rows belong to the user, so deleting the assistant changes nothing.

- `meter-calls.ts` is middleware around the model. It counts each call, also one that was cut off, and throws `AiLimitError` instead of starting one once the limit is reached.
- One `AiBudget` serves a whole turn. Recording a call returns the new counts, so there is one query per call and one before the turn. At most four calls of a run are under way at once, so it goes over the limit by those only.
- At the limit `runTurn` calls no model and stores a fixed reply. In the middle of a run (`TurnEnding` "limit") the running step finishes and no other starts. Both are `complete`, so nothing is tried again.
- These sentences are text parts with `isLimitNotice`. The model sees a neutral line in their place.
- A turn without a new message of theirs, such as after a decided card, isn't told twice.
- A scheduled run is skipped, with one note a day, and keeps its next time. Memory flush and compaction are skipped.
- Someone's own API key (`src/server/own-key/`) takes over once a limit is reached or the app's key is refused. `AiBudget.startCall` says who pays (`Payer`), and `meter-calls.ts` repeats a call with the other key only if it was refused before its answer began. What their key paid is in `ownMicros` and counts against no limit. `getFullLimit` says whether the free use has run out, and `getReachedLimit` whether nothing goes on at all. Whatever closes or refuses something asks the second one.
- A key that is refused or has no credit keeps the reason in `OwnKey.problem` until it is checked again or replaced, and isn't used meanwhile.
- Their key pays for Claude only. Anything else that costs the app money asks `budget.hasRoomForExtras` first.
- "paused" is the third kind of limit: there is no key, or the provider refuses every call, such as once the credits are used up (`is-service-paused.ts`). Without a key it is known before the turn, otherwise from the first call. Nothing is stored, so it ends by itself.
- A reply that the provider's safety check ended has a text part with `isDeclined`. The message it answered is left out of the context from then on, since the check would end later replies too.
- Embeddings come from `embedText(text, budget)` and count too, though they cost next to nothing. It returns null when there is none, so a memory can always be saved.
- A run is cut off `OVERTIME_SECONDS` after its time limit. A host that killed it first would leave a long answer uncounted.

## Directory Structure

```
agent/
├── setup.ts                    # Loads the instance, opens the apps, builds model + tools + prompt
├── run-agent.ts                # The model loop, shared by turns and scheduled runs
├── run-recorder.ts             # Writes a reply as it happens, fenced by runId
├── run-status.ts               # When a run counts as dead
├── system-prompt.ts            # Builds system prompt from identity + soul + user
├── stored-content.schema.ts    # The parts of Message.content; write and read them through it
├── tool-effect.schema.ts       # read, change, held, skipped, ...
├── conversation/               # Rows, claims, turns, notes, reactions, the run loop
├── approvals/                  # Holding, running and withdrawing calls
├── own-settings/               # What the assistant may change about itself, and whether they asked
├── telegram/                   # Delivering replies, once each
├── context/                    # What the model sees
├── compaction/                 # Memory flush and summaries
└── tools/                      # One tool per file + sibling .schema.ts
```

## What the model sees

`context/load-context-rows.ts` decides which rows are visible, and `to-model-messages.ts` turns them into messages. Replaced, dropped and unsent rows are never shown. What the app adds is wrapped in `<app-note>`, which user text can't contain. Messages of the turn being answered always come last, also when the reply they interrupted was stored after them.

The stored greeting is introduced by an app note, so that its example doesn't read as the user's own to-dos. A `connect_card` is shown to the model as a line of text and never as a tool call: it has no tool for it.

Never tell the model something the rows don't say: an interrupted call is "may have happened", not "failed".

### Files

A message stores `{type: "file", fileId, name, mediaType, size}`, never bytes. `context/load-file-views.ts` decides what the model sees: files of the messages it answers, the latest pictures (10, of the last 8 messages), and documents of the last 2 messages. Older ones are named in a line with their `fileId`, and `read_file` opens them. A voice message (`isVoice`) counts as their own words, everything else in a file is untrusted data.

A picture or PDF stands in the request as an address at `stored-file.invalid` (`src/server/files/file-reference.ts`). `inlineFiles` puts the bytes in right before the request goes to Claude, in `ai-model.ts` and in `/api/worker/claude`, so the worker's calls stay small. Never put bytes into messages or tool results.

Reading a file blocks the process, and a small one can hold a lot of work. So every reader in `src/server/files/reading/` has a limit for time as well as size: `ReadingTime`, which a `ZipReader` brings along and `readXml` asks, or `PdfBudget`.

## 3-Layer Context Management

The agent can run indefinitely without losing context. Three layers work together, and the last two run **after** the conversation was released (`compaction/run-post-run-tasks.ts`, awaited by the run):

### Layer 1: Context Pruning (`context/context-pruning.ts`)

Runs **before** every LLM call. Trims large tool results to save tokens.

| Phase | Trigger | Action |
|-------|---------|--------|
| Soft trim | Context chars > 30% of window | Tool results > 4KB: keep first 1500 + `...[trimmed]...` + last 1500 chars |
| Hard clear | Context chars > 50% of window | Replace oldest tool results (> 50KB total) with `[Old tool result content cleared]` |

Protected zone: last 3 assistant turns are never pruned.

### Layer 2: Memory Flush (`compaction/memory-flush.ts`)

Runs **before** compaction when context is approaching the compaction threshold (`contextWindow - reserveTokens - FLUSH_SOFT_TOKENS`) and the flush hasn't yet run for the current compaction cycle. Performs a single non-streaming LLM call with only `memory_save` / `memory_search` tools and the recent conversation, prompting the model to persist any durable facts (user preferences, key decisions, ongoing task state) to the pgvector memory store before the conversation is summarized away.

Memories are stored in the `composio_claw_memory` table with 1024-dim vectors from `bge-m3` on Cloudflare Workers AI. How close a memory is says little with this model, so there is no cut-off: the closest few are shown and the model judges. Flush failure is non-fatal - the next compaction cycle will retry.

### Layer 3: Compaction (`compaction/run-compaction.ts`)

Runs **after** the response when `contextTokens > contextWindow - reserveTokens` (default reserve: 20K tokens), or when there are more than 150 rows since the last one. Skipped while anything waits or runs.

**Cut point algorithm** (from pi-mono): Walk backwards from newest messages, accumulate token estimates (chars/4), stop at `keepRecentTokens` (20K). Only whole rows are cut off, so a call is never split from its result.

**Summarization**: Calls `generateText()` with the compaction system prompt. Two modes:
- **Initial** (no previous summary): Produces structured summary with Goal, Constraints, Progress (Done/In Progress/Blocked), Key Decisions, Next Steps, Critical Context
- **Update** (has previous summary): Integrates new messages into the existing summary, moving progress items from In Progress → Done

**Staged summarization**: If messages to compact > 100K chars, splits into halves, summarizes each, then merges with a final LLM call.

**Fallback chain**: Full summarization → retry without large tool results → nothing. Without a summary no message is cut off, and the next run tries again.

**Persistence**: Updates `instance.lastCompactionSummary` with an optimistic lock on `compactionCount` to prevent concurrent compactions. The summary is injected as the first user message (wrapped in `<summary>` tags) on subsequent turns.

## Message types

- `regular` - messages and replies in the thread
- `note` - something the user did that asks for a reply, such as a decided approval or an edit; only the model sees it
- `action_result` - what an approved call returned
- `hidden` - prompts of scheduled runs and the journal of a crew member's calls
- `memory_flush`, `compaction_summary` - not loaded into context

`lastCompactionAt` is the `createdAt` of the first row that was kept. Context is loaded from there, after the summary.

## Token Estimation

All token estimation uses the **chars/4 heuristic** (from pi-mono):
- User messages: `content.length / 4`
- Assistant messages: text + `JSON.stringify(tool call inputs)` / 4
- Tool results: `JSON.stringify(output)` / 4

When real LLM usage is available (from `result.usage` after `streamText()`), those values are used instead. The sum `inputTokens + outputTokens` from the completed turn approximates next turn's context size.

## Tools

### Custom tools (always available)
- **memory_save**: Persist a durable fact to the pgvector memory store
- **memory_search**: Cosine-similarity search over memories
- **delegate**: Hand a task to a crew member; its calls are recorded before they run
- **acknowledge**: End with a reaction instead of text
- **react**: Put any one emoji on a message of theirs and go on. It is stored at once and sent as a `saved` event. Both go through `set-assistant-reaction.ts`, and `telegram/mirror-reaction.ts` shows them on the message in Telegram, which has only some emoji. A scheduled run has neither
- **withdraw_request**: Take back a card before asking with a corrected one
- **approve_request**: Do what waits on a card because their message says yes to it. The model only names the cards (`tools/approve-request.ts`). Something private that is still missing has to be typed on the card. Scheduled runs, crew members and `strict` turns don't have it
- **change_settings**: Change its own name, writing style or model, or the user's time zone, because they ask for it. Whatever lands there is part of every later prompt, so it goes by their own words only: `own-settings/check-wish.ts` asks a separate model call that sees what they wrote or said in this turn, the few messages before it, and the changes. No answer means no. Scheduled runs, crew members and `strict` turns don't have it. Permissions, passwords, apps and deleting are never a tool: the prompt says where they are
- **schedule**: Create/list/delete cron jobs (see `../../../app/api/cron/trustclaw/CLAUDE.md`). On a host that checks once a day, `create` returns `created: false` with the real time until the user accepted it (`acceptsDailyCheck`)

### File tools (`tools/files/`)

| Tool           | What it does                                                                                                                                                     |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `read_file`    | Reads a stored file in parts (`from`, `nextFrom`), or one in an archive (`entry`). Pictures and PDF pages come along for the model only, through `toModelOutput` |
| `list_files`   | What was shared or made, the newest first                                                                                                                        |
| `attach_file`  | Hands a stored file to an app tool. It returns what that tool takes as its file argument                                                                         |
| `create_file`  | docx from markdown, xlsx from rows, pdf from HTML (only with a worker), any text as it is                                                                        |
| `create_image` | Draws with Workers AI, up to 20 a day                                                                                                                            |
| `send_file`    | Shows a stored file, or one from an address that passes `isFreeToOpen`                                                                                           |

A crew member has only the first three. Anything whose output has `sent: true` and a `fileId` is shown in the thread and sent to Telegram, whichever tool it is, so `browser_screenshot` can do the same. Their effect is "read": they reach nobody but the user.

### Browser tools (on the worker only)
`tools/create-browser-tools.ts`, over `~/server/browser/`. They are there when `BROWSER_WS_URL` is set.
- **browser_open**, **browser_look**, **browser_follow**: reads. An address the model made up could carry data out, so `tools/is-free-to-open.ts` lets through only what the user wrote, what stood on a page, what an app returned, and a few search engines. Links such as "Cancel booking" and everything in a guarded turn go through the gate
- **browser_screenshot**, **browser_scroll**, **browser_hover**, **browser_history**, **browser_tabs**: reads too. Pictures never go into an output, which is stored: they wait in the session and reach the model once, through `toModelOutput` (`tools/browser/create-picture-shelf.ts`). `take-picture.ts` covers whatever the user typed. With `send` a screenshot is saved as a file and has `sent: true`
- **browser_click_at**, **browser_drag**, **browser_type**, **browser_key**, **browser_upload**: changes, for what has no ref. The stored input says what is at that place (`describe-point.ts`, `describe-focus.ts`) and how far the page was scrolled, and it runs only if that is still so. A new line in what is typed presses Enter, and the card says so
- **browser_hand_over**: asks the user to take over, always for a captcha. `person-check.ts` refuses to press one, also by its place. While they have the browser every call here fails with a note, and one that is under way stops before its next touch: call `requireOwnControl(session)` before each one. They get the page only then (`session.finishing`), and what they typed is hidden afterwards (`user-typing.ts`)
- **browser_click**, **browser_fill**: changes, through the same gate as every app. The stored input has the page's address and the elements in the page's own words, and it runs only in the same document (`view`) and if they are still the same. A password, a card, a code or anything the model leaves the value out for is a private field: the user types it on the card, it goes with `decideApproval` straight to the browser and is never stored with the request. `hide-secrets.ts` takes it out of what a model gets later in that session (outline, address, title, errors), and `hide-field-values.ts` empties the fields of a page it was typed on. Never log or store `secrets`, and never return them to a model. The page can lie: a field's site comes from its frame (`describe-element.ts`), never from a script in it, and is checked again right before typing. `type-privately.ts` sets the value on that one element, since keys go wherever the focus is. On the card only the values can be changed (`get-browser-card.ts`, `apply-edits.ts`)
- Once they approved a click or a form on a site, more of them there run without asking, in that browser session and for an hour at most (`~/server/browser/is-covered-by-site.ts`, for every tool that changes something on a page). What pays, deletes, moves money or reaches other people always asks, judged from the page's own words (`judge-press.ts`), and so does anything unclear, a key that can be a hidden shortcut such as Delete, a letter or Control+Enter (`is-shortcut.ts`), a file, a frame of another site and a `strict` turn
- A password they chose to save is encrypted for exactly one site (`~/server/saved-logins/`). `judge-password.ts` says whether the site took it, or nothing if that isn't clear. Only one that was taken is saved, a saved one that was refused isn't tried again, and it never goes into a "new password" field or into a frame inside of another site. A form that lacks something only they can type is held in auto mode too
- A question of the page itself ("Really remove it?") gets a Cancel and is told in `dialogs`. Only a click with `sayOk` answers OK, and only to exactly that question, which is on its card and always asks
- `makePassword` is for signing the user up: made on the server, saved before the site gets it (`keep-made-password.ts`), and copied by the user in Settings. A code or link counts as free only if an app returned it in this run while a sign-up on that site is under way (`sign-up.ts`), and a code only if the page's own host or one below it sent it, never a domain above it, since strangers can have pages there (`is-sent-by-site.ts`). For any other they type it on the card, which names the sender (`codeFrom`)
- A page whose request waits on a card keeps its tab (`holdView`), up to three. A download becomes a stored file and comes back in `downloads`, and one that is too large is stopped on the way, by listening to the browser and not to the tab, which can be too new (`limit-downloads.ts`)
- The live view is `GET /api/browser/live`, lines of JSON as in `live/live-event.schema.ts`. The app passes on what `/api/worker/browser` streams. `shared-screen.ts` starts the picture again for each document, since Chromium can go on sending the one before
- The conversation, a scheduled run and each task of a crew member have a browser session of their own. Its key is stored as the approval's `composioSessionId`
- An approved call runs on the worker (`/api/worker/browser`), where the page is open for 20 minutes. It leaves a new still on the message

### Composio tools (dynamic)
Created per-session via `createComposioClient(apiKey).create(orgId).tools()`. These provide integrations with external services (Gmail, Slack, GitHub, etc.) based on the user's connected accounts.

If Composio doesn't answer within 6 seconds, a conversation goes on without these tools and the prompt says so. The next turn tries again. A scheduled run waits 30 seconds and then fails, which the user sees.

## System Prompt

Built by `system-prompt.ts`. Sections:
1. Soul prompt (personality/values - default or user-customized)
2. Identity + user prompts (null for new assistants; written by `save-identity.ts`, for Settings and `change_settings`)
3. Custom tools description, its model, and which settings only the user can change
4. Approvals, for their setting: in auto mode it acts and then says what it did, in ask mode it does everything else first
5. Messaging guidelines
6. Session continuity note (only when compaction summary exists)

The time and the memories that match go into the newest message (`context/describe-moment.ts`), so that the prompt and the history stay the same from one request to the next and can be cached.

## Key Constants

| Constant | Value | Location |
|----------|-------|----------|
| Context window | 262,144 tokens | `context/context-window.ts` |
| Reserve tokens | 20,000 | `context/token-estimation.ts` |
| Keep recent tokens | 20,000 | `context/token-estimation.ts` |
| Message safety cap | 200 | `context/load-context-rows.ts` |
| Stale run | 45s | `run-status.ts` |
| Time limit of a run | `RUN_TIME_LIMIT_SECONDS`: 240s, of `maxDuration` 300. 3600s on the worker | `~/env`, `worker/compose.yml` |
| Reaching the apps | 6s, scheduled 30s | `conversation/run-conversation.ts`, `run-scheduled.ts` |
| Max tool steps | 100 | `run-agent.ts` |
| Soft trim ratio | 0.3 | `context/context-pruning.ts` |
| Hard clear ratio | 0.5 | `context/context-pruning.ts` |
| Soft trim head/tail | 1,500 chars each | `context/context-pruning.ts` |
| Min prunable tool chars | 50,000 | `context/context-pruning.ts` |

## Algorithm Origins

The compaction system is adapted from two open-source projects. All prompts and algorithms are copied with the source references noted in file comments:

| Component | Source |
|-----------|--------|
| Token estimation (chars/4) | `pi-mono/packages/coding-agent/src/core/compaction/compaction.ts:225-283` |
| Cut point algorithm | `pi-mono/packages/coding-agent/src/core/compaction/compaction.ts:376-438` |
| Initial/Update summarization prompts | `pi-mono/packages/coding-agent/src/core/compaction/compaction.ts:444-514` |
| Summarization system prompt | `pi-mono/packages/coding-agent/src/core/compaction/utils.ts:152-154` |
| Message serialization | `pi-mono/packages/coding-agent/src/core/compaction/utils.ts:93-146` |
| Compaction summary prefix | `pi-mono/packages/coding-agent/src/core/messages.ts:11-17` |
| Context pruning | `openclaw/src/agents/pi-extensions/context-pruning/pruner.ts:225-346` |
| Pruning settings | `openclaw/src/agents/pi-extensions/context-pruning/settings.ts:48-65` |
| Adaptive chunking / staged summarization | `openclaw/src/agents/compaction.ts:110-129, 244-305` |
| Fallback chain | `openclaw/src/agents/compaction.ts:176-242` |
| Tool failure tracking | `openclaw/src/agents/pi-extensions/compaction-safeguard.ts:78-135` |

## External Consumers

| File | Uses |
|------|------|
| `app/api/chat/route.ts` | `receiveMessage`, `dispatchRun` |
| `app/api/worker/run/route.ts` | `startRun` |
| `app/api/telegram-webhook/*` | `receiveMessage`, `runUntilDone`, `answerWaiting` |
| `app/api/cron/trustclaw/execute/route.ts` | `runScheduled`, `computeNextRunSafe`, `handOver`, `runPostRunTasks` |
| `app/api/cron/trustclaw/answer/route.ts` | `answerWaiting`, `deliverMissedReplies` |
| `routers/conversation/ensure-answered.ts` | `answerWaiting` |
