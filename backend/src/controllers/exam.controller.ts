
import { pool } from '../database/connection';

export const getExams = async (_:any, res:any) => {
  const exams = await pool.query('SELECT id,title,duration_minutes FROM exams');
  res.json(exams.rows);
};

export const startExam = async (req:any, res:any) => {
  const exam = await pool.query(
    'SELECT duration_minutes FROM exams WHERE id=$1',[req.params.id]
  );
  res.json({
    startTime: Date.now(),
    duration: exam.rows[0].duration_minutes * 60
  });
};

export const submitExam = async (req:any, res:any) => {
  const { answers, startTime } = req.body;
  const examId = req.params.id;

  const exam = await pool.query(
    'SELECT duration_minutes FROM exams WHERE id=$1',[examId]
  );

  const allowedMs = exam.rows[0].duration_minutes * 60 * 1000;
  if (Date.now() - startTime > allowedMs)
    return res.status(403).json({ message: 'Time up' });

  let score = 0;
  const questions = await pool.query(
    'SELECT * FROM questions WHERE exam_id=$1',[examId]
  );

  questions.rows.forEach((q:any) => {
    if (answers[q.id] === q.correct_option) score++;
  });

  await pool.query(
    'INSERT INTO results(user_id, exam_id, score, total) VALUES($1,$2,$3,$4)',
    [req.user.id, examId, score, questions.rows.length]
  );

  res.json({ score, total: questions.rows.length });
};
