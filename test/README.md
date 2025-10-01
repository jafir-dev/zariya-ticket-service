# OTP Testing Documentation

This document provides comprehensive testing coverage for the OTP (One-Time Password) completion flow feature in the Zariya facility management platform.

## Test Coverage Overview

### 1. Backend Tests

#### Unit Tests (`otp.service.spec.ts`)
- **OTP Generation**: Tests cryptographically secure 6-digit OTP generation
- **OTP Storage**: Tests in-memory OTP storage with expiration handling
- **OTP Validation**: Tests OTP validation with attempt counting and max attempts
- **Rate Limiting**: Tests rate limiting between OTP requests
- **OTP Expiration**: Tests OTP expiration and cleanup
- **Email Notification**: Tests email sending with template rendering
- **Request Completion OTP**: Tests the complete OTP request flow
- **Verify OTP and Complete Ticket**: Tests OTP verification and ticket completion

#### Integration Tests (`otp-endpoints.e2e.spec.ts`)
- **POST /tickets/:id/otp/request**: Tests OTP request endpoint with all scenarios
- **POST /tickets/:id/complete**: Tests OTP verification and ticket completion
- **GET /tickets/:id/otp/status**: Tests admin OTP status endpoint
- **Authentication**: Tests proper JWT authentication and role-based access
- **Authorization**: Tests technician-only access to OTP endpoints
- **Error Handling**: Tests various error scenarios and proper HTTP status codes
- **Rate Limiting**: Tests API-level rate limiting
- **Data Validation**: Tests request body validation and sanitization

#### Email Notification Tests (`otp-email-notification.service.spec.ts`)
- **Email Template Rendering**: Tests proper template variable substitution
- **Email Content**: Tests email content including security warnings and ticket details
- **Email Sending**: Tests successful and failed email sending scenarios
- **Template Validation**: Tests template error handling
- **Performance**: Tests concurrent email requests and timeout handling
- **Integration**: Tests email service integration with OTP flow

### 2. Frontend Tests (Flutter)

#### Widget Tests

##### OTP Request Widget (`otp_request_widget_test.dart`)
- **Initial UI**: Tests proper display of request button and instructions
- **Loading States**: Tests loading indicators during OTP request
- **Success States**: Tests success message and resend button display
- **Error States**: Tests error message display and retry functionality
- **Network Errors**: Tests graceful handling of network failures
- **Resend Functionality**: Tests OTP resend with updated expiration times
- **Callback Handling**: Tests proper callback invocation
- **State Management**: Tests widget state persistence across rebuilds
- **Button States**: Tests proper button enable/disable states

##### OTP Entry Widget (`otp_entry_widget_test.dart`)
- **Initial UI**: Tests proper display of 6 OTP input fields
- **OTP Entry**: Tests numeric input with proper validation
- **Auto-focus**: Tests automatic focus advancement between fields
- **Submit Handling**: Tests form submission with complete OTP
- **Clear Functionality**: Tests clearing all OTP fields
- **Loading States**: Tests loading indicators during verification
- **Success States**: Tests success handling and field clearing
- **Error States**: Tests error message display and field persistence
- **Network Errors**: Tests graceful handling of verification failures
- **Callback Handling**: Tests proper callback invocation
- **Input Validation**: Tests numeric-only input and length限制
- **Instructions Display**: Tests instruction section rendering

#### Screen Integration Tests (`ticket_detail_otp_flow_test.dart`)
- **Screen Integration**: Tests OTP widgets integration in ticket detail screen
- **State Management**: Tests BLoC state management integration
- **Workflow Testing**: Tests complete OTP request → entry → verification flow
- **Error Handling**: Tests error handling in screen context
- **Loading States**: Tests loading states across screen components
- **Refresh Functionality**: Tests data refresh after completion
- **Form Validation**: Tests form validation before submission
- **UI Consistency**: Tests consistent UI across different ticket states

## Test Scenarios

### Positive Test Cases
1. **Successful OTP Request**: Technician requests OTP, receives email with valid OTP
2. **Successful OTP Verification**: Technician enters correct OTP, ticket is completed
3. **Successful OTP Resend**: Technician successfully resends OTP after expiration
4. **Concurrent Sessions**: Multiple technicians can request OTPs simultaneously
5. **Email Delivery**: OTP emails are properly delivered with all required information
6. **Rate Limiting Reset**: Rate limiting properly resets after time window
7. **State Management**: Widget states persist correctly across rebuilds

