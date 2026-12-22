import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import connectToDatabase from './lib/mongodb';
import chatRoutes from './routes/chat';
import authRoutes from './routes/auth';
import goalsRoutes from './routes/goals';
import roadmapsRoutes from './routes/roadmaps';



const app = express();
const PORT = process.env.PORT || 4000;

// ── Middleware ────────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json());

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/chat', chatRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/goals', goalsRoutes);
app.use('/api/roadmaps', roadmapsRoutes);

// ── Start ─────────────────────────────────────────────────────────────────────
async function main() {
  try {
    await connectToDatabase();
    console.log('✅ Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`🚀 LifeOS Backend running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Failed to connect to MongoDB:', error);
    process.exit(1);
  }
}

export { app };
if (require.main === module) main();
