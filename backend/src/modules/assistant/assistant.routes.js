import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../../config/db.js';
import { authenticate } from '../../middleware/auth.js';
import { answerQuestion } from '../../services/rag/assistant.js';
import { knowledgeStatus } from '../../services/rag/knowledgeBase.js';
import { activeProvider } from '../../services/rag/llm.js';

const router = express.Router();

// 20 questions per minute per user (falls back to IP before auth runs)
const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: req => req.user?.id || req.ip,
  message: { error: 'Too many questions. Please wait a minute.' }
});

const chatSchema = z.object({
  question: z.string().trim().min(2, 'Question is too short').max(500, 'Question is too long (max 500 characters)'),
  history: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().max(2000)
  })).max(10).optional()
});

// POST /api/assistant/chat — { question, history? } → { answer, sources[], mode }
router.post('/chat', authenticate, chatLimiter, async (req, res, next) => {
  try {
    const parsed = chatSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0].message });

    await db.read();
    const result = await answerQuestion({
      question: parsed.data.question,
      history: parsed.data.history || [],
      data: db.data,
      userId: req.user.id
    });
    res.json(result);
  } catch (err) { next(err); }
});

// GET /api/assistant/status — what the assistant is running on
router.get('/status', authenticate, (req, res) => {
  res.json({ llm: activeProvider() || 'off (extractive answers)', knowledge: knowledgeStatus() });
});

export default router;
