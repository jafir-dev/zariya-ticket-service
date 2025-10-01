// Load Testing for Procurement Dashboard
// Simulates high concurrent usage scenarios

import axios from 'axios';
import { performance } from 'perf_hooks';

interface LoadTestConfig {
  concurrentUsers: number;
  duration: number;
  rampUpTime: number;
  baseUrl: string;
  endpoint: string;
}

interface LoadTestResult {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageResponseTime: number;
  minResponseTime: number;
  maxResponseTime: number;
  p95ResponseTime: number;
  p99ResponseTime: number;
  requestsPerSecond: number;
  errors: string[];
}

class ProcurementLoadTest {
  private config: LoadTestConfig;
  private results: LoadTestResult;
  private responseTimes: number[] = [];
  private errors: string[] = [];

  constructor(config: LoadTestConfig) {
    this.config = config;
    this.results = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      averageResponseTime: 0,
      minResponseTime: Infinity,
      maxResponseTime: 0,
      p95ResponseTime: 0,
      p99ResponseTime: 0,
      requestsPerSecond: 0,
      errors: []
    };
  }

  private async makeRequest(authToken: string): Promise<number> {
    const startTime = performance.now();

    try {
      const response = await axios.get(`${this.config.baseUrl}${this.config.endpoint}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`,
          'Content-Type': 'application/json'
        },
        timeout: 5000 // 5 second timeout
      });

      const endTime = performance.now();
      const responseTime = endTime - startTime;

      if (response.status === 200) {
        this.responseTimes.push(responseTime);
        this.results.successfulRequests++;
      } else {
        this.results.failedRequests++;
        this.errors.push(`HTTP ${response.status}: ${response.statusText}`);
      }

      return responseTime;
    } catch (error) {
      const endTime = performance.now();
      const responseTime = endTime - startTime;

      this.results.failedRequests++;
      this.errors.push(`Request failed: ${error instanceof Error ? error.message : 'Unknown error'}`);

      return responseTime;
    }
  }

  private calculatePercentiles(): void {
    const sortedTimes = [...this.responseTimes].sort((a, b) => a - b);

    if (sortedTimes.length > 0) {
      this.results.minResponseTime = sortedTimes[0];
      this.results.maxResponseTime = sortedTimes[sortedTimes.length - 1];

      // Calculate P95
      const p95Index = Math.floor(sortedTimes.length * 0.95);
      this.results.p95ResponseTime = sortedTimes[p95Index] || 0;

      // Calculate P99
      const p99Index = Math.floor(sortedTimes.length * 0.99);
      this.results.p99ResponseTime = sortedTimes[p99Index] || 0;

      // Calculate average
      this.results.averageResponseTime = sortedTimes.reduce((sum, time) => sum + time, 0) / sortedTimes.length;
    }
  }

  private async simulateUser(userId: number, duration: number): Promise<void> {
    const authToken = `test-token-${userId}`;
    const endTime = Date.now() + (duration * 1000);

    while (Date.now() < endTime) {
      await this.makeRequest(authToken);

      // Add small delay between requests to simulate realistic user behavior
      await new Promise(resolve => setTimeout(resolve, Math.random() * 1000 + 500));
    }
  }

  private generateTestUsers(): string[] {
    const users: string[] = [];
    for (let i = 1; i <= this.config.concurrentUsers; i++) {
      users.push(`test-procurement-user-${i}`);
    }
    return users;
  }

  async runTest(): Promise<LoadTestResult> {
    console.log(`Starting load test with ${this.config.concurrentUsers} concurrent users for ${this.config.duration} seconds`);
    console.log(`Ramp up time: ${this.config.rampUpTime} seconds`);
    console.log(`Endpoint: ${this.config.baseUrl}${this.config.endpoint}`);

    const users = this.generateTestUsers();
    const userPromises: Promise<void>[] = [];

    // Ramp up users gradually
    const rampUpDelay = this.config.rampUpTime / this.config.concurrentUsers;

    for (let i = 0; i < users.length; i++) {
      const userPromise = new Promise<void>(async (resolve) => {
        // Wait for ramp up delay
        if (i > 0) {
          await new Promise(r => setTimeout(r, rampUpDelay * 1000));
        }

        await this.simulateUser(i + 1, this.config.duration);
        resolve();
      });

      userPromises.push(userPromise);
    }

    const testStartTime = Date.now();

    // Wait for all users to complete
    await Promise.all(userPromises);

    const testEndTime = Date.now();
    const totalTestDuration = (testEndTime - testStartTime) / 1000;

    // Calculate results
    this.results.totalRequests = this.results.successfulRequests + this.results.failedRequests;
    this.results.requestsPerSecond = this.results.totalRequests / totalTestDuration;
    this.results.errors = this.errors;

    this.calculatePercentiles();

    return this.results;
  }

  printResults(): void {
    console.log('\n=== Load Test Results ===');
    console.log(`Total Requests: ${this.results.totalRequests}`);
    console.log(`Successful Requests: ${this.results.successfulRequests}`);
    console.log(`Failed Requests: ${this.results.failedRequests}`);
    console.log(`Success Rate: ${((this.results.successfulRequests / this.results.totalRequests) * 100).toFixed(2)}%`);
    console.log(`Requests Per Second: ${this.results.requestsPerSecond.toFixed(2)}`);
    console.log(`Average Response Time: ${this.results.averageResponseTime.toFixed(2)}ms`);
    console.log(`Min Response Time: ${this.results.minResponseTime.toFixed(2)}ms`);
    console.log(`Max Response Time: ${this.results.maxResponseTime.toFixed(2)}ms`);
    console.log(`P95 Response Time: ${this.results.p95ResponseTime.toFixed(2)}ms`);
    console.log(`P99 Response Time: ${this.results.p99ResponseTime.toFixed(2)}ms`);

    if (this.results.errors.length > 0) {
      console.log('\n=== Errors ===');
      this.results.errors.slice(0, 10).forEach((error, index) => {
        console.log(`${index + 1}. ${error}`);
      });
      if (this.results.errors.length > 10) {
        console.log(`... and ${this.results.errors.length - 10} more errors`);
      }
    }
  }

  assessPerformance(): void {
    console.log('\n=== Performance Assessment ===');

    // Response time thresholds (in milliseconds)
    const thresholds = {
      excellent: 500,
      good: 1000,
      acceptable: 2000,
      poor: 5000
    };

    const avgTime = this.results.averageResponseTime;
    const p95Time = this.results.p95ResponseTime;
    const successRate = (this.results.successfulRequests / this.results.totalRequests) * 100;

    // Assess response times
    if (avgTime <= thresholds.excellent) {
      console.log('✅ Average response time is EXCELLENT');
    } else if (avgTime <= thresholds.good) {
      console.log('✅ Average response time is GOOD');
    } else if (avgTime <= thresholds.acceptable) {
      console.log('⚠️  Average response time is ACCEPTABLE');
    } else {
      console.log('❌ Average response time is POOR');
    }

    // Assess P95 response time
    if (p95Time <= thresholds.excellent) {
      console.log('✅ P95 response time is EXCELLENT');
    } else if (p95Time <= thresholds.good) {
      console.log('✅ P95 response time is GOOD');
    } else if (p95Time <= thresholds.acceptable) {
      console.log('⚠️  P95 response time is ACCEPTABLE');
    } else {
      console.log('❌ P95 response time is POOR');
    }

    // Assess success rate
    if (successRate >= 99) {
      console.log('✅ Success rate is EXCELLENT');
    } else if (successRate >= 95) {
      console.log('✅ Success rate is GOOD');
    } else if (successRate >= 90) {
      console.log('⚠️  Success rate is ACCEPTABLE');
    } else {
      console.log('❌ Success rate is POOR');
    }

    // Assess throughput
    const expectedRps = this.config.concurrentUsers * 0.5; // Conservative estimate
    if (this.results.requestsPerSecond >= expectedRps) {
      console.log('✅ Throughput is GOOD');
    } else {
      console.log('⚠️  Throughput is BELOW EXPECTED');
    }
  }
}

