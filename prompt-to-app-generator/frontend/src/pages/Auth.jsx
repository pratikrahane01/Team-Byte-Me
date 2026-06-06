import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { TerminalSquare, Loader2, Eye, EyeOff, ArrowRight, Shield } from 'lucide-react';

/* ═══════════════════════════════════════════════════════════════
   AURORA BLOBS
   Three large soft-light spheres that slowly drift using
   GPU-composited transform animations only.
═══════════════════════════════════════════════════════════════ */
function AuroraBlobs() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Purple — top-left */}
      <div
        className="auth-anim absolute rounded-full"
        style={{
          top: '2%', left: '8%',
          width: 640, height: 640,
          background: 'radial-gradient(circle, rgba(124,110,255,0.20) 0%, rgba(91,77,232,0.07) 50%, transparent 70%)',
          filter: 'blur(72px)',
          animation: 'au1 24s ease-in-out infinite',
          willChange: 'transform',
        }}
      />
      {/* Cyan — bottom-right */}
      <div
        className="auth-anim absolute rounded-full"
        style={{
          bottom: '3%', right: '6%',
          width: 520, height: 520,
          background: 'radial-gradient(circle, rgba(6,182,212,0.15) 0%, rgba(14,165,233,0.05) 50%, transparent 70%)',
          filter: 'blur(80px)',
          animation: 'au2 30s ease-in-out infinite',
          willChange: 'transform',
        }}
      />
      {/* Indigo — centre */}
      <div
        className="auth-anim absolute rounded-full"
        style={{
          top: '38%', left: '48%',
          width: 420, height: 420,
          transform: 'translate(-50%, -50%)',
          background: 'radial-gradient(circle, rgba(99,102,241,0.11) 0%, transparent 65%)',
          filter: 'blur(55px)',
          animation: 'au3 19s ease-in-out infinite',
          willChange: 'transform',
        }}
      />
      {/* Violet — upper-right accent */}
      <div
        className="auth-anim absolute rounded-full"
        style={{
          top: '12%', right: '14%',
          width: 300, height: 300,
          background: 'radial-gradient(circle, rgba(167,139,250,0.13) 0%, transparent 65%)',
          filter: 'blur(60px)',
          animation: 'au1 34s 4s ease-in-out infinite reverse',
          willChange: 'transform',
        }}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   ANIMATED GRID
   Static grid lines with a slow shimmer sweep gliding down.
═══════════════════════════════════════════════════════════════ */
function AnimatedGrid() {
  return (
    <div className="absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Grid lines */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.028) 1px, transparent 1px), ' +
            'linear-gradient(90deg, rgba(255,255,255,0.028) 1px, transparent 1px)',
          backgroundSize: '60px 60px',
        }}
      />
      {/* Sweep shimmer — glides from top to bottom on a slow loop */}
      <div
        className="auth-anim absolute left-0 right-0"
        style={{
          top: 0,
          height: '25%',
          background:
            'linear-gradient(to bottom, ' +
            'transparent 0%, ' +
            'rgba(124,110,255,0.04) 35%, ' +
            'rgba(124,110,255,0.09) 50%, ' +
            'rgba(6,182,212,0.04) 65%, ' +
            'transparent 100%)',
          animation: 'gridSweep 14s ease-in-out infinite',
          willChange: 'transform',
        }}
      />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   PARTICLES
   25 tiny glowing dots; each carries CSS custom properties for
   its own random drift path so they all animate independently
   with zero JS overhead after mount.
═══════════════════════════════════════════════════════════════ */
const PARTICLE_COUNT = 25;
const PARTICLE_COLORS = [
  'rgba(124,110,255,OP)',
  'rgba(6,182,212,OP)',
  'rgba(99,102,241,OP)',
  'rgba(167,139,250,OP)',
  'rgba(14,165,233,OP)',
];

