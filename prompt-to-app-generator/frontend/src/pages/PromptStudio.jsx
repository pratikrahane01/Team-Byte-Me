import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Send, Sparkles, Code2, Layout, GitMerge, Settings2, Download, Save } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useAppContext } from '../context/AppContext';
import ChatPanel from '../components/studio/ChatPanel';
import CodeEditor from '../components/studio/CodeEditor';
import LivePreview from '../components/studio/LivePreview';
import ComponentBreakdown from '../components/studio/ComponentBreakdown';
import { downloadAppJsx, downloadProjectAsZip } from '../services/downloadProject';

class StudioErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("[StudioErrorBoundary] Component crashed!");
    console.error("[StudioErrorBoundary] Route:", window.location.pathname);
    console.error("[StudioErrorBoundary] Stack Trace:", error.stack);
    console.error("[StudioErrorBoundary] Component Stack:", errorInfo.componentStack);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center justify-center h-full text-center p-8" style={{ background: '#0a0a10' }}>
          <div className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6" style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.2)' }}>
            <span style={{ fontSize: 24 }}>⚠️</span>
          </div>
          <h3 className="text-xl font-bold text-white mb-2">Something went wrong</h3>
          <p className="text-sm mb-6" style={{ color: '#a0a0b0', maxWidth: 400 }}>
            The preview crashed unexpectedly.
            <br />
            {this.state.error?.message}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="btn-primary"
          >
            Reload Studio
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const TABS = [
  { key: 'preview',   label: 'Preview',        icon: Layout },
  { key: 'code',      label: 'Code',            icon: Code2 },
  { key: 'breakdown', label: 'Component Tree',  icon: GitMerge },
];

