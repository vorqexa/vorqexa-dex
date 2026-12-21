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
