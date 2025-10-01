import { test, expect } from '@playwright/test';

test.describe('Mobile Ticket Creation Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Simulate mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Mock authentication
    await page.route('**/auth/profile', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          success: true,
          data: {
            id: 'user-1',
            email: 'tenant@example.com',
            fullName: 'John Doe',
            role: 'TENANT',
          },
        }),
      });
    });

    // Mock ticket service endpoints
    await page.route('**/tickets*', (route) => {
      if (route.request().method() === 'GET') {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              tickets: [],
              pagination: {
                page: 1,
                limit: 10,
                total: 0,
                pages: 0,
              },
            },
          }),
        });
      } else if (route.request().method() === 'POST') {
        route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              id: 'ticket-1',
              title: 'Leaking Kitchen Faucet',
              description: 'The kitchen sink faucet has been leaking continuously for the past 2 days.',
              status: 'NEW',
              priority: 'MEDIUM',
              category: 'Plumbing',
              location: {
                propertyId: 'property-1',
                propertyName: 'Sunset Apartments',
                unitNumber: 'A-101',
                floor: '1',
                area: 'Kitchen',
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
          }),
        });
      }
    });

    // Mock file service endpoints
    await page.route('**/files/upload', (route) => {
      if (route.request().method() === 'POST') {
        route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              id: 'file-1',
              filename: 'kitchen-faucet-leak.jpg',
              storagePath: '/uploads/2025/9/30/ticket-1/kitchen-faucet-leak.jpg',
              mimeType: 'image/jpeg',
              fileSize: 2048000,
              category: 'ISSUE_PHOTO',
              uploadedBy: 'user-1',
              ticketId: 'ticket-1',
              metadata: {
                width: 1920,
                height: 1080,
              },
              createdAt: new Date().toISOString(),
            },
          }),
        });
      }
    });

    // Navigate to the app
    await page.goto('/mobile/');
  });

  test('should create a ticket with text description only', async ({ page }) => {
    // Navigate to ticket list
    await page.click('[data-testid="tickets-tab"]');
    await expect(page).toHaveURL('/mobile/tickets');

    // Click on create ticket button
    await page.click('[data-testid="create-ticket-button"]');
    await expect(page).toHaveURL('/mobile/tickets/create');

    // Fill in ticket details
    await page.fill('[data-testid="title-input"]', 'Leaking Kitchen Faucet');
    await page.fill('[data-testid="description-input"]', 'The kitchen sink faucet has been leaking continuously for the past 2 days. Water is dripping and causing water wastage.');

    // Select priority
    await page.click('[data-testid="priority-select"]');
    await page.click('[data-testid="priority-medium"]');

    // Select category
    await page.click('[data-testid="category-select"]');
    await page.click('[data-testid="category-plumbing"]');

    // Fill location details
    await page.fill('[data-testid="property-name-input"]', 'Sunset Apartments');
    await page.fill('[data-testid="unit-number-input"]', 'A-101');
    await page.fill('[data-testid="floor-input"]', '1');
    await page.fill('[data-testid="area-input"]', 'Kitchen');

    // Submit the form
    await page.click('[data-testid="submit-button"]');

    // Verify success message
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="success-message"]')).toContainText('Ticket created successfully');

    // Navigate back to ticket list
    await page.click('[data-testid="back-to-tickets"]');

    // Verify ticket appears in the list
    await expect(page.locator('[data-testid="ticket-item"]')).toBeVisible();
    await expect(page.locator('[data-testid="ticket-title"]')).toContainText('Leaking Kitchen Faucet');
    await expect(page.locator('[data-testid="ticket-status"]')).toContainText('NEW');
    await expect(page.locator('[data-testid="ticket-priority"]')).toContainText('MEDIUM');
  });

  test('should create a ticket with media files', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-tab"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Fill in basic ticket details
    await page.fill('[data-testid="title-input"]', 'Broken Window');
    await page.fill('[data-testid="description-input"]', 'Bedroom window is cracked and needs immediate repair.');

    // Select priority
    await page.click('[data-testid="priority-select"]');
    await page.click('[data-testid="priority-high"]');

    // Select category
    await page.click('[data-testid="category-select"]');
    await page.click('[data-testid="category-general"]');

    // Fill location details
    await page.fill('[data-testid="property-name-input"]', 'Sunset Apartments');
    await page.fill('[data-testid="unit-number-input"]', 'B-205');
    await page.fill('[data-testid="floor-input"]', '2');
    await page.fill('[data-testid="area-input"]', 'Bedroom');

    // Simulate file upload
    const fileInput = page.locator('[data-testid="file-input"]');
    await fileInput.setInputFiles('./test/fixtures/broken-window.jpg');

    // Wait for file to be uploaded
    await expect(page.locator('[data-testid="file-upload-progress"]')).toBeVisible();
    await expect(page.locator('[data-testid="file-upload-success"]')).toBeVisible();

    // Verify file preview
    await expect(page.locator('[data-testid="file-preview"]')).toBeVisible();
    await expect(page.locator('[data-testid="file-name"]')).toContainText('broken-window.jpg');

    // Submit the form
    await page.click('[data-testid="submit-button"]');

    // Verify success
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    await expect(page.locator('[data-testid="success-message"]')).toContainText('Ticket created successfully');

    // Navigate to ticket details
    await page.click('[data-testid="view-ticket-details"]');

    // Verify media files are displayed
    await expect(page.locator('[data-testid="media-file"]')).toBeVisible();
    await expect(page.locator('[data-testid="file-download"]')).toBeVisible();
  });

  test('should validate required fields', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-tab"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Try to submit without filling required fields
    await page.click('[data-testid="submit-button"]');

    // Verify validation errors
    await expect(page.locator('[data-testid="title-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="description-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="property-error"]')).toBeVisible();

    // Fill only title
    await page.fill('[data-testid="title-input"]', 'Test Ticket');
    await page.click('[data-testid="submit-button"]');

    // Verify other fields still show errors
    await expect(page.locator('[data-testid="description-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="property-error"]')).toBeVisible();

    // Title error should be gone
    await expect(page.locator('[data-testid="title-error"]')).not.toBeVisible();
  });

  test('should handle file upload errors gracefully', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-tab"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Fill basic ticket details
    await page.fill('[data-testid="title-input"]', 'AC Not Working');
    await page.fill('[data-testid="description-input"]', 'Air conditioning unit is not cooling properly.');

    // Mock file upload error
    await page.route('**/files/upload', (route) => {
      route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          success: false,
          message: 'File upload failed: File size exceeds maximum allowed size',
        }),
      });
    });

    // Try to upload a large file
    const fileInput = page.locator('[data-testid="file-input"]');
    await fileInput.setInputFiles('./test/fixtures/large-file.jpg');

    // Verify error message
    await expect(page.locator('[data-testid="upload-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="upload-error"]')).toContainText('File size exceeds maximum allowed size');

    // Should still be able to submit without files
    await page.click('[data-testid="submit-button"]');

    // Verify success
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
  });

  test('should handle network errors during submission', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-tab"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Fill ticket details
    await page.fill('[data-testid="title-input"]', 'Network Error Test');
    await page.fill('[data-testid="description-input"]', 'Testing network error handling.');
    await page.fill('[data-testid="property-name-input"]', 'Test Property');

    // Mock network error
    await page.route('**/tickets', (route) => {
      route.abort('failed');
    });

    // Submit form
    await page.click('[data-testid="submit-button"]');

    // Verify error message
    await expect(page.locator('[data-testid="network-error"]')).BeVisible();
    await expect(page.locator('[data-testid="network-error"]')).toContainText('Network error occurred');

    // Verify retry button
    await expect(page.locator('[data-testid="retry-button"]')).toBeVisible();

    // Click retry
    await page.click('[data-testid="retry-button"]');

    // Mock successful response
    await page.route('**/tickets', (route) => {
      if (route.request().method() === 'POST') {
        route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            success: true,
            data: {
              id: 'ticket-retry',
              title: 'Network Error Test',
              description: 'Testing network error handling.',
              status: 'NEW',
              priority: 'MEDIUM',
              category: 'General',
              location: {
                propertyId: 'property-1',
                propertyName: 'Test Property',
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
          }),
        });
      }
    });

    // Verify success after retry
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
  });

  test('should allow saving draft tickets', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-tab"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Fill partial ticket details
    await page.fill('[data-testid="title-input"]', 'Draft Ticket');
    await page.fill('[data-testid="description-input"]', 'This is a draft ticket that will be saved for later.');

    // Click save as draft
    await page.click('[data-testid="save-draft-button"]');

    // Verify draft saved message
    await expect(page.locator('[data-testid="draft-saved-message"]')).toBeVisible();

    // Navigate to ticket list
    await page.click('[data-testid="back-to-tickets"]');

    // Verify draft appears in drafts section
    await expect(page.locator('[data-testid="drafts-section"]')).toBeVisible();
    await expect(page.locator('[data-testid="draft-ticket"]')).toBeVisible();
    await expect(page.locator('[data-testid="draft-title"]')).toContainText('Draft Ticket');

    // Click on draft to continue editing
    await page.click('[data-testid="draft-ticket"]');

    // Verify form is pre-filled
    await expect(page.locator('[data-testid="title-input"]')).toHaveValue('Draft Ticket');
    await expect(page.locator('[data-testid="description-input"]')).toHaveValue('This is a draft ticket that will be saved for later.');

    // Complete the ticket and submit
    await page.fill('[data-testid="property-name-input"]', 'Completed Property');
    await page.click('[data-testid="submit-button"]');

    // Verify success
    await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
  });

  test('should handle offline mode and queue uploads', async ({ page }) => {
    // Simulate offline mode
    await page.context().setOffline(true);

    // Navigate to create ticket
    await page.click('[data-testid="tickets-tab"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Fill ticket details
    await page.fill('[data-testid="title-input"]', 'Offline Ticket');
    await page.fill('[data-testid="description-input"]', 'Created while offline.');
    await page.fill('[data-testid="property-name-input"]', 'Offline Property');

    // Try to upload file while offline
    const fileInput = page.locator('[data-testid="file-input"]');
    await fileInput.setInputFiles('./test/fixtures/offline-image.jpg');

    // Verify queued message
    await expect(page.locator('[data-testid="offline-queued-message"]')).toBeVisible();

    // Submit form
    await page.click('[data-testid="submit-button"]');

    // Verify queued for sync message
    await expect(page.locator('[data-testid="queued-for-sync"]')).toBeVisible();

    // Go back online
    await page.context().setOffline(false);

    // Wait for sync to complete
    await expect(page.locator('[data-testid="sync-complete"]')).toBeVisible();

    // Verify ticket appears in list
    await page.click('[data-testid="back-to-tickets"]');
    await expect(page.locator('[data-testid="ticket-title"]')).toContainText('Offline Ticket');
  });

  test('should provide accessibility support', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-tab"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Verify form labels are properly associated
    const titleLabel = page.locator('label[for="title-input"]');
    await expect(titleLabel).toBeVisible();
    await expect(titleLabel).toContainText('Title');

    const descriptionLabel = page.locator('label[for="description-input"]');
    await expect(descriptionLabel).toBeVisible();
    await expect(descriptionLabel).ContainsText('Description');

    // Verify ARIA attributes
    const titleInput = page.locator('[data-testid="title-input"]');
    await expect(titleInput).toHaveAttribute('aria-required', 'true');
    await expect(titleInput).toHaveAttribute('aria-describedby', 'title-error');

    // Test keyboard navigation
    await page.press('[data-testid="title-input"]', 'Tab');
    await expect(page.locator('[data-testid="description-input"]')).toBeFocused();

    await page.press('[data-testid="description-input"]', 'Tab');
    await expect(page.locator('[data-testid="priority-select"]')).toBeFocused();

    // Test screen reader announcements
    await page.fill('[data-testid="title-input"]', 'Accessibility Test');
    await page.click('[data-testid="submit-button"]');

    // Verify success announcement
    await expect(page.locator('[role="alert"]')).toContainText('Ticket created successfully');
  });
});