import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

function createAiClient() {
  return new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const retryable = status === 429 || (status !== undefined && status >= 500);
      if (!retryable || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 600 * attempt));
    }
  }
  throw lastError;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const errorObj = err as { status?: number; message?: string };
  const status = errorObj?.status || 500;
  const rawMessage = errorObj?.message || 'Unable to reach analysis service.';

  if (status === 403 || rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      message: 'API key validation failed. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (status === 429 || rawMessage.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Rate limit reached for the current API quota. Please wait a moment and try again.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: rawMessage,
  };
}

const ANALYSIS_SCHEMA = {
  type: 'object',
  properties: {
    title: {
      type: 'string',
      description: 'Short, natural editorial title summarizing the decision (5-10 words).',
    },
    summary: {
      type: 'string',
      description: '2-3 crisp sentences framing the core tension and what separates the options.',
    },
    tiebreakerQuestion: {
      type: 'string',
      description: 'One penetrating question the decision-maker should answer to break the tie.',
    },
    options: {
      type: 'array',
      description: '2 to 4 concrete options or paths being weighed.',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Short identifier like opt-1, opt-2.' },
          name: { type: 'string', description: 'Concise option name.' },
          tagline: { type: 'string', description: 'Brief 1-sentence characterization of this path.' },
          pros: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                text: { type: 'string', description: 'Concise headline for this pro (under 14 words).' },
                impact: { type: 'string', enum: ['High', 'Medium', 'Low'] },
                rationale: { type: 'string', description: '1-2 sentences explaining why this matters.' },
              },
              required: ['id', 'text', 'impact', 'rationale'],
            },
          },
          cons: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                id: { type: 'string' },
                text: { type: 'string', description: 'Concise headline for this con (under 14 words).' },
                impact: { type: 'string', enum: ['High', 'Medium', 'Low'] },
                rationale: { type: 'string', description: '1-2 sentences explaining the trade-off or risk.' },
              },
              required: ['id', 'text', 'impact', 'rationale'],
            },
          },
          swot: {
            type: 'object',
            properties: {
              strengths: {
                type: 'array',
                items: { type: 'string' },
                description: '3-4 internal advantages of choosing this option.',
              },
              weaknesses: {
                type: 'array',
                items: { type: 'string' },
                description: '3-4 internal limitations or vulnerabilities of this option.',
              },
              opportunities: {
                type: 'array',
                items: { type: 'string' },
                description: '3-4 external upsides or second-order doors this option opens.',
              },
              threats: {
                type: 'array',
                items: { type: 'string' },
                description: '3-4 external risks, market shifts, or failure modes.',
              },
            },
            required: ['strengths', 'weaknesses', 'opportunities', 'threats'],
          },
        },
        required: ['id', 'name', 'tagline', 'pros', 'cons', 'swot'],
      },
    },
    criteria: {
      type: 'array',
      description: '4 to 6 distinct evaluation criteria for the side-by-side comparison table.',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          name: { type: 'string', description: 'Short criterion name (2-4 words).' },
          description: { type: 'string', description: 'Brief 1-line explanation of what this measures.' },
          defaultWeight: {
            type: 'integer',
            description: 'Priority weight from 1 (minor) to 5 (critical), aligned with user priorities.',
          },
          cells: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                optionId: { type: 'string', description: 'Must match one of the option ids.' },
                score: {
                  type: 'integer',
                  description: 'Objective score from 1 (weakest) to 10 (strongest) on this criterion.',
                },
                summary: {
                  type: 'string',
                  description: 'Concise 1-sentence justification for how this option performs on this criterion.',
                },
              },
              required: ['optionId', 'score', 'summary'],
            },
          },
        },
        required: ['id', 'name', 'description', 'defaultWeight', 'cells'],
      },
    },
  },
  required: ['title', 'summary', 'tiebreakerQuestion', 'options', 'criteria'],
};

