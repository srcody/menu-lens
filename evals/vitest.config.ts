// Runs the harness tests with the app's vitest (evals has no vitest of its own): `npm test` from evals/.
// Plain object on purpose: importing "vitest/config" here would not resolve from evals/.
import { fileURLToPath } from "node:url";

export default {
  resolve: { alias: { vitest: fileURLToPath(new URL("../app/node_modules/vitest/dist/index.js", import.meta.url)) } },
  test: { include: ["tests/**/*.test.ts"], environment: "node" },
};
