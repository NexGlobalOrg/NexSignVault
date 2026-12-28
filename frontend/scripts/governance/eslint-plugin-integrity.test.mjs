import { readdirSync, readFileSync } from "node:fs";

import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

import plugin from "@nexsignvault/eslint-plugin-nexsignvault";

/**
 * Rule identifiers used to assert the boundary between native and custom rules.
 *
 * @remarks
 * The prefix is combined with registered rule names in integrity assertions.
 *
 */
const ruleIds = {
  customPrefix: "nexsignvault/",
  noRelativeImports: "nexsignvault/no-relative-imports",
  noTypes: "jsdoc/no-types",
  semanticConditions: "nexsignvault/semantic-conditions",
  strictBooleanExpressions: "@typescript-eslint/strict-boolean-expressions",
  typedSourceFixture: "src/main.tsx",
  toolingFixture: "scripts/governance/validate-quality-integrity.mjs",
};

/**
 * Creates a custom rule ID from a registered rule name.
 *
 * @remarks
 * The helper ensures implementation and config assertions use one namespace.
 *
 * @param ruleName - Registered rule name.
 *
 * @returns The fully qualified ESLint rule ID.
 *
 */
const getPluginRuleId = (ruleName) => `${ruleIds.customPrefix}${ruleName}`;

/**
 * Rule implementation support modules that are not registered ESLint rules.
 *
 * @remarks
 * Every other TypeScript module in the plugin rules directory is expected to
 * correspond to one exported rule and one RuleTester suite.
 *
 */
const supportingRuleModules = [
  "jsdoc-return-analysis",
  "jsdoc-type-utils",
  "module-import-visitors",
];

