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
 * Matches a GitHub-generated squash subject whose Conventional header fits the
 * line limit before GitHub appends its pull request number suffix.
 *
 * @remarks
 * Squash subjects are the pull request title plus ` (#NN)`; the validator
 * checks the original title length, so the generated suffix is ignored.
 *
 */
const generatedSquashSubject = /^.{1,72} \(#\d+\)$/u;

export default {
  extends: ["@commitlint/config-conventional"],
  ignores: [
    (message) =>
      automatedDependencySubject.test(message.split(/\r?\n/u)[0] ?? "") ||
      generatedSquashSubject.test(message.split(/\r?\n/u)[0] ?? ""),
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
