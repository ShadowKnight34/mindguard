import { test, expect } from '@playwright/test';

test.describe('MindGuard End-to-End Journeys', () => {
  test('Public landing page, resources, and privacy load without login', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /understand your stress patterns/i })).toBeVisible();

    await page.getByRole('link', { name: 'Support Resources' }).first().click();
    await expect(page.getByRole('heading', { name: /Malaysian Mental Health Support Directory/i })).toBeVisible();
    await expect(page.getByText('Befrienders Kuala Lumpur')).toBeVisible();

    await page.goto('/privacy');
    await expect(page.getByText(/Privacy Policy & Terms of Use/i)).toBeVisible();
  });

  test('Demo Mode full user journey across all core pages', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Try Interactive Demo/i }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByText(/Demo Mode:/i)).toBeVisible();

    // Daily Check-In
    await page.getByRole('link', { name: 'Daily Check-In' }).first().click();
    await page.getByRole('button', { name: /Good/i }).click();
    await page.getByRole('button', { name: /Save Daily Check-In/i }).click();
    await expect(page.getByText(/Check-in Recorded/i)).toBeVisible();

    // Mood Calendar
    await page.goto('/calendar');
    await expect(page.getByRole('heading', { name: 'Mood Calendar' })).toBeVisible();

    // Smart Journal: create two reflections with AI consent and verify both sentiment badges remain
    await page.goto('/journal');
    await page.getByLabel('Title').fill('E2E Positive Reflection');
    await page.getByLabel('Reflection').fill('I feel calm and grateful today.');
    await page.getByLabel(/Optional AI Sentiment/i).click();
    await page.getByRole('button', { name: /Save Journal Entry/i }).click();
    await expect(page.getByText('E2E Positive Reflection')).toBeVisible();
    await expect(page.getByText(/positive \(Rule-Based Fallback\)/i)).toBeVisible();

    await page.getByLabel('Title').fill('E2E Negative Reflection');
    await page.getByLabel('Reflection').fill('Saya sangat penat dan tertekan.');
    await page.getByRole('button', { name: /Save Journal Entry/i }).click();
    await expect(page.getByText('E2E Negative Reflection')).toBeVisible();
    await expect(page.getByText(/positive \(Rule-Based Fallback\)/i)).toBeVisible();
    await expect(page.getByText(/negative \(Rule-Based Fallback\)/i)).toBeVisible();

    // Wellness Toolkit
    await page.goto('/wellness');
    await expect(page.getByRole('heading', { name: 'Wellness Toolkit' })).toBeVisible();
    await page.getByRole('button', { name: 'Start' }).click();
    await page.getByRole('button', { name: 'Pause' }).click();

    // Self-Care Plan
    await page.goto('/self-care');
    await expect(page.getByRole('heading', { name: 'Personalized Self-Care Plan' })).toBeVisible();

    // AI Companion: verify honest fallback source label in Demo Mode
    await page.goto('/companion');
    await expect(page.getByRole('heading', { name: 'Wellness Companion' })).toBeVisible();
    await page.getByLabel('Consent').click();
    await page.getByPlaceholder('Type a message...').fill('I feel stressed today');
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByText('Guided Self-Help Fallback (Rule-Based)').first()).toBeVisible();

    // Reports & Settings
    await page.goto('/reports');
    await expect(page.getByRole('heading', { name: 'Wellbeing Reports' })).toBeVisible();

    await page.goto('/settings');
    await expect(page.getByRole('heading', { name: /Profile & Settings/i })).toBeVisible();
  });

  test('Protected route redirects unauthenticated users to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole('heading', { name: /Welcome back/i })).toBeVisible();
  });

  test('Mobile viewport renders responsive navigation', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /understand your stress patterns/i })).toBeVisible();
  });
});
