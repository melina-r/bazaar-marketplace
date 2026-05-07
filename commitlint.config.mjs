export default {
  ignores: [
    // Permite commits tipo "feature/xyz (#123)" (p.ej. squash/merge/automatizaciones)
    (message) => /^(feature|bugfix|hotfix|release)\/.+ \(\#\d+\)$/.test(message),
    // Commits de merge generados por Git/GitHub
    (message) => /^Merge\b/i.test(message),
    (message) => /^Revert\b/i.test(message),
  ],
  rules: {
    // Set básico estilo Conventional Commits (sin depender de @commitlint/config-conventional)
    "type-empty": [2, "never"],
    "subject-empty": [2, "never"],
    "type-case": [2, "always", "lower-case"],
    "type-enum": [
      2,
      "always",
      [
        "build",
        "chore",
        "ci",
        "docs",
        "feat",
        "fix",
        "perf",
        "refactor",
        "revert",
        "style",
        "test",
      ],
    ],
    "scope-empty": [0],
    "header-max-length": [2, "always", 100],
  },
};