/* ── Empty state ─────────────────────────────────────────── */
function EmptyState() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
      <div className="relative w-20 h-20 mb-8">
        <div
          className="absolute inset-0 rounded-full animate-ping"
          style={{ background: 'rgba(124,110,255,0.1)', animationDuration: '2s' }}
        />
        <div
          className="absolute inset-2 rounded-full"
          style={{ background: 'rgba(124,110,255,0.08)', border: '1px solid rgba(124,110,255,0.2)' }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #7c6eff, #5b4de8)' }}
          >
            <Sparkles size={20} className="text-white" />
          </div>
        </div>
      </div>
      <h2 className="text-xl font-bold text-white mb-3">Ready to generate</h2>
      <p className="text-sm max-w-xs leading-relaxed" style={{ color: '#7878a0' }}>
        Describe your application in the panel on the left and our AI will build it instantly.
      </p>
      <div className="mt-8 grid grid-cols-1 gap-2 w-full max-w-xs">
        {['SaaS analytics dashboard', 'E-commerce product page', 'Team collaboration tool'].map(ex => (
          <div
            key={ex}
            className="px-4 py-2.5 rounded-xl text-sm text-left"
            style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.06)',
              color: '#666680',
            }}
          >
            <span style={{ color: 'var(--color-accent)', marginRight: 8 }}>→</span>{ex}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ── Generating overlay ──────────────────────────────────── */
function GeneratingOverlay({ status }) {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      style={{ background: 'rgba(5,5,8,0.92)', backdropFilter: 'blur(12px)' }}
    >
      <div className="relative w-16 h-16 mb-6">
        <div
          className="absolute inset-0 rounded-full"
          style={{
            border: '2px solid rgba(124,110,255,0.15)',
            borderTopColor: 'var(--color-accent)',
            animation: 'spin 1s linear infinite',
          }}
        />
        <div
          className="absolute inset-3 rounded-full flex items-center justify-center"
          style={{ background: 'rgba(124,110,255,0.1)' }}
        >
          <Sparkles size={16} style={{ color: 'var(--color-accent)' }} />
        </div>
      </div>
      <h2 className="text-lg font-bold text-white mb-2">Generating Application</h2>
      <p className="text-sm" style={{ color: '#7878a0' }}>{status || 'Writing React components…'}</p>
      <div className="flex items-center gap-2 mt-6">
        {['Parsing prompt', 'Writing components', 'Styling UI', 'Finalizing'].map((step, i) => (
          <div key={step} className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full"
              style={{ background: 'var(--color-accent)', animation: `pulse 1.5s ease-in-out ${i * 0.3}s infinite` }}
            />
            {i < 3 && <div className="w-8 h-px" style={{ background: 'rgba(124,110,255,0.2)' }} />}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════
   MAIN PROMPT STUDIO
══════════════════════════════════════════════════════════ */
export default function PromptStudio() {
  const [activeTab, setActiveTab]       = useState('preview');
  const [previewMode, setPreviewMode]   = useState('normal'); // 'normal' | 'expanded' | 'fullscreen'
  const lastModeRef                     = useRef('normal');   // remembers mode before fullscreen
  const { currentApp, isGenerating, generationStatus } = useAppContext();

  /* ── Stable mode setter ─────────────────────────────────── */
  const changeMode = useCallback((mode) => {
    if (mode !== 'fullscreen') lastModeRef.current = mode;
    setPreviewMode(mode);
    // Always switch to preview tab when expanding/fullscreening
    if (mode !== 'normal') setActiveTab('preview');
  }, []);

  /* ── Keyboard shortcuts ─────────────────────────────────── */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && previewMode === 'fullscreen') {
        changeMode(lastModeRef.current);
      }
      if (e.ctrlKey && e.shiftKey && (e.key === 'Enter' || e.key === 'F')) {
        e.preventDefault();
        changeMode('fullscreen');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewMode, changeMode]);

  /* ── Export helpers ─────────────────────────────────────── */
  const handleExportJsx = () => {
    if (!currentApp) return;
    downloadAppJsx(currentApp);
    toast.success('App.jsx downloaded!');
  };

  const handleExportZip = async () => {
    if (!currentApp) return;
    const toastId = toast.loading('Packaging ZIP…');
    await downloadProjectAsZip(currentApp);
    toast.success('ZIP downloaded!', { id: toastId });
  };

  /* ── Derived ────────────────────────────────────────────── */
  const chatPanelVisible = previewMode === 'normal';
  const chatPanelWidth   = previewMode === 'normal' ? 320 : 0;

  /* ── Preview content (shared between normal + fullscreen) ─ */
  const previewContent = (
    <div className="h-full">
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 6 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -6 }}
          transition={{ duration: 0.18 }}
          className="h-full"
        >
          {activeTab === 'preview' && (
            <LivePreview
              app={currentApp}
              previewMode={previewMode}
              onPreviewModeChange={changeMode}
            />
          )}
          {activeTab === 'code'      && <CodeEditor app={currentApp} />}
          {activeTab === 'breakdown' && <ComponentBreakdown app={currentApp} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );

  return (
    <div className="flex h-full overflow-hidden">

      {/* ── Left: Chat Panel (collapses on expand/fullscreen) ── */}
      <motion.div
        animate={{ width: chatPanelWidth, opacity: chatPanelVisible ? 1 : 0 }}
        transition={{ type: 'spring', stiffness: 320, damping: 32 }}
        className="flex-shrink-0 overflow-hidden"
        style={{ minWidth: 0 }}
      >
        <div style={{ width: 320 }}>
          <ChatPanel />
        </div>
      </motion.div>

      {/* ── Right: Workspace ─────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0" style={{ background: '#060609' }}>

        {/* Workspace header */}
        <div
          className="h-14 flex items-center justify-between px-4 flex-shrink-0"
          style={{
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            background: 'rgba(8,8,14,0.8)',
          }}
        >
          {/* Tabs — double-click Preview to maximize */}
          <div className="flex items-center gap-1">
            {TABS.map(tab => (
              <button
                key={tab.key}
                id={`tab-${tab.key}`}
                onClick={() => setActiveTab(tab.key)}
                onDoubleClick={() => tab.key === 'preview' && changeMode(previewMode === 'expanded' ? 'normal' : 'expanded')}
                className="relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all select-none"
                title={tab.key === 'preview' ? 'Double-click to expand' : undefined}
                style={{
                  color: activeTab === tab.key ? '#e8e8f0' : '#555568',
                  background: activeTab === tab.key ? 'rgba(124,110,255,0.1)' : 'transparent',
                }}
              >
                <tab.icon size={14} style={{ color: activeTab === tab.key ? 'var(--color-accent)' : undefined }} />
                {tab.label}
                {activeTab === tab.key && (
                  <motion.div
                    layoutId="tab-indicator"
                    className="absolute inset-0 rounded-lg"
                    style={{
                      background: 'rgba(124,110,255,0.08)',
                      border: '1px solid rgba(124,110,255,0.2)',
                    }}
                  />
                )}
              </button>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {currentApp && (
              <>
                <button
                  id="export-jsx-btn"
                  onClick={handleExportJsx}
                  className="btn-secondary"
                  style={{ padding: '6px 12px', fontSize: '0.8125rem' }}
                >
                  <Download size={13} /> App.jsx
                </button>
                <button
                  id="export-zip-btn"
                  onClick={handleExportZip}
                  className="btn-secondary"
                  style={{ padding: '6px 12px', fontSize: '0.8125rem' }}
                >
                  <Download size={13} /> ZIP
                </button>
              </>
            )}
            <button
              onClick={() => toast('Studio settings', { icon: '⚙️' })}
              className="btn-ghost"
              style={{ padding: '7px', color: '#555568' }}
            >
              <Settings2 size={15} />
            </button>
          </div>
        </div>

        {/* Content area */}
        <div className="flex-1 overflow-hidden relative">
          {!currentApp && !isGenerating ? (
            <EmptyState />
          ) : isGenerating ? (
            <GeneratingOverlay status={generationStatus} />
          ) : previewMode === 'fullscreen' ? (
            /* Placeholder keeps the layout intact while fullscreen overlay is active */
            <div className="h-full flex items-center justify-center" style={{ color: '#333344', fontSize: 13 }}>
              Preview in fullscreen
            </div>
          ) : (
            <StudioErrorBoundary>
              {previewContent}
            </StudioErrorBoundary>
          )}
        </div>
      </div>

      {/* ══ Fullscreen Overlay ════════════════════════════════ */}
      <AnimatePresence>
        {previewMode === 'fullscreen' && currentApp && (
          <motion.div
            key="fullscreen-overlay"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="fixed inset-0 flex flex-col"
            style={{ background: '#060609', zIndex: 9999 }}
          >
            {/* Fullscreen header: tabs + exit */}
            <div
              className="h-12 flex items-center justify-between px-4 flex-shrink-0"
              style={{
                borderBottom: '1px solid rgba(255,255,255,0.05)',
                background: 'rgba(6,6,9,0.95)',
                backdropFilter: 'blur(20px)',
              }}
            >
              {/* Tabs */}
              <div className="flex items-center gap-1">
                {TABS.map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className="relative flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all"
                    style={{
                      color: activeTab === tab.key ? '#e8e8f0' : '#444456',
                      background: activeTab === tab.key ? 'rgba(124,110,255,0.1)' : 'transparent',
                    }}
                  >
                    <tab.icon size={13} style={{ color: activeTab === tab.key ? 'var(--color-accent)' : undefined }} />
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Exit fullscreen button */}
              <motion.button
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.15 }}
                onClick={() => changeMode(lastModeRef.current)}
                whileHover={{ scale: 1.04, boxShadow: '0 0 18px rgba(124,110,255,0.35)' }}
                whileTap={{ scale: 0.96 }}
                id="exit-fullscreen-btn"
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold"
                style={{
                  background: 'rgba(124,110,255,0.12)',
                  border: '1px solid rgba(124,110,255,0.28)',
                  color: '#a090ff',
                  backdropFilter: 'blur(12px)',
                  cursor: 'pointer',
                }}
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M8 3v3a2 2 0 0 1-2 2H3"/><path d="M21 8h-3a2 2 0 0 1-2-2V3"/>
                  <path d="M3 16h3a2 2 0 0 1 2 2v3"/><path d="M16 21v-3a2 2 0 0 1 2-2h3"/>
                </svg>
                Exit Fullscreen
                <kbd
                  className="text-xs rounded px-1.5 py-0.5"
                  style={{ background: 'rgba(255,255,255,0.06)', color: '#666680', fontFamily: 'monospace', fontSize: 10 }}
                >
                  ESC
                </kbd>
              </motion.button>
            </div>

            {/* Full-screen content */}
            <div className="flex-1 overflow-hidden relative">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab + '-fs'}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.15 }}
                  className="h-full"
                >
                  {activeTab === 'preview' && (
                    <LivePreview
                      app={currentApp}
                      previewMode={previewMode}
                      onPreviewModeChange={changeMode}
                    />
                  )}
                  {activeTab === 'code'      && <CodeEditor app={currentApp} />}
                  {activeTab === 'breakdown' && <ComponentBreakdown app={currentApp} />}
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
