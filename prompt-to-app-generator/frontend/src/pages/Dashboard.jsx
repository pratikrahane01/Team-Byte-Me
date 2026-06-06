import React, {
  useEffect, useState, useCallback, useRef, useMemo
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useMotionValue, useSpring, useTransform, AnimatePresence, useInView } from 'framer-motion';
import {
  Plus, LayoutTemplate, FolderOpen, Clock, Zap, Sparkles,
  ArrowRight, Activity, ExternalLink, Download, Upload,
  TrendingUp, HardDrive, Calendar, Folder,
  CheckCircle2, Edit3, FileDown, Layers, Star,
} from 'lucide-react';
import { useAppContext } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import toast from 'react-hot-toast';

/* ════════════════════════════════════════════════════════════
   HELPERS
════════════════════════════════════════════════════════════ */
function fmtStorage(kb) {
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  if (kb === 0) return '0 KB';
  return `${kb} KB`;
}
function fmtRelative(ts) {
  if (!ts) return 'Never';
  const diff = (Date.now() - new Date(ts).getTime()) / 1000;
  if (diff < 60) return 'Just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}
function fmtDate(ts) {
  if (!ts) return '—';
  return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

const STATUS_STYLE = {
  Active: { bg: 'rgba(34,211,160,0.12)', color: '#22d3a0', border: 'rgba(34,211,160,0.2)' },
  Draft: { bg: 'rgba(251,191,36,0.12)', color: '#fbbf24', border: 'rgba(251,191,36,0.2)' },
  Archived: { bg: 'rgba(255,255,255,0.06)', color: '#7878a0', border: 'rgba(255,255,255,0.1)' },
};
const ACTIVITY_META = {
  generated: { icon: Sparkles, color: '#a78bfa', bg: 'rgba(167,139,250,0.12)', label: 'Generated' },
  edited: { icon: Edit3, color: '#60a5fa', bg: 'rgba(96,165,250,0.12)', label: 'Edited' },
  imported: { icon: Upload, color: '#34d399', bg: 'rgba(52,211,153,0.12)', label: 'Imported' },
  downloaded: { icon: FileDown, color: '#fbbf24', bg: 'rgba(251,191,36,0.12)', label: 'Downloaded' },
};

/* ════════════════════════════════════════════════════════════
   AURORA BACKGROUND + MOUSE SPOTLIGHT
════════════════════════════════════════════════════════════ */
function AuroraBackground() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onMove = (e) => {
      el.style.setProperty('--mx', `${e.clientX}px`);
      el.style.setProperty('--my', `${e.clientY}px`);
    };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);

  return (
    <div
      ref={ref}
      style={{
        position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0,
        overflow: 'hidden',
        '--mx': '50vw', '--my': '50vh',
      }}
    >
      {/* Mouse spotlight */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'radial-gradient(600px circle at var(--mx) var(--my), rgba(124,110,255,0.07) 0%, transparent 60%)',
        transition: 'background 0.1s',
      }} />

      {/* Aurora orb 1 */}
      <div style={{
        position: 'absolute', top: '-10%', left: '-5%',
        width: '55vw', height: '55vw', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(124,110,255,0.18) 0%, rgba(99,85,255,0.06) 50%, transparent 70%)',
        filter: 'blur(60px)',
        animation: 'au1 18s ease-in-out infinite',
        willChange: 'transform',
      }} />

      {/* Aurora orb 2 */}
      <div style={{
        position: 'absolute', bottom: '-5%', right: '-10%',
        width: '50vw', height: '50vw', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(6,182,212,0.12) 0%, rgba(6,182,212,0.04) 50%, transparent 70%)',
        filter: 'blur(70px)',
        animation: 'au2 22s ease-in-out infinite',
        willChange: 'transform',
      }} />

      {/* Aurora orb 3 — faint rose */}
      <div style={{
        position: 'absolute', top: '40%', left: '40%',
        width: '35vw', height: '35vw', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(244,114,182,0.07) 0%, transparent 65%)',
        filter: 'blur(80px)',
        animation: 'au3 28s ease-in-out infinite',
        willChange: 'transform',
      }} />

      {/* Subtle grid */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: `
          linear-gradient(rgba(255,255,255,0.018) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,255,255,0.018) 1px, transparent 1px)
        `,
        backgroundSize: '60px 60px',
      }} />

      {/* Grid sweep shimmer */}
      <div style={{
        position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none',
      }}>
        <div style={{
          position: 'absolute', left: 0, right: 0, height: '2px',
          background: 'linear-gradient(90deg, transparent 0%, rgba(124,110,255,0.4) 50%, transparent 100%)',
          animation: 'gridSweep 8s linear infinite',
        }} />
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   FLOATING PARTICLES
════════════════════════════════════════════════════════════ */
function Particles() {
  const particles = useMemo(() => Array.from({ length: 18 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 2.5 + 1,
    duration: Math.random() * 12 + 10,
    delay: Math.random() * 8,
    opacity: Math.random() * 0.4 + 0.1,
  })), []);

  return (
    <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0 }}>
      {particles.map(p => (
        <motion.div
          key={p.id}
          style={{
            position: 'absolute',
            left: `${p.x}%`, top: `${p.y}%`,
            width: p.size, height: p.size,
            borderRadius: '50%',
            background: Math.random() > 0.5 ? '#7c6eff' : '#06b6d4',
            opacity: p.opacity,
          }}
          animate={{
            y: [0, -30, 0],
            x: [0, Math.random() * 20 - 10, 0],
            opacity: [p.opacity, p.opacity * 0.3, p.opacity],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   COUNT-UP HOOK
════════════════════════════════════════════════════════════ */
function useCountUp(target, duration = 1200, isNumeric = true) {
  const [val, setVal] = useState(0);
  const startRef = useRef(null);

  useEffect(() => {
    if (!isNumeric || typeof target !== 'number') return;
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setVal(Math.round(eased * target));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, isNumeric]);

  return isNumeric && typeof target === 'number' ? val : target;
}

/* ════════════════════════════════════════════════════════════
   SKELETON
════════════════════════════════════════════════════════════ */
function Skeleton({ w = '100%', h = 16, rounded = 8, style = {} }) {
  return (
    <div style={{
      width: w, height: h, borderRadius: rounded, flexShrink: 0,
      background: 'linear-gradient(110deg,rgba(255,255,255,0.03) 0%,rgba(255,255,255,0.07) 50%,rgba(255,255,255,0.03) 100%)',
      backgroundSize: '200% 100%',
      animation: 'shimmer 1.5s infinite',
      ...style,
    }} />
  );
}

/* ════════════════════════════════════════════════════════════
   3D TILT CARD — KPI Stat
════════════════════════════════════════════════════════════ */
function StatCard({ icon: Icon, iconColor, iconBg, rawValue, displayValue, label, sub, delay, loading }) {
  const cardRef = useRef(null);
  const rotX = useMotionValue(0);
  const rotY = useMotionValue(0);
  const springX = useSpring(rotX, { stiffness: 200, damping: 20 });
  const springY = useSpring(rotY, { stiffness: 200, damping: 20 });
  const [hovered, setHovered] = useState(false);

  const handleMove = (e) => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    rotX.set(((e.clientY - cy) / rect.height) * -14);
    rotY.set(((e.clientX - cx) / rect.width) * 14);
  };
  const handleLeave = () => { rotX.set(0); rotY.set(0); setHovered(false); };

  const count = useCountUp(
    typeof rawValue === 'number' ? rawValue : 0,
    1000,
    typeof rawValue === 'number'
  );

  return (
    <motion.div
      ref={cardRef}
      initial={{ opacity: 0, y: 28, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{
        rotateX: springX, rotateY: springY,
        transformStyle: 'preserve-3d', perspective: 800,
        borderRadius: 20, overflow: 'hidden', cursor: 'default',
        position: 'relative',
        background: hovered
          ? 'rgba(18,18,28,0.9)'
          : 'rgba(13,13,20,0.8)',
        border: `1px solid ${hovered ? 'rgba(124,110,255,0.35)' : 'rgba(255,255,255,0.06)'}`,
        boxShadow: hovered
          ? `0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(124,110,255,0.15), 0 0 40px ${iconColor}20`
          : '0 4px 24px rgba(0,0,0,0.4)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        transition: 'background 0.25s, border-color 0.25s, box-shadow 0.25s',
        padding: '20px 22px',
      }}
      onMouseMove={handleMove}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={handleLeave}
    >
      {/* Light sweep on hover */}
      {hovered && (
        <div style={{
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'linear-gradient(135deg, rgba(255,255,255,0.05) 0%, transparent 60%)',
          borderRadius: 20,
        }} />
      )}

      {/* Animated gradient border glow */}
      <div style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 1,
        background: hovered
          ? `linear-gradient(90deg, transparent, ${iconColor}80, transparent)`
          : 'transparent',
        transition: 'background 0.35s',
      }} />

      {/* Ambient glow behind icon */}
      <div style={{
        position: 'absolute', top: 8, left: 12, width: 60, height: 60,
        borderRadius: '50%',
        background: `radial-gradient(circle, ${iconColor}20 0%, transparent 70%)`,
        filter: 'blur(12px)',
        opacity: hovered ? 1 : 0.5,
        transition: 'opacity 0.3s',
      }} />

      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 14, position: 'relative' }}>
        <div style={{
          width: 38, height: 38, borderRadius: 11, flexShrink: 0,
          background: iconBg,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          transform: hovered ? 'scale(1.08) translateZ(4px)' : 'scale(1)',
          transition: 'transform 0.3s',
        }}>
          <Icon size={17} style={{ color: iconColor }} />
        </div>
      </div>

      {loading ? (
        <>
          <Skeleton h={28} w="60%" rounded={6} style={{ marginBottom: 8 }} />
          <Skeleton h={14} w="80%" rounded={4} />
        </>
      ) : (
        <div style={{ position: 'relative' }}>
          <p style={{
            fontSize: 26, fontWeight: 800, color: '#fff', marginBottom: 3, lineHeight: 1,
            fontVariantNumeric: 'tabular-nums',
          }}>
            {typeof rawValue === 'number' ? count : displayValue}
            {typeof rawValue === 'number' && displayValue !== String(rawValue) && (
              <span style={{ fontSize: 14, fontWeight: 600, color: '#7878a0' }}>
                {displayValue.replace(String(rawValue), '')}
              </span>
            )}
          </p>
          <p style={{ fontSize: 12, color: '#7878a0', fontWeight: 500 }}>{label}</p>
          {sub && <p style={{ fontSize: 11, color: '#3d3d58', marginTop: 4 }}>{sub}</p>}
        </div>
      )}
    </motion.div>
  );
}

/* ════════════════════════════════════════════════════════════
   VISUAL PROJECT CARD
════════════════════════════════════════════════════════════ */
function DashProjectCard({ project, onOpen, index }) {
  const [hovered, setHovered] = useState(false);
  const [ripple, setRipple] = useState(null);
  const st = STATUS_STYLE[project.status] || STATUS_STYLE.Archived;
  const initial = (project.name || '?')[0].toUpperCase();
  const ref = useRef(null);

  const handleClick = (e) => {
    const rect = ref.current?.getBoundingClientRect();
    if (rect) {
      setRipple({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      setTimeout(() => setRipple(null), 600);
    }
    onOpen(project);
  };

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.4, delay: 0.08 + index * 0.07, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -6 }}
      onClick={handleClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        borderRadius: 18, overflow: 'hidden', cursor: 'pointer',
        background: 'rgba(13,13,20,0.8)',
        border: `1px solid ${hovered ? 'rgba(124,110,255,0.45)' : 'rgba(255,255,255,0.06)'}`,
        boxShadow: hovered
          ? '0 16px 48px rgba(124,110,255,0.2), 0 0 0 1px rgba(124,110,255,0.1)'
          : '0 2px 16px rgba(0,0,0,0.3)',
        transition: 'border-color 0.25s, box-shadow 0.25s',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        display: 'flex', flexDirection: 'column',
        position: 'relative',
      }}
    >
      {/* Ripple */}
      {ripple && (
        <motion.div
          initial={{ scale: 0, opacity: 0.4 }}
          animate={{ scale: 4, opacity: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          style={{
            position: 'absolute', zIndex: 20, borderRadius: '50%',
            width: 60, height: 60, pointerEvents: 'none',
            background: 'rgba(124,110,255,0.3)',
            left: ripple.x - 30, top: ripple.y - 30,
          }}
        />
      )}

      {/* Thumbnail */}
      <div style={{ width: '100%', aspectRatio: '16/9', position: 'relative', overflow: 'hidden', background: '#09090f', flexShrink: 0 }}>
        {project.thumbnail ? (
          <img
            src={project.thumbnail} alt={project.name} draggable={false}
            style={{
              width: '100%', height: '100%', objectFit: 'cover',
              transform: hovered ? 'scale(1.06)' : 'scale(1)',
              transition: 'transform 0.55s cubic-bezier(0.22,1,0.36,1)',
              backfaceVisibility: 'hidden',
            }}
          />
        ) : (
          <div style={{
            position: 'absolute', inset: 0,
            background: 'linear-gradient(135deg,rgba(124,110,255,0.12),rgba(6,182,212,0.07))',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <motion.div
              animate={{ scale: hovered ? 1.1 : 1 }}
              transition={{ duration: 0.3 }}
              style={{
                width: 48, height: 48, borderRadius: 14,
                background: 'rgba(124,110,255,0.15)',
                border: '1px solid rgba(124,110,255,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 20, fontWeight: 800, color: '#a090ff',
              }}
            >
              {initial}
            </motion.div>
          </div>
        )}

        {/* Animated shimmer border on hover */}
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 2,
          background: 'linear-gradient(90deg, transparent, rgba(124,110,255,0.95), transparent)',
          opacity: hovered ? 1 : 0,
          transition: 'opacity 0.3s',
        }} />

        {/* Bottom gradient fade */}
        <div style={{
          position: 'absolute', bottom: 0, left: 0, right: 0, height: 40,
          background: 'linear-gradient(to top, rgba(9,9,15,0.7), transparent)',
          pointerEvents: 'none',
        }} />
      </div>

      {/* Info */}
      <div style={{ padding: '13px 15px 15px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 }}>
          <h3 style={{
            fontSize: 13, fontWeight: 700,
            color: hovered ? '#d4caff' : '#fff',
            transition: 'color 0.2s',
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '70%',
          }}>
            {project.name}
          </h3>
          <span style={{
            fontSize: 10, fontWeight: 700, padding: '3px 8px', borderRadius: 999,
            background: st.bg, color: st.color, border: `1px solid ${st.border}`, flexShrink: 0,
          }}>
            {project.status}
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#555568', fontSize: 11 }}>
            <Clock size={10} /><span>{fmtRelative(project.updatedAt)}</span>
          </div>
          <motion.div
            animate={{ opacity: hovered ? 1 : 0, x: hovered ? 0 : -4 }}
            transition={{ duration: 0.2 }}
            style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, fontWeight: 600, color: '#a090ff' }}
          >
            <ExternalLink size={11} /> Open
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

/* ════════════════════════════════════════════════════════════
   ACTIVITY ITEM
════════════════════════════════════════════════════════════ */
function ActivityItem({ item, index }) {
  const meta = ACTIVITY_META[item.type] || ACTIVITY_META.generated;
  const Icon = meta.icon;
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-20px' });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: -16 }}
      animate={inView ? { opacity: 1, x: 0 } : {}}
      transition={{ delay: 0.04 * index, duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      style={{
        display: 'flex', alignItems: 'center', gap: 12,
        padding: '9px 0',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
      }}
    >
      <div style={{
        width: 32, height: 32, borderRadius: 9, flexShrink: 0,
        background: meta.bg, display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        <Icon size={14} style={{ color: meta.color }} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 12, color: '#c8c8e0', fontWeight: 600, marginBottom: 1 }}>
          <span style={{ color: meta.color }}>{meta.label}</span>{' '}
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'inline-block', maxWidth: 130, verticalAlign: 'bottom' }}>
            &ldquo;{item.name}&rdquo;
          </span>
        </p>
        <p style={{ fontSize: 11, color: '#555568' }}>{fmtRelative(item.at)}</p>
      </div>
    </motion.div>
  );
}

/* ════════════════════════════════════════════════════════════
   MAGNETIC QUICK ACTION BUTTON
════════════════════════════════════════════════════════════ */
function QuickAction({ icon: Icon, label, desc, iconColor, iconBg, to, onClick }) {
  const ref = useRef(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 150, damping: 15 });
  const springY = useSpring(y, { stiffness: 150, damping: 15 });
  const [hov, setHov] = useState(false);
  const [ripple, setRipple] = useState(null);

  const handleMove = (e) => {
    const rect = ref.current?.getBoundingClientRect();
    if (!rect) return;
    x.set((e.clientX - rect.left - rect.width / 2) * 0.18);
    y.set((e.clientY - rect.top - rect.height / 2) * 0.18);
  };
  const handleLeave = () => { x.set(0); y.set(0); setHov(false); };

  const handleClick = (e) => {
    const rect = ref.current?.getBoundingClientRect();
    if (rect) {
      setRipple({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      setTimeout(() => setRipple(null), 600);
    }
    onClick?.();
  };

  const inner = (
    <>
      {ripple && (
        <motion.div
          initial={{ scale: 0, opacity: 0.4 }}
          animate={{ scale: 5, opacity: 0 }}
          transition={{ duration: 0.55 }}
          style={{
            position: 'absolute', borderRadius: '50%',
            width: 40, height: 40, pointerEvents: 'none', zIndex: 10,
            background: 'rgba(124,110,255,0.35)',
            left: ripple.x - 20, top: ripple.y - 20,
          }}
        />
      )}
      <div style={{
        width: 40, height: 40, borderRadius: 12, flexShrink: 0,
        background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center',
        transform: hov ? 'scale(1.1)' : 'scale(1)', transition: 'transform 0.25s',
        boxShadow: hov ? `0 0 20px ${iconColor}40` : 'none',
      }}>
        <Icon size={18} style={{ color: iconColor }} />
      </div>
      <div>
        <p style={{ fontSize: 13, fontWeight: 700, color: '#fff', marginBottom: 2 }}>{label}</p>
        <p style={{ fontSize: 11, color: '#666680' }}>{desc}</p>
      </div>
      <motion.div
        animate={{ x: hov ? 4 : 0, opacity: hov ? 1 : 0.4 }}
        transition={{ duration: 0.2 }}
        style={{ marginLeft: 'auto', color: hov ? '#a090ff' : '#555568' }}
      >
        <ArrowRight size={14} />
      </motion.div>
    </>
  );

  const commonStyle = {
    display: 'flex', alignItems: 'center', gap: 14,
    padding: '15px 18px', borderRadius: 16, position: 'relative', overflow: 'hidden',
    background: hov ? 'rgba(20,20,32,0.9)' : 'rgba(13,13,20,0.7)',
    border: `1px solid ${hov ? 'rgba(124,110,255,0.35)' : 'rgba(255,255,255,0.06)'}`,
    boxShadow: hov ? '0 8px 32px rgba(124,110,255,0.12)' : 'none',
    backdropFilter: 'blur(16px)',
    WebkitBackdropFilter: 'blur(16px)',
    cursor: 'pointer', textDecoration: 'none',
    transition: 'background 0.22s, border-color 0.22s, box-shadow 0.22s',
  };

  if (to) {
    return (
      <motion.div ref={ref} style={{ x: springX, y: springY }}
        onMouseMove={handleMove} onMouseEnter={() => setHov(true)} onMouseLeave={handleLeave}
      >
        <Link to={to} style={commonStyle}>{inner}</Link>
      </motion.div>
    );
  }
  return (
    <motion.div ref={ref} style={{ x: springX, y: springY }}
      onMouseMove={handleMove} onMouseEnter={() => setHov(true)} onMouseLeave={handleLeave}
      onClick={handleClick}
    >
      <div style={commonStyle}>{inner}</div>
    </motion.div>
  );
}

/* ════════════════════════════════════════════════════════════
   CHART: Projects by Month — CSS Bars
════════════════════════════════════════════════════════════ */
function BarChart({ data }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  if (!data?.length) return null;
  const max = Math.max(...data.map(d => d.count), 1);
  return (
    <div ref={ref} style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 80, marginTop: 10 }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <motion.div
            initial={{ height: 0 }}
            animate={inView ? { height: Math.max(6, (d.count / max) * 64) } : { height: 0 }}
            transition={{ duration: 0.6, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] }}
            title={`${d.count} project${d.count !== 1 ? 's' : ''}`}
            style={{
              width: '100%', borderRadius: '4px 4px 0 0',
              background: 'linear-gradient(to top, rgba(124,110,255,0.8), rgba(124,110,255,0.3))',
              position: 'relative', overflow: 'hidden',
            }}
          />
          <span style={{ fontSize: 9, color: '#555568', whiteSpace: 'nowrap' }}>
            {d.month.split(' ')[0]}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   STATUS CHART — horizontal pills
════════════════════════════════════════════════════════════ */
function StatusChart({ data }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  if (!data?.length) return null;
  const total = data.reduce((s, d) => s + d.count, 0);
  const colors = { Active: '#22d3a0', Draft: '#fbbf24', Archived: '#555568' };
  return (
    <div ref={ref}>
      <div style={{ display: 'flex', height: 8, borderRadius: 4, overflow: 'hidden', gap: 2, marginTop: 10 }}>
        {data.map((d, i) => (
          <motion.div
            key={i}
            initial={{ flex: 0 }}
            animate={inView ? { flex: d.count } : {}}
            transition={{ duration: 0.7, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }}
            title={`${d.status}: ${d.count}`}
            style={{ background: colors[d.status] || '#555568', borderRadius: 4 }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 12, marginTop: 8, flexWrap: 'wrap' }}>
        {data.map((d, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <div style={{ width: 8, height: 8, borderRadius: 2, background: colors[d.status] || '#555568' }} />
            <span style={{ fontSize: 11, color: '#7878a0' }}>{d.status} ({d.count})</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   ANIMATED NEW WEBSITE BUTTON (Hero CTA)
════════════════════════════════════════════════════════════ */
function NewWebsiteButton() {
  const [hov, setHov] = useState(false);
  return (
    <Link
      to="/app/studio"
      id="new-app-btn"
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 8,
        padding: '11px 22px', borderRadius: 14, fontWeight: 700, fontSize: 13,
        background: 'linear-gradient(135deg, #7c6eff 0%, #5b4de8 50%, #7c6eff 100%)',
        backgroundSize: '200% 100%',
        backgroundPosition: hov ? '100% 0' : '0% 0',
        color: '#fff', textDecoration: 'none', flexShrink: 0,
        boxShadow: hov
          ? '0 0 0 1px rgba(124,110,255,0.5), 0 8px 32px rgba(124,110,255,0.5)'
          : '0 4px 16px rgba(124,110,255,0.3)',
        transform: hov ? 'scale(1.04) translateY(-1px)' : 'scale(1)',
        transition: 'all 0.25s cubic-bezier(0.22,1,0.36,1)',
      }}
    >
      <motion.div
        animate={{ rotate: hov ? 15 : 0, scale: hov ? 1.15 : 1 }}
        transition={{ duration: 0.25 }}
      >
        <Plus size={15} />
      </motion.div>
      New Website
    </Link>
  );
}

/* ════════════════════════════════════════════════════════════
   SECTION WRAPPER — scroll reveal
════════════════════════════════════════════════════════════ */
function RevealSection({ children, delay = 0 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: '-40px' });
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 24 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

/* ════════════════════════════════════════════════════════════
   ONBOARDING EMPTY STATE
════════════════════════════════════════════════════════════ */
function OnboardingState({ name }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      style={{
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
        minHeight: 420, textAlign: 'center',
        padding: '60px 40px', borderRadius: 24,
        background: 'rgba(255,255,255,0.02)',
        border: '1px dashed rgba(255,255,255,0.08)',
        position: 'relative', overflow: 'hidden',
        backdropFilter: 'blur(20px)',
      }}
    >
      <div style={{
        position: 'absolute', width: 400, height: 400, borderRadius: '50%',
        background: 'radial-gradient(circle,rgba(124,110,255,0.07) 0%,transparent 70%)',
        top: '50%', left: '50%', transform: 'translate(-50%,-50%)',
        pointerEvents: 'none',
      }} />
      <motion.div
        animate={{ y: [0, -8, 0] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          width: 72, height: 72, borderRadius: 22,
          background: 'linear-gradient(135deg,rgba(124,110,255,0.2),rgba(6,182,212,0.1))',
          border: '1px solid rgba(124,110,255,0.3)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          marginBottom: 24, boxShadow: '0 0 40px rgba(124,110,255,0.2)',
        }}
      >
        <Sparkles size={30} style={{ color: '#a090ff' }} />
      </motion.div>
      <h2 style={{ fontSize: 22, fontWeight: 800, color: '#fff', marginBottom: 10 }}>
        Welcome to BuildiX{name ? `, ${name}` : ''}! 👋
      </h2>
      <p style={{ fontSize: 14, color: '#7878a0', maxWidth: 360, marginBottom: 32, lineHeight: 1.65 }}>
        Create your first AI-powered website in seconds. Just describe what you want.
      </p>
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
        <Link to="/app/studio" style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          padding: '12px 24px', borderRadius: 14, fontWeight: 700, fontSize: 14,
          background: 'linear-gradient(135deg,#7c6eff,#5b4de8)',
          color: '#fff', boxShadow: '0 6px 24px rgba(124,110,255,0.35)', textDecoration: 'none',
        }}>
          <Sparkles size={15} /> Generate Website
        </Link>
        <Link to="/app/templates" style={{
          display: 'inline-flex', alignItems: 'center', gap: 8,
          padding: '12px 24px', borderRadius: 14, fontWeight: 700, fontSize: 14,
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.1)',
          color: '#c8c8e0', textDecoration: 'none',
        }}>
          <LayoutTemplate size={15} /> Browse Templates
        </Link>
      </div>
    </motion.div>
  );
}

/* ════════════════════════════════════════════════════════════
   GLASS PANEL
════════════════════════════════════════════════════════════ */
function GlassPanel({ children, style = {} }) {
  return (
    <div style={{
      background: 'rgba(13,13,20,0.75)',
      border: '1px solid rgba(255,255,255,0.06)',
      borderRadius: 20, padding: 20,
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      ...style,
    }}>
      {children}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   DASHBOARD — MAIN
════════════════════════════════════════════════════════════ */
export default function Dashboard() {
  const { loadProjectById } = useAppContext();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [dash, setDash] = useState(null);
  const [loading, setLoading] = useState(true);
  const firstName = user?.name?.split(' ')[0] || 'there';

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getDashboard();
      setDash(data);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleOpenProject = async (project) => {
    try {
      toast.loading('Opening project…', { id: 'open' });
      await loadProjectById(project.id);
      toast.success(`Opened "${project.name}"`, { id: 'open' });
      navigate('/app/studio');
    } catch { toast.error('Failed to open project', { id: 'open' }); }
  };

  const stats = dash?.stats || {};
  const recents = dash?.recentProjects || [];
  const activity = dash?.activity || [];
  const insights = dash?.insights || [];
  const chart = dash?.chartData || {};
  const isEmpty = !loading && stats.totalProjects === 0;

  const kpis = [
    { icon: Layers, iconColor: '#a78bfa', iconBg: 'rgba(167,139,250,0.12)', rawValue: stats.totalProjects ?? null, displayValue: String(stats.totalProjects ?? '—'), label: 'Total Projects', sub: `${stats.activeProjects ?? 0} active` },
    { icon: CheckCircle2, iconColor: '#22d3a0', iconBg: 'rgba(34,211,160,0.1)', rawValue: stats.activeProjects ?? null, displayValue: String(stats.activeProjects ?? '—'), label: 'Active Projects', sub: 'Live & running' },
    { icon: HardDrive, iconColor: '#60a5fa', iconBg: 'rgba(96,165,250,0.1)', rawValue: null, displayValue: fmtStorage(stats.storageKb ?? 0), label: 'Storage Used', sub: 'Project data size' },
    { icon: Calendar, iconColor: '#fbbf24', iconBg: 'rgba(251,191,36,0.1)', rawValue: stats.accountAgeDays ?? null, displayValue: `${stats.accountAgeDays ?? 0}d`, label: 'Account Age', sub: 'Days since you joined' },
    { icon: Zap, iconColor: '#f472b6', iconBg: 'rgba(244,114,182,0.1)', rawValue: null, displayValue: fmtRelative(stats.lastGeneratedAt), label: 'Last Generated', sub: stats.lastGeneratedAt ? fmtDate(stats.lastGeneratedAt) : 'No generations yet' },
  ];

  return (
    <>
      {/* ── Premium Background Layer ────────────────── */}
      <AuroraBackground />
      <Particles />

      {/* ── Page Content ───────────────────────────── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        style={{ position: 'relative', zIndex: 1, padding: '32px 32px 48px', maxWidth: 1280, margin: '0 auto' }}
      >
        {/* ── HEADER ─────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 36, flexWrap: 'wrap', gap: 16 }}
        >
          <div>
            {/* Greeting with text reveal */}
            <div style={{ overflow: 'hidden' }}>
              <motion.h1
                initial={{ y: 32, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
                style={{ fontSize: 26, fontWeight: 800, color: '#fff', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 10 }}
              >
                Welcome back,{' '}
                <motion.span
                  animate={{ textShadow: ['0 0 0px rgba(124,110,255,0)', '0 0 16px rgba(124,110,255,0.6)', '0 0 0px rgba(124,110,255,0)'] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                  style={{ color: '#c4b5fd' }}
                >
                  {firstName}
                </motion.span>
                {' '}
                <motion.span
                  animate={{ rotate: [0, 14, -8, 14, 0] }}
                  transition={{ duration: 1.5, delay: 0.8, ease: 'easeInOut' }}
                  style={{ display: 'inline-block' }}
                >
                  👋
                </motion.span>
              </motion.h1>
            </div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.4 }}
              style={{ fontSize: 13, color: '#7878a0' }}
            >
              Your BuildiX control center — all real-time data from your account.
            </motion.p>
          </div>
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15, duration: 0.4 }}
          >
            <NewWebsiteButton />
          </motion.div>
        </motion.div>

        {/* ── EMPTY STATE ─────────────────────────────── */}
        {isEmpty ? (
          <OnboardingState name={firstName} />
        ) : (
          <>
            {/* ── KPI STRIP ───────────────────────────── */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(185px, 1fr))',
              gap: 16, marginBottom: 32,
            }}>
              {kpis.map((k, i) => (
                <StatCard key={i} {...k} delay={0.06 + i * 0.07} loading={loading} />
              ))}
            </div>

            {/* ── MAIN 2-COL GRID ─────────────────────── */}
            <div style={{
              display: 'grid',
              gridTemplateColumns: '1fr 320px',
              gap: 24, marginBottom: 32, alignItems: 'start',
            }}>
              {/* LEFT — Recent Projects */}
              <RevealSection delay={0.1}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
                  <h2 style={{ fontSize: 16, fontWeight: 800, color: '#fff' }}>Recent Projects</h2>
                  <Link to="/app/projects" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 600, color: '#7c6eff', textDecoration: 'none' }}>
                    View all <ArrowRight size={12} />
                  </Link>
                </div>
                {loading ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    {[1, 2, 3, 4].map(i => (
                      <div key={i} style={{ borderRadius: 18, overflow: 'hidden', background: 'rgba(13,13,20,0.75)', border: '1px solid rgba(255,255,255,0.06)' }}>
                        <div style={{ aspectRatio: '16/9', background: 'rgba(255,255,255,0.04)', animation: 'shimmer 1.5s infinite' }} />
                        <div style={{ padding: 14 }}>
                          <Skeleton h={14} w="70%" rounded={4} style={{ marginBottom: 8 }} />
                          <Skeleton h={11} w="50%" rounded={4} />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : recents.length > 0 ? (
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    {recents.map((p, i) => (
                      <DashProjectCard key={p.id} project={p} onOpen={handleOpenProject} index={i} />
                    ))}
                  </div>
                ) : (
                  <GlassPanel style={{ padding: '40px 24px', textAlign: 'center' }}>
                    <Folder size={28} style={{ color: '#3a3a54', marginBottom: 12 }} />
                    <p style={{ fontSize: 14, fontWeight: 600, color: '#fff', marginBottom: 6 }}>No projects yet</p>
                    <p style={{ fontSize: 12, color: '#7878a0' }}>Generate your first website to see it here.</p>
                  </GlassPanel>
                )}
              </RevealSection>

              {/* RIGHT — Activity + Insights */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <RevealSection delay={0.18}>
                  <GlassPanel>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <Activity size={13} style={{ color: '#7c6eff' }} />
                      <h3 style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>Recent Activity</h3>
                    </div>
                    {loading ? (
                      <div style={{ paddingTop: 10 }}>
                        {[1, 2, 3].map(i => (
                          <div key={i} style={{ display: 'flex', gap: 12, padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                            <Skeleton w={32} h={32} rounded={9} />
                            <div style={{ flex: 1 }}>
                              <Skeleton h={12} w="80%" rounded={4} style={{ marginBottom: 6 }} />
                              <Skeleton h={10} w="50%" rounded={4} />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : activity.length > 0 ? (
                      activity.map((item, i) => <ActivityItem key={i} item={item} index={i} />)
                    ) : (
                      <p style={{ fontSize: 12, color: '#555568', marginTop: 10 }}>
                        No activity yet — start generating!
                      </p>
                    )}
                  </GlassPanel>
                </RevealSection>

                <RevealSection delay={0.24}>
                  <div style={{
                    background: 'linear-gradient(135deg,rgba(124,110,255,0.09),rgba(6,182,212,0.05))',
                    border: '1px solid rgba(124,110,255,0.15)',
                    borderRadius: 20, padding: 20,
                    position: 'relative', overflow: 'hidden',
                    backdropFilter: 'blur(20px)',
                  }}>
                    <div style={{ position: 'absolute', top: -20, right: -20, width: 100, height: 100, borderRadius: '50%', background: 'radial-gradient(circle,rgba(124,110,255,0.14),transparent)', pointerEvents: 'none' }} />
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                      <motion.div
                        animate={{ scale: [1, 1.12, 1] }}
                        transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                        style={{
                          width: 28, height: 28, borderRadius: 8,
                          background: 'rgba(124,110,255,0.2)',
                          display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}
                      >
                        <Sparkles size={13} style={{ color: '#a090ff' }} />
                      </motion.div>
                      <h3 style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>AI Insights</h3>
                    </div>
                    {loading ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <Skeleton h={13} w="90%" rounded={4} />
                        <Skeleton h={13} w="75%" rounded={4} />
                        <Skeleton h={13} w="85%" rounded={4} />
                      </div>
                    ) : insights.length > 0 ? (
                      <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {insights.map((ins, i) => (
                          <motion.li
                            key={i}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.08 * i, duration: 0.3 }}
                            style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: 12, color: '#a0a0c0', lineHeight: 1.55 }}
                          >
                            <div style={{ width: 5, height: 5, borderRadius: '50%', background: '#7c6eff', marginTop: 5, flexShrink: 0 }} />
                            {ins}
                          </motion.li>
                        ))}
                      </ul>
                    ) : (
                      <p style={{ fontSize: 12, color: '#555568' }}>Generate websites to see personalised insights.</p>
                    )}
                  </div>
                </RevealSection>
              </div>
            </div>

            {/* ── QUICK ACTIONS ──────────────────────── */}
            <RevealSection delay={0.2}>
              <h2 style={{ fontSize: 16, fontWeight: 800, color: '#fff', marginBottom: 16 }}>Quick Actions</h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))', gap: 12 }}>
                <QuickAction icon={Sparkles} label="New Website" desc="Generate with AI" iconColor="#a78bfa" iconBg="rgba(167,139,250,0.12)" to="/app/studio" />
                <QuickAction icon={LayoutTemplate} label="Browse Templates" desc="10 pro templates" iconColor="#22d3ee" iconBg="rgba(34,211,238,0.1)" to="/app/templates" />
                <QuickAction icon={FolderOpen} label="All Projects" desc="Manage your workspace" iconColor="#4ade80" iconBg="rgba(74,222,128,0.1)" to="/app/projects" />
                <QuickAction icon={Download} label="Import Project" desc="Upload a .json file" iconColor="#fbbf24" iconBg="rgba(251,191,36,0.1)" onClick={() => navigate('/app/projects')} />
              </div>
            </RevealSection>

            {/* ── ANALYTICS ──────────────────────────── */}
            <RevealSection delay={0.28}>
              <div style={{ marginTop: 32 }}>
                <h2 style={{ fontSize: 16, fontWeight: 800, color: '#fff', marginBottom: 16 }}>Analytics</h2>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <GlassPanel>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 2 }}>
                      <TrendingUp size={13} style={{ color: '#7c6eff' }} />
                      <h3 style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>Projects Over Time</h3>
                    </div>
                    <p style={{ fontSize: 11, color: '#555568', marginBottom: 2 }}>Created by month</p>
                    {loading ? (
                      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8, height: 80, marginTop: 10 }}>
                        {[40, 60, 30, 80, 50, 70].map((h, i) => (
                          <div key={i} style={{ flex: 1, height: h, borderRadius: '4px 4px 0 0', background: 'rgba(255,255,255,0.05)', animation: 'shimmer 1.5s infinite' }} />
                        ))}
                      </div>
                    ) : chart.projectsByMonth?.length > 0 ? (
                      <BarChart data={chart.projectsByMonth} />
                    ) : (
                      <div style={{ height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <p style={{ fontSize: 12, color: '#555568', textAlign: 'center' }}>Generate more websites to unlock analytics.</p>
                      </div>
                    )}
                  </GlassPanel>

                  <GlassPanel>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 2 }}>
                      <Activity size={13} style={{ color: '#7c6eff' }} />
                      <h3 style={{ fontSize: 13, fontWeight: 700, color: '#fff' }}>Project Status</h3>
                    </div>
                    <p style={{ fontSize: 11, color: '#555568', marginBottom: 2 }}>Distribution by status</p>
                    {loading ? (
                      <>
                        <Skeleton h={8} w="100%" rounded={4} style={{ marginTop: 14 }} />
                        <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>
                          <Skeleton h={12} w={60} rounded={4} />
                          <Skeleton h={12} w={50} rounded={4} />
                        </div>
                      </>
                    ) : chart.statusDistribution?.length > 0 ? (
                      <StatusChart data={chart.statusDistribution} />
                    ) : (
                      <div style={{ height: 60, display: 'flex', alignItems: 'center' }}>
                        <p style={{ fontSize: 12, color: '#555568' }}>No data yet.</p>
                      </div>
                    )}
                  </GlassPanel>
                </div>
              </div>
            </RevealSection>
          </>
        )}

        {/* Footer note */}
        {!loading && !isEmpty && (
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            style={{ fontSize: 11, color: '#2d2d44', textAlign: 'center', marginTop: 36 }}
          >
            All data is real-time from your BuildiX account · {new Date().toLocaleDateString()}
          </motion.p>
        )}
      </motion.div>
    </>
  );
}
