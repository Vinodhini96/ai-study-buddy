import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Send,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import type { ChatMessage, GradeLevel, ToolId } from '../types';
import { getFutureIsoDate } from '../data/demoData';

const HAPPY_BUDDY_IMG = '/src/assets/images/buddy_mascot_happy_1797038487759.jpg';
const THINKING_BUDDY_IMG = '/src/assets/images/buddy_mascot_thinking_1797038487731.jpg';

const TOOL_NAME_MAP: Record<ToolId, string> = {
  study_planner: 'Study Planner',
  ai_tutor: 'AI Tutor',
  quiz_tester: 'Quiz Tester',
  leaderboard: 'Leaderboard',
};

interface BuddyChatPanelProps {
  messages: ChatMessage[];
  gradeLevel: GradeLevel;
  onGradeChange: (grade: GradeLevel) => void;
  nickname: string;
  onNicknameChange: (name: string) => void;
  onSendMessage: (message: string) => void;
  isLoading: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
  onSelectTool: (tool: ToolId) => void;
  projectorMode: boolean;
}

export default function BuddyChatPanel({
  messages,
  gradeLevel,
  onGradeChange,
  nickname,
  onNicknameChange,
  onSendMessage,
  isLoading,
  errorMessage,
  onDismissError,
  onSelectTool,
  projectorMode,
}: BuddyChatPanelProps) {
  const [input, setInput] = useState('');
  const [imageFailed, setImageFailed] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const sampleExamDate = getFutureIsoDate(7);

  const quickPrompts = [
    {
      label: 'Plan Science exam',
      prompt: `Plan my Science exam on ${sampleExamDate} for chapters Light, Sound, and Motion with 45 minutes a day`,
    },
    {
      label: 'Explain Photosynthesis',
      prompt: 'Explain Photosynthesis for my class using a simple story',
    },
    {
      label: 'Quiz me on Gravity',
      prompt: 'Give me a 3-question quiz on Gravity',
    },
    {
      label: 'Explain + Quiz Water Cycle',
      prompt: 'Explain the Water Cycle simply and then give me a quiz on it',
    },
    {
      label: 'Show Leaderboard',
      prompt: 'Show the class leaderboard rankings',
    },
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const mascotSrc = isLoading ? THINKING_BUDDY_IMG : HAPPY_BUDDY_IMG;

  return (
    <section
      aria-label="Chat with Buddy"
      className="bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden"
    >
      {/* Buddy Mascot & Student Controls Header */}
      <div className="p-5 bg-gradient-to-br from-sky-50 via-white to-amber-50/60 border-b border-slate-200">
        <div className="flex items-center gap-4">
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-sky-100 border border-sky-200 shrink-0 flex items-center justify-center">
            {!imageFailed ? (
              <img
                src={mascotSrc}
                alt={
                  isLoading
                    ? 'Buddy the 3D robot mascot thinking with a lightbulb'
                    : 'Buddy the 3D robot mascot waving hello'
                }
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className={`w-full h-full object-cover ${
                  isLoading ? '' : 'animate-buddy-float'
                }`}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center bg-sky-100 text-sky-700">
                <Bot className="w-10 h-10" />
                <span className="text-xs font-bold mt-1">Buddy</span>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                className={`font-display font-extrabold text-slate-900 tracking-tight ${
                  projectorMode ? 'text-2xl' : 'text-xl'
                }`}
              >
                Meet Buddy
              </h1>
              <span className="text-xs font-medium text-slate-500">
                {isLoading ? 'Thinking & choosing a tool...' : 'Agentic AI Study Robot'}
              </span>
            </div>
            <p
              className={`text-slate-600 mt-1 leading-snug ${
                projectorMode ? 'text-base' : 'text-sm'
              }`}
            >
              Ask me anything! I pick the right study tool, run it, and explain why.
            </p>
          </div>
        </div>

        {/* Fictional Nickname & Class Selector (Child-safe: no real personal info) */}
        <div className="mt-4 pt-3.5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label
              htmlFor="student-nickname"
              className="text-xs font-semibold text-slate-600 whitespace-nowrap"
            >
              Nickname
            </label>
            <input
              id="student-nickname"
              type="text"
              maxLength={20}
              value={nickname}
              onChange={(e) => onNicknameChange(e.target.value)}
              placeholder="SkyExplorer"
              className="w-32 sm:w-36 px-3 py-1.5 text-sm font-medium bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl border border-slate-200/80">
            {(['Class 6', 'Class 7', 'Class 8'] as GradeLevel[]).map((grade) => {
              const active = gradeLevel === grade;
              return (
                <button
                  key={grade}
                  type="button"
                  onClick={() => onGradeChange(grade)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-white text-sky-700 shadow-sm border border-slate-200/70'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {grade}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Chat Message Stream */}
      <div
        className={`flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/50 ${
          projectorMode ? 'max-h-[420px]' : 'max-h-[360px]'
        } min-h-[250px]`}
      >
        {messages.map((msg) => {
          const isStudent = msg.sender === 'student';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isStudent ? 'items-end' : 'items-start'}`}
            >
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1 px-1">
                <span>{isStudent ? nickname || 'Student' : 'Buddy'}</span>
                <span aria-hidden="true">·</span>
                <span>{msg.timestamp}</span>
              </div>

              <div
                className={`max-w-[92%] rounded-2xl px-4 py-3 leading-relaxed ${
                  projectorMode ? 'text-base' : 'text-sm'
                } ${
                  isStudent
                    ? 'bg-sky-600 text-white rounded-br-sm'
                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-xs'
                }`}
              >
                <p className="whitespace-pre-line">{msg.text}</p>

                {!isStudent && msg.toolUsed && msg.whySelected && (
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-start justify-between gap-2">
                    <div className="text-xs text-slate-600 flex items-start gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-sky-600 shrink-0 mt-0.5" />
                      <span>
                        <strong className="text-slate-900">
                          Picked {TOOL_NAME_MAP[msg.toolUsed]}:
                        </strong>{' '}
                        {msg.whySelected}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectTool(msg.toolUsed!)}
                      className="text-xs font-semibold text-sky-700 hover:text-sky-900 underline underline-offset-2 whitespace-nowrap cursor-pointer"
                    >
                      Open tool
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex flex-col items-start">
            <div className="text-xs text-slate-500 mb-1 px-1">Buddy · Thinking</div>
            <div className="bg-white border border-sky-200 rounded-2xl rounded-bl-sm px-4 py-3 text-sm text-slate-700 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-sky-600 animate-spin" />
              <span>Understanding your goal and running the best tool...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Helpful Error Alert */}
      {errorMessage && (
        <div
          role="alert"
          className="mx-4 mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label="Close error message"
            className="p-1 text-rose-600 hover:text-rose-900 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Quick Projector / Student Prompt Chips */}
      <div className="px-4 pt-3 pb-2 bg-white border-t border-slate-200">
        <div className="text-xs font-semibold text-slate-500 mb-2">
          Try a quick request:
        </div>
        <div className="flex flex-wrap gap-1.5">
          {quickPrompts.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={isLoading}
              onClick={() => onSendMessage(item.prompt)}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-100 hover:bg-sky-100 text-slate-700 hover:text-sky-900 border border-slate-200 transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 bg-white border-t border-slate-100 flex items-center gap-2.5"
      >
        <label htmlFor="buddy-chat-input" className="sr-only">
          Ask Buddy anything
        </label>
        <input
          id="buddy-chat-input"
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isLoading}
          placeholder="Type here... e.g. Explain Fractions or Quiz me on Planets"
          className={`flex-1 px-4 py-3 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 ${
            projectorMode ? 'text-base' : 'text-sm'
          }`}
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white font-semibold text-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4" />
          <span>Ask Buddy</span>
        </button>
      </form>
    </section>
  );
}
