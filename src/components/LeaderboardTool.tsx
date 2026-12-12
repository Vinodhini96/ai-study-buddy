import { ShieldCheck, Trophy } from 'lucide-react';
import type { LeaderboardAction, RankedLeaderboardEntry } from '../types';

interface LeaderboardToolProps {
  entries: RankedLeaderboardEntry[];
  currentNickname: string;
  lastAction: LeaderboardAction | null;
  onTestHonestyRule: () => void;
  onStartQuiz: () => void;
  isLoading: boolean;
  projectorMode: boolean;
}

export default function LeaderboardTool({
  entries,
  currentNickname,
  lastAction,
  onTestHonestyRule,
  onStartQuiz,
  isLoading,
  projectorMode,
}: LeaderboardToolProps) {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            className={`font-display font-bold text-slate-900 ${
              projectorMode ? 'text-2xl' : 'text-xl'
            }`}
          >
            Class Leaderboard
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Sorted highest to lowest using fictional nicknames. Equal scores share equal ranks!
          </p>
        </div>

        <button
          type="button"
          disabled={isLoading}
          onClick={onTestHonestyRule}
          className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-800 border border-slate-200 transition-colors cursor-pointer whitespace-nowrap"
        >
          Test &ldquo;No Fake Scores&rdquo; Rule
        </button>
      </div>

      {/* Honesty Guardrail Notice */}
      <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-950 text-xs sm:text-sm flex items-start gap-2.5">
        <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
        <span>
          <strong>Fair Play Rule:</strong> Buddy never invents quiz scores. You earn a spot here only by finishing a real 3-question quiz!
        </span>
      </div>

      {lastAction?.type === 'refused_fake' && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-sm flex flex-wrap items-center justify-between gap-3">
          <span>{lastAction.message}</span>
          <button
            type="button"
            onClick={onStartQuiz}
            className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Take a Quiz Now
          </button>
        </div>
      )}

      {entries.length === 0 ? (
        <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
          <Trophy className="w-8 h-8 text-amber-500 mx-auto" />
          <div className="text-sm font-semibold text-slate-800">
            No quiz scores recorded in this fresh session yet!
          </div>
          <p className="text-xs text-slate-600">
            Complete a 3-question quiz in Quiz Tester to earn the first verified spot.
          </p>
          <button
            type="button"
            onClick={onStartQuiz}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold cursor-pointer"
          >
            Open Quiz Tester
          </button>
        </div>
      ) : (
        <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Nickname</th>
                <th className="py-3 px-4">Topic &amp; Class</th>
                <th className="py-3 px-4 text-right">Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.map((entry) => {
                const isMe =
                  currentNickname.trim().toLowerCase() === entry.nickname.trim().toLowerCase();
                return (
                  <tr
                    key={entry.id}
                    className={isMe ? 'bg-amber-50/60' : 'hover:bg-slate-50/70'}
                  >
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900 tabular-nums">
                      #{entry.rank}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 text-sm">
                        {entry.nickname}
                        {isMe && (
                          <span className="ml-2 text-xs font-medium text-amber-700">
                            (You)
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">{entry.recordedAt}</div>
                    </td>
                    <td className="py-3.5 px-4 text-sm text-slate-700">
                      <div>{entry.topic}</div>
                      <div className="text-xs text-slate-500">{entry.gradeLevel}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-base tabular-nums text-slate-900">
                      {entry.score} / 3
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
