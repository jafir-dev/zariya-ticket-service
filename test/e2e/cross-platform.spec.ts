import { test, expect } from '@playwright/test';

test.describe('Cross-Platform Ticket Management', () => {
  test.beforeEach(async ({ context }) => {
    // Enable console log monitoring
    context.on('console', msg => {
      console.log(`Console ${msg.type()}: ${msg.text()}`);
    });

    // Mock authentication for all routes
    await context.route('**/auth/**', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'user-1',
          email: 'tenant@example.com',
          fullName: 'John Doe',
          role: 'TENANT',
        }),
      });
    });

    // Mock ticket API
    await context.route('**/api/tickets**', (route) => {
      if (route.request().method() === 'GET') {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            tickets: [
              {
                id: 'cross-platform-ticket',
                title: 'Cross-Platform Test Ticket',
                description: 'Created for cross-platform testing',
                status: 'NEW',
                priority: 'MEDIUM',
                category: 'General',
                location: {
                  propertyId: 'property-1',
                  propertyName: 'Test Property',
                  unitNumber: '101',
                },
                creator: {
                  id: 'user-1',
                  email: 'tenant@example.com',
                  fullName: 'John Doe',
                  role: 'TENANT',
                },
                supervisor: {
                  id: 'supervisor-1',
                  email: 'supervisor@example.com',
                  fullName: 'Jane Smith',
                  role: 'SUPERVISOR',
                },
                mediaFiles: [],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            ],
            pagination: {
              page: 1,
              limit: 10,
              total: 1,
              pages: 1,
            },
          }),
        });
      }
    });
  });

  test('should provide consistent experience across mobile and web', async ({ page }) => {
    // Test mobile experience
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/mobile/tickets');

    // Verify mobile layout
    await expect(page.locator('[data-testid="mobile-ticket-list"]')).toBeVisible();
    await expect(page.locator('[data-testid="mobile-fab"]')).toBeVisible();
    await expect(page.locator('[data-testid="ticket-item"]')).toBeVisible();

    // Get ticket details from mobile
    const mobileTitle = await page.locator('[data-testid="ticket-title"]').textContent();
    const mobileStatus = await page.locator('[data-testid="ticket-status"]').textContent();
    const mobilePriority = await page.locator('[data-testid="ticket-priority"]').textContent();

    // Test web experience
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/tickets');

    // Verify web layout
    await expect(page.locator('[data-testid="web-ticket-list"]')).toBeVisible();
    await expect(page.locator('[data-testid="web-header"]')).toBeVisible();
    await expect(page.locator('[data-testid="ticket-card"]')).toBeVisible();

    // Get ticket details from web
    const webTitle = await page.locator('[data-testid="ticket-title"]').textContent();
    const webStatus = await page.locator('[data-testid="ticket-status"]').textContent();
    const webPriority = await page.locator('[data-testid="ticket-priority"]').textContent();

    // Verify consistency
    expect(mobileTitle).toBe(webTitle);
    expect(mobileStatus).toBe(webStatus);
    expect(mobilePriority).toBe(webPriority);
  });

  test('should synchronize data between platforms', async ({ page }) => {
    // Create ticket on mobile
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/mobile/tickets/create');

    await page.fill('[data-testid="title-input"]', 'Sync Test Ticket');
    await page.fill('[data-testid="description-input"]', 'Created on mobile, should sync to web');
    await page.fill('[data-testid="property-name-input"]', 'Sync Property');

    await page.click('[data-testid="submit-button"]');
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible();

    // Switch to web and verify sync
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/tickets');

    // Verify ticket appears on web
    await expect(page.locator('[data-testid="ticket-title"]')).toContainText('Sync Test Ticket');
    await expect(page.locator('[data-testid="ticket-description"]')).toContainText('Created on mobile, should sync to web');

    // Update ticket on web
    await page.click('[data-testid="ticket-card"]');
    await page.click('[data-testid="edit-ticket"]');
    await page.fill('[data-testid="description"]', 'Updated on web, should sync back to mobile');
    await page.click('[data-testid="save-changes"]');

    // Switch back to mobile and verify sync
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/mobile/tickets');

    // Click on ticket to view details
    await page.click('[data-testid="ticket-item"]');

    // Verify updated description
    await expect(page.locator('[data-testid="ticket-description"]')).toContainText('Updated on web, should sync back to mobile');
  });

  test('should handle offline scenarios consistently', async ({ page }) => {
    // Test mobile offline
    await page.setViewportSize({ width: 375, height: 667 });
    await page.context().setOffline(true);

    await page.goto('/mobile/tickets/create');
    await page.fill('[data-testid="title-input"]', 'Mobile Offline Ticket');
    await page.fill('[data-testid="description-input"]', 'Created offline on mobile');
    await page.fill('[data-testid="property-name-input"]', 'Offline Property');

    await page.click('[data-testid="submit-button"]');
    await expect(page.locator('[data-testid="queued-message"]')).toBeVisible();

    // Go online
    await page.context().setOffline(false);
    await expect(page.locator('[data-testid="sync-complete"]')).toBeVisible();

    // Test web offline
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.context().setOffline(true);

    await page.goto('/tickets/create');
    await page.fill('[data-testid="title"]', 'Web Offline Ticket');
    await page.fill('[data-testid="description"]', 'Created offline on web');
    await page.fill('[data-testid="property-name"]', 'Web Offline Property');

    await page.click('[data-testid="submit-button"]');
    await expect(page.locator('[data-testid="queued-message"]')).toBeVisible();

    // Go online
    await page.context().setOffline(false);
    await expect(page.locator('[data-testid="sync-complete"]')).toBeVisible();

    // Verify both tickets appear when online
    await page.goto('/tickets');
    await expect(page.locator('[data-testid="ticket-card"]')).toHaveCount(2);
  });

  test('should maintain consistent authentication across platforms', async ({ page }) => {
    // Login on mobile
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/mobile/login');

    await page.fill('[data-testid="email"]', 'tenant@example.com');
    await page.fill('[data-testid="password"]', 'password123');
    await page.click('[data-testid="login-button"]');

    // Verify mobile login
    await expect(page).toHaveURL('/mobile/tickets');
    await expect(page.locator('[data-testid="user-menu"]')).toBeVisible();
    await expect(page.locator('[data-testid="user-name"]')).toContainText('John Doe');

    // Switch to web - should be already authenticated
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/tickets');

    // Verify web authentication
    await expect(page.locator('[data-testid="user-avatar"]')).toBeVisible();
    await expect(page.locator('[data-testid="user-dropdown"]')).toContainText('John Doe');

    // Logout from web
    await page.click('[data-testid="user-dropdown"]');
    await page.click('[data-testid="logout-button"]');

    // Switch back to mobile - should also be logged out
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/mobile/tickets');

    // Verify mobile logout
    await expect(page).toHaveURL('/mobile/login');
  });

  test('should handle responsive form layouts consistently', async ({ page }) => {
    // Test form on mobile
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/mobile/tickets/create');

    // Verify mobile form layout
    await expect(page.locator('[data-testid="mobile-form"]')).toBeVisible();
    await expect(page.locator('[data-testid="form-title"]')).toBeVisible();
    await expect(page.locator('[data-testid="form-description"]')).toBeVisible();

    // Fill form on mobile
    await page.fill('[data-testid="title-input"]', 'Responsive Form Test');
    await page.fill('[data-testid="description-input"]', 'Testing responsive form layout');
    await page.fill('[data-testid="property-name-input"]', 'Responsive Property');

    // Save as draft
    await page.click('[data-testid="save-draft"]');

    // Test same form on web
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/tickets/create');

    // Verify web form layout
    await expect(page.locator('[data-testid="web-form"]')).toBeVisible();
    await expect(page.locator('[data-testid="form-header"]')).toBeVisible();
    await expect(page.locator('[data-testid="form-sections"]')).toBeVisible();

    // Verify draft was restored
    await expect(page.locator('[data-testid="title"]')).toHaveValue('Responsive Form Test');
    await expect(page.locator('[data-testid="description"]')).toHaveValue('Testing responsive form layout');
    await expect(page.locator('[data-testid="property-name"]')).toHaveValue('Responsive Property');

    // Submit from web
    await page.click('[data-testid="submit-button"]');
    await expect(page.locator('[data-testid="success-toast"]')).toBeVisible();
  });

  test('should maintain consistent error handling', async ({ page }) => {
    // Mock error responses
    await page.route('**/api/tickets', (route) => {
      if (route.request().method() === 'POST') {
        route.fulfill({
          status: 400,
          contentType: 'application/json',
          body: JSON.stringify({
            message: 'Validation failed',
            errors: {
              title: ['Title is required'],
              description: ['Description is required'],
            },
          }),
        });
      }
    });

    // Test mobile error handling
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/mobile/tickets/create');

    await page.click('[data-testid="submit-button"]');

    // Verify mobile error display
    await expect(page.locator('[data-testid="error-dialog"]')).toBeVisible();
    await expect(page.locator('[data-testid="error-message"]')).toContainText('Validation failed');
    await expect(page.locator('[data-testid="field-error-title"]')).toBeVisible();
    await expect(page.locator('[data-testid="field-error-description"]')).toBeVisible();

    // Test web error handling
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/tickets/create');

    await page.click('[data-testid="submit-button"]');

    // Verify web error display
    await expect(page.locator('[data-testid="error-alert"]')).toBeVisible();
    await expect(page.locator('[data-testid="error-message"]')).toContainText('Validation failed');
    await expect(page.locator('[data-testid="field-error-title"]')).toBeVisible();
    await expect(page.locator('[data-testid="field-error-description"]')).toBeVisible();
  });

  test('should provide consistent loading states', async ({ page }) => {
    // Mock slow response
    await page.route('**/api/tickets', async (route) => {
      await new Promise(resolve => setTimeout(resolve, 2000));
      route.continue();
    });

    // Test mobile loading
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/mobile/tickets');

    // Verify mobile loading indicator
    await expect(page.locator('[data-testid="mobile-loading"]')).toBeVisible();
    await expect(page.locator('[data-testid="mobile-spinner"]')).toBeVisible();

    // Wait for load to complete
    await expect(page.locator('[data-testid="mobile-loading"]')).not.toBeVisible();

    // Test web loading
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/tickets');

    // Verify web loading indicator
    await expect(page.locator('[data-testid="web-loading"]')).toBeVisible();
    await expect(page.locator('[data-testid="web-skeleton"]')).toBeVisible();

    // Wait for load to complete
    await expect(page.locator('[data-testid="web-loading"]')).not.toBeVisible();
  });

  test('should maintain consistent accessibility features', async ({ page }) => {
    // Test mobile accessibility
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/mobile/tickets/create');

    // Verify mobile accessibility
    await expect(page.locator('[data-testid="title-input"]')).toHaveAttribute('aria-label', 'Ticket title');
    await expect(page.locator('[data-testid="description-input"]')).toHaveAttribute('aria-label', 'Ticket description');

    // Test keyboard navigation on mobile
    await page.press('[data-testid="title-input"]', 'Tab');
    await expect(page.locator('[data-testid="description-input"]')).toBeFocused();

    // Test web accessibility
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/tickets/create');

    // Verify web accessibility
    await expect(page.locator('[data-testid="title"]')).toHaveAttribute('aria-required', 'true');
    await expect(page.locator('[data-testid="title"]')).toHaveAttribute('aria-describedby', 'title-help');

    // Test keyboard navigation on web
    await page.press('[data-testid="title"]', 'Tab');
    await expect(page.locator('[data-testid="description"]')).toBeFocused();

    // Test screen reader announcements
    await page.fill('[data-testid="title"]', 'Accessibility Test');
    await page.click('[data-testid="submit-button"]');

    // Verify success announcement on both platforms
    await expect(page.locator('[role="alert"]')).toContainText('Ticket created successfully');
  });

  test('should handle file uploads consistently', async ({ page }) => {
    // Test mobile file upload
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/mobile/tickets/create');

    // Mock file upload
    await page.route('**/api/files/upload', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'file-1',
          filename: 'test-image.jpg',
          storagePath: '/uploads/2025/9/30/ticket-1/test-image.jpg',
          mimeType: 'image/jpeg',
          fileSize: 1024000,
          category: 'ISSUE_PHOTO',
          uploadedBy: 'user-1',
          ticketId: 'ticket-1',
          createdAt: new Date().toISOString(),
        }),
      });
    });

    // Upload file on mobile
    const mobileFileInput = page.locator('[data-testid="mobile-file-input"]');
    await mobileFileInput.setInputFiles('./test/fixtures/test-image.jpg');

    // Verify mobile upload UI
    await expect(page.locator('[data-testid="mobile-upload-progress"]')).toBeVisible();
    await expect(page.locator('[data-testid="mobile-file-preview"]')).toBeVisible();

    // Test web file upload
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/tickets/create');

    // Upload file on web
    const webFileInput = page.locator('input[type="file"]');
    await webFileInput.setInputFiles('./test/fixtures/test-image.jpg');

    // Verify web upload UI
    await expect(page.locator('[data-testid="web-upload-progress"]')).toBeVisible();
    await expect(page.locator('[data-testid="web-file-preview"]')).toBeVisible();

    // Both should show similar file information
    const mobileFileName = await page.locator('[data-testid="mobile-file-name"]').textContent();
    const webFileName = await page.locator('[data-testid="web-file-name"]').textContent();

    expect(mobileFileName).toBe(webFileName);
  });
});