/** @type {import('dependency-cruiser').IConfiguration} */
import process from "node:process";

export default {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      from: {},
      to: {
        circular: true,
      },
    },
    {
      name: "no-unresolvable",
      severity: "error",
      from: {},
      to: {
        couldNotResolve: true,
      },
    },
    {
      name: "no-package-to-app",
      severity: "error",
      comment: "Shared packages must not depend on application implementation.",
      from: {
        path: "^packages/[^/]+/src/",
      },
      to: {
        path: "^src/",
      },
    },
    {
      name: "no-ui-to-adapter",
      severity: "error",
      comment:
        "Application UI must depend on application contracts, not infrastructure adapters.",
      from: {
        path: "^src/(?:App[.]tsx|app/(?!composition/)|modules/[^/]+/presentation/)",
      },
      to: {
        path: "^src/modules/[^/]+/adapters/",
      },
    },
    {
      name: "no-application-to-adapter",
      severity: "error",
      comment:
        "Application logic must use ports rather than infrastructure adapters.",
      from: {
        path: "^(?:src/modules/[^/]+/application|packages/mock-backend/src/envelopes/application)/",
      },
      to: {
        path: "^(?:src/modules/[^/]+/adapters|packages/mock-backend/src/envelopes/adapters)/",
      },
    },
    {
      name: "no-domain-to-adapter",
      severity: "error",
      comment: "Domain modules must not depend on infrastructure adapters.",
      from: {
        path: "^(?:src/modules/[^/]+/domain|packages/mock-backend/src/envelopes/domain)/",
      },
      to: {
        path: "^(?:src/modules/[^/]+/adapters|packages/mock-backend/src/envelopes/adapters)/",
      },
    },
    {
      name: "no-mock-backend-to-frontend",
      severity: "error",
      comment:
        "Mock backend adapters must not depend on frontend implementation.",
      from: {
        path: "^packages/mock-backend/src/",
      },
      to: {
        path: "^src/",
      },
    },
    {
      name: "no-non-package-json",
      severity: "error",
      from: {},
      to: {
        dependencyTypes: ["npm-no-pkg", "npm-unknown"],
      },
    },
  ],
  options: {
    doNotFollow: {
      path: ["node_modules"],
    },
    exclude: {
      path: "(^|/)(?:dist|coverage)/",
    },
    moduleSystems: ["cjs", "es6"],
    tsConfig: {
      fileName:
        process.env.NEXSIGNVAULT_DEPCRUISE_TSCONFIG ?? "tsconfig.app.json",
    },
    enhancedResolveOptions: {
      conditionNames: ["import", "require", "node", "default", "types"],
      extensions: [".ts", ".tsx", ".mjs", ".js", ".d.ts", ".json", ".css"],
      exportsFields: ["exports"],
    },
  },
};
