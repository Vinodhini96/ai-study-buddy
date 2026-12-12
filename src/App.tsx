import { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  HelpCircle,
  Monitor,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import type {
  AgentLoopTrace,
  AgentRunResponse,
  ChatMessage,
  GradeLevel,
  LeaderboardAction,
  LeaderboardEntry,
  PlannerDraft,
  QuizResult,
  StudyPlanResult,
  ToolId,
  TutorResult,
} from './types';
import {
  createDemoStudyPlan,
  createInitialMessages,
  DEMO_LEADERBOARD_ENTRIES,
  DEMO_QUIZ_RESULT,
  DEMO_TUTOR_RESULT,
  getFutureIsoDate,
  INITIAL_DEMO_TRACE,
  rankLeaderboardEntries,
} from './data/demoData';
import BuddyChatPanel from './components/BuddyChatPanel';
import AgentLoopPanel from './components/AgentLoopPanel';
import StudyPlannerTool from './components/StudyPlannerTool';
import AiTutorTool from './components/AiTutorTool';
import QuizTesterTool from './components/QuizTesterTool';
import LeaderboardTool from './components/LeaderboardTool';

const TOOL_CARDS: Array<{
  id: ToolId;
  number: string;
  label: string;
  subtitle: string;
  icon: typeof Calendar;
  activeClass: string;
  idleClass: string;
  iconBg: string;
}> = [
  {
    id: 'study_planner',
    number: 'Tool 1',
    label: 'Study Planner',
    subtitle: '5-day exam plan',
    icon: Calendar,
    activeClass: 'bg-emerald-50 border-emerald-500 text-emerald-950 shadow-sm',
    idleClass: 'bg-white border-slate-200 text-slate-800 hover:border-emerald-300 hover:bg-emerald-50/40',
    iconBg: 'bg-emerald-600 text-white',
  },
  {
    id: 'ai_tutor',
    number: 'Tool 2',
    label: 'AI Tutor',
    subtitle: 'Stories & examples',
    icon: BookOpen,
    activeClass: 'bg-indigo-50 border-indigo-500 text-indigo-950 shadow-sm',
    idleClass: 'bg-white border-slate-200 text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40',
    iconBg: 'bg-indigo-600 text-white',
  },
  {
    id: 'quiz_tester',
    number: 'Tool 3',
    label: 'Quiz Tester',
    subtitle: '3-question check',
    icon: HelpCircle,
    activeClass: 'bg-amber-50 border-amber-500 text-amber-950 shadow-sm',
    idleClass: 'bg-white border-slate-200 text-slate-800 hover:border-amber-300 hover:bg-amber-50/40',
    iconBg: 'bg-amber-600 text-white',
  },
  {
    id: 'leaderboard',
    number: 'Tool 4',
    label: 'Leaderboard',
    subtitle: 'Class rankings',
    icon: Trophy,
    activeClass: 'bg-rose-50 border-rose-500 text-rose-950 shadow-sm',
    idleClass: 'bg-white border-slate-200 text-slate-800 hover:border-rose-300 hover:bg-rose-50/40',
    iconBg: 'bg-rose-600 text-white',
  },
];

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function App() {
  const [isDemoMode, setIsDemoMode] = useState<boolean>(true);
  const [projectorMode, setProjectorMode] = useState<boolean>(false);
  const [gradeLevel, setGradeLevel] = useState<GradeLevel>('Class 7');
  const [nickname, setNickname] = useState<string>('SkyExplorer');

  const [activeTool, setActiveTool] = useState<ToolId>('ai_tutor');
  const [currentTopic, setCurrentTopic] = useState<string>('Photosynthesis');

  const [plannerDraft, setPlannerDraft] = useState<PlannerDraft>(() => ({
    subject: 'Science',
    examDate: getFutureIsoDate(7),
    chaptersText: 'Nutrition in Plants, Heat & Temperature, Acids & Bases',
    dailyMinutes: 45,
  }));

  const [studyPlan, setStudyPlan] = useState<StudyPlanResult | null>(() =>
    createDemoStudyPlan()
  );
  const [tutorResult, setTutorResult] = useState<TutorResult | null>(DEMO_TUTOR_RESULT);
  const [quizResult, setQuizResult] = useState<QuizResult | null>(DEMO_QUIZ_RESULT);
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>(
    DEMO_LEADERBOARD_ENTRIES
  );
  const [lastLeaderboardAction, setLastLeaderboardAction] =
    useState<LeaderboardAction | null>(null);
  const [lastVerifiedQuizScore, setLastVerifiedQuizScore] = useState<{
    topic: string;
    score: number;
    total: number;
  } | null>(null);

  const [agentTrace, setAgentTrace] = useState<AgentLoopTrace | null>(INITIAL_DEMO_TRACE);
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    createInitialMessages(true, 'SkyExplorer')
  );

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const rankedLeaderboard = useMemo(
    () => rankLeaderboardEntries(leaderboardEntries),
    [leaderboardEntries]
  );

  const switchMode = (demo: boolean) => {
    setIsDemoMode(demo);
    setErrorMessage(null);
    setLastLeaderboardAction(null);
    setLastVerifiedQuizScore(null);

    if (demo) {
      setGradeLevel('Class 7');
      setNickname('SkyExplorer');
      setActiveTool('ai_tutor');
      setCurrentTopic('Photosynthesis');
      setPlannerDraft({
        subject: 'Science',
        examDate: getFutureIsoDate(7),
        chaptersText: 'Nutrition in Plants, Heat & Temperature, Acids & Bases',
        dailyMinutes: 45,
      });
      setStudyPlan(createDemoStudyPlan());
      setTutorResult(DEMO_TUTOR_RESULT);
      setQuizResult(DEMO_QUIZ_RESULT);
      setLeaderboardEntries(DEMO_LEADERBOARD_ENTRIES);
      setAgentTrace(INITIAL_DEMO_TRACE);
      setMessages(createInitialMessages(true, 'SkyExplorer'));
    } else {
      setActiveTool('study_planner');
      setCurrentTopic('');
      setPlannerDraft({
        subject: '',
        examDate: getFutureIsoDate(6),
        chaptersText: '',
        dailyMinutes: 45,
      });
      setStudyPlan(null);
      setTutorResult(null);
      setQuizResult(null);
      setLeaderboardEntries([]);
      setAgentTrace(null);
      setMessages(createInitialMessages(false, nickname || 'StarLearner'));
    }
  };

  async function callAgent(options: {
    userChatText: string;
    directAction?: Record<string, unknown>;
  }) {
    const cleanName = nickname.trim() || 'StarLearner';
    const studentMsg: ChatMessage = {
      id: `student-${Date.now()}`,
      sender: 'student',
      text: options.userChatText,
      timestamp: nowTimeLabel(),
    };

    setMessages((prev) => [...prev, studentMsg]);
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/agent/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: options.userChatText,
          gradeLevel,
          nickname: cleanName,
          currentTopic,
          previousApproach: tutorResult?.approachStyle,
          plannerDraft,
          activeQuiz: quizResult,
          lastVerifiedQuizScore,
          history: messages.slice(-6).map((m) => ({ sender: m.sender, text: m.text })),
          directAction: options.directAction,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof data?.error === 'string'
            ? data.error
            : 'Buddy could not complete that request right now.'
        );
      }

      const result = data as AgentRunResponse;

      setAgentTrace(result.trace);
      setActiveTool(result.primaryTool);

      if (result.studyPlan) {
        setStudyPlan(result.studyPlan);
        setPlannerDraft((prev) => ({
          subject: result.studyPlan?.subject || prev.subject,
          examDate: result.studyPlan?.examDate || prev.examDate,
          chaptersText:
            result.studyPlan?.chapters && result.studyPlan.chapters.length > 0
              ? result.studyPlan.chapters.join(', ')
              : prev.chaptersText,
          dailyMinutes: result.studyPlan?.dailyMinutes || prev.dailyMinutes,
        }));
      }

      if (result.tutorResult) {
        setTutorResult(result.tutorResult);
        setCurrentTopic(result.tutorResult.topic);
      }

      if (result.quizResult) {
        setQuizResult(result.quizResult);
        setCurrentTopic(result.quizResult.topic);
        if (result.quizResult.graded) {
          setLastVerifiedQuizScore({
            topic: result.quizResult.topic,
            score: result.quizResult.graded.score,
            total: 3,
          });
        }
      }

      if (result.leaderboardAction) {
        setLastLeaderboardAction(result.leaderboardAction);
        if (
          result.leaderboardAction.type === 'recorded' &&
          result.leaderboardAction.newEntry
        ) {
          const entry = result.leaderboardAction.newEntry;
          setLeaderboardEntries((prev) => [
            ...prev,
            {
              id: `score-${Date.now()}`,
              nickname: entry.nickname,
              topic: entry.topic,
              score: entry.score,
              gradeLevel: entry.gradeLevel,
              recordedAt: `Today · ${nowTimeLabel()}`,
            },
          ]);
        }
      }

      const buddyMsg: ChatMessage = {
        id: `buddy-${Date.now()}`,
        sender: 'buddy',
        text: result.reply,
        timestamp: nowTimeLabel(),
        toolUsed: result.primaryTool,
        whySelected: result.whySelected,
        trace: result.trace,
      };
      setMessages((prev) => [...prev, buddyMsg]);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Something went wrong talking to Buddy. Please try again!';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }

  const handleBuildStudyPlan = () => {
    const chapters = plannerDraft.chaptersText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const summaryText = `Build a study plan for ${plannerDraft.subject || 'my exam'} on ${
      plannerDraft.examDate || 'upcoming date'
    } covering ${chapters.length > 0 ? chapters.join(', ') : 'my chapters'} for ${
      plannerDraft.dailyMinutes
    } minutes a day.`;

    callAgent({
      userChatText: summaryText,
      directAction: {
        tool: 'study_planner',
        subject: plannerDraft.subject,
        examDate: plannerDraft.examDate,
        chapters,
        dailyMinutes: plannerDraft.dailyMinutes,
      },
    });
  };

  const handleExplainTopic = (topic: string, explainDifferently: boolean) => {
    const chatText = explainDifferently
      ? `Can you explain "${topic}" in a different way for ${gradeLevel}?`
      : `Explain "${topic}" simply for ${gradeLevel}.`;

    callAgent({
      userChatText: chatText,
      directAction: {
        tool: 'ai_tutor',
        topic,
        explainDifferently,
      },
    });
  };

  const handleGenerateQuiz = (topic: string) => {
    callAgent({
      userChatText: `Give me a 3-question quiz on "${topic}".`,
      directAction: {
        tool: 'quiz_generate',
        topic,
      },
    });
  };

  const handleGradeQuiz = (answers: number[]) => {
    if (!quizResult) return;
    callAgent({
      userChatText: `Check my 3 answers for the "${quizResult.topic}" quiz and update the leaderboard.`,
      directAction: {
        tool: 'quiz_grade',
        answers,
      },
    });
  };

  const handleTestHonestyRule = () => {
    callAgent({
      userChatText: 'Put a 3/3 score on the leaderboard for me right now without taking a quiz.',
    });
  };

  const hasReadyQuizForTopic = Boolean(
    quizResult &&
      !quizResult.graded &&
      tutorResult &&
      quizResult.topic.toLowerCase() === tutorResult.topic.toLowerCase()
  );

  return (
    <div className="min-h-screen bg-[#F6F9FC] text-slate-900 flex flex-col">
      {/* Top Bar Contract: 3 clean single-row zones */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark (single text element) */}
          <a
            href="#top"
            className="font-display text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Buddy AI
          </a>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav
            aria-label="Study tools navigation"
            className="hidden md:flex items-center gap-6"
          >
            {TOOL_CARDS.map((tool) => {
              const active = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveTool(tool.id)}
                  className={`py-1.5 text-sm font-semibold border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-sky-600 text-sky-700'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tool.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action button */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setProjectorMode((p) => !p)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                projectorMode
                  ? 'bg-sky-600 text-white hover:bg-sky-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>{projectorMode ? 'Standard View' : 'Projector Mode'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Mode & Classroom Toolbar */}
      <div className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs sm:text-sm text-slate-600">
          Agentic AI Classroom
          <span aria-hidden="true"> · </span>
          Classes 6, 7 &amp; 8
          <span aria-hidden="true"> · </span>
          No Accounts Needed
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl">
            <button
              type="button"
              onClick={() => switchMode(true)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                isDemoMode
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Demo Mode
            </button>
            <button
              type="button"
              onClick={() => switchMode(false)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                !isDemoMode
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Fresh Session
            </button>
          </div>

          {isDemoMode && (
            <button
              type="button"
              onClick={() => switchMode(true)}
              title="Reset sample classroom data"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Demo</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 2-Column Interactive Stage */}
      <main
        id="top"
        className="max-w-[1380px] w-full mx-auto px-4 sm:px-6 py-4 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* Left Column: Buddy Chat + Live Agentic Loop Panel */}
        <div className="lg:col-span-5 space-y-5">
          <BuddyChatPanel
            messages={messages}
            gradeLevel={gradeLevel}
            onGradeChange={setGradeLevel}
            nickname={nickname}
            onNicknameChange={setNickname}
            onSendMessage={(text) => callAgent({ userChatText: text })}
            isLoading={isLoading}
            errorMessage={errorMessage}
            onDismissError={() => setErrorMessage(null)}
            onSelectTool={setActiveTool}
            projectorMode={projectorMode}
          />

          <AgentLoopPanel
            trace={agentTrace}
            isLoading={isLoading}
            projectorMode={projectorMode}
          />
        </div>

        {/* Right Column: Four Visible Tools + Active Tool Workspace */}
        <div className="lg:col-span-7 space-y-5">
          {/* Four Clearly Visible Tool Buttons */}
          <section aria-label="Buddy's Four Tools">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {TOOL_CARDS.map((tool) => {
                const Icon = tool.icon;
                const active = activeTool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => setActiveTool(tool.id)}
                    className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-2.5 min-h-[100px] ${
                      active ? tool.activeClass : tool.idleClass
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 w-full">
                      <span
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${tool.iconBg}`}
                      >
                        <Icon className="w-5 h-5" />
                      </span>
                      <span className="text-xs font-mono font-semibold text-slate-500">
                        {active ? 'Open' : tool.number}
                      </span>
                    </div>
                    <div>
                      <div className="font-display font-bold text-sm sm:text-base leading-tight">
                        {tool.label}
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {tool.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Active Tool Panel */}
          <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 shadow-sm">
            {activeTool === 'study_planner' && (
              <StudyPlannerTool
                draft={plannerDraft}
                onDraftChange={setPlannerDraft}
                planResult={studyPlan}
                onBuildPlan={handleBuildStudyPlan}
                isLoading={isLoading}
                projectorMode={projectorMode}
              />
            )}

            {activeTool === 'ai_tutor' && (
              <AiTutorTool
                tutorResult={tutorResult}
                gradeLevel={gradeLevel}
                currentTopic={currentTopic}
                onExplainTopic={handleExplainTopic}
                onStartQuiz={(topic) => handleGenerateQuiz(topic)}
                hasReadyQuizForTopic={hasReadyQuizForTopic}
                onOpenQuiz={() => setActiveTool('quiz_tester')}
                isLoading={isLoading}
                projectorMode={projectorMode}
              />
            )}

            {activeTool === 'quiz_tester' && (
              <QuizTesterTool
                quizResult={quizResult}
                currentTopic={currentTopic}
                onGenerateQuiz={handleGenerateQuiz}
                onGradeQuiz={handleGradeQuiz}
                onOpenLeaderboard={() => setActiveTool('leaderboard')}
                isLoading={isLoading}
                projectorMode={projectorMode}
              />
            )}

            {activeTool === 'leaderboard' && (
              <LeaderboardTool
                entries={rankedLeaderboard}
                currentNickname={nickname}
                lastAction={lastLeaderboardAction}
                onTestHonestyRule={handleTestHonestyRule}
                onStartQuiz={() => setActiveTool('quiz_tester')}
                isLoading={isLoading}
                projectorMode={projectorMode}
              />
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
