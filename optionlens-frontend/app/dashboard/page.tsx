'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Layers, Upload } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { api, getToken } from '../../services/api';
import type { OptionChainSnapshot, Strategy, User } from '../../types';

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [snapshots, setSnapshots] = useState<OptionChainSnapshot[]>([]);
  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    Promise.all([
      api.getProfile(),
      api.listOptionChains(),
      api.listStrategies(),
    ])
      .then(([u, snaps, strats]) => {
        setUser(u);
        setSnapshots(snaps);
        setStrategies(strats);
      })
      .catch(() => {
        router.replace('/login');
      })
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-white">
              {user ? `Welcome back, ${user.name}` : 'Dashboard'}
            </h1>
            <p className="text-sm text-slate-400">
              Upload option chains, build 1–4 leg strategies, and analyze Greeks &amp; payoffs.
            </p>
          </div>
          <div className="flex gap-3">
            <Link
              href="/option-chain"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:border-emerald-500/60"
            >
              <Upload className="h-4 w-4 text-emerald-400" />
              Upload CSV
            </Link>
            <Link
              href="/strategies"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              <Layers className="h-4 w-4" />
              New Strategy
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-slate-400">
            Loading workspace...
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">
                  Option Chain Snapshots ({snapshots.length})
                </h2>
                <Link
                  href="/option-chain"
                  className="text-sm text-emerald-400 hover:underline"
                >
                  Upload new
                </Link>
              </div>
              {snapshots.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No option chain snapshots uploaded yet.
                </p>
              ) : (
                <ul className="space-y-3">
                  {snapshots.slice(0, 5).map((s) => (
                    <li
                      key={s._id}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-4 py-3"
                    >
                      <div>
                        <p className="font-medium text-white">
                          {s.symbol} · Exp {s.expiry}
                        </p>
                        <p className="text-xs text-slate-400">
                          Spot: {s.spotPrice} · Lot: {s.lotSize}
                        </p>
                      </div>
                      <Link
                        href={`/strategies?snapshotId=${s._id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:underline"
                      >
                        Build <ArrowRight className="h-3 w-3" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-semibold text-white">
                  Saved Strategies ({strategies.length})
                </h2>
                <Link
                  href="/strategies"
                  className="text-sm text-emerald-400 hover:underline"
                >
                  Manage all
                </Link>
              </div>
              {strategies.length === 0 ? (
                <p className="text-sm text-slate-400">
                  No saved strategies yet. Create one in Strategy Builder.
                </p>
              ) : (
                <ul className="space-y-3">
                  {strategies.slice(0, 5).map((st) => (
                    <li
                      key={st.id}
                      className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-950/70 px-4 py-3"
                    >
                      <div>
                        <p className="font-medium text-white">{st.name}</p>
                        <p className="text-xs text-slate-400">
                          {st.underlying} · {st.legs.length} legs · Exp {st.expiry}
                        </p>
                      </div>
                      <Link
                        href={`/results?strategyId=${st.id}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:underline"
                      >
                        Analyze <ArrowRight className="h-3 w-3" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
