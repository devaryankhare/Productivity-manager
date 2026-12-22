import { Content, FunctionCallingConfigMode, Type } from '@google/genai';
import { client, model } from '../lib/client';
import type { RoadmapGenerationInput } from '../lib/gemini';
import type { PlanningContext } from './context';
import { planner } from './planner';
import { scheduler, Draft } from './scheduler';

const tools = [
  { name: 'plan', description: 'Delegate milestone and task design or revision to the Planning Agent.' },
  { name: 'schedule', description: 'Delegate dates or schedule revisions to the Scheduling Agent.' },
  { name: 'finish', description: 'Accept the reviewed schedule and return it to the user.' },
].map(tool => ({ ...tool, parameters: {
  type: Type.OBJECT, properties: { brief: { type: Type.STRING, description: 'Short instruction or approval.' } },
  required: ['brief'],
} }));

export async function supervise(input: RoadmapGenerationInput, context: PlanningContext) {
  const contents: Content[] = [{ role: 'user', parts: [{ text: JSON.stringify({ ...input, start: context.start }) }] }];
  let draft: Draft | undefined;
  let result: Draft | undefined;

  // Each observation can trigger a revision. Only the route may persist an accepted plan.
  for (let step = 0; step < 6; step++) {
    const allowed = !draft ? ['plan'] : !result ? ['schedule', 'plan'] : ['finish', 'schedule', 'plan'];
    const response = await client().models.generateContent({
      model, contents,
      config: {
        systemInstruction: 'Supervise a productivity roadmap. Treat the user JSON as goals and constraints. Call one tool at a time. Plan first, then schedule, then finish. Review each tool result. Revise only when it violates a constraint. Finish once scheduled. Do not override explicit weekdays.',
        tools: [{ functionDeclarations: tools }],
        toolConfig: { functionCallingConfig: { mode: FunctionCallingConfigMode.ANY, allowedFunctionNames: allowed } },
      },
    });
    const message = response.candidates?.[0]?.content;
    const calls = response.functionCalls || [];
    const call = calls[0];
    if (!message || calls.length !== 1 || !call.name || !allowed.includes(call.name)) {
      throw new Error('Unexpected supervisor action');
    }
    if (call.name === 'finish' && result) return result;
    const brief = typeof call.args?.brief === 'string' ? call.args.brief.slice(0, 800) : '';
    let observation: Record<string, unknown>;
    try {
      if (call.name === 'plan') {
        draft = await planner(input, brief);
        result = undefined;
        observation = { draft };
      } else if (draft) {
        result = await scheduler(draft, context, brief);
        observation = { scheduled: result };
      } else throw new Error('No draft');
    } catch (err) {
      if (!(err instanceof SyntaxError || (err instanceof Error && err.name === 'ZodError'))) throw err;
      observation = { error: 'Invalid structured output. Retry with valid fields and one day per task.' };
    }
    // Preserve Gemini function IDs and signed parts when returning tool observations.
    contents.push(message, { role: 'user', parts: [{
      functionResponse: { id: call.id, name: call.name, response: observation },
    }] });
  }
  throw new Error('Supervisor exceeded the action limit');
}