function Particles() {
  const dots = useMemo(() => {
    const rng = (lo, hi) => lo + Math.random() * (hi - lo);
    return Array.from({ length: PARTICLE_COUNT }, (_, i) => {
      const op = rng(0.28, 0.62);
      const color = PARTICLE_COLORS[i % PARTICLE_COLORS.length].replace('OP', op.toFixed(2));
      const size = rng(1.8, 4.0);
      return {
        id: i,
        x: rng(2, 98),
        y: rng(2, 98),
        size,
        color,
        glow: PARTICLE_COLORS[i % PARTICLE_COLORS.length].replace('OP', (op * 0.7).toFixed(2)),
        duration: rng(22, 42),
        delay: rng(0, 22),
        op,
        dx1: `${rng(-55, 55).toFixed(1)}px`,
        dy1: `${rng(-55, 55).toFixed(1)}px`,
        dx2: `${rng(-55, 55).toFixed(1)}px`,
        dy2: `${rng(-55, 55).toFixed(1)}px`,
      };
    });
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
      {dots.map(p => (
        <div
          key={p.id}
          className="auth-anim absolute rounded-full"
          style={{
            left: `${p.x}%`,
            top: `${p.y}%`,
            width: p.size,
            height: p.size,
            background: p.color,
            boxShadow: `0 0 ${p.size * 3}px ${p.glow}`,
            '--p-op': p.op,
            '--p-dx1': p.dx1,
            '--p-dy1': p.dy1,
            '--p-dx2': p.dx2,
            '--p-dy2': p.dy2,
            animation: `particleDrift ${p.duration}s ${p.delay}s ease-in-out infinite`,
            willChange: 'transform',
          }}
        />
      ))}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   MOUSE FOLLOW GLOW
   Uses a ref + direct DOM write (no React re-renders) with a
   GPU-composited CSS transform for buttery smooth tracking.
═══════════════════════════════════════════════════════════════ */
function MouseGlow() {
  const glowRef = useRef(null);
  const rafRef  = useRef(null);

  useEffect(() => {
    const SIZE = 700;
    const HALF = SIZE / 2;

    const onMove = (e) => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        if (glowRef.current) {
          glowRef.current.style.transform =
            `translate(${e.clientX - HALF}px, ${e.clientY - HALF}px)`;
        }
      });
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', onMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div
      ref={glowRef}
      className="fixed pointer-events-none"
      aria-hidden="true"
      style={{
        top: 0, left: 0,
        width: 700, height: 700,
        borderRadius: '50%',
        background:
          'radial-gradient(circle, rgba(124,110,255,0.095) 0%, rgba(91,77,232,0.04) 40%, transparent 70%)',
        filter: 'blur(32px)',
        transition: 'transform 0.12s ease-out',
        willChange: 'transform',
        transform: 'translate(-9999px, -9999px)', // off-screen until first move
        zIndex: 0,
      }}
    />
  );
}

/* ═══════════════════════════════════════════════════════════════
   FULL AUTH BACKGROUND
═══════════════════════════════════════════════════════════════ */
function AuthBackground() {
  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden" aria-hidden="true" style={{ zIndex: 0 }}>
      <AuroraBlobs />
      <AnimatedGrid />
      <Particles />
      <MouseGlow />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   INPUT FIELD with neon focus glow
═══════════════════════════════════════════════════════════════ */
function Field({ id, label, type = 'text', value, onChange, placeholder, autoComplete, rightSlot }) {
  const [focused, setFocused] = useState(false);

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-medium mb-1.5"
        style={{
          color: focused ? '#a090ff' : '#777790',
          transition: 'color 0.2s ease',
        }}
      >
        {label}
      </label>
      <div className="relative">
        <motion.input
          id={id}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          required
          autoComplete={autoComplete}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          animate={focused
            ? { scale: 1.008 }
            : { scale: 1 }
          }
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="input-field w-full"
          style={{
            paddingRight: rightSlot ? 44 : 14,
            borderColor: focused ? 'rgba(124,110,255,0.75)' : 'rgba(255,255,255,0.07)',
            animation: focused ? 'inputFocusIn 0.3s ease forwards' : undefined,
            boxShadow: focused
              ? '0 0 0 3px rgba(124,110,255,0.16), 0 0 14px rgba(124,110,255,0.10)'
              : '0 0 0 0 transparent',
            transition: 'border-color 0.2s ease, box-shadow 0.25s ease',
            background: focused ? 'rgba(124,110,255,0.04)' : 'var(--color-surface-2)',
          }}
        />
        {rightSlot && (
          <div className="absolute right-3 top-1/2 -translate-y-1/2">{rightSlot}</div>
        )}
      </div>
    </div>
  );
}

/* ── Eye toggle ───────────────────────────────────────────── */
function EyeToggle({ show, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      tabIndex={-1}
      aria-label={show ? 'Hide password' : 'Show password'}
      className="transition-colors"
      style={{ color: '#444460' }}
      onMouseEnter={e => e.currentTarget.style.color = '#888899'}
      onMouseLeave={e => e.currentTarget.style.color = '#444460'}
    >
      {show ? <EyeOff size={15} /> : <Eye size={15} />}
    </button>
  );
}

/* ── Submit button ────────────────────────────────────────── */
function SubmitBtn({ loading, children }) {
  return (
    <motion.button
      type="submit"
      disabled={loading}
      whileHover={!loading ? { scale: 1.015, boxShadow: '0 10px 32px rgba(124,110,255,0.50)' } : {}}
      whileTap={!loading ? { scale: 0.985 } : {}}
      className="w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold text-sm text-white"
      style={{
        background: loading
          ? 'rgba(124,110,255,0.40)'
          : 'linear-gradient(135deg, #7c6eff 0%, #5b4de8 100%)',
        boxShadow: loading ? 'none' : '0 4px 22px rgba(124,110,255,0.35)',
        cursor: loading ? 'not-allowed' : 'pointer',
        border: 'none',
        transition: 'background 0.2s ease',
      }}
    >
      {loading
        ? <><Loader2 size={16} className="animate-spin" /> Please wait…</>
        : children
      }
    </motion.button>
  );
}

/* ═══════════════════════════════════════════════════════════════
   LOGIN FORM
═══════════════════════════════════════════════════════════════ */
function LoginForm() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]     = useState(false);
  const { login, loading }      = useAuth();
  const navigate                = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await login({ email: email.toLowerCase().trim(), password });
    if (result.success) navigate('/app/dashboard');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22 }}
    >
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold mb-1" style={{ color: '#f0f0f8' }}>
          Sign in to{' '}
          <span style={{
            background: 'linear-gradient(135deg, #a090ff 0%, #7c6eff 60%, #06b6d4 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>
            BuildiX
          </span>
        </h1>
        <p className="text-sm" style={{ color: '#44445a' }}>AI-powered React app generator</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <Field
          id="login-email"
          label="Email Address"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
        />
        <Field
          id="login-password"
          label="Password"
          type={showPw ? 'text' : 'password'}
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="••••••••"
          autoComplete="current-password"
          rightSlot={<EyeToggle show={showPw} onToggle={() => setShowPw(v => !v)} />}
        />

        <div className="pt-1">
          <SubmitBtn loading={loading}>
            Sign In <ArrowRight size={15} />
          </SubmitBtn>
        </div>
      </form>

      <p className="mt-7 text-center text-sm" style={{ color: '#3d3d55' }}>
        Don't have an account?{' '}
        <Link
          to="/signup"
          className="font-semibold"
          style={{ color: '#7c6eff' }}
          onMouseEnter={e => (e.currentTarget.style.color = '#a090ff')}
          onMouseLeave={e => (e.currentTarget.style.color = '#7c6eff')}
        >
          Create Account
        </Link>
      </p>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   SIGNUP FORM
═══════════════════════════════════════════════════════════════ */
function SignupForm() {
  const [name, setName]         = useState('');
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm]   = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [showCf, setShowCf]     = useState(false);
  const { signup, loading }     = useAuth();
  const navigate                = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await signup({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password,
      confirm_password: confirm,
    });
    if (result.success) navigate('/app/dashboard');
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22 }}
    >
      <div className="text-center mb-7">
        <h1 className="text-2xl font-bold mb-1" style={{ color: '#f0f0f8' }}>
          Create your account
        </h1>
        <p className="text-sm" style={{ color: '#44445a' }}>Start building apps in seconds</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Field
          id="signup-name"
          label="Full Name"
          type="text"
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Jane Doe"
          autoComplete="name"
        />
        <Field
          id="signup-email"
          label="Email Address"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
        />
        <Field
          id="signup-password"
          label="Password"
          type={showPw ? 'text' : 'password'}
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="Min. 8 characters"
          autoComplete="new-password"
          rightSlot={<EyeToggle show={showPw} onToggle={() => setShowPw(v => !v)} />}
        />
        <Field
          id="signup-confirm"
          label="Confirm Password"
          type={showCf ? 'text' : 'password'}
          value={confirm}
          onChange={e => setConfirm(e.target.value)}
          placeholder="••••••••"
          autoComplete="new-password"
          rightSlot={<EyeToggle show={showCf} onToggle={() => setShowCf(v => !v)} />}
        />

        <div className="pt-1">
          <SubmitBtn loading={loading}>
            Create Account <ArrowRight size={15} />
          </SubmitBtn>
        </div>
      </form>

      <p className="mt-6 text-center text-sm" style={{ color: '#3d3d55' }}>
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold"
          style={{ color: '#7c6eff' }}
          onMouseEnter={e => (e.currentTarget.style.color = '#a090ff')}
          onMouseLeave={e => (e.currentTarget.style.color = '#7c6eff')}
        >
          Sign In
        </Link>
      </p>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   ANIMATED LOGO  — soft pulsing shadow, no geometry change
