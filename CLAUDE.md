# CLAUDE.md

## Product overview

TrustClaw - a self-hostable personal AI agent with vector memory, Composio tools, and a Telegram bot.

## Tech Stack

- **Framework:** [Next.js 15](https://nextjs.org/docs/15/) (App Router)
- **Styling:** [Tailwind CSS](https://tailwindcss.com/docs) + [shadcn/ui](https://ui.shadcn.com/docs/)
- **Auth:** [Better Auth](https://www.better-auth.com/) with email and password, or hello.et. Accounts from before that can sign in with their username.
- **Server:** [tRPC](https://trpc.io/docs/) for all backend logic
- **Date/Time:** [moment.js](https://momentjs.com/docs/) for all date formatting and parsing

When you need to look up documentation for any of these libraries, use the **Context7 MCP** (`mcp__plugin_context7_context7__resolve-library-id` → `mcp__plugin_context7_context7__query-docs`) to get up-to-date docs. For **shadcn/ui** specifically, use the **shadcn MCP** tools instead.

## Architecture

This dashboard uses a **single tRPC backend** running within Next.js. Auth is handled by Better Auth with email and password. Composio functionality is accessed server-side using a global API key. Language models run on the Claude API through `resolveModel` in `~/server/clients/ai-model`, which counts every call against the daily limit. Once it is reached, an API key that the user added takes over (`src/server/own-key/`). Never call a model another way. Embeddings come from **Cloudflare Workers AI** with `embedText`, which returns null when there is none. A memory is saved first and gets its embedding when it can, and without one memories are found by their words (`agent/tools/find-memories.ts`).

### tRPC (Backend)

- Runs within the Next.js app (`src/server/api/`)
- Handles all data fetching, mutations, and business logic
- Access via `trpc.*` hooks from `~/clients/trpc/react`
- Composio SDK calls happen inside tRPC procedures using the global `COMPOSIO_API_KEY`

### Better Auth

- Server config at `src/server/auth.ts`
- Route handler at `src/app/api/auth/[...all]/route.ts`
- Client module at `src/clients/auth/react.tsx` (exports `authClient` from `better-auth/react`)
- Email and password via Better Auth. The username plugin stays for older accounts: new ones have no username
- "Continue with hello" (`src/server/hello/`) is on when `HELLO_CLIENT_ID` and `HELLO_CLIENT_SECRET` are set. Emails here are never checked, so `secureUnprovenAccount` ends every way into an account, and whatever acts on its own, before hello joins it. Anything new of that kind has to end there too. No hello token is stored. The first message comes back through `?send=<its id>`
- Session model: `{ user, session }` (no org/project)
- A forgotten password is reset by email (`src/server/email/`, `/reset-password`), only if `RESEND_API_KEY` and `EMAIL_FROM` are set. Never let an answer, its timing or a log tell who has an account

```
┌─────────────────────────────────────────────────────────┐
│                    Next.js Dashboard                    │
├─────────────────────────────────────────────────────────┤
│  tRPC Client          │       Better Auth Client        │
│  ~/clients/trpc       │       ~/clients/auth            │
└──────────┬────────────┴──────────────┬──────────────────┘
           │                           │
           ▼                           ▼
┌──────────────────────┐    ┌─────────────────────────────┐
│   tRPC Server        │    │     Better Auth Server      │
│   (Next.js API)      │    │   src/server/auth.ts        │
│                      │    │   + email and password      │
└──────────────────────┘    └─────────────────────────────┘
```

### From the first message to the first answer

The landing page and the first run are one flow: someone types a message, an account panel asks for email and password, and the message is already being answered in the real thread. There is no setup.

- **The hero** lies in a sky (`hero-sky.tsx`): morning in the light theme, dusk in the dark one, and both are always there, drifting as one, so that a change of theme fades from one to the other without a jump. Change the theme with `useChangeTheme()` only. What floats in it is `paper`, white at every hour. `--sent`, the orange, is for what someone sends: the word in the headline, which is typed and sent as the page opens (`sent-word.tsx`), and the caret and Send button of the field once there are words. Never focus the field as the page opens: the warm light that comes up on focus has to answer a tap. The examples (`hero-asks.tsx`) have to make sense as the very first message of someone new. They lie in the clouds, sink into them and rise out of them, each at a spot of its own and always mounted, since anything made anew or moved during a swap jumps, and a tap flies one into the message field (`fly-to-field.ts`) unless someone wrote there themselves. They and the app names take turns with others (`use-turns.ts`), one at a time, and stand still while someone writes or points at them. Every pair of spots has to fit beside the others. Under `LandingHeader` the page melts away with the same `top-blur` as in the chat, never on a band of colour. A section says with `data-bar` what the bar needs over it. The page ends in the same sky, `<HeroSky place="end">`, with the footer in its clouds. The cat is the assistant in the app and never on the landing page. Only its eye is, as the logo.
- **The small public pages** (sign-in, reset, status, privacy, terms, 404) are a `SitePage`: the calm `sky-page` with `SiteHeader` and the footer, never the sky of the hero. When what is stored or sent changes, the privacy page has to say so.
- **The assistant** is created by `ensureInstance()` in the dashboard's layout, with a stored greeting (`src/lib/greeting.ts`, row id `welcome-<instanceId>`). Someone who deleted theirs (`User.assistantDeletedAt`) gets `StartAgain` instead, and only their tap makes a new one.
- **Name and writing style** are changed in Settings with `trustclaw.updateIdentity`, or by asking the assistant (`change_settings`), and both go through `save-identity.ts`. It only touches the name and one paragraph of its own, so older assistants keep their personality. A style in their own words has to stay one paragraph, or the next change would leave part of it behind.
- **Connecting an app in the thread:** the send action `needs_app` stores a fixed reply with a `connect_card` and no model runs. After the sign-in the card asks `toolkits.finishConnect`, which goes on with the request once and holds every change for approval, whatever the settings are. A paragraph that is only a quote gets a Copy button (`get-draft.ts`), and the prompt asks for drafts in that form. The texts are in `src/lib/connect-app.ts`.
- **Never promise a time the host can't keep.** With one cron check a day (`getDailyCheck()`), the schedule tool refuses until the user agreed to the real time.

### The conversation is the app

There is one thread, at `/dashboard`, and two doors lead away from it. **Today** is what happened, waits and comes next. **Settings** is everything that can be set, in a list by name. On phones a door covers the thread. From 1024px Today opens beside the thread, which moves over and stays in use, and Settings in a window over it. The thread stays mounted, so a reply goes on while a door is open. Both have a button in the header, always in sight.

- **`_components/shell/`** holds the thread and what covers it, and moves between them. `screens.ts` knows how deep a route is, `use-screen-stack.ts` what Back does. Something new for the day becomes a row in Today (`row.tsx`, one open at a time in `use-open-row.ts`), or a page behind it if it needs a list of its own (`PageFrame`, a `DoorLink`, and `BEHIND_TODAY`). The pane is 23 to 30rem wide, so pages have one column. `openDoor(door, rowId)` or a hash in the address opens a row.
- **Something new to set** gets a page of its own in `settings/_components/settings-pages.ts`, under the word people would look for, never a row that has to be opened to see what is in it. That list is the screen on phones, where it also says how each one stands (`use-settings-values.ts`), and the side of the window on wide screens. Every page has its own address, and `openPage()` leads there from anywhere. In the window a page takes the place of the last one, so Back leaves Settings.
- **The margin** (`margin-notes.tsx`) has the day and the time, large and in the middle of the height, and under them at most three things that are true now, from 1280px and only while nothing is open. Each one leads to its row in Today.
- **Today has no boxes** around its sections. Only what can be held is `raised`: a tile, or a row that is open. In Settings the lists and forms are on cards (`SettingsCard`). A section without content isn't there. A door stays mounted once it was open, so whatever asks again on a timer does so only while `useIsShown(door)`, and `use-today-sync.ts` and `use-settings-sync.ts` refresh it when something happened in the thread.
- **Lists in Settings**, Memory, Apps and Crew are a `SettingsList` in a `SettingsCard`, and a choice of a few is made of `RadioRow`. Lines of Today take their hover from `shell/row-surface.ts`.
- **What comes in has to be visible in its first frame**, or it can't take the focus. So `visibility` is in the transition of what goes away, never of what comes.
- **`_components/conversation/store/`** is a plain class outside React (`conversation-engine.ts`) with an outbox, streaming and polling. Components read `useConversation` and call `useConversationActions`; they never fetch messages themselves. `contract.ts` is what the other folders may rely on.
- **`_components/conversation/{thread,message,actions,composer,search,voice}/`** draw it. A target is a `BubbleTarget`, never a DOM node.
- **Search** (`search/`) floats over the thread on phones. On wide screens it takes the place of the door, so the thread beside it can show a match. `use-message-search.ts` is shared by both.
- **The message field** is one card with the + at its start and one button at its end, for the one thing to do next: the microphone when it is empty, Send with words in it, Stop while a reply is under way, Save for an edit. With words in it while a reply is under way, Stop stands beside Send. With a second line the words get the full width and the buttons a row below, where the microphone fits beside Send. The end button ignores a tap for 400 ms after it changed, since that one was meant for what stood there before, and a microphone that listens stays under the finger that pressed it. `get-composer-state.ts` decides which controls there are, `use-field-shape.ts` the shape. Whatever takes words out of the field has to offer them back.
- **A reply** shows what it answers as a small outlined bubble of its own above it (`message-quote.tsx`), never inside of the bubble. While someone writes one, the message itself floats above the field (`reply-bubble.tsx`) and the thread lies under a veil (`reply-veil.tsx`). A tap on it shows the message in the thread and back (`isPeeking`), a tap beside it or Escape ends the reply and keeps the words.
- **Blur** is one still layer over the thread, `focus-veil`, and only its opacity moves. Never put a `filter` on the thread, never animate a radius, and never have a second blur while it is up: `glass` turns solid under `data-veiled`, dots pause and a streaming reply is drawn less often. Under the header messages melt away through `top-blur.tsx`, three still layers that also go while it is up.
- **The browser card** (`_components/browser/`) is one card per reply: live while the assistant uses its browser, a still with what it did afterwards. `use-reply-browser.ts` decides what it shows, and one `LiveView` per message is shared by the card and the large view, so opening it never connects twice. It streams only while it is in sight and the tab is shown. A key the page needs itself, such as Escape, is marked `data-own-escape`, since Radix hears it first. A page's own lists and date fields aren't in its picture, so the user gets ours (`page-picker.tsx`). What the user types there is never stored or logged.
- **No coloured line at the side** of anything, such as a quote, a card or a note. Use a surface or an outline.
- **At the daily limit** the field gives way to `limit-card.tsx`, which counts down to the reset. `useDailyLimit()` says so on the page and `is-chat-closed.ts` on the server, where `POST /api/chat` answers new messages with 423. Anything new that sends has to be off then, and a draft always stays.
- **Holding a message** lifts a copy of it over the same veil. Holding that copy again selects its words, as the phone does it itself, and the menu makes room. It turns selectable with the first new touch only, or the finger that opened the menu would select too.
- **An approval card** reads like the thing it sends: To and Subject as rows, then the text itself. Only a text whose name says nothing more than "the content" goes without its label (`get-card-calls.ts`), since whoever approves has to see where each word goes. Once decided it is one quiet block (`data-decided`) that opens as a whole. A control that fills a card needs `data-holdable`, or holding and swiping stop working on it. While the buttons change places, the main one keeps its own and all ignore taps for 400 ms.
- **The +** holds what can be added, and Talk, Crew and Apps. Today and Settings are in the header only. With a mouse the message menu is one panel with the reactions in it.
- **The assistant is a cat** (`AssistantFace`), wherever it stands for itself. It blinks while it works. Beside its name and on the voice screen it acts (`core/cat/`): `use-cat-cue.ts` and `get-live-act.ts` decide what, and only from something that is true. Every act comes from the resting face and goes back to it, so any can follow any other. Its pictures (`public/images/cat-1/`) are cached for a year, so new ones need a new folder, along with `cat-clips.json`. Its half-closed eye, as on the lid of its laptop, is the logo of EthioClaw (`EthioClawLogo`), for the site and not for the assistant.
- **The header** is `ChatHeader`: who it is and what it is doing at the start, which opens Settings too, and Today, Talk, Search and Settings at the end. On wide screens they are in the corners of the window. On phones Talk is in the menu of the + instead. The page before the sign-in shares it, so their sizes stay equal. A status says only what is true.
- **Wide screens** have no lines between things. The thread, Today and the notes lie on one soft light (`sky`) with the time of day in it (`use-sky.ts`), without a card. Keep it quiet: a strong sky belongs to the landing page only. Settings is solid (`settings-window`). On phones the doors bring the same light (`sky-page`). So nothing there may paint `bg-background` as a band: messages fade with a mask (`thread-fade`), and so does what scrolls in a door (`pane-fade`). `--background`, `--muted` and `--bubble-them` have other values in there, and whatever goes into a portal is outside of it.
- **Sending** goes through `POST /api/chat`, the only route that streams. Everything else about messages is tRPC, in `src/server/api/routers/conversation/`. To send something from another page use `useAskAssistant()`. Never put prompts in the URL.
- **The server** answers everything that waits as one turn. The rules for that are in `src/server/api/routers/trustclaw/agent/CLAUDE.md`. Read them before touching messages, runs or approvals.
- **Files of a message** (`conversation/files/`) are shown the same way on both sides: pictures together, then a card for each file. `getTargetFiles` says what a bubble shows besides words, and `describeFiles` what it is called where it has none. In the message field each one is uploaded as soon as it is added (`composer/attachment-uploads.ts`), so a message only names files that are there, and it and the draft survive a reload.
- **Say only what is true.** No "Seen", no typing delays, no claimed feelings. A call without an answer "may have gone through"; it did not fail.

### Assistant features

- `src/server/api/routers/assistant/` holds the Today, approvals, panels, crew, memory, brief and activity procedures. Every one resolves the caller's instance with `requireInstance` and scopes writes by `instanceId`.
- **Approval gate:** `agent/approvals/gate-tools.ts` wraps every Composio tool. `classify-tool-call.ts` fails closed: only slugs recognised as read-only run unattended, everything else becomes an `Approval` row. `decideApproval` runs exactly what was shown: the caller sends the hash of it, and edits are applied on the server. A typed yes does the same through `approve_request`, after a check of its own. Any new code path that gives an agent app tools (such as `delegate`) must pass the gated set, never `session.tools()` directly.
- **Private fields:** the assistant never sees a password, card or code. The user types it on the card (`approval/private-fields.tsx`), which only says which site, why, and what is missing. The rest is behind "Details". Keep it that short, and `src/server/browser/` hides it from every result. Saved passwords (`src/server/saved-logins/`) are opened with BETTER_AUTH_SECRET, so changing it loses them.
- **Someone's own API key** is sealed like a saved password, in `OwnKey`. Only its last four characters ever leave the server. It is opened on Vercel only: the worker names the user in `KEY_OWNER_HEADER` and never gets the key. Keep it out of every log, such as with `PRIVATE_PATHS` in `clients/trpc/react.tsx`. It is deleted with the assistant and when hello joins an account.
- **The browser stays signed in.** Its cookies and storage are sealed per instance in `BrowserState` (`src/server/browser/signed-in/`) and listed in Settings. Several sessions merge what they changed. Signing out counts up `signedOut`, so an open session can't bring a sign-in back. What a user types while they have the browser (`browser/control/`) is never stored, logged or shown to a model.
- **Composio repeats a request whose answer got lost** unless `composio.getClient().maxRetries = 0` is set after `session.tools()`. Without that, an email can go out three times.
- **Panels** are validated JSON blocks (`agent/tools/panel-save.schema.ts`), never model-written HTML.
- **Files** (`src/server/files/`) are `StoredFile` rows, with the bytes in Cloudflare R2, or in the database without a bucket. Use only what its `index.ts` exports. It works the same on the worker, which gets addresses from `/api/worker/files`. `files.prepareUpload`, then PUT or `POST /api/files/upload`, then `files.finishUpload`, and the ids go along in `files` of a message. `GET /api/files/[id]` checks whose it is. Never serve one so that it can run. An address for a PUT is signed for the exact size. What comes in may be made to hurt: a reader (`reading/`) needs a limit on time and memory, such as `PdfBudget` and `cutCell`. Whatever fetches an address that isn't fixed goes through `fetch-public.ts`.
- **Notifications** carry no content. `notifyInstance` can take 20s, so call it in `after()`, never awaited in a request.
- Don't use React Query's `isFetchedAfterMount` on prefetched queries: hydration resets the count it relies on.
- Dashboard pages wrap prefetched client content in `HydrationGate` with its skeleton. Streamed queries and browser-timezone dates otherwise cause hydration errors.

### Phone first

- Sheets are `ResponsiveSheet`: a drawer on phones, a side panel on wide screens. Nothing that opens in a Radix portal works inside it on phones, so use a native select or a second step.
- Deleting something small shows `showUndoToast` instead of asking first. Dialogs are for what can't be undone.
- Controls are at least 44px to tap, in size or with `after:-inset-*`. Text fields are at least 16px, or iOS zooms in.
- `Button` has `size="fit"`: 44px for a finger, 36px for a mouse. Corners are `rounded-control` for what is pressed or typed in and `rounded-panel` for what floats. Tints inside a bubble or a floating panel are `bg-foreground/5`, since `--muted` disappears there in the dark.
- Animate only `transform`, `translate`, `scale` and `opacity`, with the tokens in `globals.css`, and `clip-path` where something opens in place, since it moves no layout.
- Typing causes no motion. What a finger does may move, and then everything it sets off moves on one clock: `GLIDE` in `thread/glide.ts`. The final layout is there from the first frame and only the way to it is drawn, so a tap in the middle hits the right thing. Call `letRoomGlide()` where a finger changes how much room the thread has. The one exception for keys is Enter, which sends with the same flight as the button.
- `element.animate` isn't covered by the reduced-motion styles, so check `hasReducedMotion()` before every movement.

### Worker

Vercel caps a run at 4 minutes. With `WORKER_URL` set, runs go to the same app on a server of our own (`IS_WORKER=true`), which also has the browser. Everything that starts a run goes through `dispatchRun`, `runUntilDone` or `dispatchJobs`, never `startRun` directly. The worker never holds the Claude key: `ai-model.ts` and `embedding-model.ts` ask through `/api/worker/claude` and `/api/worker/embed` on Vercel. The worker updates itself: `worker/update.sh` follows the commit the app runs, and waits for runs, which `countRun` counts. It can be an hour behind, so raise `RUN_VERSION` when a run needs what an older one doesn't know: that one refuses, and Vercel does the run. See `worker/README.md`.

## Principles

- **Co-location:** Related files live together. Skeletons with components (`.skeleton.tsx`), schemas with procedures (`.schema.ts`). Find everything in one place.
- **Type safety end-to-end:** Zod schemas define the contract, TypeScript enforces it. No `any`, no `unknown`, no guessing. Import types from their source (`RouterOutput`, schema types).
- **One thing per file:** One component, one procedure, one schema per file. Easy to find, easy to maintain, easy to delete.
- **Optimize performance:** Leverage prefetching, pulling session information from the server.
- **Mobile-first:** Every page and component MUST be responsive and usable on mobile screens. Design for small screens first, then enhance for desktop with responsive Tailwind breakpoints.

## Repo structure

```
src/
├── app/                          # Next.js App Router
│   ├── api/
│   │   ├── auth/[...all]/        # Better Auth route handler
│   │   └── trpc/                 # tRPC route handler
│   ├── (authenticated)/          # Protected routes (redirects to /login if no session)
│   │   └── dashboard/            # Main authenticated area
│   │       ├── page.tsx
│   │       ├── settings/
│   │       └── ...
│   └── <route>/
│       ├── page.tsx              # Page component
│       ├── layout.tsx            # Optional layout
│       └── _components/
│           ├── <name>.tsx            # Page-specific components
│           ├── <name>.schema.ts      # Optional form schema
│           └── <name>.skeleton.tsx   # Optional skeleton
├── clients/                      # Clients (trpc, auth)
├── components/
│   ├── ui/                       # Base shadcn primitives
│   └── core/                     # Shared core components
└── server/
    ├── auth.ts                   # Better Auth server config
    ├── api/
    │   ├── trpc.ts               # Procedure definitions
    │   ├── root.ts               # Root router
    │   └── routers/
    │       └── trustclaw/
    │           ├── index.ts              # Router definition
    │           ├── <procedure>.ts        # Procedure implementation
    │           └── <procedure>.schema.ts # Zod schemas (input, output)
    └── clients/                  # clients used in trpc procedures/context
```

## Commands

- `pnpm install` - Install dependencies
- `pnpm dev` - Run dev server
- `pnpm build` - Build for production (`prisma generate && next build`)
- `pnpm lint` - Run linting
- `pnpm auth:generate` - Generate Better Auth client types via Better Auth CLI

## Full Stack Development Rules

### Pages

- Pages live in `src/app/<route>/page.tsx` (Next.js App Router)
- Page-specific components go in a sibling `_components/` folder

### Components

- MAXIMALLY use shadcn primitives from `~/components/ui`.
- Page/feature-specific components in `_components/` alongside `page.tsx`
- Shared components (error screen, error boundary, toast, virtualized lists) in `components/core/`
- One component per file - _never_ stack multiple components

### Icons

- ALWAYS import icons from `lucide-react` - this is the icon library used by shadcn
- NEVER use other icon libraries (e.g., `react-icons`, `heroicons`, `@phosphor-icons`)
- Browse available icons at https://lucide.dev/icons

  ```typescript
  import { Plus, Trash2, Settings, ChevronRight } from "lucide-react";

  <Button>
    <Plus className="h-4 w-4" />
    Add Item
  </Button>
  ```

### Shadcn Primative Components

- Use the shadcn mcp to discover new primatives
- Use the shadcn command line to add/update primatives to `~/components/ui`

### Links & Navigation

- NEVER use raw `<a>` tags for internal navigation - use `<Link>` from `next/link`
- NEVER use `window.location` - use `useRouter()` from `next/navigation` for programmatic navigation

### State Management

- Prefer derived state and tRPC query data over `useState`/`useEffect` mirrors
- **Query/mutation states:** use `{ isLoading, error, data }` from tRPC hooks
- **Form states:** use `react-hook-form` with Zod + shadcn Form component
- **Auth/session states:** prefer passing session information from server components, fall back to `authClient.useSession()` from `~/clients/auth/react`
- **Complex real-time state:** use best judgement - Zustand is acceptable for features like streaming chat where you need a shared store with fine-grained updates across multiple components

### Session Data

When rendering data that's already available on the server (e.g., session data like user email), pass it as props from server components instead of fetching/hydrating on the client:

```typescript
// page.tsx (server component)
import { authServer } from "~/clients/auth/server";

export default async function Page() {
  const result = await authServer.getSession();
  if (result.status !== "authenticated") return null;

  const { user, session } = result.session;

  return (
    <Dashboard
      userEmail={user.email}
      userName={user.name}
    />
  );
}
```

### Types/Props

- NEVER create "types" files for props
- Import `RouterOutputs` from `~/clients/trpc` for tRPC prop types:

  ```typescript
  import type { RouterOutputs } from "~/clients/trpc";

  type Tool = RouterOutputs["tools"]["getList"]["items"][number];
  ```

### Schemas & Forms

- Frontend forms MUST import schemas from `.schema.ts` files
- Exports: `<name>Input`, optionally `<name>Output`
- Also export inferred types: `type <Name>Input = z.infer<...>`
- Never duplicate Zod schemas between frontend and backend
- Never re-write types -- always infer the types directly!!

**tRPC mutation forms** - import schema from the procedure's `.schema.ts` in `server/api/routers/`:

```typescript
import {
  createItemInput,
  type CreateItemInput,
} from "~/server/api/routers/items/createItem.schema";
```

### tRPC Procedures

- One procedure per file
- Procedure exports: `publicProcedure`, `protectedProcedure`
- Register routers in `src/server/api/root.ts`

### Mutations

**ALWAYS HANDLE ERRORS, LOADING AND SUCCESS STATES AS FOLLOWS:**

- Errors: use `trpcToastOnError` (drop-in `onError` callback) or `showTrpcErrorToast(error)` (manual in catch blocks) from `~/components/core/toast-notifications`
  - NEVER use generic `showErrorToast` for mutation errors - always use the typed `trpcToastOnError` / `showTrpcErrorToast`
- Loading: optimistic updates (`utils.setData`) where appropriate, `<Spinner/>` from `components/ui` otherwise
- Success: call `utils.invalidate()` for affected queries

**ALWAYS use `mutateAsync`, NEVER use `mutate`.** This ensures consistent async/await error handling and avoids silent failures.

**tRPC mutation error handling example:**

```typescript
const utils = trpc.useUtils();
const createItem = trpc.items.create.useMutation({
  onError: trpcToastOnError,
  onSuccess: () => void utils.items.list.invalidate(),
});

// With try/catch for custom logic
try {
  await createItem.mutateAsync({ name: "New Item" });
  showSuccessToast("Item created");
} catch (error) {
  showTrpcErrorToast(error);
}
```

### Queries

**ALWAYS HANDLE ERRORS, LOADING AND SUCCESS STATES AS FOLLOWS:**

- Errors:
  - use `<ErrorDisplay />` from `components/core` with refetch button for page-wide failures
  - show user friendly error message that stylistically matches for other types of query failures
- Loading: use co-located skeleton components (see below)
- Success: render the data

**Refetch behavior:** Use TanStack Query's declarative options instead of `useEffect` + `invalidate()`:

- Need fresh data on mount (e.g., after in-app navigation)? Use `refetchOnMount: "always"` - not a `useEffect` that calls `utils.*.invalidate()`
- Need fresh data on window focus? Use `refetchOnWindowFocus: true` (default) or `"always"` for critical real-time data - never disable with `false` unless there's a strong reason
- When effects depend on query data and `refetchOnMount: "always"` is set, guard with `!isFetching` to avoid acting on stale cache before the refetch resolves

### Error Handling

Two error components in `components/core/` serve different purposes:

- **`<ErrorBoundary>`** - Catches unexpected runtime crashes in client components. Wrap any client component subtree that could throw during rendering (e.g., components parsing dynamic data, complex interactive widgets). Prevents a single crash from taking down the entire page. Accepts an optional `fallback` prop for custom crash UI.

  ```typescript
  import { ErrorBoundary } from "~/components/core/error-boundary";

  // In a page or layout wrapping client components
  <ErrorBoundary>
    <ToolsList />
  </ErrorBoundary>

  // With custom fallback
  <ErrorBoundary fallback={<p>Failed to load tools.</p>}>
    <ToolsList />
  </ErrorBoundary>
  ```

- **`<ErrorDisplay>`** - For expected/handled error states (failed queries, API errors). Use when you have an `error` from a query/mutation hook and want to show a user-friendly message with a retry action.

**When to use which:**

| Scenario                                  | Component                       |
| ----------------------------------------- | ------------------------------- |
| Query/mutation returns an error           | `<ErrorDisplay>`                |
| Component might crash during render       | `<ErrorBoundary>` wrapping it   |
| Page-level data fetch failure             | `<ErrorDisplay>` with "refresh" |
| Isolating risky client component subtrees | `<ErrorBoundary>`               |

### Prefetching

Maximally use prefetching to improve client performance!

**Prefetching tRPC queries** - add prefetch in `page.tsx` server component, consume in client components:

```typescript
// page.tsx (server component)
import { trpcServer } from "~/clients/trpc/server";

export default async function DashboardPage() {
  // void = fire-and-forget, warms cache without blocking render
  void trpcServer.api.tools.getList.prefetch();

  return (
    <trpcServer.HydrateClient>
      <ToolsList /> {/* trpc.*.useQuery picks up cached data, or shows loading if still fetching */}
    </trpcServer.HydrateClient>
  );
}
```

**Prefetching pages** - `<Link>` auto-prefetches in viewport. Otherwise, for common user flows/navigations, leverage `router.prefetch(..)`. Learn more at https://nextjs.org/docs/app/guides/prefetching

### Skeletons

- Components needing loading states have a sibling `.skeleton.tsx` file
- Skeleton mirrors the component's layout using `<Skeleton />` from `~/components/ui/skeleton`
- Example: `user-card.tsx` → `user-card.skeleton.tsx`

  ```typescript
  import { Skeleton } from "~/components/ui/skeleton";

  export function UserCardSkeleton() {
    return (
      <div className="flex items-center gap-3 p-4">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
    );
  }
  ```

### Auth

- Protected pages go inside `app/(authenticated)/` - auto-redirects to `/login` if no session
- Better Auth manages client session state internally (no `SessionHydrator` needed)
- Session model is `{ user, session }` - there is no org or project concept

**Server components:**

```typescript
import { authServer } from "~/clients/auth/server";

// Get session with detailed status
const result = await authServer.getSession();
if (result.status === "authenticated") {
  const { user, session } = result.session;
}
```

**Client components:**

```typescript
import { authClient } from "~/clients/auth/react";

// Access session (Better Auth manages state internally)
const { data } = authClient.useSession();
const user = data?.user;
const session = data?.session;
```

**Sign-in:** (older accounts may use `signIn.username`)

```typescript
import { authClient } from "~/clients/auth/react";

await authClient.signIn.email({
  email: "user@example.com",
  password: "password",
  callbackURL: "/dashboard",
});
```

**Logout:**

```typescript
import { authClient } from "~/clients/auth/react";

await authClient.signOut();
```

### API Calls

- All data fetching goes through tRPC: use `trpc` from `~/clients/trpc` (e.g., `trpc.*.useQuery()`)
- NEVER use raw `fetch` for API calls
- Composio SDK calls happen server-side inside tRPC procedures using the global `COMPOSIO_API_KEY` from env

**tRPC queries:**

```typescript
import { trpc } from "~/clients/trpc";

const { data, isLoading, error } = trpc.health.ping.useQuery();
```

**tRPC infinite queries:**

```typescript
import { trpc } from "~/clients/trpc";

const { data, isLoading, error, hasNextPage, fetchNextPage } =
  trpc.items.list.useInfiniteQuery(
    { limit: 50 },
    {
      getNextPageParam: (lastPage) => lastPage.nextCursor,
    },
  );
```

**tRPC mutations:**

```typescript
import { trpc } from "~/clients/trpc";

const utils = trpc.useUtils();
const createItem = trpc.items.create.useMutation({
  onSuccess: () => {
    void utils.items.list.invalidate();
  },
});

// usage
//await createItem.mutateAsync({ name: "New Item" });
```

**tRPC subscriptions (SSE):**

Used for real-time streaming (e.g., agent chat). The client uses `splitLink` to route subscriptions via `httpSubscriptionLink`:

```typescript
// Client setup (in trpc client config) - route subscriptions separately
import { splitLink, httpSubscriptionLink, httpBatchStreamLink } from "@trpc/client";

splitLink({
  condition: (op) => op.type === "subscription",
  true: httpSubscriptionLink({ url: getBaseUrl() + "/api/trpc", transformer: SuperJSON }),
  false: httpBatchStreamLink({ url: getBaseUrl() + "/api/trpc", transformer: SuperJSON }),
});
```

```typescript
// Server - define a subscription procedure with observable
import { observable } from "@trpc/server/observable";

export const chat = protectedProcedure
  .input(chatInput)
  .subscription(({ input, ctx }) => {
    return observable<StreamEvent>((emit) => {
      const abortController = new AbortController();

      runStream({ input, emit, signal: abortController.signal })
        .catch((error) => {
          emit.next({ type: "error", message: error.message });
          emit.complete();
        });

      return () => abortController.abort(); // cleanup on unsubscribe
    });
  });
```

```typescript
// Client - consume with useSubscription (controlled via enabled flag)
const [isActive, setIsActive] = useState(false);

trpc.domain.procedure.useSubscription(input, {
  enabled: isActive,
  onData: (event) => { /* handle streaming events */ },
  onError: (err) => { /* handle errors */ },
});
```

### Database (Prisma)

The local tRPC backend uses Prisma with Neon PostgreSQL (including pgvector for embeddings).

**Schema changes:** Use `npx prisma db push` for development (not migrations). Verify `DATABASE_URL` contains `ep-holy-salad` before pushing.

**Prisma in tRPC context:** Access via `ctx.prisma` in procedures.

**Standard queries** - use Prisma's typed API:

```typescript
const items = await ctx.prisma.item.findMany({
  where: { userId, archived: false },
  select: { id: true, name: true },
  orderBy: { createdAt: "desc" },
});
```

**Raw SQL for pgvector** - use `$queryRaw` for vector operations since `Unsupported("VECTOR(1024)")` columns can't use the standard Prisma API. ALWAYS validate `$queryRaw` results with a Zod schema - never use TypeScript generics (`$queryRaw<Type>`) since those are compile-time-only assertions with no runtime safety:

```typescript
// In the .schema.ts file - define a Zod schema for the row shape
export const memoryRow = z.object({
  id: z.string(),
  content: z.string(),
  similarity: z.number(),
});
export type MemoryRow = z.infer<typeof memoryRow>;
```

```typescript
// Insert with embedding (void query - no validation needed)
const embeddingString = `[${embedding.join(",")}]`;
await prisma.$queryRaw`
  INSERT INTO composio_claw_memory (id, "instanceId", content, embedding, "createdAt")
  VALUES (${id}, ${instanceId}, ${content}, ${embeddingString}::vector, NOW())
`;

// Cosine similarity search - wrap result with z.array().parse()
const results = z.array(memoryRow).parse(
  await prisma.$queryRaw`
    SELECT id, content, 1 - (embedding <=> ${queryEmbedding}::vector) AS similarity
    FROM composio_claw_memory
    WHERE "instanceId" = ${instanceId}
    ORDER BY embedding <=> ${queryEmbedding}::vector
    LIMIT ${maxResults}
  `,
);
```

### External SDK Clients

Some features use external SDKs directly. These clients live in `src/server/clients/`:

```
src/server/clients/
├── composio.ts   # Composio SDK (@composio/core) - uses global COMPOSIO_API_KEY from env
├── telegram.ts   # Telegram Bot API helper
├── redis.ts      # Redis client (resumable streams, streaming state, abort flags)
└── db.ts         # Prisma client
```

- Import and use these in tRPC procedures, NOT in client components
- Each client file exports helper functions, not raw SDK instances
- API keys come from `env` (validated via `~/env`) or from the database (per-instance keys)

### Responsive Design (Mobile-First)

Every page and component MUST be mobile-friendly. Use Tailwind's responsive breakpoint prefixes to progressively enhance layouts for larger screens.

- **Mobile-first approach:** Write base styles for mobile, then add `sm:`, `md:`, `lg:` prefixes for larger screens
- **Breakpoints:** `sm` (640px), `md` (768px), `lg` (1024px), `xl` (1280px)
- **Common responsive patterns:**

  ```typescript
  // WRONG - desktop-only fixed layout
  <div className="flex gap-6">
    <aside className="w-64">...</aside>
    <main className="flex-1">...</main>
  </div>

  // CORRECT - stacks on mobile, side-by-side on desktop
  <div className="flex flex-col md:flex-row gap-4 md:gap-6">
    <aside className="w-full md:w-64">...</aside>
    <main className="flex-1">...</main>
  </div>

  // Responsive grid
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4" />

  // Responsive padding/spacing
  <div className="p-4 md:p-6 lg:p-8" />

  // Hide/show elements by breakpoint
  <span className="hidden md:inline">Full Label</span>
  <span className="md:hidden">Short</span>

  // Responsive text
  <h1 className="text-xl md:text-2xl lg:text-3xl" />
  ```

- **Tables:** Use horizontal scroll (`overflow-x-auto`) on mobile, or restructure as cards/stacked lists at small breakpoints
- **Dialogs/Sheets:** Consider using `Sheet` (slide-in panel) on mobile instead of large centered dialogs
- **Touch targets:** Ensure buttons and interactive elements are at least 44px tap targets on mobile
- **Forms:** Stack form fields vertically on mobile; multi-column layouts only at `md:` and above
- **Text overflow:** Use `truncate` or `line-clamp-*` for long text that could break mobile layouts

### Theming & Colors

We rarely need to make custom components since we are maximally using shadcn primatives. However, when we do, it is important to follow these guidelines.

- NEVER use hardcoded Tailwind color classes (e.g., `text-gray-500`, `bg-blue-600`, `border-slate-200`)
- ALWAYS use shadcn theme variables defined in `src/styles/globals.css` - these adapt to light/dark mode automatically
- Available theme colors: `background`, `foreground`, `card`, `popover`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `border`, `input`, `ring`, `chart-1`--`chart-5`, `sidebar-*`

  ```typescript
  // WRONG - hardcoded colors
  <div className="bg-gray-100 text-gray-900 border-gray-200" />

  // CORRECT - theme-aware colors
  <div className="bg-muted text-foreground border-border" />

  // Common patterns:
  // bg-background, bg-card, bg-muted, bg-accent, bg-popover, bg-destructive
  // text-foreground, text-muted-foreground, text-primary-foreground, text-destructive
  // border-border, border-input
  // ring-ring
  ```

### Environment Variables

- ALWAYS use the `env` helper from `~/env` instead of raw `process.env` - it provides type safety and validation via Zod
- Only use `process.env` directly in root config files that run before the app bootstraps (e.g., `next.config.js`) where the `env` helper is unavailable
- Key server-only env vars: `BETTER_AUTH_SECRET`, `COMPOSIO_API_KEY`, `ANTHROPIC_API_KEY`, `DATABASE_URL`, and optionally `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_AI_TOKEN` (embeddings)
- There are no `NEXT_PUBLIC_BACKEND_URL` or similar public backend env vars - all API calls go through tRPC

  ```typescript
  // WRONG - no validation, no type safety
  const key = process.env.COMPOSIO_API_KEY;

  // CORRECT - validated and typed
  import { env } from "~/env";
  const key = env.COMPOSIO_API_KEY;
  ```

### Date & Time

- The day stands before the month everywhere: "18 Dec", "18 December 2026"
- ALWAYS use `moment` for date formatting and parsing - never use raw `Date` methods, `Intl.DateTimeFormat`, or `toLocaleString`
- Import as `import moment from "moment"`

  ```typescript
  // WRONG - raw Date methods
  date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" });
  new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);

  // CORRECT - moment.js
  moment(date).format("HH:mm:ss");
  moment(date).format("MMM D, YYYY h:mm A");
  moment(date).fromNow(); // "2 hours ago"
  ```

### Hygiene

- No `console.log` statements
- No unnecessary comments

## Self-Improvement

After completing a feature, check whether any patterns, conventions, or lessons learned during implementation are missing from or inconsistent with:

- **`CLAUDE.md`** -- update if new conventions were established, existing rules are outdated, or important patterns are undocumented
- **`.claude/skills/implement-feature/SKILL.md`** -- update if the workflow needs new steps, checklists are incomplete, or code snippets are stale

This keeps documentation aligned with the actual codebase as it evolves.

## Boundaries

- Never commit secrets or modify `.env` files
- Never use `any` or `unknown` - always use specific types
- Ask before adding dependencies or changing CI/workflows
- Avoid editing build outputs (`dist/`, `.next/`, `.turbo/`) or `node_modules/`
