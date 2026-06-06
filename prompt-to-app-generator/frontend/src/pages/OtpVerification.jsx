import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import {
  TerminalSquare, Loader2, ShieldCheck, RotateCcw,
  Mail, ArrowLeft, CheckCircle2, XCircle
} from 'lucide-react';

const COUNTDOWN_SECONDS = 60;
const MAX_RESENDS = 3;
const OTP_LENGTH = 6;

/* ── Ambient background (reuse same style as Auth) ─── */
function AuthBg() {
  return (
    <div className="fixed inset-0 pointer-events-none" aria-hidden="true">
      <div style={{
        position: 'absolute', top: '10%', left: '15%', width: 500, height: 500,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(124,110,255,0.18) 0%, transparent 70%)',
        filter: 'blur(70px)',
      }} />
      <div style={{
        position: 'absolute', bottom: '5%', right: '10%', width: 400, height: 400,
        borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(6,182,212,0.12) 0%, transparent 70%)',
        filter: 'blur(60px)',
      }} />
      <div className="absolute inset-0" style={{
        backgroundImage:
          'linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)',
        backgroundSize: '60px 60px',
      }} />
    </div>
  );
}

/* ── Single OTP digit box ──────────────────────────── */
function OtpBox({ id, value, onChange, onKeyDown, onPaste, inputRef, isError, isSuccess }) {
  const borderColor = isSuccess
    ? '#22c55e'
    : isError
    ? '#ef4444'
    : value
    ? 'rgba(124,110,255,0.7)'
    : 'rgba(255,255,255,0.1)';

  const bgColor = isSuccess
    ? 'rgba(34,197,94,0.08)'
    : isError
    ? 'rgba(239,68,68,0.08)'
    : value
    ? 'rgba(124,110,255,0.08)'
    : 'rgba(255,255,255,0.03)';

  return (
    <motion.input
      ref={inputRef}
      id={id}
      type="text"
      inputMode="numeric"
      pattern="[0-9]*"
      maxLength={1}
      value={value}
      onChange={onChange}
      onKeyDown={onKeyDown}
      onPaste={onPaste}
      autoComplete="one-time-code"
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{
        scale: value ? [1, 1.08, 1] : 1,
        opacity: 1,
        borderColor,
        backgroundColor: bgColor,
      }}
      transition={{ duration: 0.15 }}
      className="w-full aspect-square text-center text-2xl font-bold rounded-xl outline-none transition-all"
      style={{
        border: `2px solid ${borderColor}`,
        background: bgColor,
        color: isSuccess ? '#22c55e' : isError ? '#ef4444' : '#fff',
        boxShadow: value
          ? isSuccess
            ? '0 0 0 3px rgba(34,197,94,0.12)'
            : isError
            ? '0 0 0 3px rgba(239,68,68,0.12)'
            : '0 0 0 3px rgba(124,110,255,0.12)'
          : 'none',
        caretColor: 'transparent',
        fontSize: '1.5rem',
        fontFamily: "'Courier New', monospace",
      }}
    />
  );
}

/* ── Countdown ring ─────────────────────────────────── */
function CountdownRing({ seconds, total }) {
  const r = 18;
  const circumference = 2 * Math.PI * r;
  const progress = seconds / total;
  const dashOffset = circumference * (1 - progress);
  const color = seconds > 20 ? '#7c6eff' : seconds > 10 ? '#f59e0b' : '#ef4444';

  return (
    <svg width="44" height="44" viewBox="0 0 44 44" className="shrink-0">
      <circle cx="22" cy="22" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="3" />
      <motion.circle
        cx="22" cy="22" r={r}
        fill="none"
        stroke={color}
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={dashOffset}
        transform="rotate(-90 22 22)"
        animate={{ strokeDashoffset: dashOffset, stroke: color }}
        transition={{ duration: 0.5, ease: 'linear' }}
      />
      <text x="22" y="27" textAnchor="middle" fontSize="11" fontWeight="700" fill={color} fontFamily="monospace">
        {seconds}
      </text>
    </svg>
  );
}