═══════════════════════════════════════════════════════════════ */
function AnimatedLogo() {
  return (
    <div className="flex justify-center mb-8">
      <div
        className="auth-anim flex items-center justify-center rounded-2xl"
        style={{
          width: 54, height: 54,
          background: 'linear-gradient(135deg, #7c6eff 0%, #5b4de8 100%)',
          animation: 'logoPulse 3.5s ease-in-out infinite',
          willChange: 'box-shadow',
        }}
      >
        <TerminalSquare size={24} color="#fff" strokeWidth={1.8} />
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   AUTH CARD  — the glassmorphic container
═══════════════════════════════════════════════════════════════ */
function AuthCard({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 28, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="relative w-full max-w-md"
      style={{ zIndex: 10 }}
    >
      {/* Outer glow ring */}
      <div
        className="absolute -inset-px rounded-2xl pointer-events-none"
        style={{
          background: 'linear-gradient(135deg, rgba(124,110,255,0.25) 0%, rgba(6,182,212,0.12) 50%, rgba(124,110,255,0.08) 100%)',
          borderRadius: '18px',
          filter: 'blur(1px)',
        }}
      />

      {/* Card body */}
      <div
        className="relative rounded-2xl px-8 py-10"
        style={{
          background: 'rgba(10,10,16,0.82)',
          backdropFilter: 'blur(32px)',
          WebkitBackdropFilter: 'blur(32px)',
          border: '1px solid rgba(255,255,255,0.065)',
          boxShadow:
            '0 0 0 1px rgba(124,110,255,0.06), ' +
            '0 24px 80px rgba(0,0,0,0.70), ' +
            '0 0 60px rgba(124,110,255,0.05) inset',
        }}
      >
        <AnimatedLogo />
        {children}
      </div>

      {/* Trust badge */}
      <div className="mt-5 flex items-center justify-center gap-1.5 text-xs" style={{ color: '#2a2a3a' }}>
        <Shield size={11} />
        <span>Passwords are encrypted and never stored in plaintext</span>
      </div>
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   ROOT EXPORT
═══════════════════════════════════════════════════════════════ */
export default function Auth({ type = 'login' }) {
  const isLogin = type === 'login';

  return (
    <div
      className="min-h-screen flex items-center justify-center px-4 py-12 relative"
      style={{ background: 'var(--color-bg)' }}
    >
      <AuthBackground />

      <AuthCard>
        <AnimatePresence mode="wait">
          {isLogin
            ? <LoginForm key="login" />
            : <SignupForm key="signup" />
          }
        </AnimatePresence>
      </AuthCard>
    </div>
  );
}
