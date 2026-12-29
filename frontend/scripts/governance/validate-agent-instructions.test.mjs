import { describe, expect, it } from "vitest";

import {
  countPhysicalLines,
  validateGovernance,
} from "#scripts/governance/validate-agent-instructions.mjs";

/**
 * Stable repository paths used by governance fixtures.
 *
 * @remarks
 *
 * Named paths keep fixture structure and expected diagnostics consistent.
 *
 */
const paths = {
  rootAgent: "AGENTS.md",
  frontendRoot: "frontend",
  frontendAgent: "frontend/AGENTS.md",
  contractBoundary: "contracts",
  docsBoundary: "frontend/docs",
  docsAgent: "frontend/docs/AGENTS.md",
  hooksBoundary: ".husky",
  hooksAgent: ".husky/AGENTS.md",
  customizationsBoundary: ".agents",
  customizationsAgent: ".agents/AGENTS.md",
  customAgent: ".agents/agents/frontend-example.agent.md",
  skill: ".agents/skills/frontend-example/SKILL.md",
  scriptBoundary: "frontend/scripts",
  scriptAgent: "frontend/scripts/AGENTS.md",
  packagesRoot: "frontend/packages",
  examplePackage: "frontend/packages/example",
  examplePackageAgent: "frontend/packages/example/AGENTS.md",
  examplePackageManifest: "frontend/packages/example/package.json",
  envelopeModule: "frontend/src/modules/envelopes",
  envelopeModuleAgent: "frontend/src/modules/envelopes/AGENTS.md",
  readOnlyTools: 'tools: ["read", "search"]',
};
/**
 * Required profile headings shared by the configuration and valid fixture.
 *
 * @remarks
 *
 * Reusing these values keeps test documents aligned with production policy.
 *
 */
const requiredAgentSections = [
  "## Responsibility",
  "## Workflow",
  "## Constraints",
];
/**
 * Minimal registry used to exercise the same validation function as the CLI.
 *
 * @remarks
 *
 * Its entries model repository, application, documentation, skill, package,
 * business-module, and specialized tooling boundaries.
 *
 */
const fixtureConfig = {
  maxLines: 200,
  packageRoot: paths.packagesRoot,
  mandatoryBoundaries: [
    {
      path: ".",
      reason: "Repository-wide engineering and safety instructions.",
    },
    {
      path: paths.contractBoundary,
      reason: "Canonical language-independent API sources.",
    },
    {
      path: paths.frontendRoot,
      reason: "Independently managed web application workspace.",
    },
    {
      path: paths.docsBoundary,
      reason: "Shared documentation ownership and policy.",
    },
  ],
  businessModules: [
    {
      path: paths.envelopeModule,
      reason:
        "Envelope application contracts, validation and HTTP adapters, and user-facing workflows are owned here.",
    },
  ],
  specializedBoundaries: [
    {
      path: paths.hooksBoundary,
      reason: "Monorepo Git hooks route required validation by affected paths.",
    },
    {
      path: paths.customizationsBoundary,
      reason:
        "GitHub workflows and repository-owned AI instructions, agent profiles, and skill workflows.",
    },
    {
      path: paths.scriptBoundary,
      reason: "Repository policy tooling and tests.",
    },
  ],
  agentProfiles: [
    {
      name: "frontend-example",
      path: paths.customAgent,
      mode: "read-only",
      ownerSkill: paths.skill,
      capabilities: ["Evidence-based review"],
    },
  ],
  agentRequiredSections: requiredAgentSections,
  generatedDirectoryNames: ["dist", "generated", "node_modules"],
  externalRoots: ["frontend/vendor"],
};
/**
 * Shared valid tree containing only registered instruction boundaries.
 *
 * @remarks
 *
 * The module candidate is structurally identified by its application-layer
 * file.
 *
 */
const basePaths = [
  paths.rootAgent,
  ".github/workflows/ci.yml",
  paths.hooksAgent,
  ".husky/pre-commit",
  "contracts/AGENTS.md",
  "contracts/openapi/envelopes.yaml",
  paths.frontendAgent,
  paths.docsAgent,
  "frontend/docs/engineering/quality-gates.md",
  paths.customizationsAgent,
  paths.skill,
  paths.customAgent,
  paths.scriptAgent,
  "frontend/scripts/governance/validate-agent-instructions.mjs",
  paths.examplePackageManifest,
  paths.examplePackageAgent,
  paths.envelopeModuleAgent,
  `${paths.envelopeModule}/application/contract.ts`,
];
/**
 * Default instruction contents for the valid fixture tree.
 *
 * @remarks
 *
 * The same concise body is sufficient for structural validation; focused
 * cases replace content to exercise document-level failures.
 *
 */
