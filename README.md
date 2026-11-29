# MYRAVEN

**Money moves. Intelligence connects.**

MYRAVEN is a financial-platform prototype exploring how people and businesses can manage cross-border money movement, local payment options, currency information and digital assets through one connected experience.

MYRAVEN is being built for a **global audience of individuals and businesses** managing money across borders. Nigeria is an important initial market and validation corridor—not the product's limit. The long-term goal is to reduce the friction of switching between disconnected services when funding, moving or understanding money across countries.

> **Project status:** MYRAVEN is currently a product preview. It does not process real deposits, transfers, conversions or withdrawals. Demo balances, quotes, fees, route scores and activity are illustrative—not live financial data.

## Explore MYRAVEN

- **Live preview:** https://myraven.vercel.app
- **Source code:** https://github.com/voidedfx0/MYRAVEN
- **Founder / project updates on X:** https://x.com/voidedfx0
- **Product direction:** a unified experience for payments, funding, currency intelligence and Web3-enabled financial services.

## The problem we're exploring

For people and small businesses operating across borders, everyday money tasks can involve several separate providers: one for local banking, another for international payments, another for currency conversion, and yet another for digital assets. Understanding which route is available, what it costs and what stage a payment has reached can become unnecessarily complicated.

MYRAVEN is designed around a simpler experience: bring those journeys into one interface, make route and payment status easier to understand, and build the underlying records and controls needed for reliable financial operations.

MYRAVEN is intended for people and businesses worldwide, including freelancers, independent professionals, small businesses and cross-border merchants. Nigeria is one early market for research and validation; the product direction is international and will expand corridor by corridor as regulated providers become available. This is not a claim that live Nigerian or international banking and payout rails are already connected.

## What the product is building

- **Unified wallet experience:** a single place to understand funding, balances and account activity.
- **Funding orchestration:** an architecture for presenting eligible funding methods by country, currency, provider and supported asset.
- **SmartRoute:** a route-selection concept that can compare eligible payout options by cost, speed, reliability and recipient preference when live provider data is available.
- **Currency intelligence:** timestamped, expiring quotes designed for connection to live liquidity and FX providers. Current quote output is illustrative.
- **Payment lifecycle and safety:** explicit authorization, quote expiry, stage-aware recovery, idempotency and audit events in the planned payment flow.
- **Intelligence Centre:** a dedicated research experience, including Firecrawl-backed public-web research when the server-side API key is configured. Research results are informational; they do not verify bank-account ownership, certify a provider or guarantee payment safety.
- **Solana Devnet proof:** connect Phantom, read a public Devnet balance, and explicitly sign a 0.000001 SOL self-transfer on Devnet with a verifiable Solana Explorer signature. This is a testnet demonstration only, not a MYRAVEN payment or production settlement rail.

## Current implementation and honest status

| Area | Current status |
|---|---|
| Web application | Deployed product preview |
| Accounts | Supabase Auth flows for email/password, Google OAuth and phone OTP; provider configuration is required for each method |
| MYRAVEN ID | Profile trigger assigns a unique `MRV-` identifier at account creation |
| User data | Supabase-backed profile and ledger data model with row-level security |
| Ledger foundation | Double-entry schema and server-side posting function with balance validation and idempotency |
| Funding | Preview only; no live payment provider is registered |
| Bank and payout rails | Not connected for real-money execution |
| FX quotes and SmartRoute | Illustrative until live liquidity and payout providers are integrated |
| Solana | Phantom wallet connection, Devnet balance lookup and user-approved Devnet self-transfer with on-chain confirmation; no mainnet or production payment execution |
| Intelligence Centre | Firecrawl-backed research endpoint is included; requires `FIRECRAWL_API_KEY` in the server environment |

**No real funds move in the current build.** The Wallets screen can connect Phantom and submit a user-approved 0.000001 SOL self-transfer on Solana Devnet. This demonstrates wallet signing and on-chain confirmation using valueless test tokens. It does not mean MYRAVEN can custody assets, execute production payments or access a user's private keys.

## Why Solana?

Solana is the only blockchain network in the project's current Web3 scope. Its fast transaction-confirmation design and low-cost transaction model make it a candidate foundation for digital-asset settlement and payment experiences. The Devnet wallet-signing flow is an early technical proof. The project still needs production-grade wallet security, provider integrations, independent security review, reconciliation and operational controls before any real-money Solana flow can be offered.

The distinction matters: Solana is the intended technical foundation, but this preview does not currently execute live Solana transfers.

## Pilot and adoption strategy

The product is designed for worldwide use. Early validation can begin in Nigeria while research also considers the needs of freelancers, independent professionals, small businesses and cross-border merchants in other regions. Market availability will depend on country-specific provider coverage, regulation, currencies and eligibility.

The global adoption path is staged rather than assuming worldwide service is already available:

