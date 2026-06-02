module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/tests/jest/**/*.test.js"],
  moduleDirectories: ["node_modules", "<rootDir>/server/node_modules"],
  clearMocks: true,
  restoreMocks: true,
  testTimeout: 30000,
  collectCoverage: false,
  coverageDirectory: "<rootDir>/coverage",
  coverageReporters: ["text", "lcov", "html"],
  collectCoverageFrom: [
    "server/**/*.js",
    "!server/node_modules/**",
    "!**/node_modules/**",
  ],
  coveragePathIgnorePatterns: ["server/config/dbConnect.js", "server/server.js"],
};
