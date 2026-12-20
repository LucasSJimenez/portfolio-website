import { defineConfig, devices } from "@playwright/test";

const API_URL = "http://localhost:8000";
const SITE_URL = "http://localhost:3000";

// Override E2E_BACKEND_COMMAND where `uv` is not available, for example
// "..\\backend\\.venv\\Scripts\\python.exe -m uvicorn app.main:app --port 8000".
const backendCommand =
  process.env.E2E_BACKEND_COMMAND ?? "uv run uvicorn app.main:app --port 8000";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  webServer: [
    {
      command: backendCommand,
      cwd: "../backend",
      url: `${API_URL}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: {
        ALLOWED_ORIGIN: SITE_URL,
        SMTP_HOST: "localhost",
        SMTP_PORT: "587",
        SMTP_USERNAME: "dummy",
        SMTP_PASSWORD: "dummy",
        CONTACT_RECIPIENT: "owner@example.com",
      },
    },
    {
      command: "npm run build && npm run start",
      url: SITE_URL,
      reuseExistingServer: !process.env.CI,
      timeout: 300_000,
      env: { NEXT_PUBLIC_API_BASE_URL: API_URL },
    },
  ],
  use: { baseURL: SITE_URL },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
