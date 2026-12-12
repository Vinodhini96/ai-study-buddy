import { Calendar, Clock, Coffee, BookOpen, RefreshCw } from 'lucide-react';
import type { PlannerDraft, StudyPlanResult } from '../types';
import { getTodayIsoDate } from '../data/demoData';

interface StudyPlannerToolProps {
  draft: PlannerDraft;
  onDraftChange: (draft: PlannerDraft) => void;
  planResult: StudyPlanResult | null;
  onBuildPlan: () => void;
  isLoading: boolean;
  projectorMode: boolean;
}

export default function StudyPlannerTool({
  draft,
  onDraftChange,
  planResult,
  onBuildPlan,
  isLoading,
  projectorMode,
}: StudyPlannerToolProps) {
  const todayIso = getTodayIsoDate();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onBuildPlan();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            className={`font-display font-bold text-slate-900 ${
              projectorMode ? 'text-2xl' : 'text-xl'
            }`}
          >
            Study Planner
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Enter your exam details and Buddy counts the days left from today ({todayIso}).
          </p>
        </div>

        {planResult?.status === 'complete' &&
          typeof planResult.daysRemaining === 'number' && (
            <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-right">
              <div className="text-xs font-semibold">Days Until Exam</div>
              <div className="font-mono font-bold text-xl tabular-nums">
                {planResult.daysRemaining} {planResult.daysRemaining === 1 ? 'Day' : 'Days'}
              </div>
            </div>
          )}
      </div>

      {/* Study Planner Input Form */}
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 border border-slate-200 rounded-2xl p-4"
      >
        <div>
          <label
            htmlFor="planner-subject"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            1. Subject
          </label>
          <input
            id="planner-subject"
            type="text"
            value={draft.subject}
            onChange={(e) => onDraftChange({ ...draft, subject: e.target.value })}
            placeholder="e.g., Science, Mathematics"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div>
          <label
            htmlFor="planner-date"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            2. Exam Date
          </label>
          <input
            id="planner-date"
            type="date"
            min={todayIso}
            value={draft.examDate}
            onChange={(e) => onDraftChange({ ...draft, examDate: e.target.value })}
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="sm:col-span-2">
          <label
            htmlFor="planner-chapters"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            3. Chapters to Study (separate with commas)
          </label>
          <input
            id="planner-chapters"
            type="text"
            value={draft.chaptersText}
            onChange={(e) => onDraftChange({ ...draft, chaptersText: e.target.value })}
            placeholder="e.g., Nutrition in Plants, Heat, Acids & Bases"
            className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <div className="sm:col-span-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              4. Available Study Time Per Day
            </span>
            <div className="flex flex-wrap items-center gap-2">
              {[30, 45, 60, 90].map((mins) => {
                const active = draft.dailyMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => onDraftChange({ ...draft, dailyMinutes: mins })}
                    className={`px-3.5 py-2 text-xs font-semibold rounded-xl border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-emerald-50'
                    }`}
                  >
                    {mins} min
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            <span>{isLoading ? 'Building Plan...' : 'Build 5-Day Study Plan'}</span>
          </button>
        </div>
      </form>

      {/* Missing Info Guidance */}
      {planResult?.status === 'needs_info' && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm">
          <div className="font-semibold mb-1">A few more details needed:</div>
          <p>{planResult.followUpQuestion}</p>
        </div>
      )}

      {/* Generated 5-Day Study Plan */}
      {planResult?.status === 'complete' && planResult.planDays && (
        <div className="space-y-3">
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 text-sm text-emerald-950">
            {planResult.summaryNote}
          </div>

          <div className="space-y-2.5">
            {planResult.planDays.map((day) => (
              <div
                key={day.dayNumber}
                className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col gap-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold px-2 py-1 rounded-md bg-emerald-100 text-emerald-900 tabular-nums">
                      Day {day.dayNumber}
                    </span>
                    <span className="font-semibold text-slate-900 text-sm">
                      {day.chaptersFocus}
                    </span>
                  </div>
                  <span className="text-xs text-slate-500">{day.dateLabel}</span>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-700 pt-1">
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="tabular-nums">{day.studyMinutes} min</span> Learning
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 text-sky-600" />
                    <span className="tabular-nums">{day.revisionMinutes} min</span> Revision
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Coffee className="w-3.5 h-3.5 text-amber-600" />
                    <span className="tabular-nums">{day.breakMinutes} min</span> Short Break
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <Clock className="w-3.5 h-3.5" />
                    Total <span className="tabular-nums">{day.studyMinutes + day.revisionMinutes + day.breakMinutes} min</span>
                  </span>
                </div>

                <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-3 py-2 border border-slate-100">
                  Tip: {day.activityTip}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
