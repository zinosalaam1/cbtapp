
import { pool } from '../database/connection';

export const myResults = async (req:any, res:any) => {
  const results = await pool.query(
    'SELECT * FROM results WHERE user_id=$1',[req.user.id]
  );
  res.json(results.rows);
};
