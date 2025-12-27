
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.routes';
import examRoutes from './routes/exam.routes';
import adminRoutes from './routes/admin.routes';
import resultRoutes from './routes/result.routes';

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/exams', examRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/results', resultRoutes);

export default app;
