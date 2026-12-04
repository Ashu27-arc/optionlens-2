'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Trash2 } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { api, getToken } from '../../services/api';
import type { Strategy, StrategyLeg } from '../../types';

export default function StrategiesPage() {
  const router = useRouter();
  const [name, setName] = useState('NIFTY Iron Condor');
  const [underlying, setUnderlying] = useState('NIFTY');
  const [expiry, setExpiry] = useState('2026-12-31');
  const [spotPrice, setSpotPrice] = useState('24200');
  const [lotSize, setLotSize] = useState('75');
  const [legs, setLegs] = useState<StrategyLeg[]>([
    { action: 'BUY', optionType: 'PE', strike: 23800, lots: 1, premium: 95 },
    { action: 'SELL', optionType: 'PE', strike: 24000, lots: 1, premium: 180 },
    { action: 'SELL', optionType: 'CE', strike: 24400, lots: 1, premium: 105 },
    { action: 'BUY', optionType: 'CE', strike: 24600, lots: 1, premium: 45 },
  ]);
  const [saved, setSaved] = useState<Strategy[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadSaved = () => {
    api.listStrategies().then(setSaved).catch(() => {});
  };

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    loadSaved();
  }, [router]);

  const applyPreset = (preset: 'STRADDLE' | 'BULL_CALL' | 'IRON_CONDOR') => {
    if (preset === 'STRADDLE') {
      setName('NIFTY Long Straddle');
      setLegs([
        { action: 'BUY', optionType: 'CE', strike: 24200, lots: 1, premium: 195 },
        { action: 'BUY', optionType: 'PE', strike: 24200, lots: 1, premium: 255 },
      ]);
    } else if (preset === 'BULL_CALL') {
      setName('NIFTY Bull Call Spread');
      setLegs([
        { action: 'BUY', optionType: 'CE', strike: 24000, lots: 1, premium: 320.5 },
        { action: 'SELL', optionType: 'CE', strike: 24400, lots: 1, premium: 105 },
      ]);
    } else {
      setName('NIFTY Iron Condor');
      setLegs([
        { action: 'BUY', optionType: 'PE', strike: 23800, lots: 1, premium: 95 },
        { action: 'SELL', optionType: 'PE', strike: 24000, lots: 1, premium: 180 },
        { action: 'SELL', optionType: 'CE', strike: 24400, lots: 1, premium: 105 },
        { action: 'BUY', optionType: 'CE', strike: 24600, lots: 1, premium: 45 },
      ]);
    }
  };

  const updateLeg = (idx: number, patch: Partial<StrategyLeg>) => {
    setLegs((prev) => prev.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const addLeg = () => {
    if (legs.length >= 4) return;
    setLegs((prev) => [
      ...prev,
      { action: 'BUY', optionType: 'CE', strike: 24200, lots: 1, premium: 150 },
    ]);
  };

  const removeLeg = (idx: number) => {
    if (legs.length <= 1) return;
    setLegs((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSaveAndAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const created = await api.createStrategy({
        name,
        underlying,
        expiry,
        spotPrice: Number(spotPrice),
        lotSize: Number(lotSize),
        legs,
      });
      await api.analyzeStrategy(created.id);
      router.push(`/results?strategyId=${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save strategy');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    await api.deleteStrategy(id);
    loadSaved();
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Strategy Builder</h1>
            <p className="text-sm text-slate-400">
              Build 1–4 leg strategies or start from a preset.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyPreset('STRADDLE')}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/60"
            >
              Long Straddle
            </button>
            <button
              type="button"
              onClick={() => applyPreset('BULL_CALL')}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/60"
            >
              Bull Call Spread
            </button>
            <button
              type="button"
              onClick={() => applyPreset('IRON_CONDOR')}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-emerald-500/60"
            >
              Iron Condor
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSaveAndAnalyze}
          className="mb-10 rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-5"
        >
          {error && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-sm text-rose-300">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-5">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs text-slate-400">
                Strategy Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Underlying
              </label>
              <input
                type="text"
                required
                value={underlying}
                onChange={(e) => setUnderlying(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-slate-400">
                Expiry (YYYY-MM-DD)
              </label>
              <input
                type="text"
                required
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs text-slate-400">Spot</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={spotPrice}
                  onChange={(e) => setSpotPrice(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-sm text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs text-slate-400">Lot</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={lotSize}
                  onChange={(e) => setLotSize(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-2 text-sm text-white"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-200">
                Legs ({legs.length}/4)
              </h2>
              {legs.length < 4 && (
                <button
                  type="button"
                  onClick={addLeg}
                  className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400 hover:underline"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Leg
                </button>
              )}
            </div>

            {legs.map((leg, idx) => (
              <div
                key={idx}
                className="grid grid-cols-2 gap-3 rounded-lg border border-slate-800 bg-slate-950/70 p-3 sm:grid-cols-6"
              >
                <select
                  value={leg.action}
                  onChange={(e) =>
                    updateLeg(idx, { action: e.target.value as 'BUY' | 'SELL' })
                  }
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-white"
                >
                  <option value="BUY">BUY</option>
                  <option value="SELL">SELL</option>
                </select>
                <select
                  value={leg.optionType}
                  onChange={(e) =>
                    updateLeg(idx, {
                      optionType: e.target.value as 'CE' | 'PE',
                    })
                  }
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-white"
                >
                  <option value="CE">CE</option>
                  <option value="PE">PE</option>
                </select>
                <input
                  type="number"
                  step="0.01"
                  value={leg.strike}
                  onChange={(e) =>
                    updateLeg(idx, { strike: Number(e.target.value) })
                  }
                  placeholder="Strike"
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-white"
                />
                <input
                  type="number"
                  min="1"
                  value={leg.lots}
                  onChange={(e) =>
                    updateLeg(idx, { lots: Number(e.target.value) })
                  }
                  placeholder="Lots"
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-white"
                />
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={leg.premium}
                  onChange={(e) =>
                    updateLeg(idx, { premium: Number(e.target.value) })
                  }
                  placeholder="Premium"
                  className="rounded border border-slate-700 bg-slate-900 px-2 py-1.5 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() => removeLeg(idx)}
                  disabled={legs.length <= 1}
                  className="inline-flex items-center justify-center rounded border border-slate-800 text-slate-400 hover:text-rose-400 disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-emerald-500 px-6 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            {loading ? 'Saving & Analyzing...' : 'Save & Analyze Strategy'}
          </button>
        </form>

        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">
            Saved Strategies ({saved.length})
          </h2>
          {saved.length === 0 ? (
            <p className="text-sm text-slate-400">No saved strategies yet.</p>
          ) : (
            <div className="space-y-3">
              {saved.map((st) => (
                <div
                  key={st.id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-800 bg-slate-950/70 px-4 py-3"
                >
                  <div>
                    <p className="font-semibold text-white">{st.name}</p>
                    <p className="text-xs text-slate-400">
                      {st.underlying} · Spot {st.spotPrice} · Lot {st.lotSize} ·
                      Exp {st.expiry} · {st.legs.length} legs
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => router.push(`/results?strategyId=${st.id}`)}
                      className="rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-semibold text-emerald-400 hover:bg-emerald-500/25"
                    >
                      View Results
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(st.id)}
                      className="text-xs text-rose-400 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
