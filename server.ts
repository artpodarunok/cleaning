import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const ALLOWED_ASPECT_RATIOS = new Set(['1:1', '4:3', '16:9', '3:4']);

function getImageBetaClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: 'v1beta',
    httpOptions: {
      timeout: 300_000,
      headers: { 'User-Agent': 'aistudio-build' },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    const hasKey = Boolean(
      process.env.GEMINI_API_KEY?.trim() &&
        process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
    );
    res.json({ ok: true, studioAiConfigured: hasKey });
  });

  // Server-side Nano Banana 3 layered SVG generation (v1beta, single-turn svg_layering)
  app.post('/api/studio/generate-svg', async (req: Request, res: Response) => {
    try {
      const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
      const rawAspect =
        typeof req.body?.aspectRatio === 'string' ? req.body.aspectRatio.trim() : '1:1';
      const aspectRatio = ALLOWED_ASPECT_RATIOS.has(rawAspect) ? rawAspect : '1:1';

      if (rawPrompt.length < 4 || rawPrompt.length > 600) {
        res.status(400).json({
          error: 'Please enter a graphic prompt between 4 and 600 characters.',
        });
        return;
      }

      const imageBetaAi = getImageBetaClient();
      if (!imageBetaAi) {
        res.status(402).json({
          code: 'PAID_KEY_REQUIRED',
          error:
            'A billing-enabled Gemini API key is required for Nano Banana 3 layered SVG generation. You can attach one in Settings > Secrets, or edit any of the included DCL House Cleaning Services layered SVG templates right now.',
        });
        return;
      }

      const styledPrompt = [
        'Create a clean, crisp, editable layered vector graphic SVG for the DCL House Cleaning Services commercial & residential cleaning brand.',
        'Organize visual elements into clearly named <g id="..."> semantic layers (background, shapes, icons, typography, accents).',
        'Use refined architectural geometry and flat editorial fills matching the palette #003A26 (forest green), #06A054 (emerald), #B5F534 (lime accent), #E6F3E3 (mint), #0B1E1B (charcoal), and #FFFFFF (white).',
        'Keep editable <text> elements clean and legible.',
        `Subject: ${rawPrompt}`,
      ].join(' ');

      const interaction = await imageBetaAi.interactions.create({
        model: 'gemini-nano-banana-3',
        input: styledPrompt,
        response_format: {
          type: 'image',
          aspect_ratio: aspectRatio as '1:1' | '4:3' | '16:9' | '3:4',
        },
        generation_config: {
          image_config: { task: 'svg_layering' },
          thinking_level: 'medium',
        },
        store: false,
      });

      let svgMarkup = '';
      let previewDataUrl = '';

      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'image' && block.data) {
              if (block.mime_type === 'image/svg+xml') {
                svgMarkup = Buffer.from(block.data, 'base64').toString('utf-8');
              } else if (block.mime_type && block.mime_type.startsWith('image/')) {
                previewDataUrl = `data:${block.mime_type};base64,${block.data}`;
              }
            }
          }
        }
      }

      if (!svgMarkup && interaction.output_image?.data) {
        if (interaction.output_image.mime_type === 'image/svg+xml') {
          svgMarkup = Buffer.from(interaction.output_image.data, 'base64').toString('utf-8');
        }
      }

      if (!svgMarkup) {
        res.status(502).json({
          error: `The image model did not return a layered SVG asset (status: ${
            interaction.status ?? 'unknown'
          }).`,
          previewDataUrl: previewDataUrl || undefined,
        });
        return;
      }

      res.json({
        svg: svgMarkup,
        previewDataUrl: previewDataUrl || undefined,
        aspectRatio,
        model: 'gemini-nano-banana-3',
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      const status =
        message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')
          ? 403
          : message.includes('RESOURCE_EXHAUSTED') || message.includes('429')
          ? 429
          : 500;

      let userMessage = 'Failed to generate layered SVG graphic.';
      if (status === 403) {
        userMessage =
          'Your Gemini API key was rejected or lacks permission. Please verify it in Settings > Secrets.';
      } else if (status === 429) {
        userMessage =
          'Rate limit or quota reached for Nano Banana 3. A billing-enabled paid API key in Settings > Secrets increases quota.';
      } else {
        userMessage = message;
      }

      console.error('[studio/generate-svg] Error:', message);
      res.status(status).json({ error: userMessage });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      if (req.path.startsWith('/api/')) {
        res.status(404).json({ error: 'API route not found' });
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DCL House Cleaning Services server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
