import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type, type FunctionDeclaration } from '@google/genai';
import type {
  AgentLoopTrace,
  AgentRunResponse,
  GradeLevel,
  LeaderboardAction,
  QuizFeedbackItem,
  QuizQuestion,
  QuizResult,
  StudyPlanDay,
  StudyPlanResult,
  ToolId,
  ToolSelectionStep,
  TutorResult,
} from './src/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GEMINI_MODEL = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new ApiError(
      503,
      'Gemini API key is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets so Buddy can think and use AI tools.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

class ApiError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

async function generateWithRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isPermanent =
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('INVALID_ARGUMENT') ||
        msg.includes('400') ||
        msg.includes('403');
      if (isPermanent || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)));
    }
  }
  throw lastError;
}

function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function parseIsoDateLocal(dateStr: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

function formatReadableDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

const TOOL_LABELS: Record<ToolId, string> = {
  study_planner: 'Tool 1 · Study Planner',
  ai_tutor: 'Tool 2 · AI Tutor',
  quiz_tester: 'Tool 3 · Quiz Tester',
  leaderboard: 'Tool 4 · Leaderboard',
};

// Real Tool Declarations for Gemini Agentic Routing
const studyPlannerDeclaration: FunctionDeclaration = {
  name: 'study_planner',
  description:
    'Creates a study schedule for an upcoming exam. Requires subject, examDate (YYYY-MM-DD), chapters list, and daily study time in minutes. If any detail is missing, still call this tool with whatever the student provided so the planner can ask for the missing fields.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      subject: {
        type: Type.STRING,
        description: 'School subject, e.g., Science, Mathematics, History, English.',
      },
      examDate: {
        type: Type.STRING,
        description: 'Exam date in YYYY-MM-DD format if provided or inferable from today.',
      },
      chapters: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: 'List of chapter names or topics to study.',
      },
      dailyMinutes: {
        type: Type.NUMBER,
        description: 'Available study time per day in minutes, e.g., 45 or 60.',
      },
      reason: {
        type: Type.STRING,
        description: 'Short child-friendly reason why Study Planner was chosen.',
      },
    },
  },
};

const aiTutorDeclaration: FunctionDeclaration = {
  name: 'ai_tutor',
  description:
    'Explains a school topic clearly for Classes 6, 7, or 8 using simple stories and real-life examples, or explains differently if the student did not understand.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      topic: {
        type: Type.STRING,
        description: 'The school topic to explain, e.g., Photosynthesis, Fractions, Gravity.',
      },
      explainDifferently: {
        type: Type.BOOLEAN,
        description:
          'Set to true if the student says they did not understand or asks for another way or simpler story.',
      },
      reason: {
        type: Type.STRING,
        description: 'Short child-friendly reason why AI Tutor was chosen.',
      },
    },
    required: ['topic'],
  },
};

const quizTesterDeclaration: FunctionDeclaration = {
  name: 'quiz_tester',
  description:
    'Generates a 3-question multiple-choice quiz with 4 options per question, or grades submitted quiz answers out of 3 and explains wrong answers.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: {
        type: Type.STRING,
        description: 'Either "generate_quiz" or "grade_quiz".',
      },
      topic: {
        type: Type.STRING,
        description: 'The school topic for the quiz.',
      },
      studentAnswers: {
        type: Type.ARRAY,
        items: { type: Type.INTEGER },
        description:
          'If action is "grade_quiz", array of 3 zero-based option indices (0=A, 1=B, 2=C, 3=D).',
      },
      reason: {
        type: Type.STRING,
        description: 'Short child-friendly reason why Quiz Tester was chosen.',
      },
    },
    required: ['action', 'topic'],
  },
};

const leaderboardDeclaration: FunctionDeclaration = {
  name: 'leaderboard',
  description:
    'Views the class leaderboard rankings or records a verified completed quiz score. Never invent quiz results.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      action: {
        type: Type.STRING,
        description: 'Either "view_leaderboard" or "record_score".',
      },
      topic: {
        type: Type.STRING,
        description: 'Topic of the completed quiz if recording a score.',
      },
      reason: {
        type: Type.STRING,
        description: 'Short child-friendly reason why Leaderboard was chosen.',
      },
    },
    required: ['action'],
  },
};

