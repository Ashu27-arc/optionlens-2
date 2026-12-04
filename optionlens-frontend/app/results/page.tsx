'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Sparkles } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { PayoffChart } from '../../components/PayoffChart';
import { api, getToken } from '../../services/api';
import type { AnalysisResult, Strategy } from '../../types';

function ResultsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialId = searchParams.get('strategyId') ?? '';

  const [strategies, setStrategies] = useState<Strategy[]>([]);
  const [selectedId, setSelectedId] = useState(initialId);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [explanation, setExplanation] = useState('');
  const [explainProvider, setExplainProvider] = useState('');
  const [loading, setLoading] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    api.listStrategies().then((list) => {
      setStrategies(list);
      if (!initialId && list.length > 0) {
        setSelectedId(list[0].id);
      }
    });
  }, [initialId, router]);

  useEffect(() => {
    if (!selectedId) return;
    setLoading(true);
    setError('');
    setExplanation('');
    api
      .analyzeStrategy(selectedId)
      .then(setResult)
      .catch((err) =>
        setError(err instanceof Error ? err.message : 'Failed to load results'),
      )
      .finally(() => setLoading(false));
  }, [selectedId]);

  const handleExplain = async () => {
    if (!selectedId) return;
    setExplaining(true);
    try {
      const res = await api.explainStrategy(selectedId);
      setExplanation(res.explanation);
      setExplainProvider(res.provider);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to generate explanation',
      );
    } finally {
      setExplaining(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Strategy Results Dashboard
            </h1>
            <p className="text-sm text-slate-400">
              Expiry payoff, today&apos;s theoretical P&amp;L, Greeks, and AI insights.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            >
              {strategies.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.underlying})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleExplain}
              disabled={!result || explaining}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-400 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {explaining ? 'Explaining...' : 'Explain This Strategy'}
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-lg border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-400">
            Computing Black-Scholes IV, Greeks &amp; Payoff...
          </div>
        ) : !result ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-12 text-center text-slate-400">
            Select or create a strategy to view analysis results.
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Max Profit</p>
                <p className="mt-1 text-xl font-bold text-emerald-400">
                  {result.maxProfit === 'Unlimited'
                    ? 'Unlimited'
                    : `₹${result.maxProfit.toLocaleString('en-IN')}`}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Max Loss</p>
                <p className="mt-1 text-xl font-bold text-rose-400">
                  {result.maxLoss === 'Unlimited'
                    ? 'Unlimited'
                    : `₹${result.maxLoss.toLocaleString('en-IN')}`}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Breakeven Points</p>
                <p className="mt-1 text-lg font-semibold text-white">
                  {result.breakevens.length > 0
                    ? result.breakevens.join(', ')
                    : 'None'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Spot / Expiry</p>
                <p className="mt-1 text-lg font-semibold text-white">
                  {result.spotPrice} · {result.strategy.expiry}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Net Delta</p>
                <p className="mt-1 font-mono text-lg text-white">
                  {result.netGreeks.delta.toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Net Gamma</p>
                <p className="mt-1 font-mono text-lg text-white">
                  {result.netGreeks.gamma.toFixed(4)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Net Theta (per day)</p>
                <p className="mt-1 font-mono text-lg text-white">
                  {result.netGreeks.theta.toFixed(2)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
                <p className="text-xs text-slate-400">Net Vega (per 1% IV)</p>
                <p className="mt-1 font-mono text-lg text-white">
                  {result.netGreeks.vega.toFixed(2)}
                </p>
              </div>
            </div>

            <PayoffChart
              data={result.payoffCurve}
              spotPrice={result.spotPrice}
            />

            {explanation && (
              <section className="rounded-xl border border-indigo-500/30 bg-indigo-950/20 p-6">
                <div className="mb-2 flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-indigo-300">
                    AI Strategy Explanation
                  </h2>
                  <span className="rounded bg-indigo-500/20 px-2 py-0.5 text-xs text-indigo-300">
                    Provider: {explainProvider}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                  {explanation}
                </p>
              </section>
            )}

            <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
              <h2 className="mb-4 text-lg font-semibold text-white">
                Individual Legs &amp; Greeks
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <tr>
                      <th className="py-2 pr-4">Leg</th>
                      <th className="py-2 pr-4">Lots</th>
                      <th className="py-2 pr-4">Premium</th>
                      <th className="py-2 pr-4">IV</th>
                      <th className="py-2 pr-4">Delta</th>
                      <th className="py-2 pr-4">Gamma</th>
                      <th className="py-2 pr-4">Theta</th>
                      <th className="py-2">Vega</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono text-xs">
                    {result.legResults.map((leg, idx) => (
                      <tr key={idx}>
                        <td className="py-2.5 pr-4 font-sans font-medium text-white">
                          {leg.action} {leg.strike} {leg.optionType}
                        </td>
                        <td className="py-2.5 pr-4">{leg.lots}</td>
                        <td className="py-2.5 pr-4">₹{leg.premium}</td>
                        <td className="py-2.5 pr-4">
                          {leg.iv !== null
                            ? `${(leg.iv * 100).toFixed(2)}%`
                            : 'N/A'}
                        </td>
                        <td className="py-2.5 pr-4">
                          {leg.greeks.delta.toFixed(2)}
                        </td>
                        <td className="py-2.5 pr-4">
                          {leg.greeks.gamma.toFixed(4)}
                        </td>
                        <td className="py-2.5 pr-4">
                          {leg.greeks.theta.toFixed(2)}
                        </td>
                        <td className="py-2.5">{leg.greeks.vega.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 p-8 text-slate-400">
          Loading results...
        </div>
      }
    >
      <ResultsContent />
    </Suspense>
  );
}
