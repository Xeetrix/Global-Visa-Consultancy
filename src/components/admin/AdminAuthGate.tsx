'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Lock, ShieldCheck } from 'lucide-react';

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
  const [connected, setConnected] = useState(false);
  const [fullName, setFullName] = useState('Managing Partner');
  const [email, setEmail] = useState('');
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/auth')
      .then((r) => r.json())
      .then((json: { ok?: boolean; needsClaim?: boolean; connected?: boolean }) => {
        if (!active) return;
        setNeedsClaim(Boolean(json.needsClaim));
        setConnected(Boolean(json.connected));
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
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col justify-center py-12 px-6">
      <div className="max-w-md w-full mx-auto space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A]"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Back to {companyName}
        </Link>

        <div className="bg-white border border-slate-200 rounded-lg p-8 space-y-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              {needsClaim ? (
                <ShieldCheck className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
              ) : (
                <Lock className="w-4 h-4 text-[#0B1F3A]" aria-hidden="true" />
              )}
              <span>
                {connected
                  ? 'Google Sheet Connected · Staff Verification'
                  : 'Preview Mode · Operational Admin Portal'}
              </span>
            </div>
            <h1 className="text-2xl font-medium text-[#0B1F3A]">
              {needsClaim ? 'First-Run Admin Setup' : 'Staff & Admin Sign In'}
            </h1>
            <p className="text-xs text-slate-600 leading-relaxed">
              {needsClaim
                ? 'Set your initial Super Admin email and PIN to unlock the operational dashboard. Your PIN is hashed on the server and locks first-run setup immediately.'
                : 'Sign in using your registered Staff Email and PIN verified against the server.'}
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
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[#0B1F3A] mb-1.5">
                    Admin Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-11 px-3.5 text-sm bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:bg-white focus:outline-none focus:border-[#1D4ED8]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-xs font-medium text-[#0B1F3A] mb-1.5">
                  Staff Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@company.com"
                  className="w-full h-11 px-3.5 text-sm bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:bg-white focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div>
                <label htmlFor="auth-pin" className="block text-xs font-medium text-[#0B1F3A] mb-1.5">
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
                  className="w-full h-11 px-3.5 text-sm font-mono bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:bg-white focus:outline-none focus:border-[#1D4ED8]"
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
                className="w-full h-11 text-sm font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] disabled:opacity-60 rounded-md transition-colors cursor-pointer"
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