/* ══════════════════════════════════════════════════════
   Main OtpVerification Component
══════════════════════════════════════════════════════ */
export default function OtpVerification() {
  const [searchParams] = useSearchParams();
  const email = searchParams.get('email') || '';
  const navigate = useNavigate();
  const { verifyOtp, resendOtp, loading } = useAuth();

  const [digits, setDigits] = useState(Array(OTP_LENGTH).fill(''));
  const [status, setStatus] = useState('idle'); // idle | verifying | success | error
  const [errorMsg, setErrorMsg] = useState('');
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [resendCount, setResendCount] = useState(0);
  const [resending, setResending] = useState(false);

  const inputRefs = useRef([]);
  const timerRef  = useRef(null);

  // Focus first box on mount
  useEffect(() => {
    if (!email) { navigate('/signup'); return; }
    inputRefs.current[0]?.focus();
  }, [email, navigate]);

  // Countdown timer
  useEffect(() => {
    timerRef.current = setInterval(() => {
      setCountdown(prev => Math.max(prev - 1, 0));
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  const resetCountdown = () => {
    clearInterval(timerRef.current);
    setCountdown(COUNTDOWN_SECONDS);
    timerRef.current = setInterval(() => {
      setCountdown(prev => Math.max(prev - 1, 0));
    }, 1000);
  };

  /* ── Input handling ────────────────────────────────── */
  const handleChange = (index, e) => {
    const val = e.target.value.replace(/\D/g, '');
    if (!val && e.target.value) return; // reject non-digit

    const newDigits = [...digits];
    newDigits[index] = val.slice(-1); // take last char only
    setDigits(newDigits);
    setStatus('idle');
    setErrorMsg('');

    if (val && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        const newDigits = [...digits];
        newDigits[index] = '';
        setDigits(newDigits);
      } else if (index > 0) {
        inputRefs.current[index - 1]?.focus();
        const newDigits = [...digits];
        newDigits[index - 1] = '';
        setDigits(newDigits);
      }
      setStatus('idle');
      setErrorMsg('');
    } else if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    } else if (e.key === 'Enter') {
      handleVerify();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (!pasted) return;
    const newDigits = Array(OTP_LENGTH).fill('');
    for (let i = 0; i < pasted.length; i++) newDigits[i] = pasted[i];
    setDigits(newDigits);
    setStatus('idle');
    setErrorMsg('');
    const focusIdx = Math.min(pasted.length, OTP_LENGTH - 1);
    inputRefs.current[focusIdx]?.focus();
  };

  /* ── Verify ─────────────────────────────────────────── */
  const handleVerify = useCallback(async () => {
    const otp = digits.join('');
    if (otp.length < OTP_LENGTH) {
      setStatus('error');
      setErrorMsg('Please enter all 6 digits');
      inputRefs.current[digits.findIndex(d => !d)]?.focus();
      return;
    }

    setStatus('verifying');
    setErrorMsg('');

    const result = await verifyOtp({ email, otp });
    if (result.success) {
      setStatus('success');
      setTimeout(() => navigate('/app/dashboard'), 1200);
    } else {
      setStatus('error');
      setErrorMsg(result.error || 'Verification failed. Please try again.');
      setDigits(Array(OTP_LENGTH).fill(''));
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    }
  }, [digits, email, verifyOtp, navigate]);

  /* ── Auto-submit when all digits filled ─────────────── */
  useEffect(() => {
    if (digits.every(d => d) && status === 'idle') {
      handleVerify();
    }
  }, [digits]); // eslint-disable-line

  /* ── Resend ─────────────────────────────────────────── */
  const handleResend = async () => {
    if (countdown > 0 || resendCount >= MAX_RESENDS || resending) return;

    setResending(true);
    const result = await resendOtp({ email });
    setResending(false);

    if (result.success) {
      setResendCount(prev => prev + 1);
      setDigits(Array(OTP_LENGTH).fill(''));
      setStatus('idle');
      setErrorMsg('');
      resetCountdown();
      setTimeout(() => inputRefs.current[0]?.focus(), 50);
    }
  };

  /* ── Derived ─────────────────────────────────────────── */
  const otp = digits.join('');
  const isComplete = otp.length === OTP_LENGTH;
  const canResend = countdown === 0 && resendCount < MAX_RESENDS;
  const isVerifying = status === 'verifying' || loading;
  const isSuccess = status === 'success';
  const isError = status === 'error';

  const maskedEmail = email.replace(/(.{2})(.*)(@.*)/, (_, a, b, c) =>
    a + b.replace(/./g, '•') + c
  );

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12"
      style={{ background: 'var(--color-bg)' }}
    >
      <AuthBg />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="relative w-full max-w-md"
      >
        {/* Card */}
        <div
          className="rounded-2xl p-8"
          style={{
            background: 'rgba(13,13,20,0.9)',
            border: '1px solid rgba(255,255,255,0.08)',
            backdropFilter: 'blur(24px)',
            boxShadow: '0 32px 80px rgba(0,0,0,0.7)',
          }}
        >
          {/* Back link */}
          <Link
            to="/signup"
            className="inline-flex items-center gap-1.5 text-xs mb-6 transition-colors"
            style={{ color: '#555568' }}
            onMouseEnter={e => e.currentTarget.style.color = '#888899'}
            onMouseLeave={e => e.currentTarget.style.color = '#555568'}
          >
            <ArrowLeft size={13} /> Back to sign up
          </Link>

          {/* Logo */}
          <div className="flex justify-center mb-6">
            <motion.div animate={{ y: [0, -4, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}>
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center"
                style={{
                  background: isSuccess
                    ? 'linear-gradient(135deg, #22c55e 0%, #16a34a 100%)'
                    : 'linear-gradient(135deg, #7c6eff 0%, #5b4de8 100%)',
                  boxShadow: isSuccess
                    ? '0 8px 32px rgba(34,197,94,0.35)'
                    : '0 8px 32px rgba(124,110,255,0.35)',
                  transition: 'all 0.4s ease',
                }}
              >
                <AnimatePresence mode="wait">
                  {isSuccess ? (
                    <motion.div key="success" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                      <CheckCircle2 size={26} className="text-white" strokeWidth={2} />
                    </motion.div>
                  ) : (
                    <motion.div key="shield" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}>
                      <ShieldCheck size={26} className="text-white" strokeWidth={1.8} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          </div>

          {/* Heading */}
          <div className="text-center mb-7">
            <h1 className="text-2xl font-bold text-white mb-2">
              {isSuccess ? 'Verified!' : 'Check your email'}
            </h1>
            <p className="text-sm" style={{ color: '#666680' }}>
              {isSuccess ? (
                'Redirecting you to the dashboard…'
              ) : (
                <>
                  We sent a 6-digit code to{' '}
                  <span className="font-medium" style={{ color: '#a0a0bb' }}>{maskedEmail}</span>
                </>
              )}
            </p>
          </div>

          <AnimatePresence mode="wait">
            {!isSuccess && (
              <motion.div key="form" initial={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {/* OTP Boxes */}
                <div className="grid gap-2.5 mb-6" style={{ gridTemplateColumns: `repeat(${OTP_LENGTH}, 1fr)` }}>
                  {digits.map((digit, i) => (
                    <OtpBox
                      key={i}
                      id={`otp-${i}`}
                      value={digit}
                      onChange={(e) => handleChange(i, e)}
                      onKeyDown={(e) => handleKeyDown(i, e)}
                      onPaste={handlePaste}
                      inputRef={(el) => (inputRefs.current[i] = el)}
                      isError={isError && !digit && digits.slice(0, i).every(Boolean)}
                      isSuccess={isSuccess}
                    />
                  ))}
                </div>

                {/* Error message */}
                <AnimatePresence>
                  {isError && errorMsg && (
                    <motion.div
                      initial={{ opacity: 0, y: -8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="flex items-center gap-2 mb-4 p-3 rounded-lg"
                      style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}
                    >
                      <XCircle size={14} style={{ color: '#ef4444', flexShrink: 0 }} />
                      <p className="text-xs" style={{ color: '#fca5a5' }}>{errorMsg}</p>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Verify button */}
                <button
                  id="btn-verify-otp"
                  type="button"
                  onClick={handleVerify}
                  disabled={isVerifying || !isComplete}
                  className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm mb-5 transition-all"
                  style={{
                    background: isVerifying || !isComplete
                      ? 'rgba(124,110,255,0.3)'
                      : 'linear-gradient(135deg, #7c6eff 0%, #5b4de8 100%)',
                    color: '#fff',
                    boxShadow: isVerifying || !isComplete ? 'none' : '0 4px 20px rgba(124,110,255,0.35)',
                    cursor: isVerifying || !isComplete ? 'not-allowed' : 'pointer',
                  }}
                  onMouseEnter={e => {
                    if (!isVerifying && isComplete)
                      e.currentTarget.style.boxShadow = '0 8px 28px rgba(124,110,255,0.5)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.boxShadow = '0 4px 20px rgba(124,110,255,0.35)';
                  }}
                >
                  {isVerifying ? (
                    <><Loader2 size={16} className="animate-spin" /> Verifying…</>
                  ) : (
                    <><ShieldCheck size={15} /> Verify Email</>
                  )}
                </button>

                {/* Resend row */}
                <div className="flex items-center justify-between">
                  <p className="text-xs" style={{ color: '#555568' }}>
                    Didn't receive it?{' '}
                    {resendCount >= MAX_RESENDS && (
                      <span style={{ color: '#ef4444' }}>Max resends reached.</span>
                    )}
                  </p>

                  <div className="flex items-center gap-3">
                    {countdown > 0 && (
                      <CountdownRing seconds={countdown} total={COUNTDOWN_SECONDS} />
                    )}
                    <button
                      id="btn-resend-otp"
                      type="button"
                      onClick={handleResend}
                      disabled={!canResend || resending}
                      className="flex items-center gap-1.5 text-xs font-semibold transition-all"
                      style={{
                        color: canResend && !resending ? 'var(--color-accent)' : '#333344',
                        cursor: canResend && !resending ? 'pointer' : 'not-allowed',
                      }}
                    >
                      {resending ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <RotateCcw size={13} />
                      )}
                      {resending ? 'Sending…' : `Resend${resendCount > 0 ? ` (${MAX_RESENDS - resendCount} left)` : ''}`}
                    </button>
                  </div>
                </div>

                {/* Email info */}
                <div
                  className="mt-6 flex items-start gap-2.5 p-3.5 rounded-xl"
                  style={{
                    background: 'rgba(124,110,255,0.06)',
                    border: '1px solid rgba(124,110,255,0.12)',
                  }}
                >
                  <Mail size={14} style={{ color: '#7c6eff', flexShrink: 0, marginTop: 1 }} />
                  <p className="text-xs leading-relaxed" style={{ color: '#666680' }}>
                    Check your spam folder if you don't see the email.
                    The code expires in <strong style={{ color: '#888899' }}>10 minutes</strong>.
                  </p>
                </div>
              </motion.div>
            )}

            {isSuccess && (
              <motion.div
                key="success-state"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="flex flex-col items-center py-4"
              >
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: [0, 1.2, 1] }}
                  transition={{ duration: 0.5, ease: 'backOut' }}
                  className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
                  style={{ background: 'rgba(34,197,94,0.12)', border: '2px solid rgba(34,197,94,0.25)' }}
                >
                  <CheckCircle2 size={32} style={{ color: '#22c55e' }} />
                </motion.div>
                <p className="text-sm text-center" style={{ color: '#888899' }}>
                  Your account has been created and you're now signed in.
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-xs" style={{ color: '#333344' }}>
          Wrong email?{' '}
          <Link to="/signup" className="underline underline-offset-2" style={{ color: '#555568' }}>
            Start over
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
