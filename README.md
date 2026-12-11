# Local Lens

See what breaks before you commit. Local Lens helps the fictional Zenkai Fighting Championship (ZFC) assess expansion into London, São Paulo, and Tokyo. The market intelligence is simulated and unverified, and the city images are AI-generated.

## Demo flow

1. Open **Command Center** and select a market.
2. Review its commercial requirements in **Market Profile**.
3. Open **Market Domino**, activate a disruption, and select a node to inspect the dependencies. Reset restores baseline.
4. Open **Executive Brief** and choose **Copy summary**.

## Run locally

Use Node.js 22 or later. From the project folder, run:

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). The bundled dataset keeps the demo available before Supabase setup.

## Connect Supabase

1. In your existing Supabase project, open **SQL Editor → New query**.
2. Paste the contents of [the migration](supabase/001_local_lens.sql) and click **Run**. This creates the four `ll_` tables and configures read-only Data API access with row-level security.
3. Open a new query, paste [the seed](supabase/seed.sql), and click **Run**. It adds 3 markets, 30 requirements, 36 dependencies, and 9 scenarios. Both scripts can be rerun.
4. Copy `.env.example` to `.env.local` and set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from your project’s **Connect** panel. Keep `.env.local` out of Git. The app needs the publishable key only.
5. Restart the app. Look for **Supabase connected** in the sidebar. With the credentials set, a failed or empty database read displays a fallback warning and loads the bundled simulation.

## Deploy on Vercel

After approving publication and pushing to GitHub, select **Add New → Project** in your Vercel Hobby account, then import the GitHub repository. Vercel detects Next.js. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in the project’s **Environment Variables** before selecting **Deploy**. Open the production URL and confirm the Supabase indicator and scenario flow.

Use `npm run build` to check the production build and `npm start` to serve it locally.

## Simulation rules

The baseline score is the rounded weighted average of requirement credits. Ready earns full credit, at risk earns half, and blocked earns zero.

A selected scenario blocks its originating requirement. Blocked disruptions apply the severity stored on each downstream link, and at-risk disruptions relay at-risk severity. A node can be queued again only when its scenario severity increases. Each requirement contributes once to readiness and retains its baseline severity if that is worse. An affected requirement includes any node reached by the scenario, even if its effective status is unchanged.

A blocked critical requirement triggers **Hold launch**. Otherwise the revised score determines the recommendation. Below 65 is **Defer commitment**, 65–84 is **Proceed with conditions**, and 85 or higher is **Proceed with monitoring**. Actions rank critical blockers first, then sort by severity, scenario origin, and weight.

## Data needed for verified intelligence

The redesign uses the existing simulated requirements, owners, dependencies, and scenarios. The portfolio figure is the arithmetic mean of the market baseline scores. Department readiness uses the existing weighted readiness calculation across that department's requirements. Scenario activity contains only stress tests run in the current browser session.

| Record | Fields needed |
| --- | --- |
| Evidence | ID, market and requirement IDs, source URL or asset reference, publisher, observed date, and simulated or external provenance. |
| Verification | Requirement and evidence IDs, review state, reviewer, review date, and review notes. A requirement's simulated readiness score is independent of verification. |
| Technical specification | Requirement ID, dimension, existing asset value, destination requirement, unit, effective date, and evidence IDs for both values. |
| Persistent activity | Run ID, market and scenario IDs, execution time, actor or session, dataset revision, baseline and resulting readiness, and recommendation. |

These records are a proposed schema for a future release. The current Supabase schema needs no migration for this redesign.
