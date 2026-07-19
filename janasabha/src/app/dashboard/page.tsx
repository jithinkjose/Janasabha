'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';

type Member = {
  id: number;
  name: string;
  phone_number: string;
};

type Petition = {
  id: number;
  citizen_name: string;
  phone_number: string | null;
  transcript: string;
  final_text: string;
  category: string;
  state: string | null;
  body_type: string | null;
  member_name: string;
  status: string;
  member_comment: string | null;
  created_at: string;
};

const STATUS_OPTIONS = ['New', 'Acknowledged', 'In Progress', 'Resolved', 'Rejected'];

const STATUS_COLORS: Record<string, string> = {
  New: 'bg-blue-100 text-blue-800',
  Acknowledged: 'bg-yellow-100 text-yellow-800',
  'In Progress': 'bg-orange-100 text-orange-800',
  Resolved: 'bg-green-100 text-green-800',
  Rejected: 'bg-red-100 text-red-800',
};

const CATEGORY_COLORS: Record<string, string> = {
  Roads: 'bg-orange-50 text-orange-700 border-orange-200',
  Water: 'bg-blue-50 text-blue-700 border-blue-200',
  Electricity: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  Health: 'bg-red-50 text-red-700 border-red-200',
  Education: 'bg-purple-50 text-purple-700 border-purple-200',
  Sanitation: 'bg-green-50 text-green-700 border-green-200',
  Housing: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Agriculture: 'bg-lime-50 text-lime-700 border-lime-200',
  Employment: 'bg-teal-50 text-teal-700 border-teal-200',
  General: 'bg-gray-50 text-gray-700 border-gray-200',
};

