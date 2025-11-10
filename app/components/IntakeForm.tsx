"use client";

import { useMemo, useState } from "react";

export type IntakeOption = {
  id: string;
  label: string;
  description?: string;
  next?: string | null;
};

export type IntakeQuestion = {
  id: string;
  prompt: string;
  helper?: string;
  options: IntakeOption[];
};

export type IntakeResponse = Record<string, string>;

const TOTAL_STEPS = 3;

export function IntakeForm({
  questions,
  initialResponses,
  onComplete,
}: {
  questions: IntakeQuestion[];
  initialResponses?: IntakeResponse;
  onComplete: (responses: IntakeResponse) => void;
}) {
  const questionMap = useMemo(() => {
    const map = new Map<string, IntakeQuestion>();
    questions.forEach((question) => {
      map.set(question.id, question);
    });
    return map;
  }, [questions]);

  const firstQuestionId = questions[0]?.id ?? null;

  const [order, setOrder] = useState<string[]>(() => (firstQuestionId ? [firstQuestionId] : []));
  const [stepIndex, setStepIndex] = useState(0);
  const [responses, setResponses] = useState<IntakeResponse>(initialResponses ?? {});

  const currentQuestionId = order[stepIndex];
  const currentQuestion = currentQuestionId ? questionMap.get(currentQuestionId) : undefined;
  const currentValue = currentQuestionId ? responses[currentQuestionId] : undefined;

  const stepsCompleted = Math.min(TOTAL_STEPS, stepIndex + (currentValue ? 1 : 0));
  const progress = Math.min(100, (stepsCompleted / TOTAL_STEPS) * 100);

  if (!currentQuestion) {
    return null;
  }

  const pruneResponses = (activeIds: string[], candidate: IntakeResponse) => {
    const nextResponses: IntakeResponse = {};
    activeIds.forEach((id) => {
      if (candidate[id]) {
        nextResponses[id] = candidate[id];
      }
    });
    return nextResponses;
  };

  const handleSelect = (value: string) => {
    const baseOrder = order.slice(0, stepIndex + 1);

    const selectedOption = currentQuestion.options.find((option) => option.id === value);
    const nextId = selectedOption?.next ?? null;
    const hasNext = nextId && questionMap.has(nextId);
    const nextOrder = hasNext ? [...baseOrder, nextId as string] : baseOrder;

    setOrder(nextOrder);
    setResponses((prev) => {
      const candidate = { ...prev, [currentQuestionId]: value };
      return pruneResponses(nextOrder, candidate);
    });
  };

  const handleBack = () => {
    if (stepIndex === 0) return;
    setStepIndex((prev) => prev - 1);
  };

  const handleContinue = () => {
    if (!currentValue) return;

    const nextQuestionId = order[stepIndex + 1];

    if (nextQuestionId && questionMap.has(nextQuestionId)) {
      setStepIndex((prev) => Math.min(prev + 1, order.length - 1));
    } else {
      const activeIds = order.slice(0, stepIndex + 1);
      const cleanedResponses = pruneResponses(activeIds, responses);
      onComplete(cleanedResponses);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <header className="space-y-3 text-left">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">
            Step {Math.min(stepIndex + 1, TOTAL_STEPS)} of {TOTAL_STEPS}
          </p>
          <span className="text-xs font-semibold text-muted">{Math.round(progress)}%</span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-border/60" aria-hidden>
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
        </div>
        <h2 className="text-lg font-semibold text-heading">{currentQuestion.prompt}</h2>
        {currentQuestion.helper ? <p className="text-sm text-muted">{currentQuestion.helper}</p> : null}
      </header>
      <fieldset className="flex flex-col gap-3">
        <legend className="sr-only">{currentQuestion.prompt}</legend>
        {currentQuestion.options.map((option) => {
          const selected = currentValue === option.id;
          return (
            <label
              key={option.id}
              className={`flex cursor-pointer flex-col gap-1 rounded-2xl border px-4 py-3 transition ${
                selected
                  ? "border-primary bg-primary/5 shadow-[0_12px_28px_-18px_rgba(79,70,229,0.45)] ring-2 ring-primary/40"
                  : "border-border bg-surface hover:bg-surface-tint"
              }`}
            >
              <input
                type="radio"
                name={currentQuestion.id}
                value={option.id}
                checked={selected}
                onChange={() => handleSelect(option.id)}
                className="sr-only"
              />
              <span className="text-sm font-semibold text-heading">{option.label}</span>
              {option.description ? <span className="text-xs text-muted">{option.description}</span> : null}
            </label>
          );
        })}
      </fieldset>
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={handleBack}
          disabled={stepIndex === 0}
          className="inline-flex h-10 items-center justify-center rounded-2xl border border-border px-4 text-sm font-semibold text-muted transition hover:border-primary hover:text-heading disabled:cursor-not-allowed disabled:opacity-40"
        >
          Back
        </button>
        <button
          type="button"
          onClick={handleContinue}
          disabled={!currentValue}
          className="inline-flex h-10 items-center justify-center rounded-2xl bg-primary px-6 text-sm font-semibold text-white transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:bg-muted/30 disabled:text-muted"
        >
          {currentQuestion.options.find((option) => option.id === currentValue)?.next ? "Continue" : "Finish"}
        </button>
      </div>
    </div>
  );
}

