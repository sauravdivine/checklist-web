import { useEffect, useRef, useState, type RefObject } from "react"
import { Check, CircleAlert, RefreshCw, Send, Sparkles, SquarePen, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ConfirmCard } from "@/features/assistant/ConfirmCard"
import { AssistantFailed, ConnectionLost, RateLimited } from "@/features/assistant/stream-chat"
import type { ChatMessage, LiveReply, Step, Suggestion, ToolCall } from "@/features/assistant/types"
import { MAX_MESSAGE_LENGTH, type AssistantChatState } from "@/features/assistant/useAssistantChat"
import { ApiError } from "@/lib/api"

type AssistantChatProps = {
  chat: AssistantChatState
  // An empty list gets its own start ("Need a hand filling it?"), with requests that name the list.
  emptyListTitle?: string
  inputRef?: RefObject<HTMLTextAreaElement | null>
}

// The chat, in the home drawer and in the list page's Assistant tab.
// Designs: design/home-o3-assistant.dc.html (bubbles, action chip, composer), design/empty-states.dc.html
// ("Assistant, first open"), design/empty-list.dc.html (the tab on an empty list) and the error card of
// design/colorful-assistant-states.dc.html, with the confirm card for a share or delete the assistant proposed.
export function AssistantChat({ chat, emptyListTitle, inputRef }: AssistantChatProps) {
  const { messages, live, pending, error, send, retry, newChat, actionStates } = chat
  const [text, setText] = useState("")
  const scrollRef = useRef<HTMLDivElement>(null)
  const started = messages.length > 0

  // Keep the newest message in view.
  useEffect(() => {
    const box = scrollRef.current
    if (box) box.scrollTop = box.scrollHeight
  }, [messages.length, pending, error, actionStates, live])

  function submit(message: string) {
    if (pending || !message.trim()) return
    setText("")
    // "Too fast": the message comes back into the box, unless something new was typed in the meantime.
    void send(message).then((back) => {
      if (back !== null) setText((current) => (current.trim() ? current : back))
    })
  }

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col gap-2">
      {started && (
        <div className="flex justify-end">
          <Button variant="ghost" size="xs" onClick={newChat} className="rounded-full border font-bold">
            <SquarePen aria-hidden="true" />
            New chat
          </Button>
        </div>
      )}

      <div
        ref={scrollRef}
        className="-mx-1 flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto px-1 pb-1 [scrollbar-width:thin]"
      >
        {!started &&
          (emptyListTitle !== undefined ? (
            <FillListStart title={emptyListTitle} onPick={submit} />
          ) : (
            <FirstOpen onPick={submit} />
          ))}

        {/* log: a screen reader reads each new reply as it is added */}
        <div role="log" aria-label="Conversation" className="flex flex-col gap-2.5 empty:hidden">
          {messages.map((message) => (
            <Message key={message.id} message={message} chat={chat} />
          ))}
        </div>

        {/* Outside the log: a screen reader would read every piece of text as it arrives. The finished reply
            goes into the log once, on `done`. */}
        {pending && (live ? <LiveBubble reply={live} /> : <Thinking />)}
        {error && !pending &&
          (error instanceof RateLimited ? (
            <RateLimitCard key={error.retryAt} retryAt={error.retryAt} />
          ) : (
            <ErrorCard error={error} onRetry={retry} />
          ))}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault()
          submit(text)
        }}
        className="flex items-end gap-2"
      >
        <textarea
          ref={inputRef}
          aria-label="Message the assistant"
          placeholder="Tell me what to do..."
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            // Enter sends, Shift+Enter is a new line. Not while an IME is still composing a word.
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              submit(text)
            }
          }}
          className="field-sizing-content max-h-32 min-h-12 min-w-0 flex-1 resize-none rounded-lg border bg-background px-4.5 py-3 outline-none placeholder:text-muted-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        />
        <Button type="submit" size="icon" aria-label="Send" disabled={pending || !text.trim()} className="rounded-lg">
          <Send aria-hidden="true" className="size-4.5" />
        </Button>
      </form>
    </div>
  )
}

