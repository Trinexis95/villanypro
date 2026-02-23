#!/usr/bin/env python3
"""
Backend API Testing for VillanyPro ERP System
Tests all authentication, CRUD operations, and AI integration
"""

import requests
import json
import sys
import uuid
from datetime import datetime, timedelta

class VillanyProAPITester:
    def __init__(self, base_url="https://contractor-dash-1.preview.emergentagent.com"):
        self.base_url = base_url
        self.admin_token = None
        self.worker_token = None
        self.customer_token = None
        self.test_entities = {}
        self.tests_run = 0
        self.tests_passed = 0
        self.errors = []
        
    def log_test(self, name, success, message="", response=None):
        """Log test results"""
        self.tests_run += 1
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {name}")
        
        if success:
            self.tests_passed += 1
        else:
            self.errors.append(f"{name}: {message}")
            if response:
                print(f"   Response: {response.status_code} - {response.text[:200]}")
        
        if message:
            print(f"   {message}")
        print()

    def make_request(self, method, endpoint, data=None, token=None, params=None):
        """Make HTTP request with error handling"""
        url = f"{self.base_url}/api/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if token:
            headers['Authorization'] = f'Bearer {token}'
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, params=params, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=30)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")
            
            return response
        except requests.exceptions.RequestException as e:
            print(f"Request failed: {str(e)}")
            return None

    def test_user_registration(self):
        """Test user registration for all roles"""
        print("=== TESTING USER REGISTRATION ===")
        
        # Test admin registration
        admin_data = {
            "name": "Test Admin",
            "email": f"admin_{uuid.uuid4().hex[:8]}@test.hu",
            "password": "admin123",
            "phone": "+36 30 123 4567",
            "role": "admin"
        }
        
        response = self.make_request('POST', 'auth/register', admin_data)
        if response and response.status_code == 200:
            result = response.json()
            self.admin_token = result.get('access_token')
            self.test_entities['admin'] = result.get('user')
            self.log_test("Admin Registration", True, f"Admin created: {admin_data['email']}")
        else:
            self.log_test("Admin Registration", False, "Failed to create admin", response)
        
        # Test worker registration
        worker_data = {
            "name": "Test Worker",
            "email": f"worker_{uuid.uuid4().hex[:8]}@test.hu", 
            "password": "worker123",
            "phone": "+36 30 234 5678",
            "role": "worker"
        }
        
        response = self.make_request('POST', 'auth/register', worker_data)
        if response and response.status_code == 200:
            result = response.json()
            self.worker_token = result.get('access_token')
            self.test_entities['worker'] = result.get('user')
            self.log_test("Worker Registration", True, f"Worker created: {worker_data['email']}")
        else:
            self.log_test("Worker Registration", False, "Failed to create worker", response)
        
        # Test customer registration
        customer_data = {
            "name": "Test Customer",
            "email": f"customer_{uuid.uuid4().hex[:8]}@test.hu",
            "password": "customer123", 
            "phone": "+36 30 345 6789",
            "role": "customer"
        }
        
        response = self.make_request('POST', 'auth/register', customer_data)
        if response and response.status_code == 200:
            result = response.json()
            self.customer_token = result.get('access_token')
            self.test_entities['customer'] = result.get('user')
            self.log_test("Customer Registration", True, f"Customer created: {customer_data['email']}")
        else:
            self.log_test("Customer Registration", False, "Failed to create customer", response)

    def test_authentication(self):
        """Test login functionality"""
        print("=== TESTING AUTHENTICATION ===")
        
        if not self.test_entities.get('admin'):
            self.log_test("Auth Test Skipped", False, "No admin user to test login")
            return
        
        # Test login with admin credentials
        login_data = {
            "email": self.test_entities['admin']['email'],
            "password": "admin123"  # We know this from registration
        }
        
        response = self.make_request('POST', 'auth/login', login_data)
        if response and response.status_code == 200:
            result = response.json()
            token = result.get('access_token')
            if token:
                self.log_test("Admin Login", True, "Successfully logged in")
            else:
                self.log_test("Admin Login", False, "No token received")
        else:
            self.log_test("Admin Login", False, "Login failed", response)
        
        # Test /auth/me endpoint
        if self.admin_token:
            response = self.make_request('GET', 'auth/me', token=self.admin_token)
            if response and response.status_code == 200:
                user_info = response.json()
                if user_info.get('role') == 'admin':
                    self.log_test("Get Current User", True, f"Retrieved user info for {user_info['name']}")
                else:
                    self.log_test("Get Current User", False, "Wrong user role returned")
            else:
                self.log_test("Get Current User", False, "Failed to get user info", response)

    def test_dashboard_stats(self):
        """Test dashboard statistics endpoint"""
        print("=== TESTING DASHBOARD STATS ===")
        
        if not self.admin_token:
            self.log_test("Dashboard Stats Test Skipped", False, "No admin token available")
            return
        
        response = self.make_request('GET', 'dashboard/stats', token=self.admin_token)
        if response and response.status_code == 200:
            stats = response.json()
            required_fields = ['total_jobs', 'total_customers', 'total_revenue', 'total_workers']
            if all(field in stats for field in required_fields):
                self.log_test("Dashboard Stats", True, f"Retrieved stats: {stats['total_jobs']} jobs, {stats['total_customers']} customers")
            else:
                self.log_test("Dashboard Stats", False, "Missing required fields in stats")
        else:
            self.log_test("Dashboard Stats", False, "Failed to get dashboard stats", response)

    def test_customers_crud(self):
        """Test customer CRUD operations"""
        print("=== TESTING CUSTOMERS CRUD ===")
        
        if not self.admin_token:
            self.log_test("Customers CRUD Test Skipped", False, "No admin token available")
            return
        
        # Create customer
        customer_data = {
            "name": "Test Ügyfél Kft",
            "email": "testugyfel@example.hu",
            "phone": "+36 1 234 5678",
            "address": "1055 Budapest, Kossuth tér 1.",
            "city": "Budapest",
            "postal_code": "1055",
            "notes": "VIP ügyfél"
        }
        
        response = self.make_request('POST', 'customers', customer_data, token=self.admin_token)
        if response and response.status_code == 200:
            customer = response.json()
            customer_id = customer.get('id')
            self.test_entities['customer_record'] = customer
            self.log_test("Create Customer", True, f"Customer created with ID: {customer_id}")
        else:
            self.log_test("Create Customer", False, "Failed to create customer", response)
            return
        
        # Get all customers
        response = self.make_request('GET', 'customers', token=self.admin_token)
        if response and response.status_code == 200:
            customers = response.json()
            if isinstance(customers, list) and len(customers) > 0:
                self.log_test("Get All Customers", True, f"Retrieved {len(customers)} customers")
            else:
                self.log_test("Get All Customers", False, "No customers returned or wrong format")
        else:
            self.log_test("Get All Customers", False, "Failed to get customers", response)
        
        # Get specific customer
        if customer_id:
            response = self.make_request('GET', f'customers/{customer_id}', token=self.admin_token)
            if response and response.status_code == 200:
                customer = response.json()
                if customer.get('name') == customer_data['name']:
                    self.log_test("Get Customer by ID", True, f"Retrieved customer: {customer['name']}")
                else:
                    self.log_test("Get Customer by ID", False, "Customer data mismatch")
            else:
                self.log_test("Get Customer by ID", False, "Failed to get customer by ID", response)
        
        # Update customer
        if customer_id:
            update_data = {**customer_data, "notes": "Updated VIP ügyfél"}
            response = self.make_request('PUT', f'customers/{customer_id}', update_data, token=self.admin_token)
            if response and response.status_code == 200:
                updated_customer = response.json()
                if updated_customer.get('notes') == "Updated VIP ügyfél":
                    self.log_test("Update Customer", True, "Customer updated successfully")
                else:
                    self.log_test("Update Customer", False, "Customer update not reflected")
            else:
                self.log_test("Update Customer", False, "Failed to update customer", response)

    def test_jobs_crud(self):
        """Test job CRUD operations"""
        print("=== TESTING JOBS CRUD ===")
        
        if not self.admin_token or not self.test_entities.get('customer_record'):
            self.log_test("Jobs CRUD Test Skipped", False, "Missing admin token or customer record")
            return
        
        customer_id = self.test_entities['customer_record']['id']
        worker_id = self.test_entities.get('worker', {}).get('id')
        
        # Create job
        job_data = {
            "title": "Villanyszerelés - Új konnektorok",
            "description": "5 db új konnektor felszerelése a konyhában és nappaliban",
            "customer_id": customer_id,
            "address": "1055 Budapest, Kossuth tér 1.",
            "scheduled_date": "2024-12-20",
            "scheduled_time": "09:00",
            "estimated_hours": 4.5,
            "assigned_worker_id": worker_id,
            "priority": "high"
        }
        
        response = self.make_request('POST', 'jobs', job_data, token=self.admin_token)
        if response and response.status_code == 200:
            job = response.json()
            job_id = job.get('id')
            self.test_entities['job'] = job
            self.log_test("Create Job", True, f"Job created with ID: {job_id}")
        else:
            self.log_test("Create Job", False, "Failed to create job", response)
            return
        
        # Get all jobs
        response = self.make_request('GET', 'jobs', token=self.admin_token)
        if response and response.status_code == 200:
            jobs = response.json()
            if isinstance(jobs, list):
                self.log_test("Get All Jobs", True, f"Retrieved {len(jobs)} jobs")
            else:
                self.log_test("Get All Jobs", False, "Jobs not returned as list")
        else:
            self.log_test("Get All Jobs", False, "Failed to get jobs", response)
        
        # Update job status
        if job_id:
            update_data = {"status": "in_progress", "actual_hours": 2.5}
            response = self.make_request('PUT', f'jobs/{job_id}', update_data, token=self.admin_token)
            if response and response.status_code == 200:
                updated_job = response.json()
                if updated_job.get('status') == 'in_progress':
                    self.log_test("Update Job Status", True, "Job status updated to in_progress")
                else:
                    self.log_test("Update Job Status", False, "Job status update failed")
            else:
                self.log_test("Update Job Status", False, "Failed to update job", response)

    def test_quotes_crud(self):
        """Test quotes CRUD operations"""
        print("=== TESTING QUOTES CRUD ===")
        
        if not self.admin_token or not self.test_entities.get('customer_record'):
            self.log_test("Quotes CRUD Test Skipped", False, "Missing admin token or customer record")
            return
        
        customer_id = self.test_entities['customer_record']['id']
        job_id = self.test_entities.get('job', {}).get('id')
        
        # Create quote
        quote_data = {
            "customer_id": customer_id,
            "job_id": job_id,
            "title": "Ajánlat - Villanyszerelési munkák",
            "description": "Konnektorok és kapcsolók cseréje",
            "items": [
                {
                    "description": "Schuko konnektor fehér",
                    "quantity": 5,
                    "unit": "db",
                    "unit_price": 1500
                },
                {
                    "description": "Kapcsoló fehér",
                    "quantity": 3,
                    "unit": "db", 
                    "unit_price": 2000
                }
            ],
            "labor_hours": 4.0,
            "hourly_rate": 8000,
            "valid_until": "2024-12-31"
        }
        
        response = self.make_request('POST', 'quotes', quote_data, token=self.admin_token)
        if response and response.status_code == 200:
            quote = response.json()
            quote_id = quote.get('id')
            self.test_entities['quote'] = quote
            expected_total = 5*1500 + 3*2000 + 4*8000  # materials + labor
            if abs(quote.get('total_cost', 0) - expected_total) < 1:
                self.log_test("Create Quote", True, f"Quote created with ID: {quote_id}, Total: {quote['total_cost']} HUF")
            else:
                self.log_test("Create Quote", False, f"Quote total calculation error. Expected: {expected_total}, Got: {quote.get('total_cost')}")
        else:
            self.log_test("Create Quote", False, "Failed to create quote", response)
        
        # Get all quotes
        response = self.make_request('GET', 'quotes', token=self.admin_token)
        if response and response.status_code == 200:
            quotes = response.json()
            if isinstance(quotes, list):
                self.log_test("Get All Quotes", True, f"Retrieved {len(quotes)} quotes")
            else:
                self.log_test("Get All Quotes", False, "Quotes not returned as list")
        else:
            self.log_test("Get All Quotes", False, "Failed to get quotes", response)

    def test_ai_quote_generation(self):
        """Test AI quote generation"""
        print("=== TESTING AI QUOTE GENERATION ===")
        
        if not self.admin_token:
            self.log_test("AI Quote Test Skipped", False, "No admin token available")
            return
        
        ai_request = {
            "job_description": "Egy családi házban ki kell cserélni a régi elektromos vezetékeket és 10 új konnektort kell telepíteni. A munka körülbelül 6 órát vesz igénybe."
        }
        
        response = self.make_request('POST', 'quotes/generate-ai', ai_request, token=self.admin_token)
        if response and response.status_code == 200:
            result = response.json()
            generated_quote = result.get('generated_quote')
            if generated_quote and ('items' in generated_quote or 'raw_response' in generated_quote):
                self.log_test("AI Quote Generation", True, "AI quote generated successfully")
                if 'title' in generated_quote:
                    print(f"   AI Generated Title: {generated_quote['title']}")
            else:
                self.log_test("AI Quote Generation", False, "AI response format invalid")
        else:
            self.log_test("AI Quote Generation", False, "Failed to generate AI quote", response)

    def test_inventory_crud(self):
        """Test inventory CRUD operations"""
        print("=== TESTING INVENTORY CRUD ===")
        
        if not self.admin_token:
            self.log_test("Inventory CRUD Test Skipped", False, "No admin token available") 
            return
        
        # Create inventory item
        item_data = {
            "name": "Schuko konnektor fehér",
            "description": "16A, 250V szabvány konnektor",
            "category": "Konnektorok",
            "quantity": 50,
            "unit": "db",
            "unit_price": 1500,
            "min_quantity": 10,
            "supplier": "Elektro Kft"
        }
        
        response = self.make_request('POST', 'inventory', item_data, token=self.admin_token)
        if response and response.status_code == 200:
            item = response.json()
            item_id = item.get('id')
            self.test_entities['inventory_item'] = item
            self.log_test("Create Inventory Item", True, f"Item created with ID: {item_id}")
        else:
            self.log_test("Create Inventory Item", False, "Failed to create inventory item", response)
        
        # Get all inventory
        response = self.make_request('GET', 'inventory', token=self.admin_token)
        if response and response.status_code == 200:
            items = response.json()
            if isinstance(items, list):
                self.log_test("Get All Inventory", True, f"Retrieved {len(items)} inventory items")
            else:
                self.log_test("Get All Inventory", False, "Inventory not returned as list")
        else:
            self.log_test("Get All Inventory", False, "Failed to get inventory", response)

    def test_role_based_access(self):
        """Test role-based access control"""
        print("=== TESTING ROLE-BASED ACCESS CONTROL ===")
        
        # Test customer trying to access admin-only endpoint
        if self.customer_token:
            response = self.make_request('GET', 'workers', token=self.customer_token)
            if response and response.status_code == 403:
                self.log_test("Customer Access Control", True, "Customer correctly blocked from workers endpoint")
            else:
                self.log_test("Customer Access Control", False, f"Customer access not properly restricted: {response.status_code if response else 'No response'}")
        
        # Test worker accessing inventory (should work)
        if self.worker_token:
            response = self.make_request('GET', 'inventory', token=self.worker_token)
            if response and response.status_code == 200:
                self.log_test("Worker Inventory Access", True, "Worker can access inventory")
            else:
                self.log_test("Worker Inventory Access", False, "Worker cannot access inventory", response)
        
        # Test admin accessing everything (should work)
        if self.admin_token:
            endpoints = ['customers', 'jobs', 'quotes', 'inventory', 'workers']
            passed = 0
            for endpoint in endpoints:
                response = self.make_request('GET', endpoint, token=self.admin_token)
                if response and response.status_code == 200:
                    passed += 1
            
            if passed == len(endpoints):
                self.log_test("Admin Full Access", True, f"Admin can access all {len(endpoints)} endpoints")
            else:
                self.log_test("Admin Full Access", False, f"Admin failed to access {len(endpoints) - passed} endpoints")

    def test_calendar_events(self):
        """Test calendar events endpoint"""
        print("=== TESTING CALENDAR EVENTS ===")
        
        if not self.admin_token:
            self.log_test("Calendar Test Skipped", False, "No admin token available")
            return
        
        response = self.make_request('GET', 'calendar/events', token=self.admin_token)
        if response and response.status_code == 200:
            events = response.json()
            if isinstance(events, list):
                self.log_test("Get Calendar Events", True, f"Retrieved {len(events)} calendar events")
            else:
                self.log_test("Get Calendar Events", False, "Events not returned as list")
        else:
            self.log_test("Get Calendar Events", False, "Failed to get calendar events", response)

    def run_all_tests(self):
        """Run all tests in sequence"""
        print("🔍 STARTING VILLANYPRO ERP API TESTS")
        print("=" * 50)
        
        try:
            self.test_user_registration()
            self.test_authentication()
            self.test_dashboard_stats()
            self.test_customers_crud()
            self.test_jobs_crud()
            self.test_quotes_crud()
            self.test_ai_quote_generation()
            self.test_inventory_crud()
            self.test_role_based_access()
            self.test_calendar_events()
            
        except Exception as e:
            print(f"\n💥 CRITICAL ERROR: {str(e)}")
            self.errors.append(f"Critical test failure: {str(e)}")
        
        # Print final results
        print("=" * 50)
        print("📊 TEST RESULTS SUMMARY")
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed} (✅)")
        print(f"Failed: {len(self.errors)} (❌)")
        
        if self.errors:
            print("\n🚨 FAILURES:")
            for error in self.errors:
                print(f"  - {error}")
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        print(f"\nSuccess Rate: {success_rate:.1f}%")
        
        if success_rate >= 80:
            print("🎉 OVERALL: GOOD - Most functionality working")
            return 0
        elif success_rate >= 60:
            print("⚠️  OVERALL: MODERATE - Some issues need attention")
            return 1
        else:
            print("🚨 OVERALL: POOR - Major issues detected")
            return 2

if __name__ == "__main__":
    tester = VillanyProAPITester()
    exit_code = tester.run_all_tests()
    sys.exit(exit_code)