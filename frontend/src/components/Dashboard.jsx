import { useState, useEffect, useContext } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext, API } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { PlusCircle, MessageCircle, User, FileText, Stethoscope, Clock, MapPin } from 'lucide-react';

const Dashboard = () => {
  const { user, logout } = useContext(AuthContext);
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showQuestionDialog, setShowQuestionDialog] = useState(false);
  const [questionForm, setQuestionForm] = useState({
    title: '',
    description: '',
    category: 'general'
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchQuestions();
  }, []);

  const fetchQuestions = async () => {
    try {
      const response = await axios.get(`${API}/questions`);
      setQuestions(response.data);
    } catch (error) {
      toast.error('Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const handleQuestionSubmit = async (e) => {
    e.preventDefault();
    if (!questionForm.title || !questionForm.description) {
      toast.error('Please fill in all fields');
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(`${API}/questions`, questionForm);
      setQuestions([response.data, ...questions]);
      setQuestionForm({ title: '', description: '', category: 'general' });
      setShowQuestionDialog(false);
      toast.success('Question posted successfully!');
    } catch (error) {
      toast.error('Failed to post question');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getCategoryColor = (category) => {
    const colors = {
      general: 'bg-gray-100 text-gray-700',
      'weight-loss': 'bg-red-100 text-red-700',
      diabetes: 'bg-blue-100 text-blue-700',
      supplements: 'bg-green-100 text-green-700',
      'meal-planning': 'bg-purple-100 text-purple-700',
      allergies: 'bg-orange-100 text-orange-700'
    };
    return colors[category] || colors.general;
  };

  const getVerificationBadge = (role, verificationStatus) => {
    if (role === 'doctor') {
      if (verificationStatus === 'verified') {
        return <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200">✓ Verified Doctor</Badge>;
      } else {
        return <Badge className="bg-yellow-100 text-yellow-700 border-yellow-200">⏳ Pending Verification</Badge>;
      }
    }
    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-emerald-700 font-medium">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-emerald-700">nutrition+</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <User className="h-5 w-5 text-gray-500" />
                <span className="text-sm font-medium text-gray-700">{user.name}</span>
                {getVerificationBadge(user.role, user.verification_status)}
              </div>
              <Button 
                variant="outline" 
                onClick={logout} 
                className="text-gray-600"
                data-testid="logout-button"
              >
                Logout
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <div className="glass rounded-lg p-6 mb-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-semibold text-gray-800 mb-2">
                  Welcome back, {user.name}!
                </h2>
                <div className="flex items-center space-x-4 text-sm text-gray-600">
                  <div className="flex items-center">
                    <MapPin className="h-4 w-4 mr-1" />
                    {user.location}
                  </div>
                  <div className="flex items-center">
                    {user.role === 'doctor' ? <Stethoscope className="h-4 w-4 mr-1" /> : <User className="h-4 w-4 mr-1" />}
                    {user.role === 'doctor' ? 'Nutrition Expert' : 'Health Enthusiast'}
                  </div>
                </div>
              </div>
              {user.role === 'user' && (
                <Dialog open={showQuestionDialog} onOpenChange={setShowQuestionDialog}>
                  <DialogTrigger asChild>
                    <Button className="gradient-emerald text-white btn-hover" data-testid="ask-question-button">
                      <PlusCircle className="h-4 w-4 mr-2" />
                      Ask Question
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[600px]">
                    <DialogHeader>
                      <DialogTitle>Ask a Nutrition Question</DialogTitle>
                      <DialogDescription>
                        Get expert advice from verified nutritionists and doctors.
                      </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleQuestionSubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label>Category</Label>
                        <Select 
                          value={questionForm.category} 
                          onValueChange={(value) => setQuestionForm({...questionForm, category: value})}
                        >
                          <SelectTrigger data-testid="question-category-select">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="general">General Nutrition</SelectItem>
                            <SelectItem value="weight-loss">Weight Loss</SelectItem>
                            <SelectItem value="diabetes">Diabetes Management</SelectItem>
                            <SelectItem value="supplements">Supplements</SelectItem>
                            <SelectItem value="meal-planning">Meal Planning</SelectItem>
                            <SelectItem value="allergies">Food Allergies</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label>Question Title</Label>
                        <Input
                          value={questionForm.title}
                          onChange={(e) => setQuestionForm({...questionForm, title: e.target.value})}
                          placeholder="What's your nutrition question?"
                          data-testid="question-title-input"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Description</Label>
                        <Textarea
                          value={questionForm.description}
                          onChange={(e) => setQuestionForm({...questionForm, description: e.target.value})}
                          placeholder="Provide more details about your question..."
                          rows={4}
                          data-testid="question-description-input"
                        />
                      </div>
                      <div className="flex justify-end space-x-2">
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setShowQuestionDialog(false)}
                        >
                          Cancel
                        </Button>
                        <Button 
                          type="submit" 
                          disabled={submitting}
                          className="gradient-emerald text-white"
                          data-testid="submit-question-button"
                        >
                          {submitting ? 'Posting...' : 'Post Question'}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              )}
            </div>
          </div>
        </div>

        {/* Questions Feed */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-gray-800">Recent Questions</h3>
            <Badge variant="outline" className="text-sm">
              {questions.length} questions
            </Badge>
          </div>

          {questions.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <FileText className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-600 mb-2">No questions yet</h3>
                <p className="text-gray-500 mb-4">Be the first to ask a nutrition question!</p>
                {user.role === 'user' && (
                  <Button 
                    onClick={() => setShowQuestionDialog(true)}
                    className="gradient-emerald text-white"
                  >
                    Ask First Question
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6">
              {questions.map((question) => (
                <Card key={question.id} className="card-hover">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center space-x-2 mb-2">
                          <Badge className={getCategoryColor(question.category)}>
                            {question.category.replace('-', ' ')}
                          </Badge>
                          <span className="text-sm text-gray-500">•</span>
                          <div className="flex items-center text-sm text-gray-500">
                            <Clock className="h-3 w-3 mr-1" />
                            {formatDate(question.created_at)}
                          </div>
                        </div>
                        <CardTitle className="text-lg mb-1">
                          <Link 
                            to={`/question/${question.id}`} 
                            className="text-gray-800 hover:text-emerald-600 transition-colors"
                            data-testid={`question-${question.id}`}
                          >
                            {question.title}
                          </Link>
                        </CardTitle>
                        <CardDescription className="text-gray-600 line-clamp-2">
                          {question.description}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 text-sm text-gray-500">
                        <div className="flex items-center">
                          <User className="h-4 w-4 mr-1" />
                          {question.user_name}
                        </div>
                        <div className="flex items-center">
                          <MessageCircle className="h-4 w-4 mr-1" />
                          {question.response_count} responses
                        </div>
                      </div>
                      <Link to={`/question/${question.id}`}>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="hover:bg-emerald-50 hover:text-emerald-600"
                        >
                          {user.role === 'doctor' ? 'Provide Answer' : 'View Details'}
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;