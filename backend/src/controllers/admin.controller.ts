
import { pool } from '../database/connection';

export const createExam = async (req:any, res:any) => {
  const { title, duration_minutes } = req.body;
  const exam = await pool.query(
    'INSERT INTO exams(title,duration_minutes) VALUES($1,$2) RETURNING *',
    [title, duration_minutes]
  );
  res.json(exam.rows[0]);
};

export const addQuestion = async (req:any, res:any) => {
  const { exam_id, question, a,b,c,d,correct } = req.body;
  await pool.query(
    `INSERT INTO questions
     (exam_id,question,option_a,option_b,option_c,option_d,correct_option)
     VALUES($1,$2,$3,$4,$5,$6,$7)`,
    [exam_id,question,a,b,c,d,correct]
  );
  res.json({ success:true });
};
