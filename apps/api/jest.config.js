/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  preset: "ts-jest",
  testEnvironment: "node",
  roots: ["<rootDir>/src"],
  testMatch: ["**/__tests__/**/*.test.ts"],
  moduleFileExtensions: ["ts", "js", "json"],
  collectCoverageFrom: ["src/**/*.ts", "!src/**/*.d.ts", "!src/server.ts", "!src/workers/triageWorker.ts"],
  coverageDirectory: "coverage",
  clearMocks: true,
  moduleNameMapper: {
    "^@triage/db$": "<rootDir>/../../packages/db/src",
  },
};
