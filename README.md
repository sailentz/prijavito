# Prijavi To

A citizen app for reporting dangerous and illegal parking in Belgrade. The user photographs the car, the app fills in the address, time and coordinates, and the user sends the report from their own email to the City. The app keeps only anonymous statistics and publishes them 48 hours later on prijavi.to.

The product spec (decisions, screens, data rules) is the source of truth for what this code does.

## How it runs

| Part | Where | Deployed by |
| --- | --- | --- |
| Database, public statistics views, server functions | Supabase, EU (Frankfurt) | GitHub Actions, on merge to `main` |
| Website prijavi.to (map, statistics, verification, open data) | Vercel | Vercel's GitHub integration, on merge to `main` |
| iOS and Android app | Expo build service → App Store, Google Play | GitHub Actions, started by hand |

The public statistics need no separate server: the website reads the 48-hour-delayed views straight from Supabase with the public key, and those views are the only thing that key can read. How changes move from a branch to production is in [CONTRIBUTING.md](CONTRIBUTING.md).

## What's in the repository

| Folder | What it is | Runs on |
| --- | --- | --- |
| `shared/` | Code used everywhere: **operator details**, violation types, settings, email and letter templates, report IDs | – |
| `app/` | The iOS and Android app (React Native, Expo SDK 58) | Phones |
| `supabase/` | Database schema and server functions | Supabase (EU) |
| `osm/` | Loads Belgrade's addresses, streets and municipalities from OpenStreetMap | Your computer, once |
| `web/` | prijavi.to: map, statistics, verification pages, open data, privacy policy | Vercel |
| `ops/` | Operator scripts: monthly information request, hotspot letters, quarterly check | Your computer, monthly |

## Operator details: one file

All details of the legal entity live in **`shared/src/operator.ts`**, as `{{OPERATOR_...}}` placeholders until it exists. Replace each placeholder there and nowhere else. Then run:

```
npm run check:operator
```

It prints "Operator details are complete." when nothing is left. Until then:

- **Website:** runs in pre-launch mode. The footer shows no operator line, and the privacy policy and terms pages say they will be published before launch. CI fails if a placeholder ever appears on a built page.
- **App:** production builds refuse to start.
- **Operator scripts:** refuse to write letters.

## Accounts you need

1. **Supabase**: new project, region **Frankfurt (eu-central-1)**.
2. **Expo** account (builds and store submission).
3. **Apple Developer Program** and **Google Play Console**, both in the operator's name.
4. **Google Cloud** project linked to the Play Console app, with the **Play Integrity API** enabled and a service account key (JSON).
5. **Vercel** for the website, with the prijavi.to domain pointed to it.

## GitHub settings (once)

**Secrets** (Settings → Secrets and variables → Actions):

| Secret | Where to get it | Used by |
| --- | --- | --- |
| `SUPABASE_ACCESS_TOKEN` | supabase.com → Account → Access tokens | Deploy database and server functions |
| `SUPABASE_PROJECT_REF` | Supabase project ID (Project Settings → General) | same |
| `SUPABASE_DB_URL` | Supabase → Connect → Direct → **Session pooler** connection string, password filled in. Format: `postgresql://postgres.<project-ref>:<password>@aws-0-<region>.pooler.supabase.com:5432/postgres`. The map workflow checks it and says which part is wrong | Deploy, Load map data |
| `EXPO_TOKEN` | expo.dev → Account settings → Access tokens | Build the app |

After a merge that touches `supabase/`, GitHub deploys the database and functions, runs a live smoke test, then loads the map (first time only) and runs the full live test, which registers, checks and removes a test report.

**Environments** (Settings → Environments): create `production` and `preview`. Add yourself as a required reviewer on `production`, so every production deploy and store build waits for your click.

**Branch protection** (Settings → Branches → Add rule for `main`): require a pull request, require the three CI checks to pass, require review from code owners. On a private repository this needs a paid GitHub plan; once the repository is public it is free.

## Setup, step by step

The GitHub workflows take over steps 1, 2 and 4 once the secrets above are set. The manual commands below are for the first setup and for working without GitHub. Run them from the project root, on a computer with Node.js 22 or newer.

```
npm install
npm test                    # shared logic tests
```

### 1. Database and server

```
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push        # creates tables, views, retention job
npx supabase functions deploy
npx supabase secrets set INTEGRITY_MODE=record ANDROID_PACKAGE=to.prijavi.parking \
  IOS_BUNDLE_ID=to.prijavi.parking IOS_TEAM_ID=<team-id> IOS_ALLOW_DEV=false \
  GOOGLE_SERVICE_ACCOUNT_JSON="$(cat google-service-account.json)"
```

