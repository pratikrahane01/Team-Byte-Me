import React, { useState, useEffect, useRef } from 'react';
import {
  Search, Sparkles, ArrowRight, Star, Zap, Clock,
  LayoutTemplate, ChevronRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api } from '../services/api';

/* ── Colour maps ─────────────────────────────────────────── */
const CAT_STYLE = {
  Technology:      { bg: 'rgba(6,182,212,0.12)',   color: '#22d3ee',  border: 'rgba(6,182,212,0.25)'   },
  Personal:        { bg: 'rgba(244,63,94,0.12)',    color: '#fb7185',  border: 'rgba(244,63,94,0.25)'   },
  'Food & Beverage':{ bg: 'rgba(245,158,11,0.12)', color: '#fbbf24',  border: 'rgba(245,158,11,0.25)'  },
  Commerce:        { bg: 'rgba(34,197,94,0.12)',    color: '#4ade80',  border: 'rgba(34,197,94,0.25)'   },
  Business:        { bg: 'rgba(148,163,184,0.1)',   color: '#94a3b8',  border: 'rgba(148,163,184,0.2)'  },
  Health:          { bg: 'rgba(132,204,22,0.12)',   color: '#a3e635',  border: 'rgba(132,204,22,0.25)'  },
  Events:          { bg: 'rgba(239,68,68,0.12)',    color: '#f87171',  border: 'rgba(239,68,68,0.25)'   },
  Analytics:       { bg: 'rgba(99,102,241,0.12)',   color: '#818cf8',  border: 'rgba(99,102,241,0.25)'  },
  Marketing:       { bg: 'rgba(124,110,255,0.12)',  color: '#a78bfa',  border: 'rgba(124,110,255,0.25)' },
};

const DIFF_STYLE = {
  Beginner:     { color: '#4ade80', bg: 'rgba(34,197,94,0.1)'   },
  Intermediate: { color: '#fbbf24', bg: 'rgba(245,158,11,0.1)'  },
  Advanced:     { color: '#f87171', bg: 'rgba(239,68,68,0.1)'   },
};

/* ── Image preview with hover-scroll ───────────────────────
   Same JS-driven CSS transition approach as ProjectCard —
   scrolls down then back up while hovered.                   */
function PreviewScroller({ isHovered, children }) {
  const wrapperRef  = useRef(null);
  const containerRef = useRef(null);
  const cancelRef   = useRef(false);

  useEffect(() => {
    const el        = wrapperRef.current;
    const container = containerRef.current;
    if (!el || !container) return;

    if (!isHovered) {
      cancelRef.current = true;
      el.style.transition = 'transform 0.5s cubic-bezier(0.4,0,0.2,1)';
      el.style.transform  = 'translateY(0) scale(1)';
      return;
    }

    cancelRef.current = false;

    /* Measure scroll distance after brief mount */
    const img = el.querySelector('img');
    const measure = () => {
      const imgH  = img ? img.naturalHeight * (img.offsetWidth / img.naturalWidth) : 0;
      const contH = container.offsetHeight;
      return Math.max(0, imgH - contH);
    };

    el.style.transition = 'none';
    el.style.transform  = 'translateY(0) scale(1.03)';

    const sleep = ms => new Promise(r => { const id = setTimeout(r, ms); el._t = id; });

    const run = async () => {
      await sleep(80);
      if (cancelRef.current) return;

      while (!cancelRef.current) {
        const dist = measure();
        if (dist <= 0) { await sleep(400); continue; }

        el.style.transition = 'transform 8s cubic-bezier(0.45,0,0.55,1)';
        el.style.transform  = `translateY(-${dist}px) scale(1.03)`;
        await sleep(8000);
        if (cancelRef.current) break;

        el.style.transition = 'none';
        await sleep(800);
        if (cancelRef.current) break;

        el.style.transition = 'transform 8s cubic-bezier(0.45,0,0.55,1)';
        el.style.transform  = 'translateY(0) scale(1.03)';
        await sleep(8000);
        if (cancelRef.current) break;

        el.style.transition = 'none';
        await sleep(800);
      }
    };

    run();
    return () => { cancelRef.current = true; clearTimeout(el._t); };
  }, [isHovered]);

  return (
    <div ref={containerRef} style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
      <div
        ref={wrapperRef}
        style={{
          width: '100%',
          willChange: 'transform',
          transform: 'translateY(0) scale(1)',
          backfaceVisibility: 'hidden',
          WebkitBackfaceVisibility: 'hidden',
        }}
      >
        {children}
      </div>
    </div>
  );
}

/* ── Skeleton card ───────────────────────────────────────── */
function TemplateSkeleton() {
  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: 'rgba(13,13,20,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}
    >
      {/* Preview area skeleton */}
      <div className="w-full animate-pulse" style={{ aspectRatio: '16/10', background: 'rgba(255,255,255,0.04)' }}>
        <div
          style={{
            height: '100%',
            background: 'linear-gradient(110deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.06) 50%, rgba(255,255,255,0.03) 100%)',
            backgroundSize: '200% 100%',
            animation: 'shimmer 1.6s infinite',
          }}
        />
      </div>
      {/* Body skeleton */}
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-2">
          <div className="h-5 w-20 rounded-full skeleton" />
          <div className="h-5 w-16 rounded-full skeleton" />
        </div>
        <div className="h-5 w-3/4 rounded skeleton" />
        <div className="space-y-1.5">
          <div className="h-3.5 w-full rounded skeleton" />
          <div className="h-3.5 w-5/6 rounded skeleton" />
        </div>
        <div className="flex gap-1.5 pt-1">
          <div className="h-5 w-12 rounded-full skeleton" />
          <div className="h-5 w-16 rounded-full skeleton" />
          <div className="h-5 w-10 rounded-full skeleton" />
        </div>
        <div className="h-10 rounded-xl skeleton mt-2" />
      </div>
    </div>
  );
}

