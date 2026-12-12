import { useEffect, useState } from 'react';
import { Award, CheckCircle2, ClipboardCheck, HelpCircle, XCircle } from 'lucide-react';
import type { QuizResult } from '../types';

interface QuizTesterToolProps {
  quizResult: QuizResult | null;
  currentTopic: string;
  onGenerateQuiz: (topic: string) => void;
  onGradeQuiz: (answers: number[]) => void;
  onOpenLeaderboard: () => void;
  isLoading: boolean;
  projectorMode: boolean;
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D'];

export default function QuizTesterTool({
  quizResult,
  currentTopic,
  onGenerateQuiz,
  onGradeQuiz,
  onOpenLeaderboard,
  isLoading,
  projectorMode,
}: QuizTesterToolProps) {
  const [topicInput, setTopicInput] = useState(currentTopic || 'Photosynthesis');
  const [selectedAnswers, setSelectedAnswers] = useState<number[]>([-1, -1, -1]);

  useEffect(() => {
    if (quizResult && !quizResult.graded) {
      setSelectedAnswers([-1, -1, -1]);
      setTopicInput(quizResult.topic);
    } else if (quizResult?.graded) {
      setSelectedAnswers(quizResult.graded.answers);
      setTopicInput(quizResult.topic);
    }
  }, [quizResult]);

  const handleGenerate = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = topicInput.trim();
    if (!cleaned || isLoading) return;
    onGenerateQuiz(cleaned);
  };

  const allAnswered = selectedAnswers.length === 3 && selectedAnswers.every((a) => a >= 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            className={`font-display font-bold text-slate-900 ${
              projectorMode ? 'text-2xl' : 'text-xl'
            }`}
          >
            Quiz Tester
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Exactly 3 questions with 4 options each. Buddy grades your score out of 3 and explains mistakes.
          </p>
        </div>

        {quizResult?.graded && (
          <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-right">
            <div className="text-xs font-semibold">Verified Score</div>
            <div className="font-mono font-bold text-xl tabular-nums">
              {quizResult.graded.score} / 3
            </div>
          </div>
        )}
      </div>

      {/* Generate Quiz Bar */}
      <form
        onSubmit={handleGenerate}
        className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-wrap gap-2.5"
      >
        <label htmlFor="quiz-topic-input" className="sr-only">
          Quiz topic
        </label>
        <input
          id="quiz-topic-input"
          type="text"
          value={topicInput}
          onChange={(e) => setTopicInput(e.target.value)}
          placeholder="Topic for 3-question quiz, e.g., Gravity"
          className="flex-1 min-w-[200px] px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
        />
        <button
          type="submit"
          disabled={isLoading || !topicInput.trim()}
          className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-amber-600 hover:bg-amber-700 disabled:bg-slate-300 text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
          <span>{isLoading ? 'Creating Quiz...' : 'New 3-Question Quiz'}</span>
        </button>
      </form>

      {/* Questions List */}
      {quizResult ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <span>
              Topic: <strong className="text-slate-800">{quizResult.topic}</strong>
              <span aria-hidden="true"> · </span>
              {quizResult.gradeLevel}
            </span>
            <span className="tabular-nums">3 Questions</span>
          </div>

          {quizResult.questions.map((q, qIdx) => {
            const feedback = quizResult.graded?.feedback.find((f) => f.questionId === q.id);
            const isGraded = Boolean(feedback);

            return (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <p
                    className={`font-semibold text-slate-900 leading-snug ${
                      projectorMode ? 'text-lg' : 'text-sm'
                    }`}
                  >
                    <span className="font-mono text-amber-700 mr-2">Q{qIdx + 1}.</span>
                    {q.question}
                  </p>
                  {isGraded && feedback && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap shrink-0 ${
                        feedback.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {feedback.isCorrect ? (
                        <>
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Correct</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4" />
                          <span>Review</span>
                        </>
                      )}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = selectedAnswers[qIdx] === optIdx;
                    const isCorrectOption = isGraded && q.correctIndex === optIdx;
                    const isWrongSelected =
                      isGraded && isSelected && q.correctIndex !== optIdx;

                    let cardStyle =
                      'bg-slate-50 border-slate-200 text-slate-800 hover:bg-amber-50/70 hover:border-amber-300';
                    if (isGraded) {
                      if (isCorrectOption) {
                        cardStyle =
                          'bg-emerald-50 border-emerald-400 text-emerald-950 font-semibold';
                      } else if (isWrongSelected) {
                        cardStyle = 'bg-rose-50 border-rose-300 text-rose-900';
                      } else {
                        cardStyle = 'bg-slate-50 border-slate-200 text-slate-500';
                      }
                    } else if (isSelected) {
                      cardStyle =
                        'bg-amber-100 border-amber-500 text-amber-950 font-semibold';
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={isGraded || isLoading}
                        onClick={() => {
                          const next = [...selectedAnswers];
                          next[qIdx] = optIdx;
                          setSelectedAnswers(next);
                        }}
                        className={`text-left px-3.5 py-3 min-h-[44px] rounded-xl border text-sm transition-colors flex items-start gap-2.5 cursor-pointer disabled:cursor-default ${cardStyle}`}
                      >
                        <span className="font-mono text-xs font-bold px-1.5 py-0.5 rounded bg-white/80 border border-slate-200/80 shrink-0 mt-0.5">
                          {OPTION_LETTERS[optIdx]}
                        </span>
                        <span className="leading-snug">{opt}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Explanation shown after grading, especially for incorrect answers */}
                {isGraded && feedback && (
                  <div
                    className={`rounded-xl p-3 text-xs leading-relaxed border ${
                      feedback.isCorrect
                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-950'
                        : 'bg-amber-50 border-amber-200 text-amber-950'
                    }`}
                  >
                    <strong>
                      {feedback.isCorrect
                        ? 'Great job! '
                        : `Correct answer is ${OPTION_LETTERS[q.correctIndex]}: `}
                    </strong>
                    {feedback.explanation}
                  </div>
                )}
              </div>
            );
          })}

          {!quizResult.graded ? (
            <div className="flex items-center justify-between gap-3 pt-1">
              <span className="text-xs text-slate-500">
                {allAnswered
                  ? 'All 3 questions answered! Ready to check.'
                  : 'Pick one option (A, B, C, or D) for all 3 questions.'}
              </span>
              <button
                type="button"
                disabled={!allAnswered || isLoading}
                onClick={() => onGradeQuiz(selectedAnswers)}
                className="inline-flex items-center gap-2 px-5 py-3 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>{isLoading ? 'Checking...' : 'Check My Answers'}</span>
              </button>
            </div>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-emerald-950 text-sm">
                  Score saved to Leaderboard: {quizResult.graded.score} / 3!
                </div>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Buddy checked your quiz and chained Tool 4 (Leaderboard) automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
              >
                <Award className="w-4 h-4" />
                <span>View Leaderboard</span>
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-2xl text-slate-600 text-sm">
          Enter any topic above and click <strong>New 3-Question Quiz</strong> to test what you learned!
        </div>
      )}
    </div>
  );
}