const baseContents = Object.fromEntries(
  basePaths
    .filter(
      (filePath) =>
        filePath.endsWith("/AGENTS.md") || filePath === paths.rootAgent,
    )
    .map((filePath) => [filePath, "# Local requirements\n"]),
);
baseContents[paths.customAgent] = [
  "---",
  "name: frontend-example",
  "description: Reviews repository changes against documented requirements.",
  paths.readOnlyTools,
  "---",
  "",
  "# Example agent",
  "",
  ...requiredAgentSections,
  "",
  "Use the [example skill](../skills/frontend-example/SKILL.md) for the review workflow.",
  "",
].join("\n");

/**
 * Runs governance validation with optional path, content, and config changes.
 *
 * @remarks
 *
 * Defaults represent a valid instruction hierarchy without redundant child
 * files.
 *
 * @param options - Optional fixture paths, contents, and registry overrides.
 *
 * @returns Findings from the production validation function.
 *
 */
function validateFixture(options = {}) {
  const filePaths = options.paths ?? basePaths;
  const fileContents = options.contents ?? baseContents;
  const config = options.config ?? fixtureConfig;

  return validateGovernance(config, filePaths, fileContents);
}

describe("validateGovernance", () => {
  it("rejects duplicate profile identity and unsupported modes", () => {
    const profile = fixtureConfig.agentProfiles[0];
    const findings = validateFixture({
      config: {
        ...fixtureConfig,
        agentProfiles: [profile, { ...profile, mode: "unknown" }],
      },
    });

    expect(findings).toContain(
      'Custom agent name "frontend-example" is registered more than once.',
    );
    expect(findings).toContain(
      `${paths.customAgent} is registered more than once.`,
    );
    expect(findings).toContain(
      "frontend-example must declare implementation or read-only mode.",
    );
  });

  it("reports missing and unreadable registered profiles separately", () => {
    const missing = validateFixture({
      paths: basePaths.filter((path) => path !== paths.customAgent),
    });
    const contents = { ...baseContents };
    delete contents[paths.customAgent];
    const unreadable = validateFixture({ contents });

    expect(missing).toContain(
      `${paths.customAgent} is registered but missing.`,
    );
    expect(unreadable).toContain(`${paths.customAgent} could not be read.`);
  });

  it("rejects non-mapping frontmatter for a registered profile", () => {
    const findings = validateFixture({
      contents: { ...baseContents, [paths.customAgent]: "---\n- read\n---\n" },
    });

    expect(findings).toContain(
      `${paths.customAgent} frontmatter must be a YAML mapping.`,
    );
  });

  it("accepts inherited instructions without redundant nested files", () => {
    expect(validateFixture()).toEqual([]);
  });

  it("requires repository, application, package, and registered module boundaries", () => {
    const filePaths = basePaths.filter(
      (filePath) =>
        filePath !== paths.rootAgent &&
        filePath !== paths.frontendAgent &&
        filePath !== paths.examplePackageAgent &&
        filePath !== paths.envelopeModuleAgent,
    );
    const findings = validateFixture({ paths: filePaths });

    expect(findings).toContain(
      `${paths.rootAgent} is required at the . boundary because Repository-wide engineering and safety instructions.`,
    );
    expect(findings).toContain(
      `${paths.frontendAgent} is required at the frontend boundary because Independently managed web application workspace.`,
    );
    expect(findings).toContain(
      `${paths.examplePackageAgent} is required at the ${paths.examplePackage} boundary because Independent package discovered from ${paths.examplePackageManifest}.`,
    );
    expect(findings).toContain(
      `${paths.envelopeModuleAgent} is required at the ${paths.envelopeModule} boundary because Envelope application contracts, validation and HTTP adapters, and user-facing workflows are owned here.`,
    );
  });

  it("accepts registered specialized boundaries and rejects unauthorized nested files", () => {
    const unauthorizedPath = "frontend/docs/engineering/AGENTS.md";
    const filePaths = [...basePaths, unauthorizedPath];
    const fileContents = {
      ...baseContents,
      [unauthorizedPath]: "# Redundant local file\n",
    };

    expect(
      validateFixture({ paths: filePaths, contents: fileContents }).some(
        (finding) =>
          finding.includes(
            `${unauthorizedPath} is not a registered instruction boundary`,
          ),
      ),
    ).toBe(true);
  });

  it("rejects missing boundary justifications and stale registrations", () => {
    const config = {
      ...fixtureConfig,
      specializedBoundaries: [
        { path: ".github", reason: "" },
        { path: "frontend/removed-tools", reason: "Removed tooling boundary." },
      ],
    };
    const findings = validateFixture({ config });

    expect(findings).toContain(
      ".github needs a meaningful justification in agents.config.json.",
    );
    expect(findings).toContain(
      "frontend/removed-tools is a stale instruction boundary; its directory does not exist.",
    );
  });

  it("enforces physical line limits and rejects empty instruction files", () => {
    const fileContents = {
      ...baseContents,
      [paths.frontendAgent]: "# guidance\n".repeat(201),
      [paths.docsAgent]: " \n\t",
    };

    expect(countPhysicalLines("one\r\ntwo\r\n")).toBe(2);
    expect(
      validateFixture({ config: { ...fixtureConfig, maxLines: 201 } }),
    ).toContain(
      "agents.config.json must define a positive integer maxLines no greater than 200.",
    );
    expect(validateFixture({ contents: fileContents })).toContain(
      `${paths.frontendAgent} exceeds the 200-line limit.`,
    );
    expect(validateFixture({ contents: fileContents })).toContain(
      `${paths.docsAgent} must not be empty.`,
    );
  });

  it("reports broken local documentation and skill references", () => {
    const fileContents = {
      ...baseContents,
      [paths.frontendAgent]:
        "# Instructions\n[Missing policy](docs/missing.md)\nSee `docs/inline-missing.md` and `.agents/skills/absent/SKILL.md`.\n",
    };
    const findings = validateFixture({ contents: fileContents });

    expect(findings).toContain(
      `${paths.frontendAgent} contains a broken local documentation reference: docs/missing.md.`,
    );
    expect(findings).toContain(
      `${paths.frontendAgent} contains a broken local documentation reference: docs/inline-missing.md.`,
    );
    expect(findings).toContain(
      `${paths.frontendAgent} references a missing skill: .agents/skills/absent/SKILL.md.`,
    );
  });

  it("rejects legacy .github/skills references in instruction files", () => {
    const fileContents = {
      ...baseContents,
      [paths.frontendAgent]:
        "# Instructions\nSee `.github/skills/frontend-example/SKILL.md`.\n",
    };
    const findings = validateFixture({ contents: fileContents });

    expect(findings).toContain(
      `${paths.frontendAgent} references legacy skill path: .github/skills/frontend-example/SKILL.md; move it under .agents/skills/.`,
    );
  });

  it("resolves local links, directories, fragments and workspace references while ignoring external URLs", () => {
    const contents = {
      ...baseContents,
      [paths.frontendAgent]: [
        "# Instructions",
        "[Policy](docs/engineering/quality-gates.md#checks)",
        "[Directory](docs/engineering/)",
        "[External](https://example.com/missing.md)",
        "[Anchor](#instructions)",
        "See `frontend/docs/engineering/quality-gates.md#checks`.",
        `Use \`${paths.skill}\`.`,
      ].join("\n"),
    };

    expect(validateFixture({ contents })).toEqual([]);
  });

  it("requires exactly read and search for read-only profiles, but permits implementation tools", () => {
    const content = baseContents[paths.customAgent].replace(
      paths.readOnlyTools,
      'tools: ["read", "read"]',
    );
    const contents = { ...baseContents, [paths.customAgent]: content };
    expect(validateFixture({ contents })).toContain(
      `${paths.customAgent} is read-only and must allow only read and search tools.`,
    );

    const config = {
      ...fixtureConfig,
      agentProfiles: [
        { ...fixtureConfig.agentProfiles[0], mode: "implementation" },
      ],
    };
    expect(validateFixture({ contents, config })).toEqual([]);
  });

  it("reports malformed registry entries without skipping other profiles", () => {
    const findings = validateFixture({
      config: {
        ...fixtureConfig,
        agentProfiles: [
          null,
          {
            ...fixtureConfig.agentProfiles[0],
            name: "Bad_Name",
            path: "wrong.agent.md",
            capabilities: [" "],
          },
        ],
      },
    });

    expect(findings).toContain("Every agentProfiles entry must be an object.");
    expect(findings).toContain(
      "Every custom agent must have a kebab-case name.",
    );
    expect(findings).toContain(
      "Bad_Name must use .agents/agents/<name>.agent.md.",
    );
    expect(findings).toContain(
      "Bad_Name must declare at least one capability.",
    );
    expect(findings).toContain(
      `${paths.customAgent} is not registered in agents.config.json.`,
    );
  });

  it("rejects orphaned custom agents and profiles without capability owners", () => {
    const findings = validateFixture({
      paths: [...basePaths, ".agents/agents/orphan.agent.md"],
      contents: {
        ...baseContents,
        ".agents/agents/orphan.agent.md":
          "---\nname: orphan\ndescription: Orphaned agent profile.\n---\n",
      },
      config: {
        ...fixtureConfig,
        agentProfiles: [
          {
            ...fixtureConfig.agentProfiles[0],
            ownerSkill: ".agents/skills/missing/SKILL.md",
            capabilities: [],
          },
        ],
      },
    });

    expect(findings).toContain(
      ".agents/agents/orphan.agent.md is not registered in agents.config.json.",
    );
    expect(findings).toContain(
      "frontend-example must reference an existing owning skill.",
    );
    expect(findings).toContain(
      "frontend-example must declare at least one capability.",
    );
  });

  it("rejects invalid custom-agent frontmatter and writable tools on a read-only role", () => {
    const findings = validateFixture({
      contents: {
        ...baseContents,
        [paths.customAgent]:
          '---\nname: wrong-name\ndescription: ""\ntools: ["read", "edit"]\n---\n',
      },
    });

    expect(findings).toContain(
      `${paths.customAgent} frontmatter name must match frontend-example.`,
    );
    expect(findings).toContain(
      `${paths.customAgent} must declare a non-empty description.`,
    );
    expect(findings).toContain(
      `${paths.customAgent} is read-only and must allow only read and search tools.`,
    );
  });

  it("requires approved ownership prefixes and reserves backend- names", () => {
    const backendPath = ".agents/agents/backend-example.agent.md";
    const backendSkill = ".agents/skills/backend-example/SKILL.md";
    const backendProfile = {
      ...fixtureConfig.agentProfiles[0],
      name: "backend-example",
      path: backendPath,
      ownerSkill: backendSkill,
    };
    const backendFindings = validateFixture({
      paths: [
        ...basePaths.filter(
          (path) => path !== paths.customAgent && path !== paths.skill,
        ),
        backendPath,
        backendSkill,
      ],
      contents: {
        ...baseContents,
        [backendPath]:
          "---\nname: backend-example\ndescription: Reserved backend profile.\n---\n",
      },
      config: { ...fixtureConfig, agentProfiles: [backendProfile] },
    }).join("\n");
    expect(backendFindings).toContain(
      "uses the reserved backend- prefix before a backend application exists",
    );

    const legacyAgentPath = ".agents/agents/legacy-agent.agent.md";
    const legacyFindings = validateFixture({
      paths: [
        ...basePaths.filter((path) => path !== paths.customAgent),
        legacyAgentPath,
      ],
      contents: {
        ...baseContents,
        [legacyAgentPath]:
          "---\nname: legacy-agent\ndescription: Legacy profile.\n---\n",
      },
      config: {
        ...fixtureConfig,
        agentProfiles: [
          {
            ...fixtureConfig.agentProfiles[0],
            name: "legacy-agent",
            path: legacyAgentPath,
          },
        ],
      },
    }).join("\n");
    expect(legacyFindings).toContain(
      "must use a frontend-, repository-, or backend- kebab-case prefix",
    );
  });

  it("requires frontmatter on every registered custom-agent document", () => {
    const findings = validateFixture({
      contents: {
        ...baseContents,
        [paths.customAgent]: "# Missing metadata\n",
      },
    });

    expect(findings).toContain(
      `${paths.customAgent} is missing YAML frontmatter.`,
    );
  });

  it("requires profile purpose, workflow, and constraint sections", () => {
    const findings = validateFixture({
      contents: {
        ...baseContents,
        [paths.customAgent]: baseContents[paths.customAgent].replace(
          `${requiredAgentSections[1]}\n`,
          "",
        ),
      },
    });

    expect(findings).toContain(
      `${paths.customAgent} is missing ${requiredAgentSections[1]}.`,
    );
  });

  it("reports malformed custom-agent YAML instead of accepting it", () => {
    const findings = validateFixture({
      contents: {
        ...baseContents,
        [paths.customAgent]: "---\nname: [invalid\n---\n",
      },
    });

    expect(
      findings.some((finding) =>
        finding.startsWith(
          `${paths.customAgent} has invalid YAML frontmatter:`,
        ),
      ),
    ).toBe(true);
  });

  it("rejects incorrect filename capitalization", () => {
    const filePaths = [
      ...basePaths.filter((filePath) => filePath !== paths.frontendAgent),
      "frontend/agents.md",
    ];

    expect(validateFixture({ paths: filePaths })).toContain(
      "frontend/agents.md has incorrect filename capitalization; use AGENTS.md.",
    );
  });

  it("rejects generated instruction files and ignores third-party instructions", () => {
    const generatedPath = `${paths.examplePackage}/dist/AGENTS.md`;
    const externalPath = "node_modules/example/AGENTS.md";
    const filePaths = [...basePaths, generatedPath, externalPath];
    const fileContents = {
      ...baseContents,
      [generatedPath]: "# Generated\n",
      [externalPath]: "# Third-party\n",
    };
    const findings = validateFixture({
      paths: filePaths,
      contents: fileContents,
    });

    expect(findings).toContain(
      `${generatedPath} is inside a generated directory; place project instructions at the owning source boundary.`,
    );
    expect(findings.some((finding) => finding.includes(externalPath))).toBe(
      false,
    );
  });

  it("discovers new packages and requires their instruction boundary", () => {
    const packagePath = `${paths.packagesRoot}/new-package`;
    const packageManifest = `${packagePath}/package.json`;
    const findings = validateFixture({
      paths: [...basePaths, packageManifest],
      contents: {
        ...baseContents,
        [packageManifest]: '{"name":"new-package"}',
      },
    });

    expect(findings).toContain(
      `${packagePath}/AGENTS.md is required at the ${packagePath} boundary because Independent package discovered from ${packageManifest}.`,
    );
  });

  it("rejects stale package instructions after a package is removed", () => {
    const filePaths = basePaths.filter(
      (filePath) => filePath !== paths.examplePackageManifest,
    );

    expect(validateFixture({ paths: filePaths })).toContain(
      `${paths.examplePackageAgent} is not a registered instruction boundary. Expected resolution: merge unique guidance into its nearest registered ancestor or add a justified boundary to agents.config.json.`,
    );
  });

  it("requires justified registration for a newly discovered business module", () => {
    const modulePath = "frontend/src/modules/recipients";
    const moduleFiles = [
      `${modulePath}/domain/recipient.ts`,
      `${modulePath}/application/index.ts`,
      `${modulePath}/AGENTS.md`,
    ];
    const fileContents = {
      ...baseContents,
      [`${modulePath}/AGENTS.md`]: "# Recipient requirements\n",
    };
    const unregisteredFindings = validateFixture({
      paths: [...basePaths, ...moduleFiles],
      contents: fileContents,
    });
    const config = {
      ...fixtureConfig,
      businessModules: [
        ...fixtureConfig.businessModules,
        {
          path: modulePath,
          reason: "Recipient identity and validation rules are owned here.",
        },
      ],
    };

    expect(
      unregisteredFindings.some((finding) =>
        finding.includes(
          `${modulePath} has a domain or application layer but is not registered`,
        ),
      ),
    ).toBe(true);
    expect(
      validateFixture({
        paths: [...basePaths, ...moduleFiles],
        contents: fileContents,
        config,
      }),
    ).toEqual([]);
  });

  it("rejects stale business-module entries after removal or rename", () => {
    const config = {
      ...fixtureConfig,
      businessModules: [
        ...fixtureConfig.businessModules,
        {
          path: "frontend/src/modules/renamed-away",
          reason: "This module used to own a separate domain.",
        },
      ],
    };

    expect(validateFixture({ config })).toContain(
      "frontend/src/modules/renamed-away is a stale business-module boundary; remove it from agents.config.json or restore its domain layer.",
    );
  });
});
