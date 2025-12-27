
import { Router } from 'express';
import { createExam, addQuestion } from '../controllers/admin.controller';
import { auth, adminOnly } from '../middleware/auth.middleware';

const router = Router();
router.post('/exam', auth, adminOnly, createExam);
router.post('/question', auth, adminOnly, addQuestion);
export default router;