export default function DashboardPage() {
  const [authLoading, setAuthLoading] = useState(true);
  const [member, setMember] = useState<Member | null>(null);
  const [loginStep, setLoginStep] = useState<'phone' | 'otp'>('phone');
  const [loginPhone, setLoginPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [mockOtpHint, setMockOtpHint] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [petitions, setPetitions] = useState<Petition[]>([]);
  const [loading, setLoading] = useState(false);
  const [filterCategory, setFilterCategory] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [expanded, setExpanded] = useState<number | null>(null);
  const [whatsappNotice, setWhatsappNotice] = useState('');
  const [draftStatus, setDraftStatus] = useState<Record<number, string>>({});
  const [draftComment, setDraftComment] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const checkAuth = useCallback(async () => {
    setAuthLoading(true);
    try {
      const res = await fetch('/api/auth/me');
      if (!res.ok) {
        setMember(null);
        return;
      }
      const data = await res.json();
      setMember(data.member ?? null);
    } catch {
      setMember(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  const fetchPetitions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/petitions');
      if (res.status === 401) {
        setMember(null);
        setPetitions([]);
        return;
      }
      const data = await res.json();
      setPetitions(data.petitions ?? []);
    } catch {
      setPetitions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (member) fetchPetitions();
  }, [member, fetchPetitions]);

  const requestOtp = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: loginPhone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to send OTP');
      setMockOtpHint(data.mockOtp ? `Demo OTP: ${data.mockOtp}` : '');
      setLoginStep('otp');
      setOtp(data.mockOtp || '');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setAuthBusy(false);
    }
  };

  const verifyOtp = async () => {
    setAuthError('');
    setAuthBusy(true);
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: loginPhone, otp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Invalid OTP');
      setMember(data.member);
      setLoginStep('phone');
      setOtp('');
      setMockOtpHint('');
    } catch (err: unknown) {
      setAuthError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setMember(null);
    setPetitions([]);
    setLoginStep('phone');
    setLoginPhone('');
    setOtp('');
    setMockOtpHint('');
  };

  const updateStatus = async (id: number, currentStatus: string) => {
    const status = draftStatus[id] ?? currentStatus;
    const comment = (draftComment[id] ?? '').trim();

    if (status === currentStatus && !comment) {
      setWhatsappNotice('Choose a new status and/or add a comment before updating.');
      return;
    }

    setSavingId(id);
    try {
      const res = await fetch(`/api/petitions/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, comment: comment || undefined }),
      });
      if (res.status === 401) {
        setMember(null);
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWhatsappNotice(data.error ?? 'Failed to update status');
        return;
      }

      setPetitions((prev) =>
        prev.map((p) =>
          p.id === id
            ? {
                ...p,
                status,
                member_comment: data.member_comment ?? (comment || p.member_comment),
              }
            : p
        )
      );
      setDraftComment((prev) => ({ ...prev, [id]: '' }));
      setDraftStatus((prev) => ({ ...prev, [id]: status }));

      if (data.unchanged) return;

      const wa = data.whatsapp;
      if (!wa) {
        setWhatsappNotice('Status updated.');
        return;
      }
      if (wa.ok && wa.mock) {
        setWhatsappNotice(`Mock WhatsApp sent to ${wa.to} for petition #${id} → ${status}`);
      } else if (wa.ok) {
        setWhatsappNotice(`WhatsApp update sent to ${wa.to} for petition #${id}`);
      } else if (wa.error?.includes('No valid WhatsApp')) {
        setWhatsappNotice(`Status updated. No WhatsApp number on file for petition #${id}.`);
      } else {
        setWhatsappNotice(`Status updated, but WhatsApp failed: ${wa.error ?? 'unknown error'}`);
      }
    } finally {
      setSavingId(null);
    }
  };

  const categories = ['All', ...Array.from(new Set(petitions.map((p) => p.category)))];
  const statuses = ['All', ...STATUS_OPTIONS];

  const filtered = petitions.filter(
    (p) =>
      (filterCategory === 'All' || p.category === filterCategory) &&
      (filterStatus === 'All' || p.status === filterStatus)
  );

  const counts = STATUS_OPTIONS.reduce<Record<string, number>>((acc, s) => {
    acc[s] = petitions.filter((p) => p.status === s).length;
    return acc;
  }, {});

  if (authLoading) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-400">Checking login…</p>
      </main>
    );
  }

  if (!member) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-green-50 to-blue-50">
        <header className="bg-white shadow-sm">
          <div className="max-w-md mx-auto px-4 py-4 flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-green-800">JanaSabha</h1>
              <p className="text-sm text-gray-500">Member login</p>
            </div>
            <Link href="/" className="text-sm text-green-700 hover:underline">
              Citizen home
            </Link>
          </div>
        </header>

        <div className="max-w-md mx-auto px-4 py-12">
          <div className="bg-white rounded-2xl shadow p-8 space-y-5">
            <div>
              <h2 className="text-xl font-semibold text-gray-800">Sign in with WhatsApp OTP</h2>
              <p className="text-sm text-gray-500 mt-1">
                Enter your registered member mobile number. We will send a one-time password.
              </p>
            </div>

            {authError && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm">
                {authError}
              </div>
            )}

            {loginStep === 'phone' ? (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Member phone number
                  </label>
                  <input
                    type="tel"
                    inputMode="tel"
                    value={loginPhone}
                    onChange={(e) => setLoginPhone(e.target.value)}
                    placeholder="E.g. 9999999999"
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Demo member: <strong>9999999999</strong>
                  </p>
                </div>
                <button
                  onClick={requestOtp}
                  disabled={authBusy || !loginPhone.trim()}
                  className="w-full bg-green-700 text-white py-3 rounded-xl font-semibold hover:bg-green-800 transition disabled:opacity-50"
                >
                  {authBusy ? 'Sending OTP…' : 'Send OTP'}
                </button>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Enter OTP sent to {loginPhone}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6-digit OTP"
                    className="w-full border border-gray-300 rounded-lg px-4 py-3 tracking-widest text-center text-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  {mockOtpHint && (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mt-2">
                      {mockOtpHint} (mock mode — also logged on the server)
                    </p>
                  )}
                </div>
                <button
                  onClick={verifyOtp}
                  disabled={authBusy || otp.length !== 6}
                  className="w-full bg-green-700 text-white py-3 rounded-xl font-semibold hover:bg-green-800 transition disabled:opacity-50"
                >
                  {authBusy ? 'Verifying…' : 'Verify & log in'}
                </button>
                <button
                  onClick={() => {
                    setLoginStep('phone');
                    setOtp('');
                    setMockOtpHint('');
                    setAuthError('');
                  }}
                  className="w-full text-sm text-gray-500 hover:text-gray-700"
                >
                  ← Change phone number
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-green-800">JanaSabha Dashboard</h1>
            <p className="text-sm text-gray-500">
              {member.name} — Petition Inbox
              {member.phone_number ? ` · ${member.phone_number}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/"
              className="text-sm border border-gray-300 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-50 transition"
            >
              Citizen home
            </Link>
            <button
              onClick={logout}
              className="text-sm bg-gray-800 text-white px-3 py-2 rounded-lg hover:bg-gray-900 transition"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {whatsappNotice && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg p-3 text-sm flex justify-between gap-3">
            <span>💬 {whatsappNotice}</span>
            <button
              onClick={() => setWhatsappNotice('')}
              className="text-emerald-500 hover:text-emerald-700 font-bold shrink-0"
            >
              ✕
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {STATUS_OPTIONS.map((s) => (
            <div key={s} className="bg-white rounded-xl shadow-sm p-4 text-center">
              <div className="text-2xl font-bold text-gray-800">{counts[s] ?? 0}</div>
              <div
                className={`text-xs font-medium mt-1 px-2 py-0.5 rounded-full inline-block ${STATUS_COLORS[s]}`}
              >
                {s}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3">
          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
          >
            {statuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button
            onClick={fetchPetitions}
            className="text-sm border border-gray-300 rounded-lg px-3 py-2 hover:bg-gray-50 transition"
          >
            ↻ Refresh
          </button>
          <span className="text-sm text-gray-500 self-center">
            {filtered.length} petition{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        {loading ? (
          <div className="text-center py-16 text-gray-400">Loading petitions...</div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl shadow-sm">
            <div className="text-5xl mb-4">📭</div>
            <p className="text-gray-500">No petitions found.</p>
            <Link href="/" className="text-green-700 text-sm mt-2 inline-block hover:underline">
              Submit the first petition →
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((p) => (
              <div
                key={p.id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden"
              >
                <div
                  className="p-4 cursor-pointer hover:bg-gray-50 transition"
                  onClick={() => setExpanded(expanded === p.id ? null : p.id)}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-xs font-mono text-gray-400">#{p.id}</span>
                        <span
                          className={`text-xs font-medium px-2 py-0.5 rounded-full border ${CATEGORY_COLORS[p.category] ?? CATEGORY_COLORS.General}`}
                        >
                          {p.category}
                        </span>
                        <span className="text-xs text-gray-400">
                          {new Date(p.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </div>
                      <p className="text-gray-800 font-medium text-sm truncate">{p.citizen_name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        → {p.member_name}
                        {p.state || p.body_type
                          ? ` · ${[p.state, p.body_type].filter(Boolean).join(' · ')}`
                          : ''}
                      </p>
                      {p.phone_number && (
                        <p className="text-xs text-gray-500 mt-0.5">💬 {p.phone_number}</p>
                      )}
                      <p className="text-gray-500 text-sm line-clamp-2 mt-0.5">{p.final_text}</p>
                    </div>
                    <div className="flex flex-col items-end gap-2 shrink-0">
                      <span
                        className={`text-xs font-medium px-2 py-1 rounded-full ${STATUS_COLORS[p.status] ?? STATUS_COLORS.New}`}
                      >
                        {p.status}
                      </span>
                      <span className="text-gray-400 text-xs">
                        {expanded === p.id ? '▲' : '▼'}
                      </span>
                    </div>
                  </div>
                </div>

                {expanded === p.id && (
                  <div className="border-t border-gray-100 p-4 space-y-4 bg-gray-50">
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">
                        Original Speech (Transcript)
                      </h4>
                      <p className="text-sm text-gray-600 bg-white rounded-lg p-3 border border-gray-200">
                        {p.transcript}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">
                        Formal Petition
                      </h4>
                      <pre className="text-sm text-gray-700 bg-white rounded-lg p-3 border border-gray-200 whitespace-pre-wrap font-sans leading-relaxed">
                        {p.final_text}
                      </pre>
                    </div>

                    {p.member_comment && (
                      <div>
                        <h4 className="text-xs font-semibold text-gray-500 uppercase mb-1">
                          Latest member comment
                        </h4>
                        <p className="text-sm text-gray-700 bg-white rounded-lg p-3 border border-gray-200">
                          {p.member_comment}
                        </p>
                      </div>
                    )}

                    <div className="bg-white rounded-lg border border-gray-200 p-4 space-y-3">
                      <h4 className="text-sm font-medium text-gray-800">
                        Update status & notify citizen
                      </h4>
                      <div className="flex flex-wrap items-center gap-3">
                        <label className="text-sm font-medium text-gray-700">Status</label>
                        <select
                          value={draftStatus[p.id] ?? p.status}
                          onChange={(e) =>
                            setDraftStatus((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                        >
                          {STATUS_OPTIONS.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                        {p.phone_number ? (
                          <span className="text-xs text-gray-500">
                            WhatsApp → {p.phone_number}
                          </span>
                        ) : (
                          <span className="text-xs text-amber-600">
                            No WhatsApp number on this petition
                          </span>
                        )}
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">
                          Comment to citizen (optional)
                        </label>
                        <textarea
                          value={draftComment[p.id] ?? ''}
                          onChange={(e) =>
                            setDraftComment((prev) => ({ ...prev, [p.id]: e.target.value }))
                          }
                          rows={3}
                          placeholder="E.g. Site inspection scheduled for Monday. Work will begin next week."
                          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Sent with the WhatsApp status update when you save.
                        </p>
                      </div>
                      <button
                        onClick={() => updateStatus(p.id, p.status)}
                        disabled={savingId === p.id}
                        className="bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-800 transition disabled:opacity-50"
                      >
                        {savingId === p.id ? 'Updating…' : 'Update & notify on WhatsApp'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
