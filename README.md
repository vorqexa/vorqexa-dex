# Vorqexa DEX

Frontend for **https://dex.vorqexa.xyz**, built from the Orderly One DEX template (Vite + React, pnpm). Orderly runs the trading engine, so this repo only controls how the app looks and is delivered.

> **Read this before changing anything.** This DEX handles real user funds. A small mistake in wallet or order code can cost users money. The boundaries below are rules, not suggestions.

## Working boundaries

### 🟢 Safe to change (low risk)

Normal pull request, with a quick look on a preview address.

| What | Where |
| --- | --- |
| Colors, fonts, radius, spacing | `app/styles/theme.css` |
| Logos, favicon, PnL posters | `public/` (`logo.webp`, `logo-secondary.webp`, `favicon.webp`, `pnl/`) |
| App icons and install (PWA) metadata | `public/icons/`, `scripts/generate-manifest.ts`, meta tags in `index.html` |
| Text and translations | `app/locales/*.json` |
| Menu labels and navigation look | `app/components/CustomLeftNav.tsx`, `app/components/CampaignsNavTitle.tsx` |
| Documentation | `README.md`, `DEVELOPMENT.md` |
| New, separate pages or components that do not touch wallets or orders | `app/pages/`, `app/components/` |

### 🟡 Change carefully (needs a second pair of eyes)

Open a pull request, test every item in the checklist below on a preview address, and get a review before merging.

| What | Why it is risky |
| --- | --- |
| `public/config.js` (runtime settings: chains, wallet IDs, menus, restrictions, SEO) | Mirrors the Orderly One dashboard. Local edits can drift from the dashboard, and a redeploy from the dashboard may replace them. Prefer changing settings in the dashboard. |
| `app/components/orderlyProvider/*`, `app/utils/config.tsx`, `app/main.tsx` | Wires the whole app to the Orderly SDK. A bad edit can blank the entire DEX. |
| `app/utils/restriction-config.ts`, `app/hooks/useIpRestriction.ts` | Region and IP restrictions. Mistakes can block everyone or let blocked regions in. |
| `public/sw.js` (service worker) | Caching mistakes can serve old trading code to users after an update. Never cache `/`, `/index.html` or `/config.js`. |
| `vite.config.ts`, `build.ts`, `scripts/shared-runtime-plugin.ts` | Build setup. The app builds and loads plugins through it. |
| `app/plugins/*` | Runtime plugin loading. |

### 🔴 Do not change

| What | Why |
| --- | --- |
| Wallet connection and order code: `app/components/orderlyProvider/walletConnector.tsx`, `privyConnector.tsx`, `app/utils/walletConfig.ts` | Direct user-funds risk. Only change with a security-aware developer reviewing every line. |
| `VITE_ORDERLY_BROKER_ID`, `VITE_BROKER_EOA_ADDRESS`, `VITE_DEPLOYMENT_ENV` | Identify our broker account and network. A wrong value points users at the wrong account or network. |
| Anything inside `@orderly.network/*` packages or `node_modules` | Orderly's SDK. Edits are lost on install and can break trading. |
| `pnpm-lock.yaml` and the `overrides` in `pnpm-workspace.yaml` | Pinned versions (including WalletConnect) that fix known build breaks. Do not update or delete them casually. |
| `public/tradingview/charting_library/` | Licensed chart library. Do not edit or republish it elsewhere. |
| Private keys, passwords, API secrets | Never put them in this repo. Every `VITE_` value is visible to anyone who opens the site. |

### What this repo cannot change

These live on Orderly's side or in the Orderly One dashboard. Do not try to change them in code:

- Matching engine, order books, liquidity, margin and liquidation rules, funding rates.
- Fee rates and fee settings (Orderly One dashboard → Fee settings).
- Which markets exist, and listing rules (Orderly One dashboard).
- Account balances, settlement and the blockchain layer.

## Rules for everyone working here

1. **Never work on `main`.** Create a branch, open a pull request, and merge only after review.
2. **Never force-push** and never delete files by hand in the file explorer. Use `git rm` and a pull request, so every deletion can be undone.
3. **Do not deploy to `dex.vorqexa.xyz` until the change has been tested on a separate preview address.**
4. **Run these before opening a pull request:**
   ```sh
   pnpm typecheck
   pnpm test
   pnpm build
   ```
