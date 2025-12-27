import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { toast } from 'sonner';
import {
  Plus,
  Trash2,
  Edit,
  Save,
  FileQuestion,
  BookOpen,
  Users,
  Eye,
  EyeOff,
  CheckCircle,
  XCircle,
  LogOut
} from 'lucide-react';
import { projectId, publicAnonKey } from '../../../utils/supabase/info';
import { Badge } from './ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Checkbox } from './ui/checkbox';

interface AdminDashboardProps {
  user: any;
  accessToken: string;
  onLogout: () => void;
}

export function AdminDashboard({ user, accessToken, onLogout }: AdminDashboardProps) {
  const [questions, setQuestions] = useState<any[]>([]);
  const [exams, setExams] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const [newQuestion, setNewQuestion] = useState({
    question: '',
    options: ['', '', '', ''],
    correctAnswer: '',
    subject: '',
    difficulty: 'medium',
    points: 1
  });

  const [newExam, setNewExam] = useState({
    title: '',
    description: '',
    questionIds: [] as string[],
    duration: 60,
    passingScore: 60
  });

  useEffect(() => {
    fetchQuestions();
    fetchExams();
    fetchSubmissions();
  }, []);

  const fetchQuestions = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b7b6f8ad/questions`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );
      const data = await response.json();
      if (response.ok) {
        setQuestions(data.questions || []);
      }
    } catch (error: any) {
      console.error('Error fetching questions:', error);
    }
  };

  const fetchExams = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b7b6f8ad/exams/all`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );
      const data = await response.json();
      if (response.ok) {
        setExams(data.exams || []);
      }
    } catch (error: any) {
      console.error('Error fetching exams:', error);
    }
  };

  const fetchSubmissions = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b7b6f8ad/submissions`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );
      const data = await response.json();
      if (response.ok) {
        setSubmissions(data.submissions || []);
      }
    } catch (error: any) {
      console.error('Error fetching submissions:', error);
    }
  };

  const handleCreateQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b7b6f8ad/questions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`
          },
          body: JSON.stringify(newQuestion)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || 'Failed to create question');
        return;
      }

      toast.success('Question created successfully!');
      setNewQuestion({
        question: '',
        options: ['', '', '', ''],
        correctAnswer: '',
        subject: '',
        difficulty: 'medium',
        points: 1
      });
      fetchQuestions();
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteQuestion = async (id: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b7b6f8ad/questions/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      if (response.ok) {
        toast.success('Question deleted successfully!');
        fetchQuestions();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to delete question');
      }
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    }
  };

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b7b6f8ad/exams`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`
          },
          body: JSON.stringify(newExam)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || 'Failed to create exam');
        return;
      }

      toast.success('Exam created successfully!');
      setNewExam({
        title: '',
        description: '',
        questionIds: [],
        duration: 60,
        passingScore: 60
      });
      fetchExams();
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTogglePublish = async (examId: string, currentStatus: boolean) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b7b6f8ad/exams/${examId}/publish`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`
          },
          body: JSON.stringify({ published: !currentStatus })
        }
      );

      if (response.ok) {
        toast.success(`Exam ${!currentStatus ? 'published' : 'unpublished'} successfully!`);
        fetchExams();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to update exam');
      }
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    }
  };

  const handleDeleteExam = async (id: string) => {
    if (!confirm('Are you sure you want to delete this exam?')) return;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b7b6f8ad/exams/${id}`,
        {
          method: 'DELETE',
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      if (response.ok) {
        toast.success('Exam deleted successfully!');
        fetchExams();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to delete exam');
      }
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-md border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-purple-600 to-blue-600 bg-clip-text text-transparent">
              Admin Dashboard
            </h1>
            <p className="text-sm text-gray-600">Welcome, {user.name}</p>
          </div>
          <Button onClick={onLogout} variant="outline">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Questions</CardTitle>
              <FileQuestion className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{questions.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Exams</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{exams.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Submissions</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{submissions.length}</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="questions" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="questions">Questions</TabsTrigger>
            <TabsTrigger value="exams">Exams</TabsTrigger>
            <TabsTrigger value="submissions">Submissions</TabsTrigger>
          </TabsList>

          {/* Questions Tab */}
          <TabsContent value="questions" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Create New Question</CardTitle>
                <CardDescription>Add questions to your question bank</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateQuestion} className="space-y-4">
                  <div>
                    <Label>Question Text</Label>
                    <Textarea
                      placeholder="Enter your question here..."
                      value={newQuestion.question}
                      onChange={(e) => setNewQuestion({ ...newQuestion, question: e.target.value })}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {newQuestion.options.map((option, index) => (
                      <div key={index}>
                        <Label>Option {index + 1}</Label>
                        <Input
                          placeholder={`Option ${index + 1}`}
                          value={option}
                          onChange={(e) => {
                            const newOptions = [...newQuestion.options];
                            newOptions[index] = e.target.value;
                            setNewQuestion({ ...newQuestion, options: newOptions });
                          }}
                          required
                        />
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label>Correct Answer</Label>
                      <Select
                        value={newQuestion.correctAnswer}
                        onValueChange={(value) => setNewQuestion({ ...newQuestion, correctAnswer: value })}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select correct answer" />
                        </SelectTrigger>
                        <SelectContent>
                          {newQuestion.options.map((option, index) => (
                            <SelectItem key={index} value={option} disabled={!option}>
                              Option {index + 1}: {option || '(empty)'}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Subject</Label>
                      <Input
                        placeholder="e.g., Mathematics, Science"
                        value={newQuestion.subject}
                        onChange={(e) => setNewQuestion({ ...newQuestion, subject: e.target.value })}
                        required
                      />
                    </div>

                    <div>
                      <Label>Difficulty</Label>
                      <Select
                        value={newQuestion.difficulty}
                        onValueChange={(value) => setNewQuestion({ ...newQuestion, difficulty: value })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="easy">Easy</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="hard">Hard</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button type="submit" disabled={isLoading}>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Question
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Question Bank ({questions.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {questions.map((q) => (
                    <div key={q.id} className="border rounded-lg p-4 space-y-2">
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <p className="font-medium">{q.question}</p>
                          <div className="mt-2 space-y-1">
                            {q.options.map((option: string, index: number) => (
                              <div key={index} className="flex items-center gap-2 text-sm">
                                {option === q.correctAnswer ? (
                                  <CheckCircle className="w-4 h-4 text-green-600" />
                                ) : (
                                  <XCircle className="w-4 h-4 text-gray-300" />
                                )}
                                <span className={option === q.correctAnswer ? 'font-medium text-green-600' : ''}>
                                  {option}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteQuestion(q.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </Button>
                      </div>
                      <div className="flex gap-2">
                        <Badge variant="outline">{q.subject}</Badge>
                        <Badge variant="secondary">{q.difficulty}</Badge>
                        <Badge>{q.points} point{q.points !== 1 ? 's' : ''}</Badge>
                      </div>
                    </div>
                  ))}
                  {questions.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No questions yet. Create your first question!</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Exams Tab */}
          <TabsContent value="exams" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Create New Exam</CardTitle>
                <CardDescription>Combine questions into an exam</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleCreateExam} className="space-y-4">
                  <div>
                    <Label>Exam Title</Label>
                    <Input
                      placeholder="e.g., Final Examination - Mathematics"
                      value={newExam.title}
                      onChange={(e) => setNewExam({ ...newExam, title: e.target.value })}
                      required
                    />
                  </div>

                  <div>
                    <Label>Description (Optional)</Label>
                    <Textarea
                      placeholder="Exam instructions and details..."
                      value={newExam.description}
                      onChange={(e) => setNewExam({ ...newExam, description: e.target.value })}
                    />
                  </div>

                  <div>
                    <Label>Select Questions</Label>
                    <div className="mt-2 max-h-64 overflow-y-auto border rounded-lg p-4 space-y-2">
                      {questions.map((q) => (
                        <div key={q.id} className="flex items-start space-x-2">
                          <Checkbox
                            id={`question-${q.id}`}
                            checked={newExam.questionIds.includes(q.id)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                setNewExam({ ...newExam, questionIds: [...newExam.questionIds, q.id] });
                              } else {
                                setNewExam({
                                  ...newExam,
                                  questionIds: newExam.questionIds.filter((id) => id !== q.id)
                                });
                              }
                            }}
                          />
                          <label htmlFor={`question-${q.id}`} className="text-sm cursor-pointer flex-1">
                            <span className="font-medium">{q.question}</span>
                            <div className="flex gap-1 mt-1">
                              <Badge variant="outline" className="text-xs">{q.subject}</Badge>
                            </div>
                          </label>
                        </div>
                      ))}
                      {questions.length === 0 && (
                        <p className="text-center text-gray-500">No questions available. Create some first!</p>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mt-2">
                      {newExam.questionIds.length} question{newExam.questionIds.length !== 1 ? 's' : ''} selected
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Duration (minutes)</Label>
                      <Input
                        type="number"
                        min="1"
                        value={newExam.duration}
                        onChange={(e) => setNewExam({ ...newExam, duration: parseInt(e.target.value) })}
                        required
                      />
                    </div>

                    <div>
                      <Label>Passing Score (%)</Label>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        value={newExam.passingScore}
                        onChange={(e) => setNewExam({ ...newExam, passingScore: parseInt(e.target.value) })}
                        required
                      />
                    </div>
                  </div>

                  <Button type="submit" disabled={isLoading || newExam.questionIds.length === 0}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Exam
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>All Exams ({exams.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {exams.map((exam) => (
                    <div key={exam.id} className="border rounded-lg p-4">
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="font-semibold text-lg">{exam.title}</h3>
                          <p className="text-sm text-gray-600">{exam.description}</p>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant={exam.published ? 'secondary' : 'default'}
                            onClick={() => handleTogglePublish(exam.id, exam.published)}
                          >
                            {exam.published ? (
                              <>
                                <EyeOff className="w-4 h-4 mr-2" />
                                Unpublish
                              </>
                            ) : (
                              <>
                                <Eye className="w-4 h-4 mr-2" />
                                Publish
                              </>
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteExam(exam.id)}
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </Button>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Badge variant={exam.published ? 'default' : 'secondary'}>
                          {exam.published ? 'Published' : 'Draft'}
                        </Badge>
                        <Badge variant="outline">{exam.questionIds?.length || 0} Questions</Badge>
                        <Badge variant="outline">{exam.duration} minutes</Badge>
                        <Badge variant="outline">Pass: {exam.passingScore}%</Badge>
                      </div>
                    </div>
                  ))}
                  {exams.length === 0 && (
                    <p className="text-center text-gray-500 py-8">No exams yet. Create your first exam!</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Submissions Tab */}
          <TabsContent value="submissions">
            <Card>
              <CardHeader>
                <CardTitle>All Submissions ({submissions.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Exam</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {submissions.map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell className="font-medium">{sub.userEmail}</TableCell>
                        <TableCell>{sub.examTitle}</TableCell>
                        <TableCell>
                          {sub.totalScore}/{sub.maxScore} ({sub.percentage}%)
                        </TableCell>
                        <TableCell>
                          <Badge variant={sub.passed ? 'default' : 'destructive'}>
                            {sub.passed ? 'Passed' : 'Failed'}
                          </Badge>
                        </TableCell>
                        <TableCell>{new Date(sub.submittedAt).toLocaleString()}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {submissions.length === 0 && (
                  <p className="text-center text-gray-500 py-8">No submissions yet.</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
