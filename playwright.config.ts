import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  timeout: 60000,
  workers: 1,
  outputDir: "evidence/results",
  use: {
    baseURL: "http://127.0.0.1:8174",
    trace: "on",
    launchOptions: {
      args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
    },
  },
  webServer: {
    command:
      "SAYO_DATA=evidence/test-db .venv/bin/python -m uvicorn apps.api.main:app --port 8174",
    url: "http://127.0.0.1:8174/api/v1/health",
  },
});
