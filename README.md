# OptionLens — Full Stack Options Strategy Analyzer

OptionLens is a quantitative options strategy analyzer for Indian index options (**NIFTY**, **BANKNIFTY**) featuring Black-Scholes pricing, Implied Volatility solving, Greeks, exact piecewise-linear expiry payoff analysis, today's theoretical P&L curves, and AI-assisted strategy explanations.

## Technology Stack
- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS, Recharts
- **Backend**: NestJS, TypeScript, JWT Authentication, bcrypt, class-validator / class-transformer
- **Databases**: PostgreSQL (Prisma ORM) + MongoDB (Mongoose)
- **Pricing Engine**: Pure TypeScript (`@optionlens/engine`)
- **Testing**: Jest (`ts-jest`)
- **DevOps**: Docker & Docker Compose, pnpm workspaces

## Monorepo Architecture
```text
optionlens/
├── optionlens-frontend/   # Next.js App Router UI
├── optionlens-backend/    # NestJS REST API
├── packages/
│   └── engine/            # Pure TypeScript Black-Scholes, IV, Greeks & Payoff engine
├── docker-compose.yml
├── pnpm-workspace.yaml
├── package.json
└── .env.example
```

## Installation & Setup

### 1. Environment Variables
Copy `.env.example` to `.env` at the repository root and configure:
- `DATABASE_URL` — PostgreSQL connection string
- `MONGO_URI` — MongoDB connection string
- `JWT_SECRET` — Secret for signing JWTs
- `AI_PROVIDER` — `mock` (default) or `real`
- `OPENAI_API_KEY` — Required only when `AI_PROVIDER=real`

### 2. Install Dependencies & Build
```bash
pnpm install
pnpm build
```

### 3. Database Setup (PostgreSQL + Prisma)
```bash
pnpm --filter optionlens-backend exec prisma generate
pnpm --filter optionlens-backend exec prisma migrate dev --name init
```

### 4. Run with Docker Compose
```bash
docker compose up --build
```

### 5. Run Unit Tests
```bash
pnpm --filter @optionlens/engine test
```

## API Endpoints
- `POST /api/auth/register` — Register user
- `POST /api/auth/login` — Login & receive JWT
- `GET /api/auth/profile` — Get authenticated user profile
- `POST /api/option-chain/upload` — Upload & validate CSV (`file`, `spotPrice`, `lotSize`, `snapshotTime`)
- `GET /api/option-chain` / `GET /api/option-chain/:id` — List/fetch snapshots
- `POST /api/strategies` / `GET /api/strategies` / `GET /api/strategies/:id` / `DELETE /api/strategies/:id`
- `POST /api/results/analyze/:strategyId` / `GET /api/results/:strategyId`
- `POST /api/ai/explain/:strategyId` — Generate AI strategy explanation

## How the Engine Works

### Bull Call Spread — Manual Calculation Example
Suppose **NIFTY** lot size = `75`:
- **Leg 1**: BUY 1 lot `24000 CE` @ ₹`320.50`
- **Leg 2**: SELL 1 lot `24400 CE` @ ₹`105.00`

1. **Net Premium (Debit)**: `320.50 - 105.00 = ₹215.50` per unit (`215.50 × 75 = ₹16,162.50` total debit).
2. **Maximum Loss**: Occurs at or below `24000`, equal to the net debit = **`-₹16,162.50`**.
3. **Maximum Profit**: Occurs at or above `24400`: `(Strike Width - Net Debit) × Lot Size = (400 - 215.50) × 75 = 184.50 × 75 =` **`₹13,837.50`**.
4. **Breakeven Point**: `Lower Strike + Net Debit = 24000 + 215.50 =` **`24215.50`**.

## Known Limitations
- European-style Black-Scholes without dividend yield (`q = 0`) and constant risk-free rate (`r = 6.5%`).
- Sample NIFTY CSV data is provided for development/testing only.
# optionlens
# optionlens
# optionlens-2
"# optionlens-2" 
# optionlens-2