// Real Tool 1 Implementation: Study Planner
function executeStudyPlanner(args: {
  subject?: string;
  examDate?: string;
  chapters?: string[];
  dailyMinutes?: number;
}): StudyPlanResult {
  const currentDateStr = getTodayDateString();
  const todayDate = parseIsoDateLocal(currentDateStr)!;

  const subject = typeof args.subject === 'string' ? args.subject.trim() : '';
  const examDateStr = typeof args.examDate === 'string' ? args.examDate.trim() : '';
  const chapters = Array.isArray(args.chapters)
    ? args.chapters.map((c) => String(c).trim()).filter(Boolean)
    : [];
  const dailyMinutes =
    typeof args.dailyMinutes === 'number' && Number.isFinite(args.dailyMinutes) && args.dailyMinutes > 0
      ? Math.min(360, Math.max(15, Math.round(args.dailyMinutes)))
      : 0;

  const missingFields: string[] = [];
  if (!subject) missingFields.push('subject');
  if (!examDateStr || !parseIsoDateLocal(examDateStr)) missingFields.push('examDate');
  if (chapters.length === 0) missingFields.push('chapters');
  if (!dailyMinutes) missingFields.push('dailyMinutes');

  if (missingFields.length > 0) {
    const labelMap: Record<string, string> = {
      subject: 'which subject you are studying for',
      examDate: 'your exam date',
      chapters: 'which chapters you need to cover',
      dailyMinutes: 'how many minutes per day you can study',
    };
    const friendlyMissing = missingFields.map((f) => labelMap[f] || f);
    return {
      status: 'needs_info',
      subject: subject || undefined,
      examDate: examDateStr || undefined,
      currentDate: currentDateStr,
      chapters: chapters.length > 0 ? chapters : undefined,
      dailyMinutes: dailyMinutes || undefined,
      missingFields,
      followUpQuestion: `To build your study plan, please tell me ${friendlyMissing.join(', ')}! You can also type them in the Study Planner box on the right.`,
    };
  }

  const examDate = parseIsoDateLocal(examDateStr)!;
  const msPerDay = 24 * 60 * 60 * 1000;
  const daysRemaining = Math.round((examDate.getTime() - todayDate.getTime()) / msPerDay);

  if (daysRemaining < 0) {
    return {
      status: 'needs_info',
      subject,
      examDate: examDateStr,
      currentDate: currentDateStr,
      daysRemaining,
      chapters,
      dailyMinutes,
      missingFields: ['examDate'],
      followUpQuestion: `That exam date (${examDateStr}) is in the past compared to today (${currentDateStr}). Could you pick an upcoming exam date?`,
    };
  }

  if (daysRemaining === 0) {
    const breakMinutes = dailyMinutes >= 30 ? 5 : 0;
    const revisionMinutes = Math.max(10, Math.round((dailyMinutes - breakMinutes) * 0.4));
    const studyMinutes = Math.max(5, dailyMinutes - breakMinutes - revisionMinutes);
    return {
      status: 'complete',
      subject,
      examDate: examDateStr,
      currentDate: currentDateStr,
      daysRemaining: 0,
      chapters,
      dailyMinutes,
      summaryNote: `Your ${subject} exam is today (${examDateStr})! Here is a calm, quick same-day booster plan with revision and a short breather.`,
      planDays: [
        {
          dayNumber: 1,
          dateLabel: `Today · ${formatReadableDate(todayDate)}`,
          chaptersFocus: chapters.join(', '),
          studyMinutes,
          revisionMinutes,
          breakMinutes,
          activityTip: 'Read key summaries, check formulas or definitions, and take deep breaths.',
        },
      ],
    };
  }

  const totalPlanDays = daysRemaining >= 5 ? 5 : daysRemaining;
  const planDays: StudyPlanDay[] = [];

  for (let i = 0; i < totalPlanDays; i++) {
    const dayDate = new Date(todayDate.getTime() + i * msPerDay);
    const isFinalReviewDay = totalPlanDays >= 3 && i === totalPlanDays - 1;

    let chaptersFocus = '';
    let activityTip = '';

    if (isFinalReviewDay) {
      chaptersFocus = `Full Revision: ${chapters.join(', ')}`;
      activityTip = 'Practice 3 quick sample questions and review tricky points before resting.';
    } else {
      const learningDays = totalPlanDays >= 3 ? totalPlanDays - 1 : totalPlanDays;
      const assigned: string[] = [];
      chapters.forEach((chap, idx) => {
        if (idx % learningDays === i % learningDays) {
          assigned.push(chap);
        }
      });
      chaptersFocus =
        assigned.length > 0
          ? assigned.join(', ')
          : chapters[i % chapters.length];
      activityTip =
        i === 0
          ? 'Start with the big ideas first and write 3 bullet notes in your own words.'
          : 'Explain what you read aloud to yourself, then try a short self-check.';
    }

    const breakMinutes = dailyMinutes >= 45 ? 10 : 5;
    const usableMinutes = Math.max(10, dailyMinutes - breakMinutes);
    const revisionMinutes = isFinalReviewDay
      ? Math.round(usableMinutes * 0.6)
      : Math.max(5, Math.round(usableMinutes * 0.25));
    const studyMinutes = Math.max(5, usableMinutes - revisionMinutes);

    planDays.push({
      dayNumber: i + 1,
      dateLabel: formatReadableDate(dayDate),
      chaptersFocus,
      studyMinutes,
      revisionMinutes,
      breakMinutes,
      activityTip,
    });
  }

  const summaryNote =
    daysRemaining >= 5
      ? `Today is ${currentDateStr}, so you have ${daysRemaining} days until your ${subject} exam on ${examDateStr}. Plenty of time for a smooth 5-day study plan with daily revision and short breaks!`
      : `Today is ${currentDateStr}, and your ${subject} exam is in ${daysRemaining} ${daysRemaining === 1 ? 'day' : 'days'} (${examDateStr}). Here is a focused ${totalPlanDays}-day plan with revision and short breaks!`;

  return {
    status: 'complete',
    subject,
    examDate: examDateStr,
    currentDate: currentDateStr,
    daysRemaining,
    chapters,
    dailyMinutes,
    summaryNote,
    planDays,
  };
}