// Design: design/empty-states.dc.html, "Assistant, first open". Without a list called that, the assistant says so;
// without an email, it asks for one (it shares only with an email the user wrote).
const FIRST_OPEN: Suggestion[] = [
  { label: "Make a packing list for Goa", message: "Make a packing list for Goa" },
  { label: "What is left on my lists?", message: "What is left on my lists?" },
  { label: "Share Weekly groceries with Priya", message: "Share Weekly groceries with Priya" },
]

function FirstOpen({ onPick }: { onPick: (message: string) => void }) {
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2.5">
        <span aria-hidden="true" className="inline-flex size-10 flex-none items-center justify-center rounded-[13px] bg-tile-lavender">
          <Sparkles className="size-4.75" />
        </span>
        <div>
          <div className="font-extrabold">What should we do?</div>
          <div className="text-xs text-muted-foreground">I can make lists, add items and share them.</div>
        </div>
      </div>
      <Suggestions items={FIRST_OPEN} onPick={onPick} className="text-[13px]" />
    </div>
  )
}

// Design: design/empty-list.dc.html. The backend does not know which list is open, so the message names it,
// while the button keeps the design's short text. "Split the items between Priya and me" is left out: no
// assignments yet (BACKLOG.md B9).
function FillListStart({ title, onPick }: { title: string; onPick: (message: string) => void }) {
  const items: Suggestion[] = [
    {
      label: "Fill this with a packing list for 2 days",
      message: `Fill the list “${title}” with a packing list for 2 days`,
    },
    {
      label: "Add what we need for a road trip",
      message: `Add what we need for a road trip to the list “${title}”`,
    },
  ]
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col items-center gap-2.5 px-2.5 pt-6.5 pb-2.5 text-center">
        <span aria-hidden="true" className="inline-flex size-14 items-center justify-center rounded-2xl bg-tile-lavender">
          <Sparkles className="size-6.5" />
        </span>
        <div className="text-[17px] font-extrabold">Need a hand filling it?</div>
        <div className="text-[13px] text-muted-foreground">
          Tell the assistant what the list is for, and it adds the items for you.
        </div>
      </div>
      <Suggestions items={items} onPick={onPick} />
    </div>
  )
}

