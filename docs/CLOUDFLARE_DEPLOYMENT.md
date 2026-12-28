# Cloudflare deployment (frontend + API proxy)

This branch adds a Cloudflare Workers deployment for the React/Vite frontend while
keeping the existing Express + Prisma + Neon API on its current Netlify host.

This is an intentional first stage: the existing API uses Node.js filesystem APIs
and Prisma 6, so it is not being presented as a Cloudflare-Workers-native backend.
A later backend migration can be designed and tested separately.

## Architecture

- Cloudflare Worker serves the Vite build from Workers Static Assets.
- Requests under `/api/*` are proxied to the existing Netlify site.
- Netlify continues to run the Express API and connect to Neon PostgreSQL.
- The browser continues to use same-origin `/api` requests; no frontend API URL
  change is required.

## Cloudflare setup

1. Push this branch to GitHub and create a Cloudflare Workers project connected
   to the `cloudflare-deployment` branch.
2. Set the build command to `npm run build:cloudflare`.
3. Set the deploy command to `npx wrangler deploy` (or use the repository's
   `npm run cf:deploy` script).
4. Set the root directory to the repository root.
5. Add the Worker variable `API_ORIGIN` with the HTTPS origin of the existing
   Netlify site, for example `https://your-existing-site.netlify.app`.
   Do not include a path or trailing API route.
6. Deploy and check `/health`, then check `/api/health` and sign-in flows.

For local Worker testing, build the frontend first, set `API_ORIGIN` in a local
`.dev.vars` file (never commit it), and run `npm run cf:dev`.

## Required API origin

The API proxy forwards the original method, headers, query string, and request
body to the same path on `API_ORIGIN`. Keep the Netlify site active until the
Cloudflare deployment has passed smoke tests.

## Database and secrets

- Keep Neon PostgreSQL and the current Prisma configuration for this stage.
- Set `DATABASE_URL`, `DIRECT_URL`, and `JWT_SECRET` in the existing Netlify
  site's environment settings; never put them in Worker variables or source.
- Do not run database schema push or seed commands as part of the Cloudflare
  static build.
- Use a separate Neon branch for test data where possible.

## Security follow-up

The original repository tracked `apps/api/.env`. This deployment branch removes
that tracked file and keeps it ignored. Deleting a file does not erase it from
Git history. Rotate any database credentials and JWT signing secret that were
ever stored there, and consider repository-history cleanup before treating the
repository as safe for public distribution.

## Scope and limitations

This deployment does not move the Express API onto Workers. It places the frontend
on Cloudflare and uses Cloudflare as a same-origin API proxy to Netlify. A native
Workers API migration would require replacing or adapting Node-specific modules
and validating Prisma's Workers runtime/driver approach separately.
