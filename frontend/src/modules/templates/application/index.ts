/**
 * Public template application capability.
 *
 * @remarks
 * Cross-feature consumers use these contracts and query keys rather than
 * template adapters or presentation internals.
 *
 */
export {
  templateQueryKeys,
  type TemplateListQuery,
} from "@/modules/templates/application/template-query-keys.js";
export { type TemplatePort } from "@/modules/templates/application/template-port.js";
