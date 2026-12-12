import type {
  AgentLoopTrace,
  ChatMessage,
  LeaderboardEntry,
  QuizResult,
  RankedLeaderboardEntry,
  StudyPlanResult,
  TutorResult,
} from '../types';

export function getFutureIsoDate(daysAhead: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayIsoDate(): string {
  return getFutureIsoDate(0);
}

export function rankLeaderboardEntries(entries: LeaderboardEntry[]): RankedLeaderboardEntry[] {
  const sorted = [...entries].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.nickname.localeCompare(b.nickname);
  });

  let currentRank = 1;
  return sorted.map((entry, idx) => {
    if (idx > 0 && entry.score < sorted[idx - 1].score) {
      currentRank = idx + 1;
    }
    return {
      ...entry,
      rank: currentRank,
    };
  });
}

export const DEMO_LEADERBOARD_ENTRIES: LeaderboardEntry[] = [
  {
    id: 'demo-1',
    nickname: 'AstroTiger',
    topic: 'Photosynthesis',
    score: 3,
    gradeLevel: 'Class 7',
    recordedAt: 'Today · 10:15 AM',
    isDemo: true,
  },
  {
    id: 'demo-2',
    nickname: 'CloudFox',
    topic: 'Fractions & Ratios',
    score: 3,
    gradeLevel: 'Class 6',
    recordedAt: 'Today · 10:40 AM',
    isDemo: true,
  },
  {
    id: 'demo-3',
    nickname: 'StarPanda',
    topic: 'Gravity & Motion',
    score: 2,
    gradeLevel: 'Class 8',
    recordedAt: 'Today · 11:05 AM',
    isDemo: true,
  },
  {
    id: 'demo-4',
    nickname: 'PixelOwl',
    topic: 'Photosynthesis',
    score: 2,
    gradeLevel: 'Class 7',
    recordedAt: 'Today · 11:20 AM',
    isDemo: true,
  },
  {
    id: 'demo-5',
    nickname: 'CometBear',
    topic: 'Heat & Temperature',
    score: 1,
    gradeLevel: 'Class 7',
    recordedAt: 'Today · 11:35 AM',
    isDemo: true,
  },
];

export const DEMO_TUTOR_RESULT: TutorResult = {
  topic: 'Photosynthesis',
  gradeLevel: 'Class 7',
  title: 'How Plants Cook Their Own Food',
  storyHook:
    'Imagine a green leaf is a tiny sunny kitchen! Every morning when sunlight hits the window, the plant chef opens its cupboards and starts baking sugar snacks for the whole tree.',
  simpleExplanation:
    'Photosynthesis is how green plants make their own food. Leaves use chlorophyll (their green color) to trap energy from sunlight. They take in water from the roots and carbon dioxide gas from the air, then mix them together to make glucose (plant food) and release fresh oxygen for us to breathe.',
  realLifeExample:
    'Think of a potted mint plant on a sunny balcony: when you water the soil and leave it in the sunshine, its green leaves stay bright and grow new stems because it is busy making food all day.',
  keyTakeaway: 'Sunlight + Water + Carbon Dioxide -> Plant Food (Glucose) + Oxygen.',
  understoodPrompt:
    'Did that kitchen story make sense? You can ask me to explain it another way, or try a quick 3-question quiz!',
  approachStyle: 'Sunny Kitchen Story',
};

export const DEMO_QUIZ_RESULT: QuizResult = {
  topic: 'Photosynthesis',
  gradeLevel: 'Class 7',
  questions: [
    {
      id: 1,
      question: 'Which part of a plant captures sunlight to help make food?',
      options: ['Root hairs', 'Chlorophyll in green leaves', 'Dry tree bark', 'Flower petals'],
      correctIndex: 1,
      explanation:
        'Chlorophyll is the green pigment inside leaves that acts like a solar panel to capture sunlight.',
    },
    {
      id: 2,
      question: 'Which gas do plants take in from the air during photosynthesis?',
      options: ['Carbon dioxide', 'Nitrogen', 'Helium', 'Neon'],
      correctIndex: 0,
      explanation:
        'Plants breathe in carbon dioxide through tiny leaf openings called stomata and mix it with water to make food.',
    },
    {
      id: 3,
      question: 'What helpful gas do plants release into the air after making food?',
      options: ['Carbon monoxide', 'Oxygen', 'Argon', 'Steam'],
      correctIndex: 1,
      explanation:
        'Plants release fresh oxygen as a helpful gift back into the air, which humans and animals need to breathe!',
    },
  ],
};

