import { useState } from "react";
import { Send } from "lucide-react";
import type { ChatMessage } from "../types/budget";

interface BudgetChatProps {
  budgetContext: string;
  messages: ChatMessage[];
  onMessagesChange: (messages: ChatMessage[]) => void;
}

export function BudgetChat({
  budgetContext,
  messages,
  onMessagesChange,
}: BudgetChatProps) {
  const [question, setQuestion] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: trimmed,
    };

    const nextMessages = [...messages, userMsg];
    onMessagesChange(nextMessages);
    setQuestion("");
    setErrorMessage(null);
    setIsLoading(true);

    try {
      const response = await fetch("/api/budget-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budgetContext,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          question: trimmed,
        }),
      });

      const data = (await response.json()) as {
        reply?: string;
        error?: string;
      };

      if (!response.ok || !data.reply) {
        throw new Error(
          data.error || "Unable to get an answer right now. Please try again."
        );
      }

      onMessagesChange([
        ...nextMessages,
        {
          id: `model-${Date.now()}`,
          role: "model",
          text: data.reply,
        },
      ]);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try asking again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="chat-heading"
      className="bg-white border border-slate-200 rounded-xl p-6 sm:p-7"
    >
      <h3 id="chat-heading" className="text-lg font-semibold text-slate-900">
        Ask a question
      </h3>
      <p className="text-sm text-slate-600 mt-1">
        Ask a follow-up about your numbers, like &ldquo;how can I spend less on
        food?&rdquo; or &ldquo;how do I cover my shortfall?&rdquo;
      </p>

      {messages.length > 0 && (
        <div
          className="mt-5 space-y-4 max-h-96 overflow-y-auto pr-1"
          aria-live="polite"
        >
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === "user"
                  ? "bg-blue-50 text-slate-900 border border-blue-200 ml-6 sm:ml-12"
                  : "bg-slate-50 text-slate-800 border border-slate-200 mr-6 sm:mr-12"
              }`}
            >
              <div className="text-xs font-semibold text-slate-500 mb-1">
                {msg.role === "user" ? "You" : "Student Budget Check-In"}
              </div>
              <div>{msg.text}</div>
            </div>
          ))}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {errorMessage}
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-5 flex flex-col sm:flex-row gap-3"
      >
        <label htmlFor="follow-up-question" className="sr-only">
          Ask a follow-up question about your budget
        </label>
        <input
          id="follow-up-question"
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="e.g. How can I spend less on food?"
          disabled={isLoading}
          className="flex-1 min-w-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20 disabled:bg-slate-50"
        />
        <button
          type="submit"
          disabled={isLoading || !question.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="w-4 h-4" aria-hidden="true" />
          <span>{isLoading ? "Thinking..." : "Ask"}</span>
        </button>
      </form>
    </section>
  );
}
