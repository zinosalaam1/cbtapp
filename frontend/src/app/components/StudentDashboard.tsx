import { useState, useEffect } from 'react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { toast } from 'sonner';
import {
  BookOpen,
  Clock,
  CheckCircle,
  XCircle,
  Trophy,
  FileText,
  LogOut,
  ArrowRight,
  AlertCircle
} from 'lucide-react';
import { projectId } from '../../../utils/supabase/info';
import { Badge } from './ui/badge';
import { Progress } from './ui/progress';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Label } from './ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';

interface StudentDashboardProps {
  user: any;
  accessToken: string;
  onLogout: () => void;
}

export function StudentDashboard({ user, accessToken, onLogout }: StudentDashboardProps) {
  const [exams, setExams] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [currentExam, setCurrentExam] = useState<any>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [showResults, setShowResults] = useState(false);
  const [currentResult, setCurrentResult] = useState<any>(null);

  useEffect(() => {
    fetchExams();
    fetchSubmissions();
  }, []);

  useEffect(() => {
    if (currentExam && timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleSubmitExam();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [currentExam, timeLeft]);

  const fetchExams = async () => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b7b6f8ad/exams`,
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
        `https://${projectId}.supabase.co/functions/v1/make-server-b7b6f8ad/submissions/my`,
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

  const handleStartExam = async (examId: string) => {
    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b7b6f8ad/exams/${examId}/take`,
        {
          headers: {
            Authorization: `Bearer ${accessToken}`
          }
        }
      );

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || 'Failed to load exam');
        return;
      }

      setCurrentExam(data.exam);
      setTimeLeft(data.exam.duration * 60);
      setAnswers({});
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    }
  };

  const handleSubmitExam = async () => {
    if (Object.keys(answers).length === 0) {
      toast.error('Please answer at least one question before submitting');
      return;
    }

    if (!confirm('Are you sure you want to submit? You cannot change your answers after submission.')) {
      return;
    }

    const timeSpent = (currentExam.duration * 60) - timeLeft;

    try {
      const response = await fetch(
        `https://${projectId}.supabase.co/functions/v1/make-server-b7b6f8ad/submissions`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${accessToken}`
          },
          body: JSON.stringify({
            examId: currentExam.id,
            answers,
            timeSpent
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || 'Failed to submit exam');
        return;
      }

      toast.success('Exam submitted successfully!');
      setCurrentResult(data.submission);
      setShowResults(true);
      setCurrentExam(null);
      setAnswers({});
      fetchSubmissions();
    } catch (error: any) {
      toast.error(`Error: ${error.message}`);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getAnsweredCount = () => {
    return Object.keys(answers).length;
  };

  const getTotalQuestions = () => {
    return currentExam?.questions?.length || 0;
  };

  if (currentExam) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
        {/* Exam Header */}
        <div className="bg-white shadow-md border-b sticky top-0 z-10">
          <div className="container mx-auto px-4 py-4">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-xl font-bold">{currentExam.title}</h1>
                <p className="text-sm text-gray-600">
                  Question {getAnsweredCount()} of {getTotalQuestions()}
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Clock className={`w-5 h-5 ${timeLeft < 300 ? 'text-red-600' : 'text-blue-600'}`} />
                  <span className={`font-mono text-lg ${timeLeft < 300 ? 'text-red-600 font-bold' : ''}`}>
                    {formatTime(timeLeft)}
                  </span>
                </div>
                <Button onClick={handleSubmitExam} disabled={getAnsweredCount() === 0}>
                  Submit Exam
                </Button>
              </div>
            </div>
            <Progress value={(getAnsweredCount() / getTotalQuestions()) * 100} className="mt-2" />
          </div>
        </div>

        {/* Questions */}
        <div className="container mx-auto px-4 py-8">
          <div className="max-w-3xl mx-auto space-y-6">
            {currentExam.questions.map((question: any, index: number) => (
              <Card key={question.id} className={answers[question.id] ? 'border-green-500' : ''}>
                <CardHeader>
                  <CardTitle className="flex items-start gap-3">
                    <span className="bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center flex-shrink-0">
                      {index + 1}
                    </span>
                    <span className="flex-1">{question.question}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <RadioGroup
                    value={answers[question.id] || ''}
                    onValueChange={(value) => setAnswers({ ...answers, [question.id]: value })}
                  >
                    <div className="space-y-3">
                      {question.options.map((option: string, optIndex: number) => (
                        <div key={optIndex} className="flex items-center space-x-2">
                          <RadioGroupItem value={option} id={`q-${question.id}-${optIndex}`} />
                          <Label
                            htmlFor={`q-${question.id}-${optIndex}`}
                            className="flex-1 cursor-pointer py-2 px-3 rounded hover:bg-gray-50"
                          >
                            {option}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </RadioGroup>
                </CardContent>
              </Card>
            ))}

            <div className="flex justify-center py-8">
              <Button onClick={handleSubmitExam} size="lg" disabled={getAnsweredCount() === 0}>
                Submit Exam ({getAnsweredCount()}/{getTotalQuestions()} answered)
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="bg-white shadow-md border-b">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Student Dashboard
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
              <CardTitle className="text-sm font-medium">Available Exams</CardTitle>
              <BookOpen className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{exams.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Completed</CardTitle>
              <CheckCircle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{submissions.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pass Rate</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {submissions.length > 0
                  ? Math.round((submissions.filter((s) => s.passed).length / submissions.length) * 100)
                  : 0}
                %
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="exams" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="exams">Available Exams</TabsTrigger>
            <TabsTrigger value="submissions">My Submissions</TabsTrigger>
          </TabsList>

          {/* Available Exams */}
          <TabsContent value="exams">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {exams.map((exam) => (
                <Card key={exam.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <CardTitle>{exam.title}</CardTitle>
                    <CardDescription>{exam.description || 'No description provided'}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="outline">
                          <FileText className="w-3 h-3 mr-1" />
                          {exam.questions} Questions
                        </Badge>
                        <Badge variant="outline">
                          <Clock className="w-3 h-3 mr-1" />
                          {exam.duration} minutes
                        </Badge>
                        <Badge variant="outline">
                          Pass: {exam.passingScore}%
                        </Badge>
                      </div>

                      {submissions.some((s) => s.examId === exam.id) && (
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                          <p className="text-sm text-blue-800 flex items-center gap-2">
                            <AlertCircle className="w-4 h-4" />
                            You have already taken this exam
                          </p>
                        </div>
                      )}

                      <Button
                        onClick={() => handleStartExam(exam.id)}
                        className="w-full"
                      >
                        Start Exam
                        <ArrowRight className="w-4 h-4 ml-2" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
              {exams.length === 0 && (
                <div className="col-span-2">
                  <Card>
                    <CardContent className="pt-6">
                      <p className="text-center text-gray-500 py-8">
                        No exams available at the moment. Check back later!
                      </p>
                    </CardContent>
                  </Card>
                </div>
              )}
            </div>
          </TabsContent>

          {/* My Submissions */}
          <TabsContent value="submissions">
            <Card>
              <CardHeader>
                <CardTitle>My Exam History</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Exam</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Time Spent</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {submissions.map((sub) => (
                      <TableRow key={sub.id}>
                        <TableCell className="font-medium">{sub.examTitle}</TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">
                              {sub.totalScore}/{sub.maxScore}
                            </div>
                            <div className="text-sm text-gray-600">{sub.percentage}%</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={sub.passed ? 'default' : 'destructive'}>
                            {sub.passed ? (
                              <>
                                <CheckCircle className="w-3 h-3 mr-1" />
                                Passed
                              </>
                            ) : (
                              <>
                                <XCircle className="w-3 h-3 mr-1" />
                                Failed
                              </>
                            )}
                          </Badge>
                        </TableCell>
                        <TableCell>{new Date(sub.submittedAt).toLocaleDateString()}</TableCell>
                        <TableCell>
                          {Math.floor(sub.timeSpent / 60)}m {sub.timeSpent % 60}s
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {submissions.length === 0 && (
                  <p className="text-center text-gray-500 py-8">
                    You haven't taken any exams yet. Start with the available exams!
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Results Dialog */}
      <Dialog open={showResults} onOpenChange={setShowResults}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-center text-2xl">Exam Results</DialogTitle>
            <DialogDescription className="text-center">
              Here's how you performed
            </DialogDescription>
          </DialogHeader>
          {currentResult && (
            <div className="space-y-6">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 mb-4">
                  <span className="text-3xl font-bold text-white">{currentResult.percentage}%</span>
                </div>
                <h3 className="text-xl font-semibold mb-2">
                  {currentResult.passed ? (
                    <span className="text-green-600">Congratulations! You Passed!</span>
                  ) : (
                    <span className="text-red-600">Keep Trying!</span>
                  )}
                </h3>
              </div>

              <div className="space-y-3 bg-gray-50 rounded-lg p-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Score:</span>
                  <span className="font-semibold">
                    {currentResult.totalScore} / {currentResult.maxScore}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Percentage:</span>
                  <span className="font-semibold">{currentResult.percentage}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Status:</span>
                  <Badge variant={currentResult.passed ? 'default' : 'destructive'}>
                    {currentResult.passed ? 'Passed' : 'Failed'}
                  </Badge>
                </div>
              </div>

              <Button onClick={() => setShowResults(false)} className="w-full">
                Close
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
