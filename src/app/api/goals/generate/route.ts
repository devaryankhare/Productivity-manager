import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { monthGoal, dailyGoal, timeframe } = body;

    // Simulate AI Processing Time
    await new Promise((resolve) => setTimeout(resolve, 2500));

    // Simulated "LangGraph" response
    const roadmapId = Math.random().toString(36).substring(2, 11);
    
    const simulatedRoadmap = {
      id: roadmapId,
      title: monthGoal,
      dailyCommitment: dailyGoal || "Flexible",
      timeframe: timeframe,
      summary: `Your supervisor agent has reviewed your goal to "${monthGoal}". The Planning Agent has broken this down into actionable milestones, and the Scheduling Agent has accounted for your daily commitment of "${dailyGoal || 'flexible hours'}".`,
      milestones: [
        {
          id: "m1",
          title: "Phase 1: Foundation & Setup",
          status: "in_progress",
          tasks: [
            { id: "t1", title: "Gather all necessary resources, courses, and tools", completed: false },
            { id: "t2", title: "Set up your learning/working environment", completed: false },
            { id: "t3", title: "Review the high-level concepts and theory", completed: false },
          ]
        },
        {
          id: "m2",
          title: "Phase 2: Deep Dive & Practice",
          status: "pending",
          tasks: [
            { id: "t4", title: "Complete the first major module or mini-project", completed: false },
            { id: "t5", title: "Review mistakes with the Review Agent", completed: false },
          ]
        },
        {
          id: "m3",
          title: "Phase 3: Final Output & Mastery",
          status: "pending",
          tasks: [
            { id: "t6", title: "Build the capstone project or final deliverable", completed: false },
            { id: "t7", title: "Present or publish the results publicly", completed: false },
          ]
        }
      ]
    };

    return NextResponse.json(simulatedRoadmap);
  } catch (error) {
    return NextResponse.json({ error: "Failed to process goal." }, { status: 500 });
  }
}
