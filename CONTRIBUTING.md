# Contributing

## How changes reach production

1. Work on a branch, never on `main`.
2. Open a pull request. CI runs three checks: **Tests, types, builds**, **Server functions (Deno)** and **Database migration and rules**.
3. Merge only when all three are green.
4. On merge to `main`:
   - **Database and server functions** deploy automatically when anything under `supabase/` changed (workflow "Deploy database and server functions").
   - **Website** deploys through Vercel's GitHub integration. Every pull request also gets its own Vercel preview link.
   - **App** builds are started by hand: Actions → "Build the app" → Run workflow.

## Rules that keep the project honest

- Operator details live only in `shared/src/operator.ts`. Never copy them anywhere else.
- Nothing that identifies a reporter, and no plate or photo, may be stored on the server or published. Changes to `supabase/migrations/` or to the public views need a second reviewer.
- A migration is never edited after it reached `main`. Add a new file in `supabase/migrations/` instead (`npx supabase migration new <name>`).
- All user-facing text is plain Serbian in Latin script, informal "ti". App text lives in `app/src/lib/strings.ts`; email and letter text in `shared/src/`.
- Run before pushing: `npm test && npm run typecheck`. With PostgreSQL 16 installed: `scripts/test-db.sh`.

## License of contributions

The project is licensed under AGPL-3.0, with one additional permission (see README, "License"): the operator may distribute the app through the Apple App Store and Google Play. By opening a pull request you agree that your contribution is licensed under the same terms, including that permission.
