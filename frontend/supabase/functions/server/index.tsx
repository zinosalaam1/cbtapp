import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";
import { createClient } from "npm:@supabase/supabase-js@2";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Supabase client for admin operations
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
);

// Middleware to verify authentication
async function verifyAuth(c: any, next: any) {
  const accessToken = c.req.header('Authorization')?.split(' ')[1];
  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  
  if (!user || error) {
    return c.json({ error: 'Unauthorized: Please log in to access this resource' }, 401);
  }
  
  c.set('userId', user.id);
  c.set('userEmail', user.email);
  c.set('userRole', user.user_metadata?.role || 'student');
  await next();
}

// Middleware to verify admin role
async function verifyAdmin(c: any, next: any) {
  const userRole = c.get('userRole');
  if (userRole !== 'admin') {
    return c.json({ error: 'Forbidden: Admin access required' }, 403);
  }
  await next();
}

// Health check endpoint
app.get("/make-server-b7b6f8ad/health", (c) => {
  return c.json({ status: "ok" });
});

// ====== AUTHENTICATION ROUTES ======

// Sign up route
app.post("/make-server-b7b6f8ad/signup", async (c) => {
  try {
    const { email, password, name, role = 'student' } = await c.req.json();
    
    if (!email || !password || !name) {
      return c.json({ error: 'Email, password, and name are required' }, 400);
    }
    
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { name, role },
      // Automatically confirm the user's email since an email server hasn't been configured.
      email_confirm: true
    });
    
    if (error) {
      console.log(`Signup error for ${email}: ${error.message}`);
      return c.json({ error: `Signup failed: ${error.message}` }, 400);
    }
    
    return c.json({ 
      message: 'User created successfully', 
      user: { id: data.user.id, email: data.user.email, role: data.user.user_metadata.role }
    });
  } catch (error: any) {
    console.log(`Signup error: ${error.message}`);
    return c.json({ error: `Signup failed: ${error.message}` }, 500);
  }
});

// ====== QUESTION MANAGEMENT ROUTES (Admin only) ======

// Create a question
app.post("/make-server-b7b6f8ad/questions", verifyAuth, verifyAdmin, async (c) => {
  try {
    const userId = c.get('userId');
    const questionData = await c.req.json();
    
    const { question, options, correctAnswer, subject, difficulty, points = 1 } = questionData;
    
    if (!question || !options || !correctAnswer || !subject) {
      return c.json({ error: 'Question, options, correct answer, and subject are required' }, 400);
    }
    
    const questionId = crypto.randomUUID();
    const questionObj = {
      id: questionId,
      question,
      options,
      correctAnswer,
      subject,
      difficulty: difficulty || 'medium',
      points,
      createdBy: userId,
      createdAt: new Date().toISOString()
    };
    
    await kv.set(`question:${questionId}`, questionObj);
    
    // Also add to subject index
    const subjectQuestions = await kv.get(`subject:${subject}:questions`) || [];
    subjectQuestions.push(questionId);
    await kv.set(`subject:${subject}:questions`, subjectQuestions);
    
    return c.json({ message: 'Question created successfully', question: questionObj });
  } catch (error: any) {
    console.log(`Error creating question: ${error.message}`);
    return c.json({ error: `Failed to create question: ${error.message}` }, 500);
  }
});

// Get all questions (Admin only)
app.get("/make-server-b7b6f8ad/questions", verifyAuth, verifyAdmin, async (c) => {
  try {
    const questions = await kv.getByPrefix('question:');
    return c.json({ questions });
  } catch (error: any) {
    console.log(`Error fetching questions: ${error.message}`);
    return c.json({ error: `Failed to fetch questions: ${error.message}` }, 500);
  }
});

// Delete a question (Admin only)
app.delete("/make-server-b7b6f8ad/questions/:id", verifyAuth, verifyAdmin, async (c) => {
  try {
    const questionId = c.req.param('id');
    const question = await kv.get(`question:${questionId}`);
    
    if (!question) {
      return c.json({ error: 'Question not found' }, 404);
    }
    
    // Remove from subject index
    const subjectQuestions = await kv.get(`subject:${question.subject}:questions`) || [];
    const updatedQuestions = subjectQuestions.filter((id: string) => id !== questionId);
    await kv.set(`subject:${question.subject}:questions`, updatedQuestions);
    
    // Delete question
    await kv.del(`question:${questionId}`);
    
    return c.json({ message: 'Question deleted successfully' });
  } catch (error: any) {
    console.log(`Error deleting question: ${error.message}`);
    return c.json({ error: `Failed to delete question: ${error.message}` }, 500);
  }
});