const FOLLOWUP_SCHEMA = {
  type: 'object',
  properties: {
    answer: {
      type: 'string',
      description: 'Clear, direct, balanced analysis answering the follow-up question in 2-4 sentences.',
    },
    decisiveTakeaway: {
      type: 'string',
      description: 'One-sentence practical takeaway that helps break the tie.',
    },
  },
  required: ['answer', 'decisiveTakeaway'],
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
        return;
      }

      const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const rawOptions: string[] = Array.isArray(req.body?.options)
        ? req.body.options
            .filter((item: unknown): item is string => typeof item === 'string')
            .map((item: string) => item.trim())
            .filter(Boolean)
            .slice(0, 4)
        : [];
      const rawPriorities = typeof req.body?.priorities === 'string' ? req.body.priorities.trim() : '';

      if (!rawPrompt || rawPrompt.length < 5) {
        res.status(400).json({ error: 'Please describe the decision you are trying to make (at least 5 characters).' });
        return;
      }

      if (rawPrompt.length > 3000) {
        res.status(400).json({ error: 'Decision prompt must be under 3000 characters.' });
        return;
      }

      const userMessageParts = [
        `Decision to analyze: ${rawPrompt}`,
        rawOptions.length > 0
          ? `Explicit options to compare (${rawOptions.length}): ${rawOptions.map((o: string, i: number) => `Option ${i + 1}: ${o}`).join('; ')}`
          : 'No explicit options were listed—infer 2 to 3 realistic, distinct competing options (for a yes/no choice, compare doing it vs. not doing it or an alternative middle path).',
        rawPriorities
          ? `User priorities and constraints: ${rawPriorities}`
          : 'No explicit priorities specified—infer the most relevant evaluation criteria for this type of decision.',
      ];

      const ai = createAiClient();
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          input: userMessageParts.join('\n\n'),
          system_instruction:
            'You are a sharp, impartial decision analyst for The Tiebreaker. ' +
            'Your job is to clarify complex choices without taking lazy shortcuts or generic filler. ' +
            'Give balanced, concrete, realistic Pros & Cons (3-5 pros and 3-5 cons per option), ' +
            'an objective 4-6 row Comparison Table with 1-10 scores that actually differentiate the options, ' +
            'and a thoughtful 4-quadrant SWOT analysis for every option. ' +
            'Keep every option id consistent between options[] and criteria[].cells[].optionId. ' +
            'Clamp defaultWeight to 1..5 and score to 1..10.',
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: ANALYSIS_SCHEMA,
          },
          store: false,
        })
      );

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Received an empty response from the analysis model.' });
        return;
      }

      const parsed = JSON.parse(rawText);

      // Normalize IDs and numeric bounds defensively
      const options = Array.isArray(parsed.options)
        ? parsed.options.slice(0, 4).map((opt: any, idx: number) => {
            const optId = typeof opt.id === 'string' && opt.id ? opt.id : `opt-${idx + 1}`;
            return {
              id: optId,
              name: String(opt.name || `Option ${idx + 1}`),
              tagline: String(opt.tagline || ''),
              pros: Array.isArray(opt.pros)
                ? opt.pros.map((p: any, pIdx: number) => ({
                    id: String(p.id || `${optId}-pro-${pIdx + 1}`),
                    text: String(p.text || ''),
                    impact: p.impact === 'High' || p.impact === 'Medium' || p.impact === 'Low' ? p.impact : 'Medium',
                    rationale: String(p.rationale || ''),
                  }))
                : [],
              cons: Array.isArray(opt.cons)
                ? opt.cons.map((c: any, cIdx: number) => ({
                    id: String(c.id || `${optId}-con-${cIdx + 1}`),
                    text: String(c.text || ''),
                    impact: c.impact === 'High' || c.impact === 'Medium' || c.impact === 'Low' ? c.impact : 'Medium',
                    rationale: String(c.rationale || ''),
                  }))
                : [],
              swot: {
                strengths: Array.isArray(opt.swot?.strengths) ? opt.swot.strengths.map(String) : [],
                weaknesses: Array.isArray(opt.swot?.weaknesses) ? opt.swot.weaknesses.map(String) : [],
                opportunities: Array.isArray(opt.swot?.opportunities) ? opt.swot.opportunities.map(String) : [],
                threats: Array.isArray(opt.swot?.threats) ? opt.swot.threats.map(String) : [],
              },
            };
          })
        : [];

      const optionIds = options.map((o: { id: string }) => o.id);

      const criteria = Array.isArray(parsed.criteria)
        ? parsed.criteria.map((crit: any, cIdx: number) => {
            const critId = typeof crit.id === 'string' && crit.id ? crit.id : `crit-${cIdx + 1}`;
            const rawWeight = Number(crit.defaultWeight);
            const defaultWeight = Number.isFinite(rawWeight) ? Math.min(5, Math.max(1, Math.round(rawWeight))) : 3;
            const rawCells = Array.isArray(crit.cells) ? crit.cells : [];

            const cells = optionIds.map((optId: string, oIdx: number) => {
              const matched = rawCells.find((cell: any) => cell.optionId === optId) || rawCells[oIdx];
              const rawScore = Number(matched?.score);
              const score = Number.isFinite(rawScore) ? Math.min(10, Math.max(1, Math.round(rawScore))) : 5;
              return {
                optionId: optId,
                score,
                summary: String(matched?.summary || 'Balanced performance on this criterion.'),
              };
            });

            return {
              id: critId,
              name: String(crit.name || `Criterion ${cIdx + 1}`),
              description: String(crit.description || ''),
              defaultWeight,
              cells,
            };
          })
        : [];

      const weights: Record<string, number> = {};
      for (const crit of criteria) {
        weights[crit.id] = crit.defaultWeight;
      }

      res.json({
        title: String(parsed.title || 'Decision Analysis'),
        summary: String(parsed.summary || ''),
        tiebreakerQuestion: String(parsed.tiebreakerQuestion || ''),
        options,
        criteria,
        weights,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  app.post('/api/followup', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({ error: 'GEMINI_API_KEY is not configured on the server.' });
        return;
      }

      const decisionTitle = typeof req.body?.decisionTitle === 'string' ? req.body.decisionTitle.trim() : '';
      const decisionPrompt = typeof req.body?.decisionPrompt === 'string' ? req.body.decisionPrompt.trim() : '';
      const question = typeof req.body?.question === 'string' ? req.body.question.trim() : '';
      const options = Array.isArray(req.body?.options) ? req.body.options : [];

      if (!question || question.length < 3) {
        res.status(400).json({ error: 'Please enter a follow-up question or scenario.' });
        return;
      }

      const optionsText = options
        .map((o: any) => `- ${String(o.name || '')}: ${String(o.tagline || '')}`)
        .join('\n');

      const ai = createAiClient();
      const interaction = await withRetry(() =>
        ai.interactions.create({
          model: MODEL_NAME,
          input: `Decision: ${decisionTitle}\nOriginal Context: ${decisionPrompt}\nOptions:\n${optionsText}\n\nFollow-up question / stress test: ${question}`,
          system_instruction:
            'You are a candid decision strategist helping resolve a tie. ' +
            'Address the specific follow-up scenario or devil-advocate prompt directly and concisely, ' +
            'highlighting concrete trade-offs rather than vague advice.',
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: FOLLOWUP_SCHEMA,
          },
          store: false,
        })
      );

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'Received an empty response from the analysis model.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        answer: String(parsed.answer || ''),
        decisiveTakeaway: String(parsed.decisiveTakeaway || ''),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Tiebreaker server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