### Negative Test Cases
1. **Invalid OTP**: Technician enters incorrect OTP, receives error message
2. **Expired OTP**: Technician enters expired OTP, receives expiration error
3. **Max Attempts**: Technician exceeds maximum OTP attempts, gets blocked
4. **Unauthorized Access**: Non-technician users cannot access OTP endpoints
5. **Invalid Ticket**: Attempting to request OTP for non-existent or invalid ticket
6. **Wrong Assignment**: Technician requesting OTP for unassigned ticket
7. **Invalid Status**: Attempting OTP request for completed/cancelled tickets
8. **Network Errors**: Graceful handling of network failures during OTP operations
9. **Email Failures**: Graceful handling of email sending failures
10. **Rate Limiting**: Proper enforcement of rate limiting between requests

### Edge Cases
1. **Concurrent OTP Requests**: Multiple simultaneous OTP requests for same ticket
2. **Database Failures**: Graceful handling of database connection issues
3. **Template Errors**: Graceful handling of email template rendering errors
4. **Invalid Email**: Handling invalid email addresses in tenant data
5. **Unicode Characters**: Proper handling of special characters in email content
6. **Timeout Scenarios**: Proper handling of email sending timeouts
7. **Memory Management**: Proper cleanup of expired OTPs from memory
8. **Session Expiration**: Handling of expired JWT tokens during OTP operations

## Security Testing

### Authentication & Authorization
- JWT token validation for all OTP endpoints
- Role-based access control (technician-only access)
- Session validation and expiration handling
- Token refresh mechanisms

### Data Validation
- Input sanitization for all OTP endpoints
- Length and format validation for OTP codes
- Ticket ID validation and existence checking
- Email address validation

### Rate Limiting & Security
- OTP request rate limiting (1 per minute per ticket)
- Maximum OTP attempts (3 attempts per OTP)
- OTP expiration (15 minutes)
- Brute force protection
- Memory-based OTP storage (no database persistence)

### Email Security
- Secure email template rendering
- No sensitive information in email logs
- Proper error handling without information leakage
- TLS encryption for email transmission

## Performance Testing

### Load Testing
- Concurrent OTP requests (100+ simultaneous requests)
- High-volume email sending scenarios
- Memory usage under heavy load
- Response time validation

### Stress Testing
- Database connection pooling under load
- Email service reliability under high volume
- Memory management during peak usage
- API endpoint response time under stress

## Test Configuration

### Backend Test Configuration
```typescript
// jest-e2e.json
{
  "testEnvironment": "node",
  "testRegex": ".e2e-spec.ts$",
  "transform": {
    "^.+\\.(t|j)s$": "ts-jest"
  },
  "testTimeout": 30000,
  "maxWorkers": 1
}
```

### Frontend Test Configuration
```dart
// Flutter test configuration
testWidgets('OTP Widget Tests', (WidgetTester tester) async {
  // Test setup and execution
});
```

## Running Tests

### Backend Tests
```bash
# Run all tests
npm test

# Run unit tests only
npm run test:unit

# Run integration tests only
npm run test:integration

# Run with coverage
npm run test:coverage
```

### Frontend Tests
```bash
# Run all widget tests
flutter test

# Run specific test file
flutter test test/features/technician/widgets/otp_request_widget_test.dart

# Run with coverage
flutter test --coverage
```

## Test Data Management

### Mock Data
- Mock users (technician, supervisor, tenant, admin)
- Mock tickets with various states
- Mock OTP service responses
- Mock email service responses

### Test Cleanup
- Automatic cleanup of test data after each test
- Database reset between test runs
- Memory cleanup for OTP storage
- Mock reset between tests

## Continuous Integration

### GitHub Actions Configuration
- Automatic test execution on PRs
- Test coverage reporting
- Code quality checks
- Security scanning integration

### Test Reporting
- JUnit XML report generation
- HTML coverage reports
- Test result aggregation
- Performance metric reporting

## Test Maintenance

### Test Organization
- Clear separation of unit, integration, and e2e tests
- Descriptive test names and documentation
- Proper test data management
- Consistent test structure

### Test Updates
- Regular test review and updates
- New feature test coverage
- Bug fix test validation
- Performance regression testing

This comprehensive testing approach ensures the OTP completion flow feature is thoroughly tested across all layers of the application, providing confidence in the reliability, security, and performance of the implementation.