// ====== EXAM MANAGEMENT ROUTES (Admin only) ======

// Create an exam
app.post("/make-server-b7b6f8ad/exams", verifyAuth, verifyAdmin, async (c) => {
  try {
    const userId = c.get('userId');
    const examData = await c.req.json();
    
    const { title, description, questionIds, duration, passingScore } = examData;
    
    if (!title || !questionIds || questionIds.length === 0 || !duration) {
      return c.json({ error: 'Title, question IDs, and duration are required' }, 400);
    }
    
    const examId = crypto.randomUUID();
    const examObj = {
      id: examId,
      title,
      description: description || '',
      questionIds,
      duration,
      passingScore: passingScore || 60,
      createdBy: userId,
      createdAt: new Date().toISOString(),
      published: false
    };
    
    await kv.set(`exam:${examId}`, examObj);
    
    return c.json({ message: 'Exam created successfully', exam: examObj });
  } catch (error: any) {
    console.log(`Error creating exam: ${error.message}`);
    return c.json({ error: `Failed to create exam: ${error.message}` }, 500);
  }
});

// Get all exams (Admin)
app.get("/make-server-b7b6f8ad/exams/all", verifyAuth, verifyAdmin, async (c) => {
  try {
    const exams = await kv.getByPrefix('exam:');
    return c.json({ exams });
  } catch (error: any) {
    console.log(`Error fetching exams: ${error.message}`);
    return c.json({ error: `Failed to fetch exams: ${error.message}` }, 500);
  }
});

// Get published exams (Students)
app.get("/make-server-b7b6f8ad/exams", verifyAuth, async (c) => {
  try {
    const allExams = await kv.getByPrefix('exam:');
    const publishedExams = allExams.filter((exam: any) => exam.published);
    
    // Remove correct answers from questions for students
    const examsWithoutAnswers = publishedExams.map((exam: any) => ({
      ...exam,
      questions: exam.questionIds ? exam.questionIds.length : 0
    }));
    
    return c.json({ exams: examsWithoutAnswers });
  } catch (error: any) {
    console.log(`Error fetching published exams: ${error.message}`);
    return c.json({ error: `Failed to fetch exams: ${error.message}` }, 500);
  }
});

// Publish/unpublish exam (Admin only)
app.patch("/make-server-b7b6f8ad/exams/:id/publish", verifyAuth, verifyAdmin, async (c) => {
  try {
    const examId = c.req.param('id');
    const { published } = await c.req.json();
    
    const exam = await kv.get(`exam:${examId}`);
    if (!exam) {
      return c.json({ error: 'Exam not found' }, 404);
    }
    
    exam.published = published;
    await kv.set(`exam:${examId}`, exam);
    
    return c.json({ message: `Exam ${published ? 'published' : 'unpublished'} successfully`, exam });
  } catch (error: any) {
    console.log(`Error publishing exam: ${error.message}`);
    return c.json({ error: `Failed to publish exam: ${error.message}` }, 500);
  }
});

// Delete exam (Admin only)
app.delete("/make-server-b7b6f8ad/exams/:id", verifyAuth, verifyAdmin, async (c) => {
  try {
    const examId = c.req.param('id');
    await kv.del(`exam:${examId}`);
    
    return c.json({ message: 'Exam deleted successfully' });
  } catch (error: any) {
    console.log(`Error deleting exam: ${error.message}`);
    return c.json({ error: `Failed to delete exam: ${error.message}` }, 500);
  }
});

// Get exam with questions (For taking exam)
app.get("/make-server-b7b6f8ad/exams/:id/take", verifyAuth, async (c) => {
  try {
    const examId = c.req.param('id');
    const exam = await kv.get(`exam:${examId}`);
    
    if (!exam) {
      return c.json({ error: 'Exam not found' }, 404);
    }
    
    if (!exam.published) {
      return c.json({ error: 'Exam is not published' }, 403);
    }
    
    // Fetch questions
    const questions = await kv.mget(exam.questionIds.map((id: string) => `question:${id}`));
    
    // Remove correct answers from questions
    const questionsWithoutAnswers = questions.map((q: any) => {
      const { correctAnswer, ...questionWithoutAnswer } = q;
      return questionWithoutAnswer;
    });
    
    return c.json({ 
      exam: {
        ...exam,
        questions: questionsWithoutAnswers
      }
    });
  } catch (error: any) {
    console.log(`Error fetching exam for taking: ${error.message}`);
    return c.json({ error: `Failed to fetch exam: ${error.message}` }, 500);
  }
});

