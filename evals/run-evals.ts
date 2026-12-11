// Entry point: `npx tsx run-evals.ts [--split dev|held_out|all] [--live --budget <usd>]`. See harness/cli.ts.
// The API key is read (process.env, then git-ignored evals/.env or repo .env) only on the live path, inside main.
import { main } from "./harness/cli.js";

main(process.argv.slice(2), process.env).then((code) => process.exit(code));
