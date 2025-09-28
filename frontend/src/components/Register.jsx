import { useState, useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { toast } from 'sonner';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    gender: '',
    location: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'user'
  });
  const [loading, setLoading] = useState(false);
  const { register } = useContext(AuthContext);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.name || !formData.age || !formData.gender || !formData.location || !formData.email || !formData.password) {
      toast.error('Please fill in all fields');
      return;
    }

    if (parseInt(formData.age) < 13 || parseInt(formData.age) > 120) {
      toast.error('Please enter a valid age between 13 and 120');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);
    const userData = {
      name: formData.name,
      age: parseInt(formData.age),
      gender: formData.gender,
      location: formData.location,
      email: formData.email,
      password: formData.password,
      role: formData.role
    };
    
    const success = await register(userData);
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Header */}
        <div className="text-center mb-8 fade-in">
          <h1 className="text-4xl font-bold text-emerald-700 mb-2">nutrition+</h1>
          <p className="text-gray-600">Join our community of nutrition experts and health enthusiasts</p>
        </div>

        {/* Register Card */}
        <Card className="glass shadow-xl border-0 slide-up">
          <CardHeader className="text-center">
            <CardTitle className="text-2xl font-semibold text-gray-800">Create Your Account</CardTitle>
            <CardDescription className="text-gray-600">
              Start your journey to better nutrition today
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Personal Information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-sm font-medium text-gray-700">
                    Full Name
                  </Label>
                  <Input
                    id="name"
                    name="name"
                    type="text"
                    value={formData.name}
                    onChange={handleInputChange}
                    className="focus-ring"
                    placeholder="Enter your full name"
                    data-testid="register-name-input"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="age" className="text-sm font-medium text-gray-700">
                    Age
                  </Label>
                  <Input
                    id="age"
                    name="age"
                    type="number"
                    min="13"
                    max="120"
                    value={formData.age}
                    onChange={handleInputChange}
                    className="focus-ring"
                    placeholder="Enter your age"
                    data-testid="register-age-input"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">Gender</Label>
                  <Select value={formData.gender} onValueChange={(value) => setFormData({...formData, gender: value})}>
                    <SelectTrigger className="focus-ring" data-testid="register-gender-select">
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="male">Male</SelectItem>
                      <SelectItem value="female">Female</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                      <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location" className="text-sm font-medium text-gray-700">
                    Location
                  </Label>
                  <Input
                    id="location"
                    name="location"
                    type="text"
                    value={formData.location}
                    onChange={handleInputChange}
                    className="focus-ring"
                    placeholder="City, Country"
                    data-testid="register-location-input"
                    required
                  />
                </div>
              </div>

              {/* Account Information */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium text-gray-700">
                  Email Address
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  className="focus-ring"
                  placeholder="Enter your email"
                  data-testid="register-email-input"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                    Password
                  </Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className="focus-ring"
                    placeholder="Create a password"
                    data-testid="register-password-input"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword" className="text-sm font-medium text-gray-700">
                    Confirm Password
                  </Label>
                  <Input
                    id="confirmPassword"
                    name="confirmPassword"
                    type="password"
                    value={formData.confirmPassword}
                    onChange={handleInputChange}
                    className="focus-ring"
                    placeholder="Confirm your password"
                    data-testid="register-confirm-password-input"
                    required
                  />
                </div>
              </div>

              {/* Role Selection */}
              <div className="space-y-3">
                <Label className="text-sm font-medium text-gray-700">Account Type</Label>
                <RadioGroup 
                  value={formData.role} 
                  onValueChange={(value) => setFormData({...formData, role: value})}
                  className="flex flex-col space-y-3"
                  data-testid="register-role-group"
                >
                  <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white/50 transition-colors">
                    <RadioGroupItem value="user" id="user" className="z-10" />
                    <Label htmlFor="user" className="text-sm cursor-pointer flex-1 select-none">
                      User - I want to ask nutrition questions
                    </Label>
                  </div>
                  <div className="flex items-center space-x-3 p-2 rounded-lg hover:bg-white/50 transition-colors">
                    <RadioGroupItem value="doctor" id="doctor" className="z-10" />
                    <Label htmlFor="doctor" className="text-sm cursor-pointer flex-1 select-none">
                      Doctor/Nutritionist - I want to provide expert advice
                    </Label>
                  </div>
                </RadioGroup>
                {formData.role === 'doctor' && (
                  <p className="text-xs text-gray-500 mt-2">
                    📋 You'll need to upload your medical credentials after registration for verification
                  </p>
                )}
              </div>

              <Button
                type="submit"
                disabled={loading}
                className="w-full gradient-emerald text-white font-medium py-3 rounded-lg btn-hover focus-ring"
                data-testid="register-submit-button"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="spinner mr-2"></div>
                    Creating Account...
                  </div>
                ) : (
                  'Create Account'
                )}
              </Button>
            </form>

            <div className="mt-6 text-center">
              <p className="text-gray-600">
                Already have an account?{' '}
                <Link 
                  to="/login" 
                  className="text-emerald-600 hover:text-emerald-700 font-medium transition-colors"
                  data-testid="login-link"
                >
                  Sign in here
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Register;