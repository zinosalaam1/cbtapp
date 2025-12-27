
import { Router } from 'express';
import { myResults } from '../controllers/result.controller';
import { auth } from '../middleware/auth.middleware';

const router = Router();
router.get('/me', auth, myResults);
export default router;
