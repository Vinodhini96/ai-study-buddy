import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Compass,
  HelpCircle,
  Layers,
  ShieldAlert,
  Sparkles,
  Wrench,
} from 'lucide-react';
import type { AgentLoopTrace } from '../types';

interface AgentLoopPanelProps {
  trace: AgentLoopTrace | null;
  isLoading: boolean;
  projectorMode: boolean;
}

export default function AgentLoopPanel({
  trace,
  isLoading,
  projectorMode,
}: AgentLoopPanelProps) {
  const stages = [
    { key: 'goal', label: 'Goal', icon: Compass },
    { key: 'plan', label: 'Plan', icon: ClipboardList },
    { key: 'tool', label: 'Tool Selected', icon: Wrench },
    { key: 'result', label: 'Result', icon: Layers },
    { key: 'check', label: 'Check', icon: CheckCircle2 },
  ];

  const checkMeta = (() => {
    if (!trace) {
      return {
        label: 'Ready',
        colorClass: 'bg-slate-100 text-slate-700 border-slate-200',
        Icon: Sparkles,
      };
    }
    switch (trace.checkStatus) {
      case 'chained':
        return {
          label: 'Chained Tools',
          colorClass: 'bg-indigo-50 text-indigo-800 border-indigo-200',
          Icon: Sparkles,
        };
      case 'needs_info':
        return {
          label: 'Needs More Info',
          colorClass: 'bg-amber-50 text-amber-800 border-amber-200',
          Icon: HelpCircle,
        };
      case 'blocked':
        return {
          label: 'Rule Protected',
          colorClass: 'bg-rose-50 text-rose-800 border-rose-200',
          Icon: ShieldAlert,
        };
      default:
        return {
          label: 'Check Passed',
          colorClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
          Icon: CheckCircle2,
        };
    }
  })();

  const CheckIcon = checkMeta.Icon;

  return (
    <section
      aria-label="How Buddy thinks — Agentic AI Activity Panel"
      className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h2
            className={`font-display font-bold text-slate-900 ${
              projectorMode ? 'text-xl' : 'text-lg'
            }`}
          >
            Inside Buddy&apos;s Brain
          </h2>
          <p className="text-xs text-slate-500">
            Watch the 5-step Agentic AI loop live
          </p>
        </div>
        <div
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-semibold ${checkMeta.colorClass}`}
        >
          <CheckIcon className="w-3.5 h-3.5 shrink-0" />
          <span>{isLoading ? 'Thinking...' : checkMeta.label}</span>
        </div>
      </div>

      {/* 5-Stage Horizontal Pipeline */}
      <div className="flex flex-wrap items-center gap-1.5 pb-4 mb-4 border-b border-slate-100">
        {stages.map((stage, idx) => {
          const Icon = stage.icon;
          const active = isLoading
            ? idx <= 2
            : Boolean(trace);
          return (
            <div key={stage.key} className="flex items-center gap-1.5">
              <div
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-sky-50 border-sky-200 text-sky-900'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0 text-sky-600" />
                <span className="whitespace-nowrap">{stage.label}</span>
              </div>
              {idx < stages.length - 1 && (
                <ArrowRight
                  aria-hidden="true"
                  className="w-3.5 h-3.5 text-slate-300 shrink-0"
                />
              )}
            </div>
          );
        })}
      </div>

      {isLoading ? (
        <div className="py-4 text-sm text-slate-600">
          Buddy is reading your request, picking the best tool, and checking the result...
        </div>
      ) : trace ? (
        <div className={`space-y-2.5 ${projectorMode ? 'text-base' : 'text-sm'}`}>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
              <div className="text-xs font-semibold text-slate-500 mb-1">1. Goal</div>
              <p className="text-slate-800 leading-snug">{trace.goal}</p>
            </div>
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
              <div className="text-xs font-semibold text-slate-500 mb-1">2. Plan</div>
              <p className="text-slate-800 leading-snug">{trace.plan}</p>
            </div>
          </div>

          <div className="bg-sky-50/70 border border-sky-200 rounded-xl p-3">
            <div className="text-xs font-semibold text-sky-900 mb-1.5">
              3. Tool Selected &amp; Why
            </div>
            <div className="space-y-2">
              {trace.toolsSelected.map((step, i) => (
                <div
                  key={`${step.toolId}-${i}`}
                  className="bg-white border border-sky-200/80 rounded-lg px-3 py-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {trace.toolsSelected.length > 1 ? `Step ${i + 1}: ` : ''}
                      {step.toolLabel}
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      {step.argsSummary}
                    </span>
                  </div>
                  <p className="text-slate-700 mt-1 text-xs leading-relaxed">
                    Why: {step.why}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3">
              <div className="text-xs font-semibold text-slate-500 mb-1">4. Result</div>
              <p className="text-slate-800 leading-snug">{trace.resultSummary}</p>
            </div>
            <div className={`border rounded-xl p-3 ${checkMeta.colorClass}`}>
              <div className="text-xs font-semibold mb-1">5. Check ({checkMeta.label})</div>
              <p className="leading-snug">{trace.checkNote}</p>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-600">
          Ask Buddy a question or click any tool button to watch Buddy&apos;s Agentic AI steps in action.
        </p>
      )}
    </section>
  );
}
