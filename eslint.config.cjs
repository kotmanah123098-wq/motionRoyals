const globals = require("globals");
const security = require("eslint-plugin-security");
const noUnsanitized = require("eslint-plugin-no-unsanitized");

module.exports = [
  {
    ignores: [
      "node_modules/**",
      "dist/**",
      "build/**",
      ".vercel/**",
      "coverage/**",
      "**/*.min.js"
    ]
  },

  {
    files: ["api/**/*.js", "lib/**/*.js", "scripts/**/*.js", "tests/**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: {
        ...globals.node,
        ...globals.es2022
      }
    },
    plugins: {
      security
    },
    rules: {
      ...security.configs.recommended.rules
    }
  },

  {
    files: ["public/js/**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "script",
      globals: {
        ...globals.browser,
        ...globals.es2022
      }
    },
    plugins: {
      security,
      "no-unsanitized": noUnsanitized
    },
    rules: {
      ...security.configs.recommended.rules,
      "no-unsanitized/method": "warn",
      "no-unsanitized/property": "warn"
    }
  }
];