// ====== SUBMISSION ROUTES ======

// Submit exam
app.post("/make-server-b7b6f8ad/submissions", verifyAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const userEmail = c.get('userEmail');
    const { examId, answers, timeSpent } = await c.req.json();
    
    if (!examId || !answers) {
      return c.json({ error: 'Exam ID and answers are required' }, 400);
    }
    
    const exam = await kv.get(`exam:${examId}`);
    if (!exam) {
      return c.json({ error: 'Exam not found' }, 404);
    }
    
    // Fetch questions to calculate score
    const questions = await kv.mget(exam.questionIds.map((id: string) => `question:${id}`));
    
    let totalScore = 0;
    let maxScore = 0;
    const results: any[] = [];
    
    questions.forEach((question: any) => {
      maxScore += question.points;
      const userAnswer = answers[question.id];
      const isCorrect = userAnswer === question.correctAnswer;
      
      if (isCorrect) {
        totalScore += question.points;
      }
      
      results.push({
        questionId: question.id,
        userAnswer,
        correctAnswer: question.correctAnswer,
        isCorrect,
        points: question.points,
        earned: isCorrect ? question.points : 0
      });
    });
    
    const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
    const passed = percentage >= exam.passingScore;
    
    const submissionId = crypto.randomUUID();
    const submission = {
      id: submissionId,
      userId,
      userEmail,
      examId,
      examTitle: exam.title,
      answers,
      results,
      totalScore,
      maxScore,
      percentage: percentage.toFixed(2),
      passed,
      timeSpent: timeSpent || 0,
      submittedAt: new Date().toISOString()
    };
    
    await kv.set(`submission:${submissionId}`, submission);
    
    // Also index by user
    const userSubmissions = await kv.get(`user:${userId}:submissions`) || [];
    userSubmissions.push(submissionId);
    await kv.set(`user:${userId}:submissions`, userSubmissions);
    
    return c.json({ 
      message: 'Exam submitted successfully', 
      submission: {
        id: submissionId,
        totalScore,
        maxScore,
        percentage: percentage.toFixed(2),
        passed
      }
    });
  } catch (error: any) {
    console.log(`Error submitting exam: ${error.message}`);
    return c.json({ error: `Failed to submit exam: ${error.message}` }, 500);
  }
});

// Get user's submissions
app.get("/make-server-b7b6f8ad/submissions/my", verifyAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const submissionIds = await kv.get(`user:${userId}:submissions`) || [];
    const submissions = await kv.mget(submissionIds.map((id: string) => `submission:${id}`));
    
    // Sort by date (newest first)
    submissions.sort((a: any, b: any) => 
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
    
    return c.json({ submissions });
  } catch (error: any) {
    console.log(`Error fetching user submissions: ${error.message}`);
    return c.json({ error: `Failed to fetch submissions: ${error.message}` }, 500);
  }
});

// Get specific submission details
app.get("/make-server-b7b6f8ad/submissions/:id", verifyAuth, async (c) => {
  try {
    const userId = c.get('userId');
    const userRole = c.get('userRole');
    const submissionId = c.req.param('id');
    
    const submission = await kv.get(`submission:${submissionId}`);
    
    if (!submission) {
      return c.json({ error: 'Submission not found' }, 404);
    }
    
    // Only allow owner or admin to view
    if (submission.userId !== userId && userRole !== 'admin') {
      return c.json({ error: 'Forbidden: You can only view your own submissions' }, 403);
    }
    
    return c.json({ submission });
  } catch (error: any) {
    console.log(`Error fetching submission: ${error.message}`);
    return c.json({ error: `Failed to fetch submission: ${error.message}` }, 500);
  }
});

// Get all submissions (Admin only)
app.get("/make-server-b7b6f8ad/submissions", verifyAuth, verifyAdmin, async (c) => {
  try {
    const submissions = await kv.getByPrefix('submission:');
    
    // Sort by date (newest first)
    submissions.sort((a: any, b: any) => 
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );
    
    return c.json({ submissions });
  } catch (error: any) {
    console.log(`Error fetching all submissions: ${error.message}`);
    return c.json({ error: `Failed to fetch submissions: ${error.message}` }, 500);
  }
});

Deno.serve(app.fetch);