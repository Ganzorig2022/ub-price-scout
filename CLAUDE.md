# ub-price-scout

Price search and compare for Ulaanbaatar shops. Setup, tests and deploy steps are in `README.md`, past decisions in `specs/`.

- **This repo is public.** Before you commit anything in `specs/`, `grep -rnE '/Users/|/private/' specs/` must print nothing, and the D1 database id stays out of every file.
- **There is no CI.** Before a merge run `npm test`, `npx tsc --noEmit` and `npm run lint` by hand.
- **`npm test` and `npm run build` write `dist` again.** Never run them while a local server uses that folder.
- **A merge does not deploy.** The D1 id for the build comes from `npx wrangler d1 list`.
- **Live version:** `npx wrangler deployments status --name ub-price-scout`. Without `--name` it fails, because the Wrangler config exists only in the build output.
