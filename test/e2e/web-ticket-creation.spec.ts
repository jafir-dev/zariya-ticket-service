import { test, expect } from '@playwright/test';

test.describe('Web Ticket Creation Flow', () => {
  test.beforeEach(async ({ page }) => {
    // Simulate desktop viewport
    await page.setViewportSize({ width: 1280, height: 720 });

    // Mock authentication
    await page.route('**/api/auth/profile', (route) => {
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

    // Mock API responses
    await page.route('**/api/tickets*', (route) => {
      if (route.request().method() === 'GET') {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            tickets: [],
            pagination: {
              page: 1,
              limit: 10,
              total: 0,
              pages: 0,
            },
          }),
        });
      } else if (route.request().method() === 'POST') {
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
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
          }),
        });
      }
    });

    // Mock file upload
    await page.route('**/api/files/upload', (route) => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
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
        }),
      });
    });

    // Navigate to the web app
    await page.goto('/');
  });

  test('should create a ticket from the web interface', async ({ page }) => {
    // Navigate to tickets page
    await page.click('[data-testid="tickets-link"]');
    await expect(page).toHaveURL('/tickets');

    // Click create ticket button
    await page.click('[data-testid="create-ticket-button"]');
    await expect(page).toHaveURL('/tickets/create');

    // Fill in the form
    await page.fill('[data-testid="title"]', 'Leaking Kitchen Faucet');
    await page.fill('[data-testid="description"]', 'The kitchen sink faucet has been leaking continuously for the past 2 days. Water is dripping and causing water wastage.');

    // Select priority
    await page.click('[data-testid="priority-select"]');
    await page.click('[data-testid="priority-medium"]');

    // Select category
    await page.click('[data-testid="category-select"]');
    await page.click('[data-testid="category-plumbing"]');

    // Fill location details
    await page.fill('[data-testid="property-name"]', 'Sunset Apartments');
    await page.fill('[data-testid="unit-number"]', 'A-101');
    await page.fill('[data-testid="floor"]', '1');
    await page.fill('[data-testid="area"]', 'Kitchen');

    // Submit the form
    await page.click('[data-testid="submit-button"]');

    // Verify success message
    await expect(page.locator('[data-testid="success-toast"]')).toBeVisible();
    await expect(page.locator('[data-testid="success-toast"]')).toContainText('Ticket created successfully');

    // Should redirect to tickets list
    await expect(page).toHaveURL('/tickets');

    // Verify ticket appears in the list
    await expect(page.locator('[data-testid="ticket-card"]')).toBeVisible();
    await expect(page.locator('[data-testid="ticket-title"]')).toContainText('Leaking Kitchen Faucet');
    await expect(page.locator('[data-testid="ticket-status"]')).toContainText('NEW');
  });

  test('should handle drag and drop file upload', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-link"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Fill basic ticket info
    await page.fill('[data-testid="title"]', 'Broken Window');
    await page.fill('[data-testid="description"]', 'Bedroom window is cracked and needs repair.');

    // Set up file drop zone
    const dropZone = page.locator('[data-testid="file-drop-zone"]');

    // Simulate drag and drop
    const fileInput = dropZone.locator('input[type="file"]');
    await fileInput.setInputFiles('./test/fixtures/broken-window.jpg');

    // Wait for file to be processed
    await expect(page.locator('[data-testid="file-preview"]')).toBeVisible();
    await expect(page.locator('[data-testid="file-name"]')).toContainText('broken-window.jpg');
    await expect(page.locator('[data-testid="file-size"]')).toBeVisible();

    // Verify upload progress
    await expect(page.locator('[data-testid="upload-progress"]')).toBeVisible();
    await expect(page.locator('[data-testid="upload-complete"]')).toBeVisible();

    // Complete the form and submit
    await page.fill('[data-testid="property-name"]', 'Sunset Apartments');
    await page.click('[data-testid="submit-button"]');

    // Verify success
    await expect(page.locator('[data-testid="success-toast"]')).toBeVisible();
  });

  test('should show real-time form validation', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-link"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Try to submit empty form
    await page.click('[data-testid="submit-button"]');

    // Verify validation errors appear
    await expect(page.locator('[data-testid="title-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="description-error"]')).toBeVisible();
    await expect(page.locator('[data-testid="property-error"]')).BeVisible();

    // Start typing title
    await page.fill('[data-testid="title"]', 'A');

    // Title error should disappear
    await expect(page.locator('[data-testid="title-error"]')).not.toBeVisible();

    // Clear title
    await page.fill('[data-testid="title"]', '');

    // Title error should reappear
    await expect(page.locator('[data-testid="title-error"]')).toBeVisible();

    // Fill title with valid length
    await page.fill('[data-testid="title"]', 'Valid Title');

    // Error should disappear
    await expect(page.locator('[data-testid="title-error"]')).not.toBeVisible();

    // Try to submit with long title (should fail)
    await page.fill('[data-testid="title"]', 'A'.repeat(256));
    await page.click('[data-testid="submit-button"]');

    // Should show length error
    await expect(page.locator('[data-testid="title-length-error"]')).toBeVisible();
  });

  test('should provide auto-save functionality', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-link"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Fill some fields
    await page.fill('[data-testid="title"]', 'Auto-save Test');
    await page.fill('[data-testid="description"]', 'This ticket should be auto-saved');

    // Wait for auto-save (simulate with delay)
    await page.waitForTimeout(2000);

    // Verify auto-save indicator
    await expect(page.locator('[data-testid="auto-saved"]')).toBeVisible();

    // Navigate away from page
    await page.click('[data-testid="cancel-button"]');

    // Confirm navigation (should show draft saved message)
    await expect(page.locator('[data-testid="draft-saved-dialog"]')).toBeVisible();

    // Return to create ticket
    await page.click('[data-testid="restore-draft"]');

    // Verify fields are restored
    await expect(page.locator('[data-testid="title"]')).toHaveValue('Auto-save Test');
    await expect(page.locator('[data-testid="description"]')).toHaveValue('This ticket should be auto-saved');
  });

  test('should handle file upload errors gracefully', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-link"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Mock file upload error
    await page.route('**/api/files/upload', (route) => {
      route.fulfill({
        status: 400,
        contentType: 'application/json',
        body: JSON.stringify({
          message: 'File type not supported',
        }),
      });
    });

    // Try to upload invalid file
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles('./test/fixtures/invalid-file.exe');

    // Verify error message
    await expect(page.locator('[data-testid="upload-error"]')).BeVisible();
    await expect(page.locator('[data-testid="upload-error"]')).toContainText('File type not supported');

    // Should still be able to submit without files
    await page.fill('[data-testid="title"]', 'Ticket without file');
    await page.fill('[data-testid="description"]', 'Description');
    await page.fill('[data-testid="property-name"]', 'Test Property');
    await page.click('[data-testid="submit-button"]');

    // Verify success
    await expect(page.locator('[data-testid="success-toast"]')).toBeVisible();
  });

  test('should show progress indicators for file uploads', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-link"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Mock slow file upload
    await page.route('**/api/files/upload', async (route) => {
      await new Promise(resolve => setTimeout(resolve, 2000));
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          id: 'file-1',
          filename: 'large-image.jpg',
          storagePath: '/uploads/2025/9/30/ticket-1/large-image.jpg',
          mimeType: 'image/jpeg',
          fileSize: 8192000,
          category: 'ISSUE_PHOTO',
          uploadedBy: 'user-1',
          ticketId: 'ticket-1',
          createdAt: new Date().toISOString(),
        }),
      });
    });

    // Upload file
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles('./test/fixtures/large-image.jpg');

    // Verify progress indicators
    await expect(page.locator('[data-testid="upload-progress"]')).toBeVisible();
    await expect(page.locator('[data-testid="upload-percentage"]')).toBeVisible();

    // Wait for upload to complete
    await expect(page.locator('[data-testid="upload-complete"]')).toBeVisible();
    await expect(page.locator('[data-testid="upload-progress"]')).not.toBeVisible();
  });

  test('should allow multiple file uploads', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-link"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Upload multiple files
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles([
      './test/fixtures/image1.jpg',
      './test/fixtures/image2.jpg',
      './test/fixtures/image3.jpg',
    ]);

    // Verify all files are uploaded
    await expect(page.locator('[data-testid="file-preview"]')).toHaveCount(3);

    // Verify file list
    await expect(page.locator('[data-testid="file-name"]').nth(0)).toContainText('image1.jpg');
    await expect(page.locator('[data-testid="file-name"]').nth(1)).toContainText('image2.jpg');
    await expect(page.locator('[data-testid="file-name"]').nth(2)).toContainText('image3.jpg');

    // Should be able to remove files
    await page.click('[data-testid="remove-file"]').nth(0);
    await expect(page.locator('[data-testid="file-preview"]')).toHaveCount(2);
  });

  test('should provide responsive design on mobile', async ({ page }) => {
    // Switch to mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Navigate to create ticket
    await page.goto('/tickets/create');

    // Verify mobile layout
    await expect(page.locator('[data-testid="mobile-form"]')).toBeVisible();
    await expect(page.locator('[data-testid="mobile-header"]')).toBeVisible();

    // Fill form
    await page.fill('[data-testid="title"]', 'Mobile Test');
    await page.fill('[data-testid="description"]', 'Created on mobile');
    await page.fill('[data-testid="property-name"]', 'Mobile Property');

    // Submit
    await page.click('[data-testid="mobile-submit"]');

    // Verify success
    await expect(page.locator('[data-testid="success-toast"]')).toBeVisible();
  });

  test('should handle browser back button navigation', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-link"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Fill some fields
    await page.fill('[data-testid="title"]', 'Back Button Test');
    await page.fill('[data-testid="description"]', 'Testing back button navigation');

    // Click browser back button
    await page.goBack();

    // Should show confirmation dialog
    await expect(page.locator('[data-testid="unsaved-changes-dialog"]')).toBeVisible();

    // Confirm navigation
    await page.click('[data-testid="confirm-navigation"]');

    // Should be back on tickets page
    await expect(page).toHaveURL('/tickets');

    // Navigate forward again
    await page.goForward();

    // Should return to create ticket page
    await expect(page).toHaveURL('/tickets/create');

    // Verify fields are still filled
    await expect(page.locator('[data-testid="title"]')).toHaveValue('Back Button Test');
    await expect(page.locator('[data-testid="description"]')).toHaveValue('Testing back button navigation');
  });

  test('should support keyboard shortcuts', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-link"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Test Ctrl+S for save draft
    await page.keyboard.press('Control+s');
    await expect(page.locator('[data-testid="draft-saved"]')).toBeVisible();

    // Test Ctrl+Enter for submit
    await page.fill('[data-testid="title"]', 'Keyboard Shortcut Test');
    await page.fill('[data-testid="description"]', 'Test description');
    await page.fill('[data-testid="property-name"]', 'Test Property');

    await page.keyboard.press('Control+Enter');

    // Should submit form
    await expect(page.locator('[data-testid="success-toast"]')).toBeVisible();
  });

  test('should show help text and tooltips', async ({ page }) => {
    // Navigate to create ticket
    await page.click('[data-testid="tickets-link"]');
    await page.click('[data-testid="create-ticket-button"]');

    // Verify help text is visible
    await expect(page.locator('[data-testid="title-help"]')).toBeVisible();
    await expect(page.locator('[data-testid="description-help"]')).toBeVisible();

    // Hover over priority field to show tooltip
    await page.hover('[data-testid="priority-label"]');
    await expect(page.locator('[data-testid="priority-tooltip"]')).toBeVisible();

    // Verify tooltip content
    await expect(page.locator('[data-testid="priority-tooltip"]')).toContainText('Select the urgency level');

    // Close tooltip
    await page.mouse.move(0, 0);
    await expect(page.locator('[data-testid="priority-tooltip"]')).not.toBeVisible();
  });
});