/* ── Template Card ───────────────────────────────────────── */
function TemplateCard({ template, onUse, index }) {
  const [hovered, setHovered]     = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgError, setImgError]   = useState(false);
  const [animKey, setAnimKey]     = useState(0);

  const cat  = CAT_STYLE[template.category]   || CAT_STYLE.Marketing;
  const diff = DIFF_STYLE[template.difficulty] || DIFF_STYLE.Beginner;

  const handleEnter = () => { setAnimKey(k => k + 1); setHovered(true); };

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: index * 0.05, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col rounded-2xl overflow-hidden"
      style={{
        background: 'rgba(13,13,20,0.75)',
        border: `1px solid ${hovered ? 'rgba(124,110,255,0.45)' : 'rgba(255,255,255,0.06)'}`,
        boxShadow: hovered
          ? '0 20px 60px rgba(124,110,255,0.18), 0 0 0 1px rgba(124,110,255,0.1)'
          : '0 4px 24px rgba(0,0,0,0.3)',
        transform: hovered ? 'translateY(-6px)' : 'translateY(0)',
        transition: 'border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease',
      }}
      onMouseEnter={handleEnter}
      onMouseLeave={() => setHovered(false)}
    >
      {/* ── PREVIEW AREA ── */}
      <div
        style={{
          width: '100%',
          aspectRatio: '16/10',
          position: 'relative',
          overflow: 'hidden',
          background: '#07070e',
          flexShrink: 0,
        }}
      >
        {/* Skeleton shimmer until image loads */}
        {!imgLoaded && !imgError && (
          <div
            style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(110deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.07) 50%, rgba(255,255,255,0.03) 100%)',
              backgroundSize: '200% 100%',
              animation: 'shimmer 1.6s infinite',
            }}
          />
        )}

        {/* Gradient fallback if no image */}
        {imgError && (
          <div
            style={{
              position: 'absolute', inset: 0,
              background: `linear-gradient(135deg, ${gradientFor(template.color)})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: 56, height: 56, borderRadius: 14,
                background: 'rgba(255,255,255,0.15)',
                border: '1px solid rgba(255,255,255,0.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                backdropFilter: 'blur(8px)',
              }}
            >
              <LayoutTemplate size={24} style={{ color: '#fff' }} />
            </div>
          </div>
        )}

        {/* Preview image with scroll animation */}
        {!imgError && template.preview_url && (
          <PreviewScroller key={animKey} isHovered={hovered}>
            <img
              src={template.preview_url}
              alt={`${template.name} preview`}
              draggable={false}
              onLoad={() => setImgLoaded(true)}
              onError={() => setImgError(true)}
              style={{
                width: '100%',
                display: 'block',
                verticalAlign: 'top',
                imageRendering: '-webkit-optimize-contrast',
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                opacity: imgLoaded ? 1 : 0,
                transition: 'opacity 0.4s ease',
              }}
            />
          </PreviewScroller>
        )}

        {/* Neon top glow on hover */}
        <div
          style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: 2,
            pointerEvents: 'none',
            background: 'linear-gradient(90deg, transparent, rgba(124,110,255,0.9), transparent)',
            opacity: hovered ? 1 : 0,
            transition: 'opacity 0.3s ease',
          }}
        />

        {/* Bottom fade gradient for smooth content blend */}
        <div
          style={{
            position: 'absolute', bottom: 0, left: 0, right: 0, height: 40,
            background: 'linear-gradient(to top, rgba(13,13,20,0.6), transparent)',
            pointerEvents: 'none',
          }}
        />

        {/* "Use Template" overlay button — appears on hover */}
        <AnimatePresence>
          {hovered && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 4 }}
              transition={{ duration: 0.18 }}
              style={{
                position: 'absolute',
                bottom: 12, left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 10,
              }}
            >
              <button
                id={`use-template-preview-${template.id}`}
                onClick={() => onUse(template)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: 'linear-gradient(135deg, #7c6eff, #5b4de8)',
                  border: 'none',
                  borderRadius: 10,
                  padding: '8px 18px',
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: 'pointer',
                  boxShadow: '0 8px 24px rgba(124,110,255,0.45)',
                  whiteSpace: 'nowrap',
                }}
              >
                <Sparkles size={13} />
                Use Template
                <ArrowRight size={13} />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ── CARD BODY ── */}
      <div className="p-4 flex flex-col flex-1">
        {/* Category + Difficulty badges */}
        <div className="flex items-center gap-2 mb-2.5 flex-wrap">
          <span
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 4,
              fontSize: 10, fontWeight: 700, letterSpacing: '0.03em',
              padding: '3px 8px', borderRadius: 999,
              background: cat.bg, color: cat.color, border: `1px solid ${cat.border}`,
            }}
          >
            {template.category}
          </span>
          <span
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 3,
              fontSize: 10, fontWeight: 600,
              padding: '3px 8px', borderRadius: 999,
              background: diff.bg, color: diff.color,
            }}
          >
            <Zap size={8} />
            {template.difficulty}
          </span>
        </div>

        {/* Name */}
        <h3
          className="text-sm font-bold mb-1.5"
          style={{
            color: hovered ? '#d4caff' : '#fff',
            transition: 'color 0.2s ease',
          }}
        >
          {template.name}
        </h3>

        {/* Description */}
        <p
          className="text-xs leading-relaxed flex-1 mb-3"
          style={{ color: '#666680', lineHeight: 1.6 }}
        >
          {template.desc}
        </p>

        {/* Tags */}
        {template.tags && template.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-3">
            {template.tags.slice(0, 4).map(tag => (
              <span
                key={tag}
                style={{
                  fontSize: 10, fontWeight: 500, color: '#555568',
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(255,255,255,0.07)',
                  padding: '2px 7px', borderRadius: 999,
                }}
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {/* Use Template button */}
        <button
          id={`use-template-${template.id}`}
          onClick={() => onUse(template)}
          style={{
            width: '100%', display: 'flex', alignItems: 'center',
            justifyContent: 'center', gap: 6,
            padding: '10px 16px', borderRadius: 12,
            fontSize: 13, fontWeight: 700,
            cursor: 'pointer',
            background: hovered
              ? 'linear-gradient(135deg, #7c6eff, #5b4de8)'
              : 'rgba(255,255,255,0.04)',
            border: `1px solid ${hovered ? 'transparent' : 'rgba(255,255,255,0.08)'}`,
            color: hovered ? '#fff' : '#666680',
            boxShadow: hovered ? '0 6px 20px rgba(124,110,255,0.35)' : 'none',
            transition: 'all 0.22s ease',
          }}
        >
          <Sparkles size={13} />
          Use Template
          {hovered && <ArrowRight size={13} />}
        </button>
      </div>
    </motion.div>
  );
}

/* ── Gradient fallback helper ────────────────────────────── */
function gradientFor(colorClass = '') {
  const map = {
    'from-violet-600 to-indigo-600': '#7c3aed, #4338ca',
    'from-cyan-500 to-blue-600':     '#06b6d4, #2563eb',
    'from-rose-500 to-pink-600':     '#f43f5e, #db2777',
    'from-amber-500 to-orange-600':  '#f59e0b, #ea580c',
    'from-emerald-500 to-green-600': '#10b981, #16a34a',
    'from-slate-600 to-gray-700':    '#475569, #374151',
    'from-lime-500 to-green-600':    '#84cc16, #16a34a',
    'from-sky-500 to-blue-600':      '#0ea5e9, #2563eb',
    'from-red-500 to-rose-600':      '#ef4444, #e11d48',
    'from-blue-600 to-violet-600':   '#2563eb, #7c3aed',
  };
  return map[colorClass] || '#7c6eff, #5b4de8';
}

/* ── Category filter chip ────────────────────────────────── */
function FilterChip({ label, active, onClick, count }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: '6px 14px', borderRadius: 999,
        fontSize: 12, fontWeight: 600,
        cursor: 'pointer',
        background: active ? 'linear-gradient(135deg, #7c6eff, #5b4de8)' : 'rgba(255,255,255,0.04)',
        border: `1px solid ${active ? 'transparent' : 'rgba(255,255,255,0.08)'}`,
        color: active ? '#fff' : '#888899',
        boxShadow: active ? '0 4px 14px rgba(124,110,255,0.3)' : 'none',
        transition: 'all 0.2s ease',
        whiteSpace: 'nowrap',
      }}
    >
      {label}
      {count !== undefined && (
        <span
          style={{
            fontSize: 10, fontWeight: 700, padding: '1px 5px',
            borderRadius: 999,
            background: active ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.08)',
            color: active ? '#fff' : '#555568',
          }}
        >
          {count}
        </span>
      )}
    </button>
  );
}

/* ── Main ────────────────────────────────────────────────── */
export default function Templates() {
  const navigate = useNavigate();
  const [templates, setTemplates]           = useState([]);
  const [loading, setLoading]               = useState(true);
  const [query, setQuery]                   = useState('');
  const [activeCategory, setActiveCategory] = useState('All');

  useEffect(() => {
    (async () => {
      try {
        const data = await api.getTemplates();
        setTemplates(data);
      } catch {
        toast.error('Failed to load templates');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  /* Build category list with counts */
  const categoryCounts = templates.reduce((acc, t) => {
    acc[t.category] = (acc[t.category] || 0) + 1;
    return acc;
  }, {});
  const categories = ['All', ...Object.keys(categoryCounts).sort()];

  /* Filter */
  const filtered = templates.filter(t => {
    const q = query.toLowerCase();
    const matchesQ = !q
      || t.name.toLowerCase().includes(q)
      || t.desc?.toLowerCase().includes(q)
      || t.category?.toLowerCase().includes(q)
      || t.tags?.some(tag => tag.includes(q));
    const matchesCat = activeCategory === 'All' || t.category === activeCategory;
    return matchesQ && matchesCat;
  });

  /* Handle template selection */
  const handleUse = (template) => {
    toast.success(`Loading "${template.name}"…`, { icon: '✨' });
    navigate('/app/studio', {
      state: {
        templatePrompt: template.prompt,
        templateName:   template.name,
      },
    });
  };

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* ── PAGE HEADER ── */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22,1,0.36,1] }}
        className="mb-10"
      >
        {/* Top row: title + search */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5 mb-6">
          <div>
            <div className="flex items-center gap-2.5 mb-2">
              <div
                style={{
                  width: 32, height: 32, borderRadius: 8,
                  background: 'linear-gradient(135deg, #7c6eff, #5b4de8)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                <LayoutTemplate size={16} style={{ color: '#fff' }} />
              </div>
              <h1 className="text-2xl font-bold text-white">Starter Templates</h1>
            </div>
            <p className="text-sm" style={{ color: '#7878a0', maxWidth: 480 }}>
              Professionally designed templates — hover to preview, click to generate instantly.
              Each template is crafted to give you a production-ready starting point.
            </p>
          </div>

          {/* Search box */}
          <div
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '10px 14px',
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.08)',
              borderRadius: 14, width: 260, flexShrink: 0,
            }}
          >
            <Search size={14} style={{ color: '#555568', flexShrink: 0 }} />
            <input
              id="template-search"
              type="text"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search templates, tags…"
              style={{
                background: 'transparent', border: 'none', outline: 'none',
                color: '#e8e8f0', fontSize: 13, width: '100%',
              }}
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                style={{ color: '#555568', lineHeight: 1, fontSize: 16, cursor: 'pointer', background: 'none', border: 'none' }}
              >
                ×
              </button>
            )}
          </div>
        </div>

        {/* ── CATEGORY FILTER PILLS ── */}
        {!loading && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.18 }}
            style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}
          >
            <FilterChip
              label="All"
              active={activeCategory === 'All'}
              count={templates.length}
              onClick={() => setActiveCategory('All')}
            />
            {categories.slice(1).map(cat => (
              <FilterChip
                key={cat}
                label={cat}
                active={activeCategory === cat}
                count={categoryCounts[cat]}
                onClick={() => setActiveCategory(cat)}
              />
            ))}
          </motion.div>
        )}
      </motion.div>

      {/* ── RESULTS COUNT ── */}
      {!loading && query && (
        <p style={{ fontSize: 13, color: '#555568', marginBottom: 20 }}>
          {filtered.length} result{filtered.length !== 1 ? 's' : ''} for
          {' '}<strong style={{ color: '#a090ff' }}>"{query}"</strong>
        </p>
      )}

      {/* ── TEMPLATE GRID ── */}
      {loading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 20,
          }}
        >
          {[1,2,3,4,5,6].map(i => <TemplateSkeleton key={i} />)}
        </div>
      ) : filtered.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: 20,
          }}
        >
          {filtered.map((t, i) => (
            <TemplateCard
              key={t.id}
              template={t}
              onUse={handleUse}
              index={i}
            />
          ))}
        </div>
      ) : (
        /* ── EMPTY STATE ── */
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-24 text-center"
        >
          <div
            style={{
              width: 64, height: 64, borderRadius: 18,
              background: 'rgba(124,110,255,0.08)',
              border: '1px solid rgba(124,110,255,0.15)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: 16,
            }}
          >
            <LayoutTemplate size={24} style={{ color: '#7c6eff' }} />
          </div>
          <h3 className="text-base font-bold text-white mb-2">No templates found</h3>
          <p style={{ fontSize: 13, color: '#7878a0', maxWidth: 280, marginBottom: 20 }}>
            Try a different keyword or category filter.
          </p>
          <button
            onClick={() => { setQuery(''); setActiveCategory('All'); }}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 6,
              padding: '9px 18px', borderRadius: 12,
              background: 'rgba(124,110,255,0.12)',
              border: '1px solid rgba(124,110,255,0.25)',
              color: '#a090ff', fontSize: 13, fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <ChevronRight size={14} /> Clear filters
          </button>
        </motion.div>
      )}

      {/* ── FOOTER NOTE ── */}
      {!loading && filtered.length > 0 && (
        <p style={{ fontSize: 12, color: '#3a3a54', textAlign: 'center', marginTop: 32 }}>
          Showing {filtered.length} of {templates.length} template{templates.length !== 1 ? 's' : ''}
          {' '}· Hover over a card to preview · Click "Use Template" to generate instantly
        </p>
      )}
    </div>
  );
}
