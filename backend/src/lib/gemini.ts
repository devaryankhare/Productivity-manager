import { GoogleGenAI, Type } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export interface RoadmapGenerationInput {
  monthGoal: string;
  dailyGoal?: string;
  timeframe: string;
}

export async function generateRoadmap(input: RoadmapGenerationInput) {
  const { monthGoal, dailyGoal, timeframe } = input;

  const prompt = `You are a productivity Supervisor Agent.
  The user wants to achieve this goal: "${monthGoal}".
  Their timeframe is: "${timeframe}".
  Their daily commitment is: "${dailyGoal || 'Flexible'}".
  
  Generate a detailed, actionable roadmap broken down into 3-5 major milestones. Each milestone should have 2-4 specific tasks.
  The summary should explain how the Planning and Scheduling agents have accommodated their daily commitment.`;

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          summary: { type: Type.STRING },
          timeframe: { type: Type.STRING },
          dailyCommitment: { type: Type.STRING },
          milestones: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                title: { type: Type.STRING },
                status: { type: Type.STRING },
                tasks: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      title: { type: Type.STRING },
                      completed: { type: Type.BOOLEAN },
                    },
                    required: ['id', 'title', 'completed'],
                  },
                },
              },
              required: ['id', 'title', 'status', 'tasks'],
            },
          },
        },
        required: ['title', 'summary', 'timeframe', 'dailyCommitment', 'milestones'],
      },
    },
  });

  const roadmapData = JSON.parse(response.text ?? '{}');


  // Normalise IDs and statuses in case the model omits them
  roadmapData.milestones = roadmapData.milestones.map((m: any, i: number) => ({
    ...m,
    id: m.id || `m${i}`,
    status: m.status || 'pending',
    tasks: m.tasks.map((t: any, j: number) => ({
      ...t,
      id: t.id || `t${i}_${j}`,
      completed: false,
    })),
  }));

  // Always use the user's actual inputs — don't trust the model to echo them back
  roadmapData.timeframe = timeframe;
  roadmapData.dailyCommitment = dailyGoal || 'Flexible';

  return roadmapData;
}