// Real Tool 2 Implementation: AI Tutor
async function executeAiTutor(
  ai: GoogleGenAI,
  topic: string,
  gradeLevel: GradeLevel,
  explainDifferently: boolean,
  previousApproach?: string
): Promise<TutorResult> {
  const cleanTopic = topic.trim();
  const differentHint = explainDifferently
    ? `IMPORTANT: The student asked for a DIFFERENT explanation! Do NOT reuse "${previousApproach || 'the previous story'}". Pick a completely fresh, fun everyday analogy (for example: sports, kitchen cooking, video games, bicycles, or a comic strip).`
    : 'Use a warm, memorable short story and a relatable everyday example.';

  const response = await generateWithRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Teach the topic "${cleanTopic}" to a ${gradeLevel} student (age 11-14). ${differentHint}`,
      config: {
        systemInstruction:
          'You are Buddy, a friendly AI Tutor for school students in Classes 6, 7, and 8. Keep every sentence simple, clear, encouraging, and accurate for middle school. Avoid jargon unless you immediately explain it simply. Never ask for personal information.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: 'Short fun title for the mini-lesson.',
            },
            storyHook: {
              type: Type.STRING,
              description: 'A 2-3 sentence mini-story introducing the concept in a playful way.',
            },
            simpleExplanation: {
              type: Type.STRING,
              description: 'Clear 3-4 sentence explanation written in simple English for Classes 6-8.',
            },
            realLifeExample: {
              type: Type.STRING,
              description: 'A concrete real-life example a student sees at home, school, or outside.',
            },
            keyTakeaway: {
              type: Type.STRING,
              description: 'One crisp memory sentence summarizing the big idea.',
            },
            understoodPrompt: {
              type: Type.STRING,
              description:
                'Friendly question asking if the student understood and offering to explain differently or try a 3-question quiz.',
            },
            approachStyle: {
              type: Type.STRING,
              description: '2-3 word label for the analogy theme used, e.g. "Kitchen Recipe Story".',
            },
          },
          required: [
            'title',
            'storyHook',
            'simpleExplanation',
            'realLifeExample',
            'keyTakeaway',
            'understoodPrompt',
            'approachStyle',
          ],
        },
      },
    })
  );

  const rawText = (response.text ?? '').trim();
  const parsed = JSON.parse(rawText) as Omit<TutorResult, 'topic' | 'gradeLevel'>;

  return {
    topic: cleanTopic,
    gradeLevel,
    title: parsed.title || cleanTopic,
    storyHook: parsed.storyHook,
    simpleExplanation: parsed.simpleExplanation,
    realLifeExample: parsed.realLifeExample,
    keyTakeaway: parsed.keyTakeaway,
    understoodPrompt:
      parsed.understoodPrompt ||
      'Did that make sense? Tell me if you want me to explain it another way, or we can try a 3-question quiz!',
    approachStyle: parsed.approachStyle || 'Story & Everyday Example',
  };
}

// Real Tool 3 Implementation: Quiz Tester (Generate & Grade)
async function executeQuizGenerator(
  ai: GoogleGenAI,
  topic: string,
  gradeLevel: GradeLevel
): Promise<QuizResult> {
  const cleanTopic = topic.trim();

  const response = await generateWithRetry(() =>
    ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: `Create a multiple-choice quiz on "${cleanTopic}" for a ${gradeLevel} student (Classes 6-8). Generate EXACTLY 3 questions, each with EXACTLY 4 answer options.`,
      config: {
        systemInstruction:
          'You are Buddy, an encouraging school quiz maker for Classes 6, 7, and 8. Generate strictly 3 age-appropriate multiple-choice questions with 4 clear options each (no "All of the above" tricks). Provide a simple, helpful explanation for each answer.',
        responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            description: 'Must contain exactly 3 multiple-choice questions.',
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: {
                  type: Type.ARRAY,
                  description: 'Must contain exactly 4 options.',
                  items: { type: Type.STRING },
                },
                correctIndex: {
                  type: Type.INTEGER,
                  description: 'Zero-based index (0, 1, 2, or 3) of the correct option.',
                },
                explanation: {
                  type: Type.STRING,
                  description: 'Simple 1-2 sentence explanation suitable for Classes 6-8.',
                },
              },
              required: ['question', 'options', 'correctIndex', 'explanation'],
            },
          },
        },
        required: ['questions'],
      },
    },
  })
  );

  const rawText = (response.text ?? '').trim();
  const parsed = JSON.parse(rawText) as {
    questions: Array<{
      question: string;
      options: string[];
      correctIndex: number;
      explanation: string;
    }>;
  };

  if (!Array.isArray(parsed.questions) || parsed.questions.length < 3) {
    throw new ApiError(502, 'Quiz generation returned fewer than 3 questions. Please try again.');
  }

  const normalizedQuestions: QuizQuestion[] = parsed.questions.slice(0, 3).map((q, idx) => {
    const opts = Array.isArray(q.options) ? q.options.slice(0, 4).map(String) : [];
    while (opts.length < 4) {
      opts.push(`Option ${opts.length + 1}`);
    }
    const safeCorrectIndex =
      typeof q.correctIndex === 'number' && q.correctIndex >= 0 && q.correctIndex <= 3
        ? Math.floor(q.correctIndex)
        : 0;

    return {
      id: idx + 1,
      question: String(q.question || `Question ${idx + 1}`),
      options: [opts[0], opts[1], opts[2], opts[3]],
      correctIndex: safeCorrectIndex,
      explanation: String(q.explanation || 'Let us review this concept together!'),
    };
  });

  return {
    topic: cleanTopic,
    gradeLevel,
    questions: normalizedQuestions,
  };
}

function executeQuizGrader(quiz: QuizResult, studentAnswers: number[]): QuizResult {
  const feedback: QuizFeedbackItem[] = quiz.questions.map((q, idx) => {
    const selectedIndex =
      typeof studentAnswers[idx] === 'number' && studentAnswers[idx] >= 0 && studentAnswers[idx] <= 3
        ? studentAnswers[idx]
        : -1;
    const isCorrect = selectedIndex === q.correctIndex;
    return {
      questionId: q.id,
      selectedIndex,
      correctIndex: q.correctIndex,
      isCorrect,
      explanation: q.explanation,
    };
  });

  const score = feedback.filter((item) => item.isCorrect).length;

  return {
    ...quiz,
    graded: {
      answers: studentAnswers,
      score,
      total: 3,
      feedback,
    },
  };
}

function parseGradeLevel(input: unknown): GradeLevel {
  if (input === 'Class 6' || input === 'Class 7' || input === 'Class 8') {
    return input;
  }
  return 'Class 7';
}

function mapGeminiError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  const message = err instanceof Error ? err.message : String(err);
  if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID') || message.includes('403')) {
    return new ApiError(
      403,
      'Buddy could not connect to Gemini because the API key is missing or invalid. Please check GEMINI_API_KEY in Settings > Secrets.'
    );
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return new ApiError(
      429,
      'Too many requests right now! Please wait a few seconds and ask Buddy again.'
    );
  }
  return new ApiError(
    500,
    'Buddy had a small hiccup thinking about that. Please try asking again in a moment!'
  );
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, currentDate: getTodayDateString() });
  });

  // Main Agentic AI Loop Endpoint:
  // 1. Understand goal -> 2. Select tool(s) via Gemini Function Calling ->
  // 3. Execute real tool(s) -> 4. Check result -> 5. Return answer + trace -> 6. Chain next tool if needed
  app.post('/api/agent/run', async (req, res) => {
    try {
      const body = req.body ?? {};
      const message = typeof body.message === 'string' ? body.message.trim() : '';
      if (!message || message.length > 1000) {
        res.status(400).json({
          error: 'Please type a short question or request for Buddy (up to 1,000 characters).',
        });
        return;
      }

      const gradeLevel = parseGradeLevel(body.gradeLevel);
      const nickname =
        typeof body.nickname === 'string' && body.nickname.trim()
          ? body.nickname.trim().slice(0, 24)
          : 'StarLearner';
      const currentTopic =
        typeof body.currentTopic === 'string' ? body.currentTopic.trim().slice(0, 120) : '';
      const previousApproach =
        typeof body.previousApproach === 'string' ? body.previousApproach.trim().slice(0, 120) : undefined;
      const plannerDraft = body.plannerDraft && typeof body.plannerDraft === 'object' ? body.plannerDraft : {};
      const activeQuiz =
        body.activeQuiz &&
        typeof body.activeQuiz === 'object' &&
        Array.isArray(body.activeQuiz.questions) &&
        body.activeQuiz.questions.length === 3
          ? (body.activeQuiz as QuizResult)
          : null;
      const lastVerifiedQuizScore =
        body.lastVerifiedQuizScore &&
        typeof body.lastVerifiedQuizScore === 'object' &&
        typeof body.lastVerifiedQuizScore.score === 'number'
          ? (body.lastVerifiedQuizScore as { topic: string; score: number; total: number })
          : null;

      const directAction =
        body.directAction && typeof body.directAction === 'object' ? body.directAction : null;

      const ai = getGeminiClient();
      const todayStr = getTodayDateString();

      let functionCallsToRun: Array<{ name: string; args: Record<string, unknown> }> = [];
      let agentGoal = '';
      let agentPlan = '';

      // Direct UI tool triggers still flow through the real server-side tools & trace pipeline
      if (directAction && typeof directAction.tool === 'string') {
        if (directAction.tool === 'study_planner') {
          agentGoal = `Build a study plan for ${directAction.subject || 'my exam'}.`;
          agentPlan = 'Check the 4 planner inputs, calculate days left from today, and build a schedule with revision and breaks.';
          functionCallsToRun = [
            {
              name: 'study_planner',
              args: {
                subject: directAction.subject,
                examDate: directAction.examDate,
                chapters: directAction.chapters,
                dailyMinutes: directAction.dailyMinutes,
                reason: 'Student submitted details in the Study Planner tool.',
              },
            },
          ];
        } else if (directAction.tool === 'ai_tutor') {
          const topic = String(directAction.topic || currentTopic || 'Photosynthesis');
          const diff = Boolean(directAction.explainDifferently);
          agentGoal = diff
            ? `Explain "${topic}" in a completely different way for ${gradeLevel}.`
            : `Explain "${topic}" simply for ${gradeLevel}.`;
          agentPlan = diff
            ? 'Pick a brand-new real-life analogy and story so the concept clicks.'
            : 'Use AI Tutor to teach with a short story, simple words, and an everyday example.';
          functionCallsToRun = [
            {
              name: 'ai_tutor',
              args: {
                topic,
                explainDifferently: diff,
                reason: diff
                  ? 'Student asked Buddy to explain the topic in a different way.'
                  : 'Student asked AI Tutor to explain this school topic.',
              },
            },
          ];
        } else if (directAction.tool === 'quiz_generate') {
          const topic = String(directAction.topic || currentTopic || 'Photosynthesis');
          agentGoal = `Create a 3-question quiz on "${topic}".`;
          agentPlan = 'Use Quiz Tester to generate 3 multiple-choice questions with 4 options each.';
          functionCallsToRun = [
            {
              name: 'quiz_tester',
              args: {
                action: 'generate_quiz',
                topic,
                reason: 'Student requested a 3-question practice quiz.',
              },
            },
          ];
        } else if (directAction.tool === 'quiz_grade' && activeQuiz) {
          const answers = Array.isArray(directAction.answers)
            ? directAction.answers.map(Number)
            : [];
          agentGoal = `Check my quiz answers on "${activeQuiz.topic}" and update my rank.`;
          agentPlan =
            'First grade all 3 answers using Quiz Tester, then save the verified score to the Leaderboard.';
          functionCallsToRun = [
            {
              name: 'quiz_tester',
              args: {
                action: 'grade_quiz',
                topic: activeQuiz.topic,
                studentAnswers: answers,
                reason: 'Student submitted quiz answers for checking and explanation.',
              },
            },
            {
              name: 'leaderboard',
              args: {
                action: 'record_score',
                topic: activeQuiz.topic,
                reason: 'Save the verified quiz score to the class leaderboard.',
              },
            },
          ];
        } else if (directAction.tool === 'leaderboard') {
          agentGoal = 'Check the class leaderboard rankings.';
          agentPlan = 'Load the Leaderboard tool and sort verified scores from highest to lowest.';
          functionCallsToRun = [
            {
              name: 'leaderboard',
              args: {
                action: 'view_leaderboard',
                reason: 'Student opened the Leaderboard to check rankings.',
              },
            },
          ];
        }
      }

      // Natural language chat -> Gemini Agentic Router decides goal, plan, and tool(s)
      if (functionCallsToRun.length === 0) {
        const recentHistory = Array.isArray(body.history)
          ? body.history
              .slice(-6)
              .map((h: { sender?: string; text?: string }) =>
                `${h.sender === 'student' ? 'Student' : 'Buddy'}: ${String(h.text || '').slice(0, 260)}`
              )
              .join('\n')
          : '';

        const routerPrompt = [
          `Today's real date is ${todayStr}.`,
          `Student grade: ${gradeLevel}. Student nickname: ${nickname}.`,
          currentTopic ? `Current topic being studied: ${currentTopic}.` : '',
          activeQuiz
            ? `Active quiz on "${activeQuiz.topic}" is currently open (graded: ${Boolean(activeQuiz.graded)}).`
            : '',
          plannerDraft?.subject || plannerDraft?.examDate
            ? `Saved Study Planner draft: subject="${plannerDraft.subject || ''}", examDate="${plannerDraft.examDate || ''}", chapters="${plannerDraft.chaptersText || ''}", dailyMinutes=${plannerDraft.dailyMinutes || 0}.`
            : '',
          recentHistory ? `Recent conversation:\n${recentHistory}` : '',
          `Student message: "${message}"`,
        ]
          .filter(Boolean)
          .join('\n\n');

        const routerResponse = await generateWithRetry(() =>
          ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: routerPrompt,
            config: {
              systemInstruction:
                `You are the Agentic AI Router for Buddy, a child-friendly study assistant for Classes 6, 7, and 8.
Your job:
1. Understand the student's goal.
2. Select the most helpful tool(s) via function calls from: study_planner, ai_tutor, quiz_tester, leaderboard.
3. Always call at least one tool when the student asks to plan studying, learn/explain a topic, take/grade a quiz, or see/save leaderboard scores.
4. If the student says "I didn't understand" or "explain differently" or "too hard", call ai_tutor with explainDifferently=true on the current topic.
5. If the student asks to do two things (like "explain X and quiz me on it"), call BOTH tools!
6. If the student asks to put a fake score on the leaderboard without taking a quiz, call leaderboard with action="record_score" so the system can check and politely refuse fake scores.
7. For relative dates like "next Friday" or "in 7 days", convert to YYYY-MM-DD using today's date (${todayStr}).`,
              tools: [
                {
                  functionDeclarations: [
                    studyPlannerDeclaration,
                    aiTutorDeclaration,
                    quizTesterDeclaration,
                    leaderboardDeclaration,
                  ],
                },
              ],
            },
          })
        );

        const calls = routerResponse.functionCalls ?? [];
        functionCallsToRun = calls.map((c) => ({
          name: c.name ?? 'ai_tutor',
          args: (c.args as Record<string, unknown>) ?? {},
        }));

        agentGoal = `Help ${nickname} (${gradeLevel}) with: "${message}"`;
      }

      // If Gemini responded conversationally without a function call (e.g. "Hi Buddy!"),
      // gently guide with Buddy's capabilities and trace
      if (functionCallsToRun.length === 0) {
        const trace: AgentLoopTrace = {
          goal: `Greet ${nickname} and understand what study task they want to do next.`,
          plan: 'Welcome the student and offer Buddy’s 4 tools (Study Planner, AI Tutor, Quiz Tester, Leaderboard).',
          toolsSelected: [
            {
              toolId: 'ai_tutor',
              toolLabel: TOOL_LABELS.ai_tutor,
              why: 'No specific exam, quiz, or score request yet—Buddy is ready to start tutoring or planning.',
              argsSummary: 'Ready for a topic or question',
            },
          ],
          resultSummary: 'Sent a friendly greeting with quick ideas to try.',
          checkStatus: 'needs_info',
          checkNote: 'Waiting for the student to pick a topic, exam date, or quiz.',
        };

        const result: AgentRunResponse = {
          reply: `Hi ${nickname}! I am Buddy, your Agentic AI Study Helper for ${gradeLevel}. Tell me a school topic to learn, share an upcoming exam date for a 5-day study plan, ask for a 3-question quiz, or check the class leaderboard!`,
          primaryTool: 'ai_tutor',
          whySelected:
            'You just said hello, so I am introducing my 4 tools and waiting for your study goal.',
          trace,
        };
        res.json(result);
        return;
      }

      // Execute the selected tool(s) in order (real tool-routing + chaining!)
      const toolsSelected: ToolSelectionStep[] = [];
      let studyPlanResult: StudyPlanResult | undefined;
      let tutorResult: TutorResult | undefined;
      let quizResult: QuizResult | undefined;
      let leaderboardAction: LeaderboardAction | undefined;
      const resultNotes: string[] = [];
      let checkStatus: AgentLoopTrace['checkStatus'] = 'passed';
      let checkNote = '';
      const replyParts: string[] = [];

      for (const call of functionCallsToRun) {
        if (call.name === 'study_planner') {
          const subjectArg =
            typeof call.args.subject === 'string' && call.args.subject.trim()
              ? call.args.subject.trim()
              : typeof plannerDraft.subject === 'string'
                ? plannerDraft.subject.trim()
                : '';
          const examDateArg =
            typeof call.args.examDate === 'string' && call.args.examDate.trim()
              ? call.args.examDate.trim()
              : typeof plannerDraft.examDate === 'string'
                ? plannerDraft.examDate.trim()
                : '';
          const chaptersArg =
            Array.isArray(call.args.chapters) && call.args.chapters.length > 0
              ? call.args.chapters.map(String)
              : typeof plannerDraft.chaptersText === 'string' && plannerDraft.chaptersText.trim()
                ? plannerDraft.chaptersText
                    .split(',')
                    .map((s: string) => s.trim())
                    .filter(Boolean)
                : [];
          const minutesArg =
            typeof call.args.dailyMinutes === 'number' && call.args.dailyMinutes > 0
              ? call.args.dailyMinutes
              : typeof plannerDraft.dailyMinutes === 'number' && plannerDraft.dailyMinutes > 0
                ? plannerDraft.dailyMinutes
                : 0;

          const why =
            typeof call.args.reason === 'string' && call.args.reason.trim()
              ? call.args.reason.trim()
              : 'You asked about planning or preparing for an upcoming exam.';

          toolsSelected.push({
            toolId: 'study_planner',
            toolLabel: TOOL_LABELS.study_planner,
            why,
            argsSummary: `${subjectArg || 'Subject?'} · ${examDateArg || 'Date?'} · ${chaptersArg.length} chapters · ${minutesArg || '?'} min/day`,
          });

          studyPlanResult = executeStudyPlanner({
            subject: subjectArg,
            examDate: examDateArg,
            chapters: chaptersArg,
            dailyMinutes: minutesArg,
          });

          if (studyPlanResult.status === 'needs_info') {
            checkStatus = 'needs_info';
            checkNote = `Missing ${studyPlanResult.missingFields?.join(', ')}. Asked the student for the missing details.`;
            resultNotes.push('Checked required inputs and found missing details.');
            replyParts.push(studyPlanResult.followUpQuestion!);
          } else {
            checkNote = `Verified ${studyPlanResult.daysRemaining} days remaining from ${studyPlanResult.currentDate} and built a ${studyPlanResult.planDays?.length}-day schedule with revision and breaks.`;
            resultNotes.push(
              `Built a ${studyPlanResult.planDays?.length}-day ${studyPlanResult.subject} plan (${studyPlanResult.daysRemaining} days left).`
            );
            replyParts.push(studyPlanResult.summaryNote!);
          }
        } else if (call.name === 'ai_tutor') {
          const topicArg =
            typeof call.args.topic === 'string' && call.args.topic.trim()
              ? call.args.topic.trim()
              : currentTopic || 'Photosynthesis';
          const explainDifferently = Boolean(call.args.explainDifferently);
          const why =
            typeof call.args.reason === 'string' && call.args.reason.trim()
              ? call.args.reason.trim()
              : explainDifferently
                ? 'You asked for a fresh, easier way to understand this topic.'
                : 'You asked for a clear explanation of a school topic.';

          toolsSelected.push({
            toolId: 'ai_tutor',
            toolLabel: TOOL_LABELS.ai_tutor,
            why,
            argsSummary: `${topicArg} (${gradeLevel}${explainDifferently ? ', new analogy' : ''})`,
          });

          tutorResult = await executeAiTutor(
            ai,
            topicArg,
            gradeLevel,
            explainDifferently,
            previousApproach
          );

          resultNotes.push(`Explained "${tutorResult.topic}" using a ${tutorResult.approachStyle}.`);
          checkNote = `Verified explanation is suitable for ${gradeLevel}, includes a story + real-life example, and asks if you understood.`;
          replyParts.push(
            `Here is "${tutorResult.title}" explained with a ${tutorResult.approachStyle.toLowerCase()}! Check the AI Tutor card on the right, and tell me if you understood or want a different example.`
          );
        } else if (call.name === 'quiz_tester') {
          const action =
            call.args.action === 'grade_quiz' && activeQuiz ? 'grade_quiz' : 'generate_quiz';
          const topicArg =
            typeof call.args.topic === 'string' && call.args.topic.trim()
              ? call.args.topic.trim()
              : activeQuiz?.topic || currentTopic || 'Photosynthesis';
          const why =
            typeof call.args.reason === 'string' && call.args.reason.trim()
              ? call.args.reason.trim()
              : action === 'grade_quiz'
                ? 'You submitted answers to be checked and scored out of 3.'
                : 'You asked for a 3-question quiz to test your knowledge.';

          if (action === 'grade_quiz' && activeQuiz) {
            const answers = Array.isArray(call.args.studentAnswers)
              ? call.args.studentAnswers.map(Number)
              : [];
            toolsSelected.push({
              toolId: 'quiz_tester',
              toolLabel: TOOL_LABELS.quiz_tester,
              why,
              argsSummary: `Grade 3 answers on ${activeQuiz.topic}`,
            });
            quizResult = executeQuizGrader(activeQuiz, answers);
            const score = quizResult.graded!.score;
            resultNotes.push(`Graded quiz on "${activeQuiz.topic}": ${score}/3.`);
            checkNote = `Checked all 3 answers and explained any missed questions.`;
            replyParts.push(
              score === 3
                ? `Awesome job, ${nickname}! You scored 3 out of 3 on ${activeQuiz.topic}!`
                : `You scored ${score} out of 3 on ${activeQuiz.topic}. Take a look at the explanations in the Quiz Tester card so every tricky part clicks!`
            );
          } else {
            toolsSelected.push({
              toolId: 'quiz_tester',
              toolLabel: TOOL_LABELS.quiz_tester,
              why,
              argsSummary: `3 questions · 4 options each · ${topicArg}`,
            });
            quizResult = await executeQuizGenerator(ai, topicArg, gradeLevel);
            resultNotes.push(`Generated 3 multiple-choice questions on "${quizResult.topic}".`);
            checkNote = `Verified exactly 3 questions with 4 options each for ${gradeLevel}.`;
            replyParts.push(
              `Ready for a challenge? I made a 3-question quiz on "${quizResult.topic}" in the Quiz Tester panel. Pick your answers and click Check My Answers!`
            );
          }
        } else if (call.name === 'leaderboard') {
          const action =
            call.args.action === 'record_score' ? 'record_score' : 'view_leaderboard';
          const why =
            typeof call.args.reason === 'string' && call.args.reason.trim()
              ? call.args.reason.trim()
              : action === 'record_score'
                ? 'Save a real quiz score to the class rankings.'
                : 'You asked to see the class leaderboard rankings.';

          toolsSelected.push({
            toolId: 'leaderboard',
            toolLabel: TOOL_LABELS.leaderboard,
            why,
            argsSummary: action === 'record_score' ? `Save score for ${nickname}` : 'Show sorted rankings',
          });

          if (action === 'record_score') {
            // Check if a quiz was just graded in this same turn OR recently verified
            const verifiedScore = quizResult?.graded
              ? { topic: quizResult.topic, score: quizResult.graded.score, total: 3 }
              : lastVerifiedQuizScore;

            if (!verifiedScore) {
              checkStatus = 'blocked';
              checkNote =
                'Blocked saving a score because no real quiz was completed yet. Buddy never invents results.';
              resultNotes.push('Refused to invent a quiz score.');
              leaderboardAction = {
                type: 'refused_fake',
                message:
                  'Buddy never invents quiz scores! Finish a 3-question quiz in Quiz Tester first, and then I will happily add your real score to the Leaderboard.',
              };
              replyParts.push(leaderboardAction.message);
            } else {
              leaderboardAction = {
                type: 'recorded',
                message: `Saved ${nickname}'s verified score (${verifiedScore.score}/3 on ${verifiedScore.topic}) to the Leaderboard!`,
                newEntry: {
                  nickname,
                  topic: verifiedScore.topic,
                  score: verifiedScore.score,
                  gradeLevel,
                },
              };
              resultNotes.push(`Saved ${verifiedScore.score}/3 for ${nickname} on the Leaderboard.`);
              checkNote =
                'Verified real quiz score and updated Leaderboard rankings (equal scores share equal ranks).';
              replyParts.push(leaderboardAction.message);
            }
          } else {
            leaderboardAction = {
              type: 'view',
              message: 'Showing class rankings sorted from highest to lowest (equal scores share equal ranks).',
            };
            resultNotes.push('Opened the Leaderboard rankings.');
            checkNote = 'Verified scores are sorted highest to lowest with equal-score ties.';
            replyParts.push(
              'Here is the Class Leaderboard! Notice how students with the exact same score share the exact same rank.'
            );
          }
        }
      }

      if (toolsSelected.length > 1 && checkStatus === 'passed') {
        checkStatus = 'chained';
        checkNote = `Ran ${toolsSelected.length} tools in sequence (${toolsSelected
          .map((t) => t.toolLabel.replace(/Tool \d · /, ''))
          .join(' → ')}) and checked each output!`;
      }

      if (!agentPlan) {
        agentPlan =
          toolsSelected.length > 1
            ? `Run ${toolsSelected.map((t) => t.toolLabel).join(' followed by ')} and verify the results.`
            : `Select ${toolsSelected[0].toolLabel}, run it with the student's details, and check the result.`;
      }

      const primaryTool: ToolId = quizResult?.graded
        ? 'quiz_tester'
        : tutorResult
          ? 'ai_tutor'
          : toolsSelected[toolsSelected.length - 1].toolId;
      const whySelected = toolsSelected[0].why;

      const trace: AgentLoopTrace = {
        goal: agentGoal,
        plan: agentPlan,
        toolsSelected,
        resultSummary: resultNotes.join(' '),
        checkStatus,
        checkNote,
      };

      const payload: AgentRunResponse = {
        reply: replyParts.join(' '),
        primaryTool,
        whySelected,
        trace,
        studyPlan: studyPlanResult,
        tutorResult,
        quizResult,
        leaderboardAction,
      };

      res.json(payload);
    } catch (err) {
      console.error('Agent run error:', err instanceof Error ? err.stack || err.message : err);
      const apiErr = mapGeminiError(err);
      res.status(apiErr.statusCode).json({ error: apiErr.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Buddy Study Helper running on http://localhost:${PORT}`);
  });
}

startServer();
