// The renderer, CommonJS desktop code and ESM services share one implementation.
// A side-effect import also works in browsers, where the UMD module has no default export.
import "./support-scope.js";
const shared = globalThis.CaseClosedScope;
export const {
  SCOPE_MESSAGE, SCOPE_POLICY, assessScope, enforceScope,
  validateScopeOutput, normalizeDiagnosticText
} = shared;