// Test configurations for different scenarios
const testConfigs = [
  {
    name: 'Light Load',
    config: {
      concurrentUsers: 10,
      duration: 30,
      rampUpTime: 5,
      baseUrl: 'http://localhost:3001/api',
      endpoint: '/procurement/dashboard'
    }
  },
  {
    name: 'Moderate Load',
    config: {
      concurrentUsers: 50,
      duration: 60,
      rampUpTime: 10,
      baseUrl: 'http://localhost:3001/api',
      endpoint: '/procurement/dashboard'
    }
  },
  {
    name: 'Heavy Load',
    config: {
      concurrentUsers: 100,
      duration: 120,
      rampUpTime: 20,
      baseUrl: 'http://localhost:3001/api',
      endpoint: '/procurement/dashboard'
    }
  }
];

// Main test runner
async function runLoadTests() {
  console.log('=== Procurement Dashboard Load Testing ===\n');

  for (const testConfig of testConfigs) {
    console.log(`\n🚀 Running ${testConfig.name} Test`);
    console.log('='.repeat(50));

    const loadTest = new ProcurementLoadTest(testConfig.config);
    const results = await loadTest.runTest();

    loadTest.printResults();
    loadTest.assessPerformance();

    console.log('\n' + '='.repeat(50));
  }
}

// Export for programmatic use
export { ProcurementLoadTest, runLoadTests };

// Run tests if this file is executed directly
if (require.main === module) {
  runLoadTests().catch(console.error);
}