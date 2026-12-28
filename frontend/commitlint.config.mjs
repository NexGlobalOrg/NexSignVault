/**
 * Matches the automated dependency subject format produced by Dependabot.
 *
 * @remarks
 * Only the automated dependency policy validator may rely on this shape; it
 * also constrains the changed frontend files.
 *
 */
const automatedDependencySubject = /^build\(deps(?:-dev)?\): (?:Bump|bump) \S/u;
/**
 * Matches the pull request number suffix GitHub appends to a squash subject.
 *
 * @remarks
 * GitHub generates squash subjects as the pull request title plus ` (#NN)`.
 * Only this trailing suffix is excluded from the header length measurement;
 * every other commitlint rule still runs on the complete message.
 *
 */
const githubSquashSuffix = / \(#\d+\)$/u;

/**
 * Measures a commit header without GitHub's generated squash suffix.
 *
 * @remarks
 * The built-in `header-max-length` rule is replaced so a pull request title
 * that fits the 72-character limit stays valid after GitHub appends its pull
 * request number, while every other commitlint rule still applies. Authored
 * headers without the suffix and suffixed headers with an overlong base both
 * keep failing at the configured limit.
 *
 * @param parsed - Commit message parsed by commitlint.
 *
 * @param parsed.header - First line of the commit message, when present.
 *
 * @param _when - Rule condition supplied by commitlint.
 *
 * @param value - Maximum accepted header length from the rule configuration.
 *
 * @returns Whether the measured header fits the limit and its diagnostic.
 *
 */
const headerMaxLength = (parsed, _when, value = 0) => {
  const header = parsed.header ?? "";
  const suffix = githubSquashSuffix.exec(header)?.[0] ?? "";
  const measured = header.slice(0, header.length - suffix.length);
  return [
    measured.length <= value,
    `header must not be longer than ${value} characters, current length is ${measured.length}`,
  ];
};

export default {
  extends: ["@commitlint/config-conventional"],
  ignores: [
    (message) =>
      automatedDependencySubject.test(message.split(/\r?\n/u)[0] ?? ""),
  ],
  plugins: [
    {
      rules: {
        "header-max-length": headerMaxLength,
      },
    },
  ],
  rules: {
    "type-enum": [
      2,
      "always",
      [
        "feat",
        "fix",
        "refactor",
        "perf",
        "docs",
        "test",
        "build",
        "ci",
        "chore",
        "style",
        "revert",
      ],
    ],
    "type-case": [2, "always", "lower-case"],
    "scope-empty": [2, "never"],
    "scope-case": [2, "always", "lower-case"],
    "header-max-length": [2, "always", 72],
    "subject-full-stop": [2, "never", "."],
    "body-empty": [2, "never"],
    "body-max-line-length": [2, "always", 100],
    "footer-max-line-length": [2, "always", 100],
    "breaking-change-exclamation-mark": [2, "always"],
  },
};
