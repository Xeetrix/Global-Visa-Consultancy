'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';

import { DEFAULT_BRAND_LOGO } from '@/lib/brand';
import type { PermissionKey } from '@/lib/types';

export interface AdminUser {
  email: string;
  fullName: string;
  role: string;
  permissions: PermissionKey[];
}

interface AdminAuthGateProps {
  companyName: string;
  onAuthenticated: (token: string, user: AdminUser) => void;
}

export function AdminAuthGate({ companyName, onAuthenticated }: AdminAuthGateProps) {
  const [checking, setChecking] = useState(true);
  const [needsClaim, setNeedsClaim] = useState(false);
  const [fullName, setFullName] = useState('Managing Partner');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/auth')
      .then((r) => r.json())
      .then((json: { ok?: boolean; needsClaim?: boolean }) => {
        if (!active) return;
        setNeedsClaim(Boolean(json.needsClaim));
        setChecking(false);
      })
      .catch(() => {
        if (!active) return;
        setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: needsClaim ? 'claim' : 'login',
          fullName,
          email,
          pin,
        }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        token?: string;
        user?: AdminUser;
        error?: string;
      };
      if (!json.ok || !json.token || !json.user) {
        setError(json.error || 'Authentication failed.');
      } else {
        onAuthenticated(json.token, json.user);
      }
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-6">
      <div className="max-w-md w-full mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1E293B]/75 hover:text-[#0F1E36]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to {companyName}
        </Link>

        <div className="relative overflow-hidden bg-white border border-slate-200 rounded-xl p-8 space-y-6 shadow-xs">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0F1E36] via-[#D49B2A] to-[#0F1E36]" />
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-[#9A6D14] font-medium">
                {needsClaim ? (
                  <ShieldCheck className="w-4 h-4 text-[#D49B2A]" aria-hidden="true" />
                ) : (
                  <Lock className="w-4 h-4 text-[#D49B2A]" aria-hidden="true" />
                )}
                <span>Staff &amp; Operations Portal</span>
              </div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={DEFAULT_BRAND_LOGO}
                alt={companyName}
                className="h-10 w-auto object-contain"
              />
            </div>
            <h1 className="text-2xl font-medium text-[#0F1E36]">
              {needsClaim ? 'First-Run Admin Setup' : 'Staff & Admin Sign In'}
            </h1>
            <p className="text-xs text-[#1E293B]/75 leading-relaxed">
              {needsClaim
                ? 'Set your initial Super Admin email and PIN to unlock the operational dashboard.'
                : 'Sign in using your registered Staff Email and PIN.'}
            </p>
          </div>

          {checking ? (
            <div className="py-8 text-center text-xs text-slate-500">
              Checking authentication configuration...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {needsClaim && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[#0F1E36] mb-1.5">
                    Admin Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-md text-[#1E293B] focus:bg-white focus:outline-none focus:border-[#D49B2A]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#0F1E36] mb-1.5">
                  Staff Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@company.com"
                  className="w-full h-11 px-3.5 text-sm bg-[#F8FAFC] border border-slate-300 rounded-md text-[#1E293B] focus:bg-white focus:outline-none focus:border-[#D49B2A]"
                />
              </div>

              <div>
                <label htmlFor="auth-pin" className="block text-xs font-medium text-[#0F1E36] mb-1.5">
                  {needsClaim ? 'Choose Admin PIN (4–16 chars)' : 'Staff PIN'}
                </label>
                <input
                  id="auth-pin"
                  type="password"
                  required
                  minLength={4}
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="••••••"
                  className="w-full h-11 px-3.5 text-sm font-mono bg-[#F8FAFC] border border-slate-300 rounded-md text-[#1E293B] focus:bg-white focus:outline-none focus:border-[#D49B2A]"
                />
              </div>

              {error && (
                <p role="alert" className="text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 text-sm font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Verifying...'
                  : needsClaim
                  ? 'Claim Admin & Open Dashboard'
                  : 'Sign In to Admin Panel'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