function Suggestions({ items, onPick, className = "" }: { items: Suggestion[]; onPick: (message: string) => void; className?: string }) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((item) => (
        <button
          key={item.label}
          type="button"
          onClick={() => onPick(item.message)}
          className={`cursor-pointer rounded-lg border bg-background px-3.5 py-2.75 text-left font-semibold outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 ${className}`}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

const BUBBLE = "max-w-[88%] rounded-2xl px-3.5 py-2.5 whitespace-pre-wrap wrap-anywhere"

function Message({ message, chat }: { message: ChatMessage; chat: AssistantChatState }) {
  if (message.role === "notice") {
    return <p className="px-4 py-1 text-center text-xs text-muted-foreground">{message.text}</p>
  }
  if (message.role === "user") {
    return (
      <div className={`${BUBBLE} self-end rounded-br-[4px] bg-ink text-ink-foreground`}>
        <span className="sr-only">You: </span>
        {message.text}
      </div>
    )
  }
  return (
    <>
      <div className={`${BUBBLE} self-start rounded-bl-[4px] bg-tile-lavender`}>
        <span className="sr-only">Assistant: </span>
        {withBold(message.text)}
      </div>
      {message.toolCalls.map((call, index) => (
        <ActionChip key={index} call={call} />
      ))}
      {message.actions.map((action) => (
        <ConfirmCard
          key={action.id}
          action={action}
          state={chat.actionStates[action.id]}
          onConfirm={() => chat.confirmAction(action)}
          onCancel={() => chat.cancelAction(action)}
        />
      ))}
    </>
  )
}

// The model likes Markdown and writes **Test** for a list name. Only bold is turned into <strong>, the rest stays
// text. React elements, not innerHTML, so a reply can never inject HTML.
function withBold(text: string) {
  // split with a capture group keeps the captured parts: every odd index is the text between ** and **
  return text.split(/\*\*(.+?)\*\*/g).map((part, index) => (index % 2 === 1 ? <strong key={index}>{part}</strong> : part))
}

// What a tool did, in a few words. Reading tools (list_lists, get_list) change nothing, so they get no chip. Nor do
// share_list, delete_list and delete_item: they only propose, and their card shows it.
// The backend sends only the tool name, not the list or the items, so the words stay general.
const ACTIONS: Record<string, { done: string; failed: string; what: string }> = {
  create_list: { done: "Created", failed: "Could not create", what: "a list" },
  add_items: { done: "Added", failed: "Could not add", what: "items" },
  set_item_done: { done: "Updated", failed: "Could not update", what: "an item" },
}

function ActionChip({ call }: { call: ToolCall }) {
  const action = ACTIONS[call.name]
  if (!action) return null
  const Icon = call.ok ? Check : CircleAlert
  return (
    <div
      className={`flex items-center gap-2 self-start rounded-md px-3 py-1.75 text-xs ${call.ok ? "bg-tile-mint" : "bg-destructive-soft"}`}
    >
      <Icon aria-hidden="true" strokeWidth={call.ok ? 3 : 2} className="size-3.5" />
      <strong>{call.ok ? action.done : action.failed}</strong>
      <span>{action.what}</span>
    </div>
  )
}

// Design: "Working on it" in design/colorful-assistant-states.dc.html. A tick for a finished step, an orange ring
// for the running one. The design's empty circles for the steps still to come are left out: the server does not
// say what comes next. On `done` the final message takes its place, with the usual chips.
function LiveBubble({ reply }: { reply: LiveReply }) {
  return (
    <div aria-busy="true" className={`${BUBBLE} flex flex-col gap-2.5 self-start rounded-bl-[4px] bg-tile-lavender`}>
      <span className="sr-only">The assistant is working</span>
      {reply.steps.length > 0 && (
        <ul className="flex flex-col gap-2.5">
          {reply.steps.map((step, index) => (
            <StepLine key={index} step={step} />
          ))}
        </ul>
      )}
      {reply.text && <div>{withBold(withoutOpenBold(reply.text))}</div>}
    </div>
  )
}

// Mid-stream the text can end inside a bold part ("Marked **eg"). Hide that last, still open ** until the closing
// one arrives, so the stars never flash on screen.
function withoutOpenBold(text: string) {
  const open = text.lastIndexOf("**")
  const pairs = text.split("**").length - 1
  return pairs % 2 === 1 ? text.slice(0, open) + text.slice(open + 2) : text
}

// What each tool does, while it runs, when it is done, and when it failed.
const STEPS: Record<string, [doing: string, done: string, failed: string]> = {
  list_lists: ["Looking up your lists…", "Looked up your lists", "Could not look up your lists"],
  get_list: ["Reading the list…", "Read the list", "Could not read the list"],
  create_list: ["Creating the list…", "Created the list", "Could not create the list"],
  add_items: ["Adding items…", "Added items", "Could not add the items"],
  set_item_done: ["Updating an item…", "Updated an item", "Could not update the item"],
  share_list: ["Getting the share ready…", "Share ready for your OK", "Could not get the share ready"],
  delete_list: ["Getting the delete ready…", "Delete ready for your OK", "Could not get the delete ready"],
  delete_item: ["Getting the delete ready…", "Delete ready for your OK", "Could not get the delete ready"],
}
const OTHER_STEP: [string, string, string] = ["Working…", "Done a step", "A step failed"]

function StepLine({ step }: { step: Step }) {
  const [doing, done, failed] = STEPS[step.name] ?? OTHER_STEP
  return (
    <li className={`flex items-center gap-2.5 text-[13px] ${step.status === "running" ? "text-muted-foreground" : ""}`}>
      {step.status === "running" && (
        <span aria-hidden="true" className="size-4 flex-none rounded-full border-2 border-primary border-t-transparent motion-safe:animate-spin" />
      )}
      {step.status === "done" && <Check aria-hidden="true" strokeWidth={3} className="size-4 flex-none" />}
      {step.status === "failed" && <X aria-hidden="true" strokeWidth={3} className="size-4 flex-none text-destructive-text" />}
      {step.status === "running" ? doing : step.status === "done" ? done : failed}
    </li>
  )
}

function Thinking() {
  return (
    <div role="status" className="flex items-center gap-1.5 self-start rounded-2xl rounded-bl-[4px] bg-tile-lavender px-4 py-3.5">
      <span className="sr-only">The assistant is thinking</span>
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          aria-hidden="true"
          style={{ animationDelay: `${delay}ms` }}
          className="size-2 rounded-full bg-foreground/60 motion-safe:animate-bounce"
        />
      ))}
    </div>
  )
}

