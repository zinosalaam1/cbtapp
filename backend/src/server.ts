import dotenv from 'dotenv';
dotenv.config(); // 🔥 MUST BE FIRST

import app from './app';

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`CBT Backend v2 running on ${PORT}`);
});