1. **Observe real workflows:** interview freelancers, independent professionals and small businesses in Nigeria and other target markets about how they currently receive, convert and track cross-border money.
2. **Validate the interface before moving funds:** test onboarding, local-currency visibility, recipient details, quote clarity and payment-status explanations with non-production data.
3. **Choose an initial regulated corridor:** select a licensed provider for a specific country-to-country funding or payout route, confirm supported currencies and eligibility, and document fees, limits and settlement times.
4. **Run a controlled pilot:** only after provider approval, local compliance checks, verified webhooks, reconciliation and support procedures are in place.
5. **Expand from evidence:** add corridors only when provider coverage and observed user demand justify them.

No user count, partnership, adoption result or customer testimonial is claimed at this stage. Those will be published only after they have been independently substantiated.

## Demo and judging walkthrough

The current product demonstration is a 2-minute-23-second recording of the genuine interface. The clearest viewing sequence is:

1. **Home:** establish MYRAVEN's global cross-border proposition, with Nigeria as an initial validation market.
2. **Dashboard:** show the unified account view and local-currency context.
3. **Payments:** explain the intended cross-border payment journey and distinguish illustrative route information from executable payouts.
4. **Activity:** show how recorded stages and statuses are presented without turning pending records into success.
5. **Intelligence:** demonstrate the research surface and explain that public-web research is informational, not bank-account verification.
6. **Funding:** show the funding experience while stating plainly that production payment rails are not connected.

**Short pitch:** MYRAVEN is a global financial-platform prototype designed to make cross-border money movement easier to understand for individuals and businesses. Nigeria is an initial validation market, not the product's geographic limit. It brings wallet context, funding journeys, local-currency information, payment activity and financial research into one experience, with Solana as the project's Web3 foundation. The current release demonstrates the interface and a user-approved Solana Devnet wallet-signing proof; it does not move real money.

For judging, the most important distinction is between what is demonstrated today and what requires regulated providers: the app, account/data foundation and Devnet signing proof are implemented; real deposits, FX execution, bank payouts and mainnet settlement are not live.

## Architecture

- **Next.js and TypeScript** power the web application and API routes.
- **Supabase Auth** supports account sessions. Google OAuth and phone OTP depend on their respective provider settings.
- **Supabase Postgres** stores profiles, business memberships, payment intents and attempts, funding records and ledger data.
- **Row-level security (RLS)** restricts user access to their own records; clients cannot directly write to protected funding and ledger tables.
- **Ledger posting** is handled by an invoker-rights database function granted to the server-side `service_role`. It validates balanced entries per asset and uses idempotency to prevent duplicate postings.
- **Firecrawl** is used by server-side research routes. Private API credentials stay on the server and sensitive account numbers are not sent to the public-web research endpoint.

### Funding and ledger data model

The connected Supabase project includes:

- `funding_deposits` for source, selected asset, provider references, on-chain signature, idempotency key and lifecycle status.
- `payment_corridors` for provider-, country-, currency-, method- and asset-specific eligibility with expiry timestamps.
- `ledger_accounts`, `ledger_transactions` and `ledger_entries` for the double-entry accounting foundation.
- `post_ledger_transaction` for server-side balanced, idempotent ledger postings.

The country and currency reference data in `src/data/funding-countries.json` is metadata only. It does not mean every listed country, bank or payment method is supported by a live provider.

## Roadmap

1. Validate the core funding and payment journeys with early users and document what is confusing or useful.
2. Select regulated payment, on-ramp, FX and payout providers for initial corridors, beginning with markets where coverage, compliance and user demand are validated.
3. Connect provider-confirmed availability, executable quotes, verified webhooks and reconciliation.
4. Complete security, compliance, fraud and operational reviews before enabling real-money functionality.
5. Introduce and audit production Solana transaction flows only when wallet, signing, custody and provider responsibilities are clearly defined.
6. Expand to additional corridors based on provider coverage and demonstrated user demand.

## Development

### Requirements

- Node.js compatible with the project's Next.js version
- npm
- A Supabase project for authentication and database-backed features

### Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Set the following environment variables in `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
FIRECRAWL_API_KEY=
```

The Firecrawl key is optional for local development unless you are testing the Intelligence Centre's research endpoints. Keep it server-side; never expose private keys or service-role credentials through `NEXT_PUBLIC_` variables.

Useful checks:

```bash
npm run typecheck
npm run build
```

## Contributing and feedback

MYRAVEN is an actively developing project. Feedback on onboarding, funding clarity, payment-status communication and cross-border use cases is especially useful. Please open an issue in the [GitHub repository](https://github.com/voidedfx0/MYRAVEN) with a clear description of the problem or suggestion.

User research, adoption numbers, testimonials and provider partnerships will be added here only when they are real and can be substantiated.

## Project scope

- **Product ambition:** global individuals and businesses, with country-by-country rollout as regulated provider coverage and compliance allow.
- **Initial validation market:** Nigeria, alongside research into additional international corridors.
- **Blockchain scope:** Solana only.
- **Current release:** non-custodial product preview; no real-money movement.
- **Long-term vision:** make financial services more connected, understandable and accessible for individuals and businesses.
