# Shared TypeScript configuration

- Keep base compiler options strict and environment-neutral.
- Put browser and Node-specific libraries and module resolution in their
  respective configurations.
- Do not enable `skipLibCheck` to hide dependency incompatibilities.
- Keep configuration package exports explicit and test consumers through
  their project references.
