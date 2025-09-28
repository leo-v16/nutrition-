import { useState, useEffect, useContext } from 'react';
import { useParams, Link } from 'react-router-dom';
import axios from 'axios';
import { AuthContext, API } from '@/App';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { ArrowLeft, User, Stethoscope, Clock, MessageCircle, Send } from 'lucide-react';

const QuestionDetail = () => {
  const { id } = useParams();
  const { user } = useContext(AuthContext);
  const [question, setQuestion] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [responseText, setResponseText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchQuestionAndResponses();
  }, [id]);

  const fetchQuestionAndResponses = async () => {
    try {
      const [questionRes, responsesRes] = await Promise.all([
        axios.get(`${API}/questions/${id}`),
        axios.get(`${API}/questions/${id}/responses`)
      ]);
      setQuestion(questionRes.data);
      setResponses(responsesRes.data);
    } catch (error) {
      toast.error('Failed to load question details');
    } finally {
      setLoading(false);
    }
  };

  const handleResponseSubmit = async (e) => {
    e.preventDefault();
    if (!responseText.trim()) {
      toast.error('Please enter a response');
      return;
    }

    setSubmitting(true);
    try {
      const response = await axios.post(`${API}/questions/${id}/responses`, {
        response_text: responseText
      });
      setResponses([response.data, ...responses]);
      setResponseText('');
      toast.success('Response posted successfully!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to post response');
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

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-emerald-600 mx-auto"></div>
          <p className="mt-4 text-emerald-700 font-medium">Loading question...</p>
        </div>
      </div>
    );
  }

  if (!question) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="text-center p-8">
          <CardContent>
            <h2 className="text-xl font-semibold text-gray-700 mb-2">Question not found</h2>
            <p className="text-gray-500 mb-4">The question you're looking for doesn't exist.</p>
            <Link to="/">
              <Button className="gradient-emerald text-white">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Dashboard
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-emerald-50 to-teal-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16">
            <Link to="/" className="flex items-center text-emerald-600 hover:text-emerald-700 transition-colors">
              <ArrowLeft className="h-5 w-5 mr-2" />
              <span className="font-medium">Back to Dashboard</span>
            </Link>
            <div className="ml-4">
              <h1 className="text-xl font-semibold text-gray-800">nutrition+</h1>
            </div>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Question Card */}
        <Card className="mb-8 shadow-lg">
          <CardHeader>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-2">
                <Badge className={getCategoryColor(question.category)}>
                  {question.category.replace('-', ' ')}
                </Badge>
                <span className="text-sm text-gray-500">•</span>
                <div className="flex items-center text-sm text-gray-500">
                  <Clock className="h-3 w-3 mr-1" />
                  {formatDate(question.created_at)}
                </div>
              </div>
            </div>
            <CardTitle className="text-2xl text-gray-800 mb-2" data-testid="question-title">
              {question.title}
            </CardTitle>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <User className="h-4 w-4" />
              <span>Asked by {question.user_name}</span>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-gray-700 leading-relaxed mb-4" data-testid="question-description">
              {question.description}
            </p>
            <div className="flex items-center space-x-4 text-sm text-gray-500">
              <div className="flex items-center">
                <MessageCircle className="h-4 w-4 mr-1" />
                {responses.length} responses
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Response Form for Doctors */}
        {user.role === 'doctor' && (
          <Card className="mb-8 shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center text-lg">
                <Stethoscope className="h-5 w-5 mr-2 text-emerald-600" />
                Provide Your Expert Response
              </CardTitle>
              <CardDescription>
                Share your professional advice and help this person with their nutrition question.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleResponseSubmit} className="space-y-4">
                <Textarea
                  value={responseText}
                  onChange={(e) => setResponseText(e.target.value)}
                  placeholder="Write your professional response here..."
                  rows={6}
                  className="resize-none focus-ring"
                  data-testid="response-textarea"
                />
                <div className="flex justify-end">
                  <Button 
                    type="submit" 
                    disabled={submitting || !responseText.trim()}
                    className="gradient-emerald text-white btn-hover"
                    data-testid="submit-response-button"
                  >
                    {submitting ? (
                      <div className="flex items-center">
                        <div className="spinner mr-2"></div>
                        Posting...
                      </div>
                    ) : (
                      <div className="flex items-center">
                        <Send className="h-4 w-4 mr-2" />
                        Post Response
                      </div>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Responses Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold text-gray-800">Expert Responses</h3>
            <Badge variant="outline" className="text-sm">
              {responses.length} responses
            </Badge>
          </div>

          {responses.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <MessageCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-600 mb-2">No responses yet</h3>
                <p className="text-gray-500">
                  {user.role === 'doctor' 
                    ? 'Be the first to provide an expert response!' 
                    : 'Waiting for nutrition experts to respond...'}
                </p>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {responses.map((response, index) => (
                <Card key={response.id} className="shadow-md">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="flex items-center space-x-2">
                          <Stethoscope className="h-4 w-4 text-emerald-600" />
                          <span className="font-medium text-gray-800">{response.doctor_name}</span>
                          <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 text-xs">
                            ✓ Verified Doctor
                          </Badge>
                        </div>
                      </div>
                      <div className="flex items-center text-sm text-gray-500">
                        <Clock className="h-3 w-3 mr-1" />
                        {formatDate(response.created_at)}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-0">
                    <p className="text-gray-700 leading-relaxed" data-testid={`response-${index}`}>
                      {response.response_text}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Medical Disclaimer */}
        <Card className="mt-8 bg-yellow-50 border-yellow-200">
          <CardContent className="pt-6">
            <p className="text-sm text-yellow-800">
              <strong>Medical Disclaimer:</strong> The information provided on nutrition+ is for educational purposes only and is not intended to replace professional medical advice. Always consult with a qualified healthcare provider before making any dietary changes or decisions about your health.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default QuestionDetail;