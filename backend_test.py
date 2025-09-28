import requests
import sys
import json
from datetime import datetime

class NutritionPlusAPITester:
    def __init__(self, base_url="https://healthmate-34.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_id = None
        self.doctor_token = None
        self.doctor_id = None
        self.question_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []

    def log_test(self, name, success, details=""):
        """Log test results"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED")
        else:
            print(f"❌ {name} - FAILED: {details}")
            self.failed_tests.append({"test": name, "error": details})

    def run_test(self, name, method, endpoint, expected_status, data=None, headers=None):
        """Run a single API test"""
        url = f"{self.api_url}/{endpoint}"
        test_headers = {'Content-Type': 'application/json'}
        if headers:
            test_headers.update(headers)

        print(f"\n🔍 Testing {name}...")
        print(f"   URL: {url}")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=test_headers)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=test_headers)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=test_headers)
            elif method == 'DELETE':
                response = requests.delete(url, headers=test_headers)

            success = response.status_code == expected_status
            
            if success:
                self.log_test(name, True)
                try:
                    return True, response.json()
                except:
                    return True, {}
            else:
                error_msg = f"Expected {expected_status}, got {response.status_code}"
                try:
                    error_detail = response.json()
                    error_msg += f" - {error_detail}"
                except:
                    error_msg += f" - {response.text}"
                self.log_test(name, False, error_msg)
                return False, {}

        except Exception as e:
            self.log_test(name, False, f"Request failed: {str(e)}")
            return False, {}

    def test_health_check(self):
        """Test health check endpoint"""
        return self.run_test("Health Check", "GET", "health", 200)

    def test_user_registration(self):
        """Test user registration"""
        user_data = {
            "name": "Test User",
            "age": 25,
            "gender": "male",
            "location": "New York, USA",
            "email": f"testuser_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "testpass123",
            "role": "user"
        }
        
        success, response = self.run_test("User Registration", "POST", "auth/register", 200, user_data)
        if success and 'access_token' in response:
            self.token = response['access_token']
            self.user_id = response['user']['id']
            return True
        return False

    def test_doctor_registration(self):
        """Test doctor registration"""
        doctor_data = {
            "name": "Dr. Test Doctor",
            "age": 35,
            "gender": "female",
            "location": "Los Angeles, USA",
            "email": f"testdoctor_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "doctorpass123",
            "role": "doctor"
        }
        
        success, response = self.run_test("Doctor Registration", "POST", "auth/register", 200, doctor_data)
        if success and 'access_token' in response:
            self.doctor_token = response['access_token']
            self.doctor_id = response['user']['id']
            return True
        return False

    def test_user_login(self):
        """Test user login with existing credentials"""
        # First register a user for login test
        user_data = {
            "name": "Login Test User",
            "age": 30,
            "gender": "other",
            "location": "Chicago, USA",
            "email": f"logintest_{datetime.now().strftime('%H%M%S')}@example.com",
            "password": "logintest123",
            "role": "user"
        }
        
        # Register first
        reg_success, reg_response = self.run_test("Pre-Login Registration", "POST", "auth/register", 200, user_data)
        if not reg_success:
            return False
            
        # Now test login
        login_data = {
            "email": user_data["email"],
            "password": user_data["password"]
        }
        
        success, response = self.run_test("User Login", "POST", "auth/login", 200, login_data)
        return success and 'access_token' in response

    def test_get_user_profile(self):
        """Test getting user profile"""
        if not self.token:
            self.log_test("Get User Profile", False, "No token available")
            return False
            
        headers = {'Authorization': f'Bearer {self.token}'}
        return self.run_test("Get User Profile", "GET", "user/profile", 200, headers=headers)[0]

    def test_create_question(self):
        """Test creating a question"""
        if not self.token:
            self.log_test("Create Question", False, "No token available")
            return False
            
        question_data = {
            "title": "What are the best sources of protein for vegetarians?",
            "description": "I'm a vegetarian and looking for high-quality protein sources to include in my diet. What would you recommend?",
            "category": "general"
        }
        
        headers = {'Authorization': f'Bearer {self.token}'}
        success, response = self.run_test("Create Question", "POST", "questions", 200, question_data, headers)
        if success and 'id' in response:
            self.question_id = response['id']
            return True
        return False

    def test_get_questions(self):
        """Test getting questions list"""
        return self.run_test("Get Questions List", "GET", "questions", 200)[0]

    def test_get_question_detail(self):
        """Test getting specific question details"""
        if not self.question_id:
            self.log_test("Get Question Detail", False, "No question ID available")
            return False
            
        return self.run_test("Get Question Detail", "GET", f"questions/{self.question_id}", 200)[0]

    def test_create_response(self):
        """Test creating a response to a question (doctor only)"""
        if not self.doctor_token or not self.question_id:
            self.log_test("Create Response", False, "No doctor token or question ID available")
            return False
            
        response_data = {
            "response_text": "Great question! For vegetarians, excellent protein sources include legumes (lentils, chickpeas, beans), quinoa, tofu, tempeh, nuts, seeds, and dairy products if you consume them. Combining different protein sources throughout the day ensures you get all essential amino acids."
        }
        
        headers = {'Authorization': f'Bearer {self.doctor_token}'}
        return self.run_test("Create Response", "POST", f"questions/{self.question_id}/responses", 200, response_data, headers)[0]

    def test_get_responses(self):
        """Test getting responses for a question"""
        if not self.question_id:
            self.log_test("Get Responses", False, "No question ID available")
            return False
            
        return self.run_test("Get Responses", "GET", f"questions/{self.question_id}/responses", 200)[0]

    def test_unauthorized_access(self):
        """Test unauthorized access to protected endpoints"""
        # Test accessing profile without token
        success, _ = self.run_test("Unauthorized Profile Access", "GET", "user/profile", 401)
        
        # Test creating question without token
        question_data = {"title": "Test", "description": "Test", "category": "general"}
        success2, _ = self.run_test("Unauthorized Question Creation", "POST", "questions", 401, question_data)
        
        return success and success2

    def test_invalid_credentials(self):
        """Test login with invalid credentials"""
        invalid_login = {
            "email": "nonexistent@example.com",
            "password": "wrongpassword"
        }
        
        return self.run_test("Invalid Login", "POST", "auth/login", 401, invalid_login)[0]

    def test_duplicate_email_registration(self):
        """Test registering with duplicate email"""
        if not hasattr(self, 'test_email'):
            # Use a known email from previous registration
            self.test_email = f"duplicate_{datetime.now().strftime('%H%M%S')}@example.com"
            
            # First registration
            user_data = {
                "name": "First User",
                "age": 25,
                "gender": "male",
                "location": "Test City",
                "email": self.test_email,
                "password": "testpass123",
                "role": "user"
            }
            
            success, _ = self.run_test("First Registration", "POST", "auth/register", 200, user_data)
            if not success:
                return False
        
        # Try to register again with same email
        duplicate_user = {
            "name": "Duplicate User",
            "age": 30,
            "gender": "female",
            "location": "Another City",
            "email": self.test_email,
            "password": "anotherpass123",
            "role": "user"
        }
        
        return self.run_test("Duplicate Email Registration", "POST", "auth/register", 400, duplicate_user)[0]

    def run_all_tests(self):
        """Run all API tests"""
        print("🚀 Starting nutrition+ API Tests")
        print("=" * 50)
        
        # Basic tests
        self.test_health_check()
        
        # Authentication tests
        self.test_user_registration()
        self.test_doctor_registration()
        self.test_user_login()
        self.test_invalid_credentials()
        self.test_duplicate_email_registration()
        
        # Protected endpoint tests
        self.test_get_user_profile()
        self.test_unauthorized_access()
        
        # Question and response tests
        self.test_create_question()
        self.test_get_questions()
        self.test_get_question_detail()
        self.test_create_response()
        self.test_get_responses()
        
        # Print summary
        print("\n" + "=" * 50)
        print("📊 TEST SUMMARY")
        print("=" * 50)
        print(f"Total tests run: {self.tests_run}")
        print(f"Tests passed: {self.tests_passed}")
        print(f"Tests failed: {len(self.failed_tests)}")
        print(f"Success rate: {(self.tests_passed/self.tests_run)*100:.1f}%")
        
        if self.failed_tests:
            print("\n❌ FAILED TESTS:")
            for test in self.failed_tests:
                print(f"  - {test['test']}: {test['error']}")
        
        return len(self.failed_tests) == 0

def main():
    tester = NutritionPlusAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())