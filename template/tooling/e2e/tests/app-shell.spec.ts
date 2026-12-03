import { expect, test } from '@playwright/test'

test('the home page greets the user inside the standalone shell', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Hello, MINDA' })).toBeVisible()
  await expect(page.getByTestId('app-header')).toBeVisible()
})

test('embedded mode hides the shell and keeps it hidden after navigating', async ({ page }) => {
  await page.goto('/?mode=embedded')
  await expect(page.getByRole('heading', { name: 'Hello, MINDA' })).toBeVisible()
  await expect(page.getByTestId('app-header')).toHaveCount(0)

  // A fresh page load without ?mode= still remembers embedded mode for this tab.
  await page.goto('/profile')
  await expect(page.getByRole('heading', { name: "Sign-in isn't configured" })).toBeVisible()
  await expect(page.getByTestId('app-header')).toHaveCount(0)
})

test('protected routes explain when sign-in is not configured', async ({ page }) => {
  await page.goto('/profile')
  await expect(page.getByRole('heading', { name: "Sign-in isn't configured" })).toBeVisible()
})