export function createDemoStudyPlan(): StudyPlanResult {
  const today = getTodayIsoDate();
  const examDate = getFutureIsoDate(7);
  return {
    status: 'complete',
    subject: 'Science',
    examDate,
    currentDate: today,
    daysRemaining: 7,
    chapters: ['Nutrition in Plants', 'Heat & Temperature', 'Acids & Bases'],
    dailyMinutes: 45,
    summaryNote: `Today is ${today}, so you have 7 days until your Science exam on ${examDate}. Here is a smooth 5-day study plan with revision and short breaks!`,
    planDays: [
      {
        dayNumber: 1,
        dateLabel: 'Day 1',
        chaptersFocus: 'Nutrition in Plants',
        studyMinutes: 25,
        revisionMinutes: 10,
        breakMinutes: 10,
        activityTip: 'Read the chapter diagram and write 3 bullet notes in your own words.',
      },
      {
        dayNumber: 2,
        dateLabel: 'Day 2',
        chaptersFocus: 'Heat & Temperature',
        studyMinutes: 25,
        revisionMinutes: 10,
        breakMinutes: 10,
        activityTip: 'Compare clinical and laboratory thermometers with a quick sketch.',
      },
      {
        dayNumber: 3,
        dateLabel: 'Day 3',
        chaptersFocus: 'Acids & Bases',
        studyMinutes: 25,
        revisionMinutes: 10,
        breakMinutes: 10,
        activityTip: 'List 3 natural indicators like litmus and turmeric from your kitchen.',
      },
      {
        dayNumber: 4,
        dateLabel: 'Day 4',
        chaptersFocus: 'Nutrition in Plants, Heat & Temperature',
        studyMinutes: 25,
        revisionMinutes: 10,
        breakMinutes: 10,
        activityTip: 'Explain the key ideas aloud without peeking at your notebook.',
      },
      {
        dayNumber: 5,
        dateLabel: 'Day 5',
        chaptersFocus: 'Full Revision: All 3 Chapters',
        studyMinutes: 15,
        revisionMinutes: 20,
        breakMinutes: 10,
        activityTip: 'Try a 3-question quiz in Quiz Tester and rest well before exam day.',
      },
    ],
  };
}

export const INITIAL_DEMO_TRACE: AgentLoopTrace = {
  goal: 'Show how Buddy teaches a Class 7 Science topic using Agentic AI.',
  plan: 'Select AI Tutor to explain Photosynthesis with a simple story and real-life example.',
  toolsSelected: [
    {
      toolId: 'ai_tutor',
      toolLabel: 'Tool 2 · AI Tutor',
      why: 'Demo Mode started with a Science explanation so you can see how Buddy teaches and checks understanding.',
      argsSummary: 'Photosynthesis (Class 7)',
    },
  ],
  resultSummary: 'Created a story-based Class 7 explanation for Photosynthesis.',
  checkStatus: 'passed',
  checkNote: 'Confirmed simple middle-school language, real-life example, and follow-up check.',
};

export function createInitialMessages(isDemo: boolean, nickname: string): ChatMessage[] {
  if (isDemo) {
    return [
      {
        id: 'welcome-demo',
        sender: 'buddy',
        text: `Hi ${nickname}! I am Buddy, your Agentic AI Study Helper. Pick one of my 4 tools on the right, or ask me anything in the box below — I will show you which tool I pick and why!`,
        timestamp: 'Just now',
        toolUsed: 'ai_tutor',
        whySelected:
          'Demo Mode loaded a sample Class 7 Science lesson so you can explore right away.',
        trace: INITIAL_DEMO_TRACE,
      },
    ];
  }

  return [
    {
      id: 'welcome-fresh',
      sender: 'buddy',
      text: `Hi ${nickname}! I am Buddy. Tell me what you want to do today — plan for an exam, learn a tough topic, take a 3-question quiz, or check the leaderboard!`,
      timestamp: 'Just now',
    },
  ];
}
