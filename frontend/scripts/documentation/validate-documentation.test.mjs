import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  createReadmeContext,
  readWebpDimensions,
  validateDocumentation,
  validateDocumentationStructure,
  validateMarkdownReferences,
  validateReadmeContent,
  validateScreenshotManifest,
  validateWorkflowTemplateMarkers,
} from "#scripts/documentation/validate-documentation.mjs";

/**
 * Absolute repository root resolved from the test file location.
 *
 * @remarks
 * Tests validate the real repository documentation while isolated fixtures
 * live in temporary directories.
 *
 */
const rootDirectory = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../..",
);
/**
 * Current root README source used as the valid baseline fixture.
 *
 * @remarks
 * Each regression test mutates one specific part of this content.
 *
 */
const readme = readFileSync(join(rootDirectory, "README.md"), "utf8");
/**
 * Repository-backed README validation context shared by regression tests.
 *
 * @remarks
 * It reads the real Makefile, package manifest, and screenshot inventory.
 *
 */
const context = createReadmeContext(rootDirectory);
/**
 * Repository-relative path of the example Markdown fixture.
 *
 * @remarks
 * Shared by the in-memory entries map and the simulated existing-path set.
 *
 */
const exampleDocumentPath = "frontend/docs/example.md";
/**
 * Repository-relative path of the linked Markdown fixture.
 *
 * @remarks
 * Shared by the in-memory entries map and the simulated existing-path set.
 *
 */
const otherDocumentPath = "frontend/docs/other.md";
/**
 * Light desktop screenshot filename referenced by manifest fixtures.
 *
 * @remarks
 * Shared across directory listings, guide content, and target assertions.
 *
 */
const lightDesktopFile = "overview-light-desktop.webp";
/**
 * Dark desktop screenshot filename referenced by manifest fixtures.
 *
 * @remarks
 * Shared across directory listings and guide content.
 *
 */
const darkDesktopFile = "overview-dark-desktop.webp";
/**
 * README-relative light desktop screenshot target.
 *
 * @remarks
 * Shared by valid and invalid manifest reference fixtures.
 *
 */
const lightDesktopTarget = `./frontend/docs/screenshots/readme/${lightDesktopFile}`;
/**
 * README-relative dark desktop screenshot target.
 *
 * @remarks
 * Shared by valid and duplicate-pair manifest reference fixtures.
 *
 */
const darkDesktopTarget = `./frontend/docs/screenshots/readme/${darkDesktopFile}`;
/**
 * Alt text describing the light desktop screenshot view.
 *
 * @remarks
 * Shared by valid and duplicate manifest reference fixtures.
 *
 */
const lightDesktopAlt = "NexSignVault overview in the light desktop theme";
/**
 * Alt text describing the dark desktop screenshot view.
 *
 * @remarks
 * Used by the valid manifest reference fixture.
 *
 */
const darkDesktopAlt = "NexSignVault overview in the dark desktop theme";
/**
 * Guide content listing both canonical screenshot filenames.
 *
 * @remarks
 * Shared by valid and duplicate manifest fixtures.
 *
 */
const combinedGuideContent = `${lightDesktopFile} ${darkDesktopFile}`;
/**
 * Finding fragment asserted when alt text omits its theme description.
 *
 * @remarks
 * Shared by manifest and README regression assertions.
 *
 */
const themeDescriptionFinding =
  "alt text must describe the view and light theme";

/**
 * Builds a minimal WebP RIFF buffer for dimension parser tests.
 *
 * @remarks
 * The buffer is sized for every supported chunk header layout.
 *
 * @param chunk - Four-character WebP chunk type.
 *
 * @param payload - Callback populating the chunk bytes.
 *
 * @returns Buffer containing the synthetic image header.
 *
 */
function createWebpBuffer(chunk, payload) {
  const buffer = Buffer.alloc(64);
  buffer.write("RIFF", 0, "ascii");
  buffer.write("WEBP", 8, "ascii");
  buffer.write(chunk, 12, "ascii");
  payload(buffer);
  return buffer;
}

