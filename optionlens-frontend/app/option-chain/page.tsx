'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload } from 'lucide-react';
import { Navbar } from '../../components/Navbar';
import { api, getToken } from '../../services/api';
import type { OptionChainSnapshot } from '../../types';

const SAMPLE_CSV = `symbol,expiry,strike,type,ltp,bid,ask,oi
NIFTY,2026-12-31,24000,CE,320.5,319,322,125000
NIFTY,2026-12-31,24000,PE,180.0,178,182,110000
NIFTY,2026-12-31,24200,CE,195.0,194,196,145000
NIFTY,2026-12-31,24200,PE,255.0,253,257,130000
NIFTY,2026-12-31,24400,CE,105.0,104,106,160000
NIFTY,2026-12-31,24400,PE,365.0,363,367,95000`;

export default function OptionChainPage() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [spotPrice, setSpotPrice] = useState('24200');
  const [lotSize, setLotSize] = useState('75');
  const [snapshotTime, setSnapshotTime] = useState('2026-12-03T10:30:00+05:30');
  const [snapshots, setSnapshots] = useState<OptionChainSnapshot[]>([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const loadSnapshots = () => {
    api.listOptionChains().then(setSnapshots).catch(() => {});
  };

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    loadSnapshots();
  }, [router]);

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nifty_sample_option_chain.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!file) {
      setError('Please select a CSV file to upload.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('spotPrice', spotPrice);
      formData.append('lotSize', lotSize);
      formData.append('snapshotTime', snapshotTime);

      const created = await api.uploadOptionChain(formData);
      setSuccess(
        `Uploaded ${created.symbol} (${created.expiry}) with ${created.rows?.length ?? 0} rows.`,
      );
      loadSnapshots();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">
              Option Chain CSV Upload
            </h1>
            <p className="text-sm text-slate-400">
              Required columns: symbol, expiry, strike, type, ltp, bid, ask, oi
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadSample}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-emerald-400 hover:border-emerald-500/60"
          >
            Download Sample NIFTY CSV
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mb-8 rounded-xl border border-slate-800 bg-slate-900/60 p-6 space-y-4"
        >
          {error && (
            <pre className="whitespace-pre-wrap rounded-lg border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300">
              {error}
            </pre>
          )}
          {success && (
            <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3 text-sm text-emerald-300">
              {success}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Spot Price
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={spotPrice}
                onChange={(e) => setSpotPrice(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Lot Size
              </label>
              <input
                type="number"
                min="1"
                required
                value={lotSize}
                onChange={(e) => setLotSize(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Snapshot Time (ISO 8601)
              </label>
              <input
                type="text"
                required
                value={snapshotTime}
                onChange={(e) => setSnapshotTime(e.target.value)}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              CSV File
            </label>
            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="block w-full text-sm text-slate-300 file:mr-4 file:rounded-lg file:border-0 file:bg-emerald-500/15 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-emerald-400 hover:file:bg-emerald-500/25"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {loading ? 'Validating & Uploading...' : 'Upload Option Chain'}
          </button>
        </form>

        <section className="rounded-xl border border-slate-800 bg-slate-900/60 p-6">
          <h2 className="mb-4 text-lg font-semibold text-white">
            Uploaded Snapshots ({snapshots.length})
          </h2>
          {snapshots.length === 0 ? (
            <p className="text-sm text-slate-400">No snapshots uploaded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 text-xs uppercase text-slate-400">
                  <tr>
                    <th className="py-2 pr-4">Symbol</th>
                    <th className="py-2 pr-4">Expiry</th>
                    <th className="py-2 pr-4">Spot</th>
                    <th className="py-2 pr-4">Lot Size</th>
                    <th className="py-2">Snapshot Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {snapshots.map((s) => (
                    <tr key={s._id}>
                      <td className="py-2.5 pr-4 font-medium text-white">
                        {s.symbol}
                      </td>
                      <td className="py-2.5 pr-4">{s.expiry}</td>
                      <td className="py-2.5 pr-4">{s.spotPrice}</td>
                      <td className="py-2.5 pr-4">{s.lotSize}</td>
                      <td className="py-2.5 text-slate-400">
                        {new Date(s.snapshotTime).toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