### 2. Map data (once, then every quarter)

On GitHub: Actions → **Load map data** → Run workflow. It also refreshes itself on the 1st of January, April, July and October.

To run it from your own computer instead, you need `osm2pgsql`, `osmium-tool` and `psql` (macOS: `brew install osm2pgsql osmium-tool libpq`):

```
export DATABASE_URL='postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres'
./osm/import.sh
```

At the end it lists the 17 municipalities. If any shows "NOT FOUND", its OpenStreetMap name differs from `municipality_names` in the migration; tell the developer. **Without this step every report is rejected as "outside Belgrade".**

### 3. Website

On Vercel, import the repository with **Root Directory = `web`**, add the environment variables from `.env.example` (`NEXT_PUBLIC_...`), and connect prijavi.to.

### 4. App

```
cd app
npx eas-cli login
npx eas-cli init             # creates the Expo project, prints EAS_PROJECT_ID
npx eas-cli env:create       # add the three EXPO_PUBLIC_... variables from .env.example
npx eas-cli build --profile preview --platform all
```

The preview build installs on test phones directly. For the stores: `npx eas-cli build --profile production` then `npx eas-cli submit`.

Store listing: name **Prijavi To**, subtitle **Opasno parkiranje u Beogradu**. Replace the placeholder icons in `app/assets/` before the first store build.

## Testing before launch: don't email the City

Point every test report to your own inbox first. In the Supabase SQL editor:

```sql
update app_config set value = jsonb_set(jsonb_set(value, '{to}', '["you@example.com"]'), '{cc}', '[]')
where key = 'settings';
```

Test on at least one iPhone and one Android phone:

- [ ] Photos show the stamp (date and time, address, report ID) in the lower-left corner
- [ ] The address and municipality are right at five different places in the city
- [ ] The email opens with recipients, subject, body and photos; on iPhone without Apple Mail, the share sheet appears and the addresses are on the clipboard
- [ ] prijavi.to/provera/<ID> shows the report; `shasum -a 256` on an attached photo matches a listed fingerprint
- [ ] The 72-hour question arrives (for a quick test, set `followupHours` to 0.05 in `app_config`, about 3 minutes)
- [ ] "Obriši moje podatke" removes the reports from the phone and the server
- [ ] In the `reports` table, `integrity` is `pass` for test reports from store/TestFlight builds

**Launch:** put the City addresses back (`servisnicentar@beograd.gov.rs`, CC `inspekcija@beograd.gov.rs`). Keep `INTEGRITY_MODE=record` for the first two weeks and check `integrity_detail`; switch to `enforce` once real phones pass reliably.

## Monthly operations

From the project root, with `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set:

| When | Command | Result in `ops/out/` |
| --- | --- | --- |
| 1st of each month | `npm run foi --workspace ops` | Information request letter plus the CSV list of last month's reports |
| Weekly | `npm run hotspots --workspace ops` | One letter per street with 10 or more reports in 30 days |
| Start of each quarter | `npm run quarter --workspace ops` | Numbers by municipality; an Ombudsman complaint draft if more than half went unanswered |

Send the letters from the operator's email. When an information request gets no answer within 15 days, file a complaint (žalba) with the Poverenik.

## Before launch (legal)

A Serbian lawyer reviews: the privacy policy (`web/app/privatnost`), the terms (`web/app/uslovi`), the email and letter templates (`shared/src/email.ts`, `shared/src/letters.ts`), and whether a data protection impact assessment is needed.

## What CI checks, and what still needs real devices

Every pull request runs: shared logic tests; type checks for app, website, operator scripts and server functions; the website production build; the app's JavaScript bundle; and `scripts/test-db.sh`, which applies the migration to PostgreSQL 16 with PostGIS and checks geocoding, the Belgrade boundary, the 48-hour publication rule and that the public key reads only the views.

Not testable without phones and live accounts: camera, photo stamping, mail composer, App Attest and Play Integrity, notifications, the OpenStreetMap import, and the server functions on a live Supabase project. The testing checklist above covers these.

## License

Copyright © 2026 the Prijavi To contributors. Licensed under the [GNU Affero General Public License v3.0](LICENSE): anyone may use, study, change and share the code, and anyone who runs a changed version as a public service must publish their changes too. The website footer and the app's settings link to this repository, as the license requires.

**Additional permission (AGPL-3.0, section 7):** the operator named in `shared/src/operator.ts` may distribute the app through the Apple App Store and Google Play under those stores' terms, even where those terms add restrictions the AGPL would not allow. The source stays available here under the AGPL.
