import React, { useState, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  Layers, CheckCircle2, AlertTriangle, Zap, Brain,
  DollarSign, ChevronRight, ArrowRight, Sparkles,
  RotateCcw, Hammer, Info, ExternalLink, Copy, Check,
} from 'lucide-react';
import {
  TECHNOLOGIES, CATEGORY_META, TECH_CATEGORIES, computeStackMetrics,
} from '../config/stackConfig';

/* ════════════════════════════════════════════════════════════
   HELPERS
════════════════════════════════════════════════════════════ */
const spring = { type: 'spring', stiffness: 340, damping: 28 };

function ScoreBar({ value, color, delay = 0 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  return (
    <div ref={ref} style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
      <motion.div
        initial={{ width: 0 }}
        animate={inView ? { width: `${value}%` } : {}}
        transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
        style={{ height: '100%', borderRadius: 99, background: color }}
      />
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   AURORA BG (reuse same pattern as Dashboard)
════════════════════════════════════════════════════════════ */
function AuroraBg() {
  const ref = useRef(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onMove = (e) => { el.style.setProperty('--mx', `${e.clientX}px`); el.style.setProperty('--my', `${e.clientY}px`); };
    window.addEventListener('mousemove', onMove);
    return () => window.removeEventListener('mousemove', onMove);
  }, []);
  return (
    <div ref={ref} style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 0, overflow: 'hidden', '--mx': '50vw', '--my': '50vh' }}>
      <div style={{ position: 'absolute', inset: 0, background: 'radial-gradient(500px circle at var(--mx) var(--my), rgba(124,110,255,0.06) 0%, transparent 60%)', transition: 'background 0.1s' }} />
      <div style={{ position: 'absolute', top: '-10%', left: '-5%', width: '50vw', height: '50vw', borderRadius: '50%', background: 'radial-gradient(circle,rgba(124,110,255,0.14) 0%,transparent 70%)', filter: 'blur(70px)', animation: 'au1 20s ease-in-out infinite' }} />
      <div style={{ position: 'absolute', bottom: '0', right: '-5%', width: '45vw', height: '45vw', borderRadius: '50%', background: 'radial-gradient(circle,rgba(6,182,212,0.1) 0%,transparent 70%)', filter: 'blur(80px)', animation: 'au2 25s ease-in-out infinite' }} />
      <div style={{ position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(255,255,255,0.016) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.016) 1px,transparent 1px)', backgroundSize: '64px 64px' }} />
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   SKELETON
════════════════════════════════════════════════════════════ */
function Sk({ w = '100%', h = 14, rounded = 6 }) {
  return <div style={{ width: w, height: h, borderRadius: rounded, background: 'rgba(255,255,255,0.05)', animation: 'shimmer 1.5s infinite' }} />;
}

/* ════════════════════════════════════════════════════════════
   TECH CHIP — selectable in left panel
════════════════════════════════════════════════════════════ */
function TechChip({ tech, selected, onClick, compatible }) {
  const [hov, setHov] = useState(false);
  const dimmed = compatible === false && !selected;

  return (
    <motion.button
      layout
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '10px 12px', borderRadius: 12, width: '100%',
        background: selected
          ? tech.bg.replace('0.1)', '0.18)').replace('0.07)', '0.13)')
          : hov ? 'rgba(255,255,255,0.04)' : 'transparent',
        border: `1px solid ${selected ? tech.border : hov ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.04)'}`,
        cursor: 'pointer',
        opacity: dimmed ? 0.4 : 1,
        transition: 'all 0.18s ease',
        boxShadow: selected ? `0 0 18px ${tech.color}22` : 'none',
        textAlign: 'left',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      {/* Selected indicator */}
      {selected && (
        <motion.div
          layoutId={`sel-${tech.id}`}
          style={{
            position: 'absolute', top: 0, left: 0, bottom: 0, width: 2,
            background: tech.color, borderRadius: '2px 0 0 2px',
          }}
          transition={spring}
        />
      )}

      <span style={{ fontSize: 18, flexShrink: 0 }}>{tech.icon}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: selected ? tech.color : '#d0d0e8', whiteSpace: 'nowrap' }}>
            {tech.name}
          </span>
          {tech.version && (
            <span style={{ fontSize: 10, color: '#444458', background: 'rgba(255,255,255,0.05)', padding: '1px 5px', borderRadius: 4, flexShrink: 0 }}>
              v{tech.version}
            </span>
          )}
        </div>
        <p style={{ fontSize: 10, color: '#555568', marginTop: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {tech.description}
        </p>
      </div>
      {selected && <CheckCircle2 size={14} style={{ color: tech.color, flexShrink: 0 }} />}
    </motion.button>
  );
}

/* ════════════════════════════════════════════════════════════
   STACK NODE — visual builder center card
════════════════════════════════════════════════════════════ */
function StackNode({ category, tech, isLast }) {
  const meta = CATEGORY_META[category];
  const [hov, setHov] = useState(false);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.85, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.85, y: -8 }}
        transition={spring}
        onMouseEnter={() => setHov(true)}
        onMouseLeave={() => setHov(false)}
        style={{
          width: '100%',
          background: tech
            ? tech.bg.replace('0.1)', '0.15)').replace('0.07)', '0.1)')
            : 'rgba(255,255,255,0.02)',
          border: `1px solid ${tech ? tech.border : 'rgba(255,255,255,0.06)'}`,
          borderRadius: 16,
          padding: '14px 18px',
          display: 'flex', alignItems: 'center', gap: 14,
          boxShadow: hov && tech ? `0 8px 32px ${tech.color}18, 0 0 0 1px ${tech.border}` : 'none',
          transition: 'box-shadow 0.25s',
          backdropFilter: 'blur(16px)',
          position: 'relative', overflow: 'hidden',
        }}
      >
        {/* Shimmer on hover */}
        {hov && tech && (
          <motion.div
            initial={{ x: '-100%' }}
            animate={{ x: '200%' }}
            transition={{ duration: 0.7, ease: 'easeInOut' }}
            style={{
              position: 'absolute', top: 0, left: 0, bottom: 0, width: '50%',
              background: `linear-gradient(90deg, transparent, ${tech.color}12, transparent)`,
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Category icon */}
        <div style={{
          width: 40, height: 40, borderRadius: 11, flexShrink: 0,
          background: tech ? tech.bg : 'rgba(255,255,255,0.04)',
          border: `1px solid ${tech ? tech.border : 'rgba(255,255,255,0.06)'}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 20,
        }}>
          {tech ? tech.icon : meta.icon}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 10, color: '#555568', fontWeight: 600, marginBottom: 2, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {meta.label}
          </p>
          {tech ? (
            <>
              <p style={{ fontSize: 14, fontWeight: 800, color: tech.color, marginBottom: 2 }}>{tech.name}</p>
              <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {tech.tags.slice(0, 3).map(t => (
                  <span key={t} style={{ fontSize: 9, padding: '2px 6px', borderRadius: 4, background: 'rgba(255,255,255,0.05)', color: '#7878a0', fontWeight: 600 }}>{t}</span>
                ))}
              </div>
            </>
          ) : (
            <p style={{ fontSize: 13, color: '#3a3a54', fontStyle: 'italic' }}>Not selected</p>
          )}
        </div>

        {tech && (
          <div style={{ textAlign: 'right', flexShrink: 0 }}>
            <p style={{ fontSize: 10, color: '#555568' }}>Perf</p>
            <p style={{ fontSize: 16, fontWeight: 800, color: '#fff' }}>{tech.performance}</p>
          </div>
        )}
      </motion.div>

      {/* Connector line */}
      {!isLast && (
        <div style={{ width: 1, height: 16, background: 'linear-gradient(to bottom, rgba(124,110,255,0.4), rgba(124,110,255,0.1))', margin: '2px 0' }} />
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════
   METRIC CARD — right panel
════════════════════════════════════════════════════════════ */
function MetricCard({ label, value, max, color, icon: Icon, description, delay }) {
  const pct = max ? Math.round((value / max) * 100) : value;
  return (
    <motion.div
      initial={{ opacity: 0, x: 16 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] }}
      style={{
        background: 'rgba(13,13,20,0.8)',
        border: '1px solid rgba(255,255,255,0.06)',
        borderRadius: 16, padding: '16px 18px',
        backdropFilter: 'blur(16px)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={13} style={{ color }} />
          </div>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#c0c0d8' }}>{label}</span>
        </div>
        <motion.span
          key={value}
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          style={{ fontSize: 20, fontWeight: 800, color: color ?? '#fff' }}
        >
          {max ? `${pct}` : value}
          {max && <span style={{ fontSize: 11, color: '#555568', fontWeight: 500 }}>/100</span>}
        </motion.span>
      </div>
      <ScoreBar value={max ? pct : Math.min(value, 100)} color={color} />
      <p style={{ fontSize: 11, color: '#555568', marginTop: 8 }}>{description}</p>
    </motion.div>
  );
}

/* ════════════════════════════════════════════════════════════
   STACK FORGE — MAIN
════════════════════════════════════════════════════════════ */
export default function StackForge() {
  const navigate = useNavigate();
  const [selections, setSelections] = useState({});
  const [activeCategory, setActiveCategory] = useState('frontend');
  const [copied, setCopied] = useState(false);

  const select = useCallback((cat, id) => {
    setSelections(prev => ({
      ...prev,
      [cat]: prev[cat] === id ? undefined : id,
    }));
  }, []);

  const reset = () => setSelections({});

  const metrics = useMemo(() => computeStackMetrics(selections), [selections]);
  const selectedCount = Object.values(selections).filter(Boolean).length;

  /* Compatibility filter: for the active category, grey out techs
     incompatible with the currently selected frontend */
  const frontendTech = TECHNOLOGIES.frontend.find(t => t.id === selections.frontend);

  const isCompatible = useCallback((cat, techId) => {
    if (cat === 'frontend' || !frontendTech?.compatibleWith) return true;
    const allowed = frontendTech.compatibleWith[cat];
    if (!allowed) return true;
    return allowed.includes(techId);
  }, [frontendTech]);

  /* Generate prompt from selection */
  const handleGenerate = () => {
    const parts = TECH_CATEGORIES.map(cat => {
      const id = selections[cat];
      if (!id) return null;
      const tech = TECHNOLOGIES[cat]?.find(t => t.id === id);
      return tech ? `${CATEGORY_META[cat].label}: ${tech.name}` : null;
    }).filter(Boolean);

    if (parts.length === 0) {
      return;
    }

    const prompt = `Build a modern web application using the following stack:\n${parts.join('\n')}\n\nGenerate a complete, production-ready project with all necessary boilerplate, configuration files, and a working example.`;
    navigate('/app/studio', { state: { initialPrompt: prompt } });

  };

  /* Copy stack summary */
  const handleCopy = () => {
    const lines = TECH_CATEGORIES.map(cat => {
      const id = selections[cat];
      const tech = TECHNOLOGIES[cat]?.find(t => t.id === id);
      return tech ? `${CATEGORY_META[cat].label}: ${tech.name} ${tech.version ? `v${tech.version}` : ''}`.trim() : null;
    }).filter(Boolean);
    navigator.clipboard.writeText(lines.join('\n'));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      <AuroraBg />

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}
      >
        {/* ── HEADER ──────────────────────────────────── */}
        <div style={{
          padding: '20px 28px 16px',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0,
          background: 'rgba(8,8,14,0.6)', backdropFilter: 'blur(20px)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <motion.div
              animate={{ rotate: [0, 8, -5, 0] }}
              transition={{ duration: 2, repeat: Infinity, repeatDelay: 4 }}
              style={{
                width: 38, height: 38, borderRadius: 11,
                background: 'linear-gradient(135deg,rgba(124,110,255,0.25),rgba(6,182,212,0.15))',
                border: '1px solid rgba(124,110,255,0.3)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <Hammer size={18} style={{ color: '#a090ff' }} />
            </motion.div>
            <div>
              <h1 style={{ fontSize: 18, fontWeight: 800, color: '#fff', marginBottom: 2 }}>
                Stack <span style={{ background: 'linear-gradient(135deg,#7c6eff,#22d3ee)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Forge</span>
              </h1>
              <p style={{ fontSize: 11, color: '#555568' }}>Configure your complete application stack, then generate with AI.</p>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {selectedCount > 0 && (
              <>
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  onClick={handleCopy}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '8px 14px', borderRadius: 10, cursor: 'pointer',
                    background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)',
                    fontSize: 12, fontWeight: 600, color: '#c0c0d8',
                  }}
                >
                  {copied ? <Check size={13} style={{ color: '#22d3a0' }} /> : <Copy size={13} />}
                  {copied ? 'Copied!' : 'Copy Stack'}
                </motion.button>
                <motion.button
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  onClick={reset}
                  style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    padding: '8px 14px', borderRadius: 10, cursor: 'pointer',
                    background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)',
                    fontSize: 12, fontWeight: 600, color: '#7878a0',
                  }}
                >
                  <RotateCcw size={13} /> Reset
                </motion.button>
              </>
            )}
            <motion.button
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleGenerate}
              disabled={selectedCount === 0}
              style={{
                display: 'flex', alignItems: 'center', gap: 8,
                padding: '9px 20px', borderRadius: 12, cursor: selectedCount === 0 ? 'not-allowed' : 'pointer',
                background: selectedCount > 0
                  ? 'linear-gradient(135deg,#7c6eff,#5b4de8)'
                  : 'rgba(255,255,255,0.05)',
                border: 'none',
                color: selectedCount > 0 ? '#fff' : '#3a3a54',
                fontWeight: 700, fontSize: 13,
                boxShadow: selectedCount > 0 ? '0 4px 20px rgba(124,110,255,0.35)' : 'none',
                transition: 'all 0.2s',
              }}
            >
              <Sparkles size={14} />
              Generate App
              {selectedCount > 0 && <span style={{ fontSize: 11, opacity: 0.75 }}>({selectedCount} selected)</span>}
            </motion.button>
          </div>
        </div>

        {/* ── THREE COLUMNS ───────────────────────────── */}
        <div style={{
          flex: 1, overflow: 'hidden',
          display: 'grid',
          gridTemplateColumns: '280px 1fr 280px',
          gap: 0,
        }}>

          {/* ══ LEFT — Category Picker + Tech Chips ═══ */}
          <div style={{
            borderRight: '1px solid rgba(255,255,255,0.05)',
            overflow: 'hidden', display: 'flex', flexDirection: 'column',
          }}>
            {/* Category tabs */}
            <div style={{ padding: '12px 12px 8px', borderBottom: '1px solid rgba(255,255,255,0.04)', flexShrink: 0 }}>
              {TECH_CATEGORIES.map(cat => {
                const meta = CATEGORY_META[cat];
                const selId = selections[cat];
                const selTech = TECHNOLOGIES[cat]?.find(t => t.id === selId);
                const isActive = activeCategory === cat;
                return (
                  <motion.button
                    key={cat}
                    onClick={() => setActiveCategory(cat)}
                    whileTap={{ scale: 0.97 }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 10,
                      width: '100%', padding: '9px 12px', borderRadius: 10,
                      background: isActive ? 'rgba(124,110,255,0.1)' : 'transparent',
                      border: `1px solid ${isActive ? 'rgba(124,110,255,0.2)' : 'transparent'}`,
                      cursor: 'pointer', marginBottom: 3,
                      transition: 'all 0.18s',
                    }}
                  >
                    <span style={{ fontSize: 15 }}>{meta.icon}</span>
                    <div style={{ flex: 1, textAlign: 'left' }}>
                      <p style={{ fontSize: 11, fontWeight: 700, color: isActive ? '#c4b5fd' : '#7878a0' }}>{meta.label}</p>
                      {selTech && (
                        <p style={{ fontSize: 10, color: selTech.color, fontWeight: 600 }}>{selTech.name}</p>
                      )}
                    </div>
                    {selTech
                      ? <CheckCircle2 size={13} style={{ color: selTech.color, flexShrink: 0 }} />
                      : <div style={{ width: 13, height: 13, borderRadius: '50%', border: '1px solid rgba(255,255,255,0.12)', flexShrink: 0 }} />
                    }
                  </motion.button>
                );
              })}
            </div>

            {/* Tech list */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '10px 12px' }}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeCategory}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 10 }}
                  transition={{ duration: 0.22 }}
                  style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
                >
                  {(TECHNOLOGIES[activeCategory] || []).map(tech => (
                    <TechChip
                      key={tech.id}
                      tech={tech}
                      selected={selections[activeCategory] === tech.id}
                      compatible={isCompatible(activeCategory, tech.id)}
                      onClick={() => select(activeCategory, tech.id)}
                    />
                  ))}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* ══ CENTER — Visual Stack Builder ════════ */}
          <div style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
              {/* Title */}
              <div style={{ textAlign: 'center', marginBottom: 24 }}>
                <p style={{ fontSize: 11, fontWeight: 700, color: '#7878a0', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Your Stack</p>
                <p style={{ fontSize: 12, color: '#3a3a54' }}>
                  {selectedCount === 0
                    ? 'Select technologies from the left panel'
                    : `${selectedCount} of ${TECH_CATEGORIES.length} layers configured`}
                </p>
              </div>

              {/* Stack nodes */}
              <div style={{ maxWidth: 480, margin: '0 auto', display: 'flex', flexDirection: 'column' }}>
                <AnimatePresence>
                  {TECH_CATEGORIES.map((cat, i) => {
                    const tech = TECHNOLOGIES[cat]?.find(t => t.id === selections[cat]);
                    return (
                      <StackNode
                        key={cat}
                        category={cat}
                        tech={tech}
                        isLast={i === TECH_CATEGORIES.length - 1}
                      />
                    );
                  })}
                </AnimatePresence>
              </div>

              {/* Compatibility warnings */}
              <AnimatePresence>
                {metrics.warnings.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    style={{
                      maxWidth: 480, margin: '20px auto 0',
                      background: 'rgba(251,191,36,0.07)',
                      border: '1px solid rgba(251,191,36,0.2)',
                      borderRadius: 14, padding: '14px 16px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                      <AlertTriangle size={13} style={{ color: '#fbbf24' }} />
                      <p style={{ fontSize: 12, fontWeight: 700, color: '#fbbf24' }}>Compatibility Warnings</p>
                    </div>
                    {metrics.warnings.map((w, i) => (
                      <p key={i} style={{ fontSize: 11, color: '#c0a050', marginBottom: 4, paddingLeft: 21 }}>• {w}</p>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Stack summary chip row */}
              {selectedCount > 0 && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  style={{ maxWidth: 480, margin: '20px auto 0', display: 'flex', flexWrap: 'wrap', gap: 6 }}
                >
                  {TECH_CATEGORIES.map(cat => {
                    const tech = TECHNOLOGIES[cat]?.find(t => t.id === selections[cat]);
                    if (!tech) return null;
                    return (
                      <span key={cat} style={{
                        fontSize: 10, padding: '4px 10px', borderRadius: 999,
                        background: tech.bg, border: `1px solid ${tech.border}`,
                        color: tech.color, fontWeight: 700,
                      }}>
                        {tech.icon} {tech.name}
                      </span>
                    );
                  })}
                </motion.div>
              )}

              {/* Empty state */}
              {selectedCount === 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  style={{
                    maxWidth: 380, margin: '32px auto 0',
                    textAlign: 'center', padding: '32px 24px',
                    background: 'rgba(255,255,255,0.02)',
                    border: '1px dashed rgba(255,255,255,0.07)',
                    borderRadius: 20,
                  }}
                >
                  <motion.div
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                    style={{ fontSize: 40, marginBottom: 14 }}
                  >
                    🔧
                  </motion.div>
                  <p style={{ fontSize: 14, fontWeight: 700, color: '#fff', marginBottom: 8 }}>Build your stack</p>
                  <p style={{ fontSize: 12, color: '#555568', lineHeight: 1.6 }}>
                    Select a technology for each layer to see your stack visualised here.
                  </p>
                </motion.div>
              )}
            </div>
          </div>

          {/* ══ RIGHT — Metrics Panel ════════════════ */}
          <div style={{
            borderLeft: '1px solid rgba(255,255,255,0.05)',
            overflow: 'hidden', display: 'flex', flexDirection: 'column',
          }}>
            <div style={{ flex: 1, overflowY: 'auto', padding: '18px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>

              <p style={{ fontSize: 11, fontWeight: 700, color: '#555568', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 2 }}>
                Stack Metrics
              </p>

              {/* Metrics cards */}
              <AnimatePresence mode="wait">
                {selectedCount > 0 ? (
                  <motion.div key="metrics" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <MetricCard
                      label="Compatibility"
                      value={metrics.compatibility}
                      max={100}
                      color={metrics.compatibility >= 80 ? '#22d3a0' : metrics.compatibility >= 50 ? '#fbbf24' : '#f87171'}
                      icon={CheckCircle2}
                      description={
                        metrics.compatibility === 100 ? 'All layers work perfectly together.'
                        : metrics.compatibility >= 80 ? 'Minor compatibility considerations.'
                        : 'Some technologies may conflict — check warnings.'
                      }
                      delay={0}
                    />
                    <MetricCard
                      label="Est. Performance"
                      value={metrics.performance}
                      max={100}
                      color="#60a5fa"
                      icon={Zap}
                      description="Average raw performance across all stack layers."
                      delay={0.05}
                    />
                    <MetricCard
                      label="Est. Complexity"
                      value={metrics.complexity}
                      max={100}
                      color={metrics.complexity <= 35 ? '#22d3a0' : metrics.complexity <= 65 ? '#fbbf24' : '#f87171'}
                      icon={Brain}
                      description={
                        metrics.complexity <= 35 ? 'Beginner-friendly stack.'
                        : metrics.complexity <= 65 ? 'Intermediate complexity — good for teams.'
                        : 'High complexity — best for senior engineers.'
                      }
                      delay={0.1}
                    />
                    <MetricCard
                      label="Est. Monthly Cost"
                      value={metrics.monthlyCost === 0 ? 0 : metrics.monthlyCost}
                      max={150}
                      color="#a78bfa"
                      icon={DollarSign}
                      description={
                        metrics.monthlyCost === 0
                          ? 'Entire stack is free / open-source.'
                          : `~$${metrics.monthlyCost}/mo for managed services. Self-hosting may reduce this.`
                      }
                      delay={0.15}
                    />

                    {/* Tech detail rows */}
                    <div style={{
                      background: 'rgba(13,13,20,0.7)',
                      border: '1px solid rgba(255,255,255,0.05)',
                      borderRadius: 14, padding: '14px 16px',
                      backdropFilter: 'blur(16px)',
                    }}>
                      <p style={{ fontSize: 11, fontWeight: 700, color: '#555568', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Layer Breakdown</p>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {TECH_CATEGORIES.map(cat => {
                          const tech = TECHNOLOGIES[cat]?.find(t => t.id === selections[cat]);
                          const meta = CATEGORY_META[cat];
                          return (
                            <div key={cat} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontSize: 12 }}>{meta.icon}</span>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <p style={{ fontSize: 10, color: '#444458', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{meta.label}</p>
                                <p style={{ fontSize: 12, fontWeight: 700, color: tech ? tech.color : '#2a2a3e' }}>{tech ? tech.name : '—'}</p>
                              </div>
                              {tech && (
                                <div style={{ textAlign: 'right' }}>
                                  <p style={{ fontSize: 10, color: '#444458' }}>Perf</p>
                                  <p style={{ fontSize: 12, fontWeight: 800, color: '#fff' }}>{tech.performance}</p>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Generate CTA */}
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      onClick={handleGenerate}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                        padding: '12px', borderRadius: 13, cursor: 'pointer',
                        background: 'linear-gradient(135deg,#7c6eff,#5b4de8)',
                        border: 'none', color: '#fff', fontWeight: 700, fontSize: 13,
                        boxShadow: '0 4px 20px rgba(124,110,255,0.35)',
                        width: '100%',
                      }}
                    >
                      <Sparkles size={14} /> Generate with AI
                    </motion.button>
                  </motion.div>
                ) : (
                  <motion.div
                    key="empty-metrics"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
                  >
                    {/* Skeleton placeholders */}
                    {[1,2,3,4].map(i => (
                      <div key={i} style={{ background: 'rgba(13,13,20,0.7)', border: '1px solid rgba(255,255,255,0.04)', borderRadius: 16, padding: '16px 18px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 12 }}>
                          <Sk w={90} h={12} />
                          <Sk w={40} h={20} rounded={4} />
                        </div>
                        <Sk h={6} rounded={99} />
                        <div style={{ marginTop: 10 }}><Sk w="80%" h={10} /></div>
                      </div>
                    ))}
                    <div style={{ textAlign: 'center', padding: '8px 0' }}>
                      <p style={{ fontSize: 11, color: '#3a3a54' }}>Select technologies to see metrics</p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </motion.div>
    </>
  );
}