describe("documentation validator", () => {
  it("validates the repository documentation contract", () => {
    expect(validateDocumentation(rootDirectory)).toEqual([]);
    expect(validateReadmeContent(readme, context)).toEqual([]);
  });

  it("accepts the current implementation template workflow markers", () => {
    const template = readFileSync(
      join(rootDirectory, "frontend/docs/implementation-plan/TEMPLATE.md"),
      "utf8",
    );
    expect(validateWorkflowTemplateMarkers(template)).toEqual([]);
  });

  it("reports missing implementation template workflow markers", () => {
    const findings = validateWorkflowTemplateMarkers(
      "## 40. Mandatory Implementation Workflow\n1. Read applicable AGENTS.md files and skills.\n",
    );
    expect(findings).toContain(
      "frontend/docs/implementation-plan/TEMPLATE.md is missing required workflow marker: 18. After owner merge, verify actual main CI, synchronize safely and finalize delivery evidence.",
    );
    expect(findings).toHaveLength(6);
  });

  it("reports missing required documentation files", () => {
    const directory = mkdtempSync(join(tmpdir(), "nsv-docs-"));
    try {
      const findings = validateDocumentation(directory).join("\n");
      expect(findings).toContain(
        "Missing required documentation file: README.md.",
      );
      expect(findings).toContain(
        "Missing required documentation file: frontend/docs/engineering/documentation-standards.md.",
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("reads WebP VP8, VP8X, VP8L, and invalid headers", () => {
    expect(
      readWebpDimensions(
        readFileSync(
          join(
            rootDirectory,
            "frontend/docs/screenshots/readme",
            lightDesktopFile,
          ),
        ),
      ),
    ).toEqual({ width: 1440, height: 1000 });
    const extended = createWebpBuffer("VP8X", (buffer) => {
      buffer[24] = 0x9f;
      buffer[25] = 0x05;
      buffer[27] = 0xe7;
      buffer[28] = 0x03;
    });
    expect(readWebpDimensions(extended)).toEqual({ width: 1440, height: 1000 });
    const lossless = createWebpBuffer("VP8L", (buffer) => {
      buffer[20] = 0x2f;
      buffer.writeUInt32LE((389 - 1) | ((843 - 1) << 14), 21);
    });
    expect(readWebpDimensions(lossless)).toEqual({ width: 389, height: 843 });
    expect(
      readWebpDimensions(
        createWebpBuffer("VP8L", (buffer) => {
          buffer[20] = 0x00;
        }),
      ),
    ).toBeNull();
    expect(
      readWebpDimensions(
        createWebpBuffer("VP8 ", (buffer) => {
          buffer[23] = 0x00;
        }),
      ),
    ).toBeNull();
    expect(readWebpDimensions(Buffer.from("not-a-webp"))).toBeNull();
    expect(readWebpDimensions(Buffer.alloc(60))).toBeNull();
  });

  it("rejects broken local links, assets, and anchors while ignoring code and external repositories", () => {
    const files = new Map([
      [
        exampleDocumentPath,
        "![asset](./asset.png)\n[bad](./missing.md)\n[bad anchor](./other.md#missing)\n[self](#missing)\n`[code](./ignored.md)`\n[cross](../../../other-repo/file.md)\n[good](./other.md#heading)\n",
      ],
      [otherDocumentPath, "# Heading\n"],
    ]);
    const existing = new Set([
      join(rootDirectory, exampleDocumentPath),
      join(rootDirectory, otherDocumentPath),
    ]);
    const findings = validateMarkdownReferences(files, rootDirectory, {
      fileExists: (path) => existing.has(path),
      readText: (path) =>
        files.get(relative(rootDirectory, path).replaceAll("\\", "/")) ?? "",
    }).join("\n");
    expect(findings).toContain("local target does not exist: ./missing.md");
    expect(findings).toContain("local target does not exist: ./asset.png");
    expect(findings).toContain(
      "local anchor does not match a heading slug: ./other.md#missing",
    );
    expect(findings).toContain(
      "local anchor does not match a heading slug: #missing",
    );
    expect(findings).not.toContain("ignored.md");
    expect(findings).not.toContain("other-repo");
    expect(findings).not.toContain("other.md#heading");
  });

  it("validates screenshot manifest requirements and rejects regressions", () => {
    const validReferences = [
      {
        alt: lightDesktopAlt,
        target: lightDesktopTarget,
      },
      {
        alt: darkDesktopAlt,
        target: darkDesktopTarget,
      },
    ];
    const validGuide = combinedGuideContent;
    expect(
      validateScreenshotManifest({
        references: validReferences,
        directoryFiles: [darkDesktopFile, lightDesktopFile],
        guideContent: validGuide,
        readDimensions: () => ({ width: 1440, height: 1000 }),
      }),
    ).toEqual([]);
    const findings = validateScreenshotManifest({
      references: [
        {
          alt: "Example screenshot",
          target: lightDesktopTarget,
        },
      ],
      directoryFiles: [
        lightDesktopFile,
        "orphan-dark-desktop.webp",
        "overview-light-desktop.png",
      ],
      guideContent: "",
      readDimensions: () => ({ width: 1280, height: 1000 }),
    }).join("\n");
    expect(findings).toContain(themeDescriptionFinding);
    expect(findings).toContain("must be 1440x1000 for desktop");
    expect(findings).toContain(
      "not listed in frontend/docs/engineering/screenshot-generation.md",
    );
    expect(findings).toContain("missing its light/dark pair");
    expect(findings).toContain(
      "unreferenced screenshot: orphan-dark-desktop.webp",
    );
    expect(findings).toContain("only WebP screenshots");
    const namingFindings = validateScreenshotManifest({
      references: [
        {
          alt: lightDesktopAlt,
          target: "./frontend/docs/screenshots/readme/overview-light.png",
        },
      ],
      directoryFiles: [],
      guideContent: "",
      readDimensions: () => null,
    }).join("\n");
    expect(namingFindings).toContain(
      "must use frontend/docs/screenshots/readme/surface-theme-viewport.webp naming",
    );
    const invalidImage = validateScreenshotManifest({
      references: [
        {
          alt: lightDesktopAlt,
          target: lightDesktopTarget,
        },
      ],
      directoryFiles: [lightDesktopFile],
      guideContent: lightDesktopFile,
      readDimensions: () => null,
    }).join("\n");
    expect(invalidImage).toContain("not a valid WebP image");
    const duplicateAlt = validateScreenshotManifest({
      references: [
        {
          alt: lightDesktopAlt,
          target: lightDesktopTarget,
        },
        {
          alt: lightDesktopAlt,
          target: darkDesktopTarget,
        },
        {
          alt: lightDesktopAlt,
          target: lightDesktopTarget,
        },
      ],
      directoryFiles: [lightDesktopFile],
      guideContent: combinedGuideContent,
      readDimensions: () => ({ width: 1440, height: 1000 }),
    }).join("\n");
    expect(duplicateAlt).toContain("referenced more than once");
    expect(duplicateAlt).toContain("must have distinct alt text");
  });

  it("rejects README branding, navigation, badge, writing, command, and content regressions", () => {
    expect(
      validateReadmeContent(`# NexSignVault\n\n${readme}`, context).join("\n"),
    ).toContain("redundant level-one project title");
    expect(
      validateReadmeContent(
        readme.replace('<div align="center">', "<div>"),
        context,
      ).join("\n"),
    ).toContain("centered div hero identity block");
    expect(
      validateReadmeContent(
        readme.replace('width="200"', 'width="150"'),
        context,
      ).join("\n"),
    ).toContain("approved 200x50 display size");
    expect(
      validateReadmeContent(
        readme.replace(
          'href="#capabilities">Capabilities</a>',
          'href="#missing">Capabilities</a>',
        ),
        context,
      ).join("\n"),
    ).toContain("missing the required #capabilities link");
    expect(
      validateReadmeContent(
        readme.replace(
          "https://img.shields.io/badge/status-prototype-635bdb?style=flat-square",
          "https://example.test/badge.svg",
        ),
        context,
      ).join("\n"),
    ).toContain("unsupported source");
    expect(
      validateReadmeContent(
        readme.replace(darkDesktopFile, "overview-dark.webp"),
        context,
      ).join("\n"),
    ).toContain("surface-theme-viewport.webp naming");
    expect(
      validateReadmeContent(
        readme.replace("in the light desktop theme showing", "showing"),
        context,
      ).join("\n"),
    ).toContain(themeDescriptionFinding);
    expect(
      validateReadmeContent(`${readme}\nTBD`, context).join("\n"),
    ).toContain("placeholder text");
    expect(
      validateReadmeContent(
        `${readme}\nNexSignVault is a powerful platform.`,
        context,
      ).join("\n"),
    ).toContain("generic marketing language");
    expect(
      validateReadmeContent(`${readme}\n🚀`, context).join("\n"),
    ).toContain("decorative emoji");
    expect(
      validateReadmeContent(
        readme.replace("make dev", "make missing-target"),
        context,
      ).join("\n"),
    ).toContain("unknown Make target: missing-target");
    expect(
      validateReadmeContent(
        readme.replace("pnpm dev", "pnpm missing-script"),
        context,
      ).join("\n"),
    ).toContain("unknown pnpm script: missing-script");
    expect(
      validateReadmeContent(
        readme.replaceAll("VITE_API_MODE", "VITE_UNKNOWN_VAR"),
        context,
      ).join("\n"),
    ).toContain(
      "VITE variable missing from frontend/.env.example: VITE_UNKNOWN_VAR",
    );
    expect(
      validateReadmeContent(
        `${readme}\nfrontend/vendor/missing.tgz`,
        context,
      ).join("\n"),
    ).toContain("missing vendor artifact: frontend/vendor/missing.tgz");
    expect(
      validateReadmeContent(
        `${readme}\n<script>alert(1)</script>`,
        context,
      ).join("\n"),
    ).toContain("unsupported HTML tag <script>");
    expect(
      validateReadmeContent(
        `${readme}\n<div style="color:red">x</div>`,
        context,
      ).join("\n"),
    ).toContain("prohibited attribute");
    expect(
      validateReadmeContent(
        readme.replace("No license is granted.", ""),
        context,
      ).join("\n"),
    ).toContain("missing required reference/content: No license is granted.");
    expect(
      validateReadmeContent(`${readme}\n![](x)`, context).join("\n"),
    ).toContain("README image is missing alt text");
    expect(
      validateReadmeContent(`${readme}\n[](x)`, context).join("\n"),
    ).toContain("README link is missing link text");
    expect(
      validateReadmeContent(
        readme.replace(darkDesktopFile, "overview-dark-desktop.png"),
        context,
      ).join("\n"),
    ).toContain("must use frontend/docs/screenshots/readme");
  });
});

describe("documentation structure policy", () => {
  /**
   * Creates a temporary documentation fixture tree.
   *
   * @remarks
   * The returned directory is owned by the caller and must be removed after use.
   *
   * @param files - Relative file paths mapped to contents.
   *
   * @param directories - Relative directories to create.
   *
   * @returns Absolute temporary repository root.
   *
   */
  function makeRoot(files, directories = []) {
    const fileSystem = process.getBuiltinModule("node:fs");
    const root = mkdtempSync(join(tmpdir(), "nsv-doc-structure-"));
    fileSystem.mkdirSync(join(root, "frontend/docs/engineering"), {
      recursive: true,
    });
    for (const directory of directories) {
      fileSystem.mkdirSync(join(root, directory), { recursive: true });
    }
    for (const [file, content] of Object.entries(files)) {
      fileSystem.mkdirSync(dirname(join(root, file)), { recursive: true });
      fileSystem.writeFileSync(join(root, file), content);
    }
    return root;
  }

  it("accepts lowercase responsibility docs, numbered plans, conventional files and assets", () => {
    const root = makeRoot({
      "frontend/docs/engineering/quality-gates.md": "# Quality\n",
      "frontend/docs/implementation-plan/002-valid-plan.md":
        "# IMP-002 — Valid plan\n",
      "frontend/docs/screenshots/readme/overview-light-desktop.webp": "asset",
    });
    try {
      expect(validateDocumentationStructure(root)).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("rejects dated/temporary snapshot directories, uppercase names, empty dirs and mismatched plans", () => {
    const root = makeRoot(
      {
        "frontend/docs/audits/2026-12-23-consolidation-readiness/report.md":
          "# Snapshot\n",
        "frontend/docs/engineering/LEGACY_NAME.md": "# Legacy\n",
        "frontend/docs/implementation-plan/002-wrong-heading.md":
          "# IMP-003 — Wrong\n",
      },
      ["frontend/docs/engineering/empty-folder"],
    );
    try {
      const findings = validateDocumentationStructure(root).join("\n");
      expect(findings).toContain(
        "dated, temporary, audit-snapshot, or milestone documentation directories are prohibited",
      );
      expect(findings).toContain(
        "documentation filenames must use lowercase kebab-case",
      );
      expect(findings).toContain("empty documentation directory is prohibited");
      expect(findings).toContain(
        "implementation record heading must match its numbered filename prefix",
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
