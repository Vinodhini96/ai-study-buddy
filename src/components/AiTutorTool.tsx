import { useState } from 'react';
import { BookOpen, CheckCircle2, Lightbulb, RefreshCw, Sparkles } from 'lucide-react';
import type { GradeLevel, TutorResult } from '../types';

interface AiTutorToolProps {
  tutorResult: TutorResult | null;
  gradeLevel: GradeLevel;
  currentTopic: string;
  onExplainTopic: (topic: string, explainDifferently: boolean) => void;
  onStartQuiz: (topic: string) => void;
  hasReadyQuizForTopic: boolean;
  onOpenQuiz: () => void;
  isLoading: boolean;
  projectorMode: boolean;
}

const SAMPLE_TOPICS = [
  'Photosynthesis',
  'Fractions & Ratios',
  'Gravity & Motion',
  'The Water Cycle',
  'Electric Circuits',
];

export default function AiTutorTool({
  tutorResult,
  gradeLevel,
  currentTopic,
  onExplainTopic,
  onStartQuiz,
  hasReadyQuizForTopic,
  onOpenQuiz,
  isLoading,
  projectorMode,
}: AiTutorToolProps) {
  const [topicInput, setTopicInput] = useState(currentTopic || 'Photosynthesis');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = topicInput.trim();
    if (!cleaned || isLoading) return;
    onExplainTopic(cleaned, false);
  };

  return (
    <div className="space-y-5">
      <div>
        <h2
          className={`font-display font-bold text-slate-900 ${
            projectorMode ? 'text-2xl' : 'text-xl'
          }`}
        >
          AI Tutor
        </h2>
        <p className="text-sm text-slate-600 mt-0.5">
          Simple stories and real-life examples tailored for {gradeLevel}.
        </p>
      </div>

      {/* Topic Input + Quick Samples */}
      <form
        onSubmit={handleSubmit}
        className="bg-slate-50 border border-slate-200 rounded-2xl p-4 space-y-3"
      >
        <div className="flex flex-wrap gap-2">
          <label htmlFor="tutor-topic-input" className="sr-only">
            School topic to explain
          </label>
          <input
            id="tutor-topic-input"
            type="text"
            value={topicInput}
            onChange={(e) => setTopicInput(e.target.value)}
            placeholder="Enter a topic, e.g., Photosynthesis or Algebra"
            className="flex-1 min-w-[200px] px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <button
            type="submit"
            disabled={isLoading || !topicInput.trim()}
            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[44px] rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-semibold text-sm transition-colors whitespace-nowrap cursor-pointer"
          >
            <BookOpen className="w-4 h-4" />
            <span>{isLoading ? 'Explaining...' : 'Explain Topic'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-xs font-medium text-slate-500 mr-1">Popular topics:</span>
          {SAMPLE_TOPICS.map((topic) => (
            <button
              key={topic}
              type="button"
              disabled={isLoading}
              onClick={() => {
                setTopicInput(topic);
                onExplainTopic(topic, false);
              }}
              className="px-2.5 py-1 text-xs font-semibold rounded-lg bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-800 border border-slate-200 transition-colors cursor-pointer"
            >
              {topic}
            </button>
          ))}
        </div>
      </form>

      {/* Tutor Explanation Card */}
      {tutorResult ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2 border-b border-slate-100">
            <h3
              className={`font-display font-bold text-slate-900 ${
                projectorMode ? 'text-xl' : 'text-lg'
              }`}
            >
              {tutorResult.title}
            </h3>
            <div className="text-xs text-slate-500">
              {tutorResult.gradeLevel}
              <span aria-hidden="true"> · </span>
              {tutorResult.approachStyle}
            </div>
          </div>

          <div
            className={`grid grid-cols-1 gap-3 ${
              projectorMode ? 'text-base' : 'text-sm'
            }`}
          >
            <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900 mb-1.5">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>Story Starter</span>
              </div>
              <p className="text-slate-800 leading-relaxed">{tutorResult.storyHook}</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-bold text-slate-600 mb-1.5">
                How It Works (Simple Explanation)
              </div>
              <p className="text-slate-800 leading-relaxed">
                {tutorResult.simpleExplanation}
              </p>
            </div>

            <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 mb-1.5">
                <Lightbulb className="w-4 h-4 text-amber-600" />
                <span>Real-Life Example</span>
              </div>
              <p className="text-slate-800 leading-relaxed">
                {tutorResult.realLifeExample}
              </p>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 text-emerald-950 font-medium">
              Key Takeaway: {tutorResult.keyTakeaway}
            </div>
          </div>

          {/* Did you understand? Interactive Check */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col gap-3">
            <p className="text-sm font-semibold text-slate-900">
              {tutorResult.understoodPrompt}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {hasReadyQuizForTopic ? (
                <button
                  type="button"
                  onClick={onOpenQuiz}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Yes, I got it! Open My 3-Question Quiz</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => onStartQuiz(tutorResult.topic)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Yes, I understood! Quiz Me</span>
                </button>
              )}

              <button
                type="button"
                disabled={isLoading}
                onClick={() => onExplainTopic(tutorResult.topic, true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-white hover:bg-indigo-50 text-indigo-800 border border-indigo-300 text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Explain It a Different Way</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-8 text-center bg-slate-50 border border-slate-200 rounded-2xl text-slate-600 text-sm">
          Type any school topic above and click <strong>Explain Topic</strong> to see a story-based lesson!
        </div>
      )}
    </div>
  );
}