describe("NexSignVault ESLint plugin integrity", () => {
  it("keeps rule implementations, RuleTester suites, and documentation aligned", () => {
    const registeredRuleNames = Object.keys(plugin.rules).sort();
    const sourceRuleNames = readdirSync(
      "packages/eslint-plugin-nexsignvault/src/rules",
    )
      .filter((fileName) => fileName.endsWith(".ts"))
      .map((fileName) => fileName.replace(/\.ts$/, ""))
      .filter((ruleName) => !supportingRuleModules.includes(ruleName))
      .sort();
    const testedRuleNames = readdirSync(
      "packages/eslint-plugin-nexsignvault/tests",
    )
      .filter((fileName) => fileName.endsWith(".test.ts"))
      .map((fileName) => fileName.replace(/\.test\.ts$/, ""))
      .sort();
    const pluginDocumentation = readFileSync(
      "packages/eslint-plugin-nexsignvault/README.md",
      "utf8",
    );
    const engineeringDocumentation = readFileSync(
      "docs/engineering/CUSTOM_ESLINT_RULES.md",
      "utf8",
    );

    expect(registeredRuleNames).toEqual(sourceRuleNames);
    expect(registeredRuleNames).toEqual(testedRuleNames);

    for (const ruleName of registeredRuleNames) {
      const rule = plugin.rules[ruleName];
      const qualifiedRuleName = getPluginRuleId(ruleName);

      expect(rule.meta.docs.description).toBeTruthy();
      expect(rule.meta.docs.url).toContain(`#${ruleName}`);
      expect(rule.meta.schema).toBeDefined();
      expect(Object.keys(rule.meta.messages)).not.toHaveLength(0);
      expect(pluginDocumentation).toContain(qualifiedRuleName);
      expect(engineeringDocumentation).toContain(qualifiedRuleName);
    }
  });

  it("loads every custom rule as an error in the canonical TypeScript config", async () => {
    const eslint = new ESLint({ cwd: process.cwd() });
    const configuration = await eslint.calculateConfigForFile(
      ruleIds.typedSourceFixture,
    );

    expect(configuration).not.toBeNull();

    for (const ruleName of Object.keys(plugin.rules)) {
      const qualifiedRuleName = getPluginRuleId(ruleName);
      const configuredRule = configuration?.rules[qualifiedRuleName];
      const severity = Array.isArray(configuredRule)
        ? configuredRule[0]
        : configuredRule;

      expect(severity).toBe(2);
    }

    const strictBooleanRule =
      configuration?.rules[ruleIds.strictBooleanExpressions];
    const strictBooleanSeverity = Array.isArray(strictBooleanRule)
      ? strictBooleanRule[0]
      : strictBooleanRule;

    expect(strictBooleanSeverity).toBe(2);
    expect(strictBooleanRule).toEqual([
      2,
      expect.objectContaining({
        allowNullableObject: false,
        allowNumber: false,
        allowString: false,
      }),
    ]);
  }, 10_000);

  it("rejects redundant TypeScript return types while retaining JavaScript void annotations", async () => {
    const eslint = new ESLint({ cwd: process.cwd() });
    const typedComment =
      "/** Updates state.\n * @returns {void} No value; state is updated.\n */\n";
    const untypedComment =
      "/** Updates state.\n * @returns No value; state is updated.\n */\n";
    const [typescriptFixture] = await eslint.lintText(
      `${typedComment}function update(): void {}\n${untypedComment}function refresh(): void {}\n${untypedComment}function javascriptStyle() {}`,
      { filePath: ruleIds.typedSourceFixture },
    );
    const typeMessages =
      typescriptFixture?.messages.filter(
        (message) => message.ruleId === ruleIds.noTypes,
      ) ?? [];
    expect(typeMessages).toHaveLength(1);
    expect(typeMessages[0]?.line).toBe(2);
    const javascriptLine = 8;
    expect(
      typeMessages.some((message) => message.line === javascriptLine),
    ).toBe(false);
  }, 10_000);

  it("uses core import restrictions for static imports and the custom rule for dynamic imports", async () => {
    const eslint = new ESLint({ cwd: process.cwd() });
    const filePath = ruleIds.toolingFixture;
    const [staticResult] = await eslint.lintText(
      'import "./validate-quality-integrity.test.mjs";',
      { filePath },
    );
    const [dynamicResult] = await eslint.lintText(
      'import("./validate-quality-integrity.test.mjs");',
      { filePath },
    );
    const staticRuleIds = staticResult?.messages.map(
      (message) => message.ruleId,
    );
    const dynamicRuleIds = dynamicResult?.messages.map(
      (message) => message.ruleId,
    );

    expect(staticRuleIds).toContain("no-restricted-imports");
    expect(staticRuleIds).not.toContain(ruleIds.noRelativeImports);
    expect(dynamicRuleIds).toContain(ruleIds.noRelativeImports);
  });

  it("avoids custom findings for non-boolean and duplicate findings for compound boolean conditions", async () => {
    const eslint = new ESLint({ cwd: process.cwd() });
    const [nonBooleanResult] = await eslint.lintText(
      "function check(count: number): void { if (count) { return; } }\n",
      { filePath: ruleIds.typedSourceFixture },
    );
    const [compoundBooleanResult] = await eslint.lintText(
      "function check(isReady: boolean, hasAccess: boolean): void { if (isReady && hasAccess) { return; } }\n",
      { filePath: ruleIds.typedSourceFixture },
    );
    const nonBooleanRuleIds = nonBooleanResult?.messages
      .map((message) => message.ruleId)
      .filter(
        (ruleId) =>
          ruleId === ruleIds.semanticConditions ||
          ruleId === ruleIds.strictBooleanExpressions,
      );
    const compoundBooleanRuleIds = compoundBooleanResult?.messages
      .map((message) => message.ruleId)
      .filter(
        (ruleId) =>
          ruleId === ruleIds.semanticConditions ||
          ruleId === ruleIds.strictBooleanExpressions,
      );

    expect(nonBooleanRuleIds).not.toContain(ruleIds.semanticConditions);
    expect(compoundBooleanRuleIds).toEqual([ruleIds.semanticConditions]);
  }, 30_000);

  it("sets the VS Code ESLint working directory to the frontend workspace", () => {
    const editorSettings = JSON.parse(
      readFileSync("../.vscode/settings.json", "utf8"),
    );

    expect(editorSettings["eslint.workingDirectories"]).toEqual([
      { directory: "frontend", changeProcessCWD: true },
    ]);
    expect(editorSettings["typescript.tsdk"]).toBe(
      "frontend/node_modules/typescript/lib",
    );
  });
  it("enforces informative JSDoc descriptions for documented parameters", async () => {
    const eslint = new ESLint({ cwd: process.cwd() });
    const configuration = await eslint.calculateConfigForFile(
      ruleIds.typedSourceFixture,
    );
    const informativeDocsRuleId = "jsdoc/informative-docs";
    const informativeRule = configuration?.rules[informativeDocsRuleId];
    const informativeSeverity = Array.isArray(informativeRule)
      ? informativeRule[0]
      : informativeRule;
    expect(informativeSeverity).toBe(2);

    const blankDocumentationLine = " *";
    const commonDocumentationLines = [
      "/**",
      " * Formats a supplied attribute for display.",
      blankDocumentationLine,
      " * @remarks",
      " * The text is normalized before output.",
      blankDocumentationLine,
    ];
    const closingDocumentationLines = [
      blankDocumentationLine,
      " * @returns Nothing; the formatted value is written to the caller.",
      " */",
      "function formatSnippetAttribute(name: string): void {}",
    ];
    const [invalid] = await eslint.lintText(
      [
        ...commonDocumentationLines,
        " * @param name - Attribute name.",
        ...closingDocumentationLines,
      ].join("\n"),
      { filePath: ruleIds.typedSourceFixture },
    );
    expect(
      invalid.messages.some(
        (message) => message.ruleId === informativeDocsRuleId,
      ),
    ).toBe(true);

    const [valid] = await eslint.lintText(
      [
        ...commonDocumentationLines,
        " * @param name - Identifier prefixed to the formatted attribute.",
        ...closingDocumentationLines,
      ].join("\n"),
      { filePath: ruleIds.typedSourceFixture },
    );
    expect(
      valid.messages.some(
        (message) => message.ruleId === informativeDocsRuleId,
      ),
    ).toBe(false);
  });
});