5. **Do not upgrade `@orderly.network/*` packages** without testing wallet connect, deposits, orders and withdrawals on testnet first.
6. **Do not commit secrets.** Check `git status` and `git diff` before every commit.
7. **If a change touches a 🟡 or 🔴 item, say so in the pull request description.**
8. **Anything on Orderly's side goes through Orderly support.**

## Test checklist before merging

- [ ] The app loads with the right logo, colors and name.
- [ ] Trading page, markets, portfolio and leaderboard all open.
- [ ] Wallet connect opens and the supported wallets are listed (use testnet; do not sign real transactions).
- [ ] The chart loads.
- [ ] The page works on a phone, in the browser and when installed.
- [ ] Installing and re-opening the app works, and the offline page shows with no connection.
- [ ] Nothing in the browser console is red on the first load.

## Local development

Needs Node 20+ and pnpm 12.11.2 (`corepack enable` once).

```sh
pnpm install --frozen-lockfile
pnpm dev        # local server
pnpm build      # production build
```

Runtime settings live in `public/config.js`. The theme lives in `app/styles/theme.css`.

---

## Original Orderly template documentation

# Orderly Broker UI Template

This template provides a quick way to set up a customized trading UI for Orderly Network brokers, built with Remix and deployable on Vercel.

🔗 [Live Demo](https://broker-template-seven.vercel.app/)

## Quick Start

1. **Fork the Repository**
   
   Fork this repository to your GitHub account to create your broker's UI.

2. **Clone Your Fork**

```sh
git clone https://github.com/YOUR_USERNAME/broker-template.git
cd broker-template
```

3. **Install Dependencies**

```sh
pnpm install
cp .env.example .env.local
```

> Package manager: pnpm (pinned in `package.json` → `packageManager`). Run
> `corepack enable` once and the right version is used automatically.

## Configuration Steps

### 1. Environment Configuration

The repository keeps a minimal `.env` for compatibility with existing forks.
For local customization, copy `.env.example` to the ignored `.env.local` file,
then edit `.env.local` to configure the broker and application metadata.
Variables prefixed with `VITE_` are exposed to the browser by Vite, so do not put
private keys, passwords, or other secrets in this file.

```env
# Broker settings
VITE_ORDERLY_BROKER_ID=your_broker_id
VITE_ORDERLY_BROKER_NAME=Your Broker Name
VITE_DEPLOYMENT_ENV=mainnet  # use testnet for testing

# Application metadata
VITE_APP_NAME=Your App Name
VITE_APP_DESCRIPTION=Your app description for SEO

# Navigation menu configuration (optional)
VITE_ENABLED_MENUS=Trading,Prediction,Portfolio,Markets,Leaderboard
VITE_CUSTOM_MENUS=Documentation,https://docs.yoursite.com;Blog,https://blog.yoursite.com;Support,https://support.yoursite.com
```

`Trading` and `Prediction` are enabled independently. To enable both, use
`VITE_ENABLED_MENUS=Trading,Prediction,Portfolio,Markets`. Enabling only `Trading`
does not enable Prediction. Prediction is enabled in the default menus when no
explicit menu list is configured. To disable it, save an explicit menu list
without `Prediction`, for example `VITE_ENABLED_MENUS=Trading,Portfolio,Markets`.
Trading and Prediction appear as separate top-level desktop navigation entries.
Desktop navigation and the mobile sidebar show enabled entries in configuration
order.

`VITE_DEPLOYMENT_ENV` controls whether the app connects to Orderly mainnet or
testnet. Restart the development server after changing `.env.local`; production
deployments must be rebuilt so the new values are included.

For deployments that use runtime configuration, values in `public/config.js`
(`window.__RUNTIME_CONFIG__`) take precedence over the corresponding `.env.local`
values. This allows configuration changes without rebuilding the application.

### Region restrictions

Configure both site-wide and Prediction policies using `VITE_RESTRICTION_CONFIG`.
The JSON follows the SDK's `RestrictedInfoOptions` field names, plus independent
IP whitelist arrays owned by the template:

```js
window.__RUNTIME_CONFIG__ = {
  VITE_RESTRICTION_CONFIG: JSON.stringify({
    enableDefault: false,
    customRestrictedIps: [],
    customRestrictedRegions: ["Canada"],
    customUnblockRegions: [],
    whitelistedIps: ["203.0.113.10", "198.51.100.0/24"],
    predictionRegionRestriction: {
      enableDefault: false,
      customRestrictedRegions: ["Hong Kong"],
      whitelistedIps: ["2001:db8::/32"],
    },
  }),
};
```

Both platform switches default to `false`; all arrays default to empty. The
non-JSON SDK `content` option is not supported. `customRestrictedIps` is the SDK's
exact-match IP blacklist, and `customUnblockRegions` allows users in those regions
to confirm the SDK's acknowledgement dialog and lift the global restriction.

`whitelistedIps` accepts comma-free array entries containing IPv4/IPv6 addresses
or CIDR ranges. The template removes these extension fields before passing options
to the SDK. A global whitelist match bypasses the global platform list and custom
region/IP restrictions. A Prediction whitelist match bypasses Prediction's
platform and custom regions. Exemptions apply only to their own group; Prediction
exemptions do not grant access blocked by the site-wide policy.

When a whitelist is nonempty, both lists share a `/v1/ip_info` lookup using the
active network's API before SDK initialization. Failed or invalid lookups retain
the configured restrictions. Requests time out after ten seconds and are canceled
when obsolete. Empty whitelists require no additional lookup.

The same JSON string can be set in `.env.local`. Runtime configuration takes
precedence over build-time settings; within a source, unified JSON takes
precedence over legacy variables. Runtime legacy variables replace only their
corresponding fields, retaining other build-time JSON options. Explicit `{}` or
`null` clears the entire policy without inheriting older settings. Invalid JSON
logs a warning and falls back to valid lower-priority configuration.

For existing deployments, the original global variables remain supported:

| Legacy variable           | Unified JSON field        |
| ------------------------- | ------------------------- |
| `VITE_RESTRICTED_REGIONS` | `customRestrictedRegions` |
| `VITE_WHITELISTED_IPS`    | `whitelistedIps`          |

Prediction settings are configured only in the `predictionRegionRestriction`
object inside the JSON above.

Legacy comma-separated lists are trimmed and deduplicated. Explicit empty runtime
whitelists clear build-time exemptions. The DEX builder edits the two region lists
and whitelists while preserving other existing JSON options; it does not add UI
controls for the SDK's platform switches, IP blacklist, or manual unblock regions.

### 2. Theme Customization

1. Visit the [Orderly Storybook Trading Page](https://storybook.orderly.network/?path=/story/package-trading-tradingpage--page)
2. Customize your preferred theme using the controls
3. Export the generated CSS
4. Replace the contents of `app/styles/theme.css` with your exported CSS

### 3. UI Configuration

Edit `app/utils/config.tsx` to customize your UI:

- **Footer Links**: Update `footerProps` with your social media links
- **Logos**: Replace the main and secondary logos in the `appIcons` section
- **PnL Sharing**: Customize the PnL poster backgrounds and colors in `sharePnLConfig`

Required assets:
- Place your logos in the `public` directory:
  - Main logo: `public/orderly-logo.svg`
  - Secondary logo: `public/orderly-logo-secondary.svg`
  - Favicon: `public/favicon.webp`
- PnL sharing backgrounds: `public/pnl/poster_bg_[1-4].png`

## Development

Run the development server:

```sh
pnpm dev
```

## Deployment

1. Build the application:

```sh
pnpm build
```

2. Deploy to Vercel:
   - Create an account on [Vercel](https://vercel.com) if you haven't already
   - Install Vercel CLI: `pnpm add -g vercel`
   - Run `vercel` in your project directory and follow the prompts
   - For subsequent deployments, use `vercel --prod` to deploy to production

For custom domain setup:
   - Go to your project settings in Vercel dashboard
   - Navigate to the "Domains" section
   - Add and configure your custom domain

## Additional Resources

- [Orderly JS SDK Documentation](https://github.com/OrderlyNetwork/js-sdk)
- [Orderly Network Documentation](https://orderly.network/docs/sdks)
- [Storybook Theme Editor](https://storybook.orderly.network/?path=/story/package-trading-tradingpage--page)

## Prediction routes

The canonical page routes are `/predict` and `/predict/:symbol`. SDK navigation still emits legacy `/prediction` hrefs;
the host navigation adapter maps them to `/predict`. Old direct links redirect
to the canonical page while preserving the encoded symbol, query, and hash.
The existing deployment base path and `?lang=` language selection are preserved.