// The server may have run some tools before it failed (they are not undone), so the text does not promise
// that nothing changed, unlike the design.
function errorText(error: Error) {
  if (error instanceof ConnectionLost) {
    return { title: "Connection lost", body: "The assistant may have finished anyway. Check your lists before you ask again." }
  }
  if (error instanceof AssistantFailed) {
    return { title: "The assistant failed", body: "Try again. Some changes may already be made, so look at your lists first." }
  }
  if (!(error instanceof ApiError)) {
    return { title: "The assistant did not respond", body: "Check your connection and try again. Some changes may already be made, so look at your lists first." }
  }
  if (error.status === 400) return { title: "That message was not accepted", body: error.message }
  return { title: "The assistant is unavailable", body: "Try again in a moment. Some changes may already be made, so look at your lists first." }
}

function ErrorCard({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const { title, body } = errorText(error)
  return (
    <div role="alert" className="flex max-w-[88%] flex-col gap-2.5 self-start rounded-2xl rounded-bl-[4px] bg-destructive-soft px-4 py-3.5">
      <div className="font-extrabold text-destructive-text">{title}</div>
      <div className="text-[13px]">{body}</div>
      {/* After a lost connection the server finished the turn: sending again would run the tools twice. */}
      {!(error instanceof ConnectionLost) && (
        <Button size="sm" onClick={onRetry} className="self-start rounded-md bg-ink text-ink-foreground hover:bg-ink/90">
          <RefreshCw aria-hidden="true" />
          Try again
        </Button>
      )}
    </div>
  )
}

// 429 (backend 7d): more than 20 messages in a minute. The message is back in the box and nothing is resent by
// itself, so there is no Try again: press Enter when the count is done. Sending earlier only gets a new wait.
// Not in the design: the error card's look, with a countdown, and it goes away at 0.
// Screen readers hear the sentence once, with the starting number; the ticking number is hidden from them, or
// the alert would be read again every second.
function RateLimitCard({ retryAt }: { retryAt: number }) {
  const left = () => Math.max(0, Math.ceil((retryAt - Date.now()) / 1000))
  const [seconds, setSeconds] = useState(left)
  const [first] = useState(left)

  useEffect(() => {
    const timer = setInterval(() => setSeconds(left()), 1000)
    return () => clearInterval(timer)
  }) // a new timer after each tick: simple, and it reads the clock, so a slow tick does not drift

  if (seconds === 0) return null
  return (
    <div role="alert" className="flex max-w-[88%] flex-col gap-2.5 self-start rounded-2xl rounded-bl-[4px] bg-destructive-soft px-4 py-3.5">
      <div className="font-extrabold text-destructive-text">Too many messages</div>
      <div className="text-[13px]">
        <span className="sr-only">You're sending messages too fast. Try again in {plural(first)}.</span>
        <span aria-hidden="true">You're sending messages too fast. Try again in {plural(seconds)}.</span>
      </div>
    </div>
  )
}

function plural(seconds: number) {
  return seconds === 1 ? "1 second" : `${seconds} seconds`
}
