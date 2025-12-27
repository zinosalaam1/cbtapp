
import { Router } from 'express';
import { getExams, startExam, submitExam } from '../controllers/exam.controller';
import { auth } from '../middleware/auth.middleware';

const router = Router();
router.get('/', auth, getExams);
router.get('/:id/start', auth, startExam);
router.post('/:id/submit', auth, submitExam);
export default router;
