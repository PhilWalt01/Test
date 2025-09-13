#!/usr/bin/env python3
"""
Backend API Testing for Electronic Components Inventory
Tests all CRUD operations, statistics, and low stock alerts
"""

import requests
import json
import uuid
from typing import Dict, List, Any
import os

# Get backend URL from environment
BACKEND_URL = "https://stock-circuit.preview.emergentagent.com/api"

class ComponentAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.created_components = []  # Track created components for cleanup
        self.test_results = {
            "passed": 0,
            "failed": 0,
            "errors": []
        }
    
    def log_result(self, test_name: str, success: bool, message: str = ""):
        """Log test result"""
        if success:
            self.test_results["passed"] += 1
            print(f"✅ {test_name}: PASSED {message}")
        else:
            self.test_results["failed"] += 1
            self.test_results["errors"].append(f"{test_name}: {message}")
            print(f"❌ {test_name}: FAILED - {message}")
    
    def test_server_health(self):
        """Test if server is running"""
        try:
            response = requests.get(f"{self.base_url.replace('/api', '')}/", timeout=10)
            if response.status_code == 200:
                self.log_result("Server Health Check", True, f"Status: {response.status_code}")
                return True
            else:
                self.log_result("Server Health Check", False, f"Status: {response.status_code}")
                return False
        except Exception as e:
            self.log_result("Server Health Check", False, f"Connection error: {str(e)}")
            return False
    
    def test_create_component(self):
        """Test POST /api/components - Create component"""
        test_component = {
            "name": "Arduino Uno R3",
            "reference": "ARD-UNO-R3",
            "description": "Microcontroller board based on ATmega328P with USB connection",
            "quantity": 25,
            "unit_price": 24.99,
            "category": "Microcontrollers",
            "minimum_stock": 5,
            "image_url": "https://example.com/arduino-uno.jpg"
        }
        
        try:
            response = requests.post(f"{self.base_url}/components", 
                                   json=test_component, 
                                   timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                # Verify UUID generation
                if "id" in data and len(data["id"]) == 36:  # UUID format
                    self.created_components.append(data["id"])
                    # Verify all fields are present
                    required_fields = ["id", "name", "reference", "description", "quantity", 
                                     "unit_price", "category", "minimum_stock", "created_at", "updated_at"]
                    missing_fields = [field for field in required_fields if field not in data]
                    
                    if not missing_fields:
                        self.log_result("Create Component", True, f"Component created with ID: {data['id']}")
                        return data
                    else:
                        self.log_result("Create Component", False, f"Missing fields: {missing_fields}")
                else:
                    self.log_result("Create Component", False, "Invalid or missing UUID")
            else:
                self.log_result("Create Component", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("Create Component", False, f"Exception: {str(e)}")
        
        return None
    
    def test_get_all_components(self):
        """Test GET /api/components - Get all components"""
        try:
            response = requests.get(f"{self.base_url}/components", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("Get All Components", True, f"Retrieved {len(data)} components")
                    return data
                else:
                    self.log_result("Get All Components", False, "Response is not a list")
            else:
                self.log_result("Get All Components", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("Get All Components", False, f"Exception: {str(e)}")
        
        return []
    
    def test_get_component_by_id(self, component_id: str):
        """Test GET /api/components/{id} - Get specific component"""
        try:
            response = requests.get(f"{self.base_url}/components/{component_id}", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if data.get("id") == component_id:
                    self.log_result("Get Component by ID", True, f"Retrieved component: {data.get('name')}")
                    return data
                else:
                    self.log_result("Get Component by ID", False, "ID mismatch in response")
            elif response.status_code == 404:
                self.log_result("Get Component by ID", False, "Component not found (404)")
            else:
                self.log_result("Get Component by ID", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("Get Component by ID", False, f"Exception: {str(e)}")
        
        return None
    
    def test_update_component(self, component_id: str):
        """Test PUT /api/components/{id} - Update component"""
        update_data = {
            "name": "Arduino Uno R3 - Updated",
            "quantity": 30,
            "unit_price": 22.99,
            "description": "Updated microcontroller board with enhanced features"
        }
        
        try:
            response = requests.put(f"{self.base_url}/components/{component_id}", 
                                  json=update_data, 
                                  timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                # Verify updates were applied
                if (data.get("name") == update_data["name"] and 
                    data.get("quantity") == update_data["quantity"] and
                    data.get("unit_price") == update_data["unit_price"]):
                    self.log_result("Update Component", True, "Component updated successfully")
                    return data
                else:
                    self.log_result("Update Component", False, "Update data not reflected in response")
            elif response.status_code == 404:
                self.log_result("Update Component", False, "Component not found (404)")
            else:
                self.log_result("Update Component", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("Update Component", False, f"Exception: {str(e)}")
        
        return None
    
    def test_quantity_update(self, component_id: str):
        """Test PATCH /api/components/{id}/quantity - Update quantity"""
        # Test adding quantity
        add_quantity = {"quantity_change": 10}
        
        try:
            response = requests.patch(f"{self.base_url}/components/{component_id}/quantity", 
                                    json=add_quantity, 
                                    timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                original_quantity = 30  # From previous update test
                expected_quantity = original_quantity + 10
                
                if data.get("quantity") == expected_quantity:
                    self.log_result("Quantity Update (Add)", True, f"Quantity updated to {data.get('quantity')}")
                    
                    # Test removing quantity
                    remove_quantity = {"quantity_change": -5}
                    response2 = requests.patch(f"{self.base_url}/components/{component_id}/quantity", 
                                             json=remove_quantity, 
                                             timeout=10)
                    
                    if response2.status_code == 200:
                        data2 = response2.json()
                        if data2.get("quantity") == expected_quantity - 5:
                            self.log_result("Quantity Update (Remove)", True, f"Quantity updated to {data2.get('quantity')}")
                        else:
                            self.log_result("Quantity Update (Remove)", False, f"Expected {expected_quantity - 5}, got {data2.get('quantity')}")
                    else:
                        self.log_result("Quantity Update (Remove)", False, f"Status: {response2.status_code}")
                    
                    # Test negative quantity prevention
                    large_remove = {"quantity_change": -1000}
                    response3 = requests.patch(f"{self.base_url}/components/{component_id}/quantity", 
                                             json=large_remove, 
                                             timeout=10)
                    
                    if response3.status_code == 400:
                        self.log_result("Negative Quantity Prevention", True, "Correctly prevented negative quantity")
                    else:
                        self.log_result("Negative Quantity Prevention", False, f"Should have returned 400, got {response3.status_code}")
                        
                else:
                    self.log_result("Quantity Update (Add)", False, f"Expected {expected_quantity}, got {data.get('quantity')}")
            else:
                self.log_result("Quantity Update (Add)", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("Quantity Update", False, f"Exception: {str(e)}")
    
    def test_statistics(self):
        """Test GET /api/stats - Get statistics"""
        try:
            response = requests.get(f"{self.base_url}/stats", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                required_fields = ["total_components", "low_stock_count", "total_value", "total_quantity"]
                
                if all(field in data for field in required_fields):
                    # Verify data types
                    if (isinstance(data["total_components"], int) and
                        isinstance(data["low_stock_count"], int) and
                        isinstance(data["total_value"], (int, float)) and
                        isinstance(data["total_quantity"], int)):
                        self.log_result("Statistics Endpoint", True, 
                                      f"Stats: {data['total_components']} components, "
                                      f"${data['total_value']:.2f} total value, "
                                      f"{data['low_stock_count']} low stock")
                        return data
                    else:
                        self.log_result("Statistics Endpoint", False, "Invalid data types in response")
                else:
                    missing = [f for f in required_fields if f not in data]
                    self.log_result("Statistics Endpoint", False, f"Missing fields: {missing}")
            else:
                self.log_result("Statistics Endpoint", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("Statistics Endpoint", False, f"Exception: {str(e)}")
        
        return None
    
    def test_low_stock_alert(self):
        """Test GET /api/components/low-stock/alert - Get low stock components"""
        try:
            response = requests.get(f"{self.base_url}/components/low-stock/alert", timeout=10)
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    # Verify low stock logic (quantity <= minimum_stock)
                    valid_low_stock = True
                    for component in data:
                        if component.get("quantity", 0) > component.get("minimum_stock", 5):
                            valid_low_stock = False
                            break
                    
                    if valid_low_stock:
                        self.log_result("Low Stock Alert", True, f"Found {len(data)} low stock components")
                        return data
                    else:
                        self.log_result("Low Stock Alert", False, "Invalid low stock logic - found components with quantity > minimum_stock")
                else:
                    self.log_result("Low Stock Alert", False, "Response is not a list")
            else:
                self.log_result("Low Stock Alert", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("Low Stock Alert", False, f"Exception: {str(e)}")
        
        return []
    
    def test_delete_component(self, component_id: str):
        """Test DELETE /api/components/{id} - Delete component"""
        try:
            response = requests.delete(f"{self.base_url}/components/{component_id}", timeout=10)
            
            if response.status_code == 200:
                # Verify component is actually deleted
                get_response = requests.get(f"{self.base_url}/components/{component_id}", timeout=10)
                if get_response.status_code == 404:
                    self.log_result("Delete Component", True, "Component deleted successfully")
                    return True
                else:
                    self.log_result("Delete Component", False, "Component still exists after deletion")
            elif response.status_code == 404:
                self.log_result("Delete Component", False, "Component not found (404)")
            else:
                self.log_result("Delete Component", False, f"Status: {response.status_code}, Response: {response.text}")
        except Exception as e:
            self.log_result("Delete Component", False, f"Exception: {str(e)}")
        
        return False
    
    def create_test_components(self):
        """Create multiple test components for comprehensive testing"""
        test_components = [
            {
                "name": "Raspberry Pi 4B",
                "reference": "RPI-4B-4GB",
                "description": "Single-board computer with 4GB RAM",
                "quantity": 3,  # Low stock
                "unit_price": 75.00,
                "category": "Single Board Computers",
                "minimum_stock": 5,
                "image_url": "https://example.com/rpi4.jpg"
            },
            {
                "name": "ESP32 DevKit",
                "reference": "ESP32-DEVKIT-V1",
                "description": "WiFi and Bluetooth microcontroller development board",
                "quantity": 15,
                "unit_price": 12.50,
                "category": "Microcontrollers",
                "minimum_stock": 10,
                "image_url": "https://example.com/esp32.jpg"
            },
            {
                "name": "Resistor 10K Ohm",
                "reference": "RES-10K-1/4W",
                "description": "Carbon film resistor 10K Ohm 1/4W 5%",
                "quantity": 2,  # Low stock
                "unit_price": 0.05,
                "category": "Passive Components",
                "minimum_stock": 50,
                "image_url": "https://example.com/resistor.jpg"
            }
        ]
        
        created_ids = []
        for component in test_components:
            try:
                response = requests.post(f"{self.base_url}/components", json=component, timeout=10)
                if response.status_code == 200:
                    data = response.json()
                    created_ids.append(data["id"])
                    self.created_components.append(data["id"])
            except Exception as e:
                print(f"Failed to create test component: {e}")
        
        return created_ids
    
    def cleanup_test_components(self):
        """Clean up created test components"""
        print("\n🧹 Cleaning up test components...")
        for component_id in self.created_components:
            try:
                requests.delete(f"{self.base_url}/components/{component_id}", timeout=10)
            except Exception as e:
                print(f"Failed to delete component {component_id}: {e}")
    
    def run_comprehensive_tests(self):
        """Run all backend API tests"""
        print("🚀 Starting Electronic Components Inventory Backend API Tests")
        print(f"🔗 Testing against: {self.base_url}")
        print("=" * 80)
        
        # Test server health first
        if not self.test_server_health():
            print("❌ Server is not accessible. Aborting tests.")
            return self.test_results
        
        # Create test components for comprehensive testing
        print("\n📦 Creating test components...")
        test_ids = self.create_test_components()
        
        # Test basic CRUD operations
        print("\n🔧 Testing CRUD Operations...")
        created_component = self.test_create_component()
        
        if created_component:
            component_id = created_component["id"]
            
            # Test read operations
            self.test_get_all_components()
            self.test_get_component_by_id(component_id)
            
            # Test update operations
            self.test_update_component(component_id)
            self.test_quantity_update(component_id)
        
        # Test statistics and alerts
        print("\n📊 Testing Statistics and Alerts...")
        self.test_statistics()
        self.test_low_stock_alert()
        
        # Test delete operation
        if created_component:
            print("\n🗑️ Testing Delete Operation...")
            self.test_delete_component(created_component["id"])
        
        # Cleanup
        self.cleanup_test_components()
        
        # Print summary
        print("\n" + "=" * 80)
        print("📋 TEST SUMMARY")
        print("=" * 80)
        print(f"✅ Passed: {self.test_results['passed']}")
        print(f"❌ Failed: {self.test_results['failed']}")
        
        if self.test_results['errors']:
            print("\n🚨 FAILED TESTS:")
            for error in self.test_results['errors']:
                print(f"   • {error}")
        
        success_rate = (self.test_results['passed'] / 
                       (self.test_results['passed'] + self.test_results['failed']) * 100 
                       if (self.test_results['passed'] + self.test_results['failed']) > 0 else 0)
        print(f"\n📈 Success Rate: {success_rate:.1f}%")
        
        return self.test_results

def main():
    """Main test execution"""
    tester = ComponentAPITester()
    results = tester.run_comprehensive_tests()
    
    # Exit with appropriate code
    if results['failed'] > 0:
        exit(1)
    else:
        exit(0)

if __name__ == "__main__":
    main()