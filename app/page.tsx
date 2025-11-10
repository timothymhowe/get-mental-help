"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { IntakeForm, IntakeQuestion, IntakeResponse } from "./components/IntakeForm";

type ChatMessage = {
  role: "assistant" | "user";
  content: string;
};

function ChatWindow({ messages, onSend }: { messages: ChatMessage[]; onSend: (value: string) => void }) {
  const [draft, setDraft] = useState("");

  const submitDraft = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setDraft("");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submitDraft();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="max-h-[360px] min-h-[220px] space-y-3 overflow-y-auto rounded-3xl bg-surface-tint/80 p-4">
        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`max-w-[85%] rounded-3xl px-4 py-3 text-sm leading-6 shadow-sm ${
              message.role === "assistant"
                ? "bg-surface text-text"
                : "ml-auto bg-primary text-white shadow-[0_16px_36px_-20px_rgba(79,70,229,0.9)]"
            }`}
          >
            {message.content}
          </div>
        ))}
      </div>
      <form
        onSubmit={handleSubmit}
        className="rounded-3xl border border-border bg-surface p-3 shadow-sm shadow-primary/10 focus-within:border-primary"
      >
        <textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Continue the conversation..."
          rows={2}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              submitDraft();
            }
          }}
          className="w-full resize-none rounded-2xl bg-transparent px-3 py-2 text-sm leading-6 text-text placeholder:text-muted focus:outline-none"
        />
        <p className="mt-2 text-right text-[11px] uppercase tracking-[0.4em] text-muted">Press ⌘ Enter to send</p>
      </form>
    </div>
  );
}

export default function Home() {
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof window !== "undefined" ? document.documentElement.classList.contains("dark") : false
  );
  const [stage, setStage] = useState<"intake" | "chat">("intake");
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [isDark]);

  const themeLabel = useMemo(() => (isDark ? "Light mode" : "Dark mode"), [isDark]);

  const questions = useMemo<IntakeQuestion[]>(
    () => [
      {
        id: "therapy_experience",
        prompt: "What's your experience with therapy so far?",
        helper: "Helps us find therapists who understand your level of familiarity.",
        options: [
          {
            id: "new",
            label: "I'm new",
            description: "This would be my first or second time.",
            next: "first_session_feel",
          },
          {
            id: "returning",
            label: "Some experience",
            description: "I've had a few sessions before.",
            next: "previous_fit",
          },
          {
            id: "seasoned",
            label: "Very familiar",
            description: "I've worked with multiple therapists.",
            next: "seasoned_style",
          },
        ],
      },
      {
        id: "first_session_feel",
        prompt: "What would help those first sessions feel comfortable?",
        helper: "Choose the approach that would ease you into getting started.",
        options: [
          {
            id: "gentle_intro",
            label: "A gentle welcome",
            description: "Focus on rapport, reassurance, and small wins.",
            next: "primary_focus",
          },
          {
            id: "guided_intro",
            label: "Guided orientation",
            description: "Clear structure about what to expect and how it works.",
            next: "primary_focus",
          },
          {
            id: "question_space",
            label: "Space for questions",
            description: "Plenty of time to ask about therapy and how sessions flow.",
            next: "primary_focus",
          },
        ],
      },
      {
        id: "previous_fit",
        prompt: "What did you appreciate about past therapists?",
        helper: "Helps us build on what already works for you.",
        options: [
          {
            id: "kept_me_grounded",
            label: "They kept me grounded",
            description: "Calm presence, reflective questions, steady pacing.",
            next: "primary_focus",
          },
          {
            id: "gave_direction",
            label: "They gave direction",
            description: "Actionable steps, frameworks, and follow-ups.",
            next: "primary_focus",
          },
          {
            id: "challenged_me",
            label: "They challenged me",
            description: "Honest feedback and curious reframes.",
            next: "primary_focus",
          },
        ],
      },
      {
        id: "seasoned_style",
        prompt: "What edge are you looking for in a therapist now?",
        helper: "Honors the depth of experience you already bring.",
        options: [
          {
            id: "specialized_modalities",
            label: "Specific modalities",
            description: "EMDR, IFS, ACT, or other evidence-based approaches.",
            next: "primary_focus",
          },
          {
            id: "systemic_view",
            label: "Systems perspective",
            description: "Considers identity, culture, or organizational dynamics.",
            next: "primary_focus",
          },
          {
            id: "strategic_partner",
            label: "Strategic partner",
            description: "Direct collaboration toward breakthrough goals.",
            next: "primary_focus",
          },
        ],
      },
      {
        id: "primary_focus",
        prompt: "Where should early sessions focus?",
        helper: "Signals which therapists have the right strengths.",
        options: [
          {
            id: "coping",
            label: "Coping skills",
            description: "Regulation tools for anxiety, mood, or stress.",
            next: null,
          },
          {
            id: "relationships",
            label: "Relationships",
            description: "Support with communication, boundaries, or connection.",
            next: null,
          },
          {
            id: "life_transition",
            label: "Life transitions",
            description: "Navigate change around career, identity, or life events.",
            next: null,
          },
        ],
      },
    ],
    []
  );

  const questionLookup = useMemo(() => {
    const map = new Map<string, IntakeQuestion>();
    questions.forEach((question) => {
      map.set(question.id, question);
    });
    return map;
  }, [questions]);

  const startChat = (responses: IntakeResponse) => {
    const summaryEntries = questions
      .filter((question) => responses[question.id])
      .map((question) => {
        const answerId = responses[question.id];
        const answerLabel =
          question.options.find((option) => option.id === answerId)?.label ?? responses[question.id];
        return [question.prompt, answerLabel] as const;
      });

    const serialized = JSON.stringify(Object.fromEntries(summaryEntries), null, 2);
    setMessages([
      {
        role: "assistant",
        content: `Thanks for completing the check-in. Here's what I noted:\n${serialized}\nLet me know if you'd like to adjust anything before we go deeper.`,
      },
    ]);
    setStage("chat");
  };

  const handleSend = (value: string) => {
    setMessages((prev) => [...prev, { role: "user", content: value }]);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Got it. Tell me more about how that has been feeling for you lately.",
        },
      ]);
    }, 350);
  };

  return (
    <div className="relative min-h-screen bg-[radial-gradient(circle_at_top,_#d7dae4_0%,_#eff2f6_45%,_#e4e8f0_100%)] px-4 py-16 text-text transition-colors">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_bottom_right,_rgba(129,140,248,0.2),_transparent_60%)]" />
      <div className="relative mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center gap-8">
        <button
          onClick={() => setIsDark((prev) => !prev)}
          className="self-end rounded-full border border-border/70 bg-surface/70 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-muted backdrop-blur-md transition hover:bg-surface"
        >
          {themeLabel}
        </button>
        <main className="w-full max-w-lg rounded-[28px] border border-border/70 bg-surface/95 px-6 py-8 shadow-[0_32px_80px_-28px_rgba(129,140,248,0.7)] backdrop-blur-xl md:px-8">
          <header className="mb-8 space-y-2 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">Therapist Matcher</p>
            <h1 className="text-2xl font-semibold text-heading">Let’s find the right therapeutic fit</h1>
            <p className="text-sm text-muted">
              Answer a few quick questions so we can tailor recommendations. You&apos;ll see the chat afterward.
            </p>
          </header>
          {stage === "intake" ? (
            <IntakeForm questions={questions} onComplete={startChat} />
          ) : (
            <ChatWindow messages={messages} onSend={handleSend} />
          )}
        </main>
      </div>
    </div>
  );
}
