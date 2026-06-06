import React, { useState, useRef, useEffect } from 'react';
import {
  Folder, Download, Trash2, Search, Plus, Clock,
  Eye, Edit2, FileJson, Archive, X, Upload, CheckCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../context/AppContext';
import { api } from '../services/api';
import { downloadProjectAsZip, downloadProjectJson } from '../services/downloadProject';

const STATUS_STYLES = {
  Active:   { bg: 'rgba(34,211,160,0.1)',  color: '#22d3a0', border: 'rgba(34,211,160,0.2)'  },
  Draft:    { bg: 'rgba(251,191,36,0.1)',  color: '#fbbf24', border: 'rgba(251,191,36,0.2)'  },
  Archived: { bg: 'rgba(255,255,255,0.05)', color: '#7878a0', border: 'rgba(255,255,255,0.1)' },
};

/* ── Delete Confirm Modal ──────────────────────────────── */
function DeleteConfirm({ project, onConfirm, onCancel }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)' }}
      onClick={onCancel}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        transition={{ duration: 0.18 }}
        className="rounded-2xl p-6 w-full max-w-sm"
        style={{
          background: 'rgba(13,13,20,0.98)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.8)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4"
          style={{ background: 'rgba(248,113,113,0.12)', border: '1px solid rgba(248,113,113,0.25)' }}
        >
          <Trash2 size={20} style={{ color: '#f87171' }} />
        </div>
        <h3 className="text-base font-bold text-white text-center mb-2">Delete Project?</h3>
        <p className="text-sm text-center mb-6" style={{ color: '#7878a0' }}>
          <strong className="text-white">"{project.name}"</strong> will be permanently removed.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="btn-secondary flex-1" style={{ justifyContent: 'center' }}>
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold transition-all"
            style={{ background: 'rgba(248,113,113,0.15)', border: '1px solid rgba(248,113,113,0.3)', color: '#f87171' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(248,113,113,0.25)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(248,113,113,0.15)'; }}
          >
            Delete
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── Preview Modal (source code) ───────────────────────── */
function PreviewModal({ project, onClose }) {
  const code = project?.previewData?.components?.['App.jsx'] || '';
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(12px)' }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.94, opacity: 0 }}
        transition={{ duration: 0.2 }}
        className="rounded-2xl w-full max-w-2xl"
        style={{
          background: 'rgba(10,10,18,0.98)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.9)',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
          <div>
            <h3 className="text-base font-bold text-white">{project.name}</h3>
            <p className="text-xs mt-0.5" style={{ color: '#555568' }}>App.jsx source code preview</p>
          </div>
          <button onClick={onClose} className="btn-ghost" style={{ padding: '6px', color: '#555568' }}>
            <X size={16} />
          </button>
        </div>
        <pre
          className="flex-1 overflow-auto p-5 text-xs leading-relaxed"
          style={{ color: '#a0a0c0', fontFamily: 'monospace', whiteSpace: 'pre-wrap', wordBreak: 'break-all' }}
        >
          {code || '// No source code available for this project.'}
        </pre>
      </motion.div>
    </motion.div>
  );
}

/* ── Import Modal ──────────────────────────────────────── */
function ImportModal({ onClose, onImported }) {
  const fileRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [importing, setImporting] = useState(false);

  const handleFile = (f) => {
    if (f && f.name.endsWith('.json')) setSelectedFile(f);
    else toast.error('Please select a .json BuildiX project file');
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const handleImport = async () => {
    if (!selectedFile) return;
    setImporting(true);
    try {
      const result = await api.importProject(selectedFile);
      toast.success(`"${result.name}" imported successfully!`);
      onImported();
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Import failed');
    } finally {
      setImporting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.92, opacity: 0 }}
        transition={{ duration: 0.18 }}
        className="rounded-2xl p-6 w-full max-w-md"
        style={{
          background: 'rgba(13,13,20,0.98)',
          border: '1px solid rgba(255,255,255,0.08)',
          boxShadow: '0 32px 80px rgba(0,0,0,0.8)',
        }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-bold text-white">Import Project</h3>
          <button onClick={onClose} className="btn-ghost" style={{ padding: '5px', color: '#555568' }}>
            <X size={15} />
          </button>
        </div>

        <div
          className="rounded-xl p-8 text-center transition-all cursor-pointer mb-4"
          style={{
            border: `2px dashed ${dragging ? 'var(--color-accent)' : selectedFile ? '#22d3a0' : 'rgba(255,255,255,0.12)'}`,
            background: dragging ? 'rgba(124,110,255,0.06)' : selectedFile ? 'rgba(34,211,160,0.04)' : 'rgba(255,255,255,0.02)',
          }}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
        >
          {selectedFile ? (
            <>
              <CheckCircle size={28} className="mx-auto mb-3" style={{ color: '#22d3a0' }} />
              <p className="text-sm font-semibold text-white">{selectedFile.name}</p>
              <p className="text-xs mt-1" style={{ color: '#555568' }}>
                {(selectedFile.size / 1024).toFixed(1)} KB — Ready to import
              </p>
            </>
          ) : (
            <>
              <Upload size={28} className="mx-auto mb-3" style={{ color: '#555568' }} />
              <p className="text-sm font-semibold text-white mb-1">Drop your project file here</p>
              <p className="text-xs" style={{ color: '#555568' }}>or click to browse · .json files only</p>
            </>
          )}
        </div>

        <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={e => handleFile(e.target.files[0])} />

        <p className="text-xs mb-4" style={{ color: '#555568' }}>
          Upload a BuildiX project export (.json) file. You can download one from any existing project.
        </p>

        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1" style={{ justifyContent: 'center' }}>Cancel</button>
          <button
            onClick={handleImport}
            disabled={!selectedFile || importing}
            className="btn-primary flex-1"
            style={{ justifyContent: 'center', opacity: !selectedFile ? 0.5 : 1 }}
          >
            {importing ? 'Importing…' : 'Import Project'}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ── Download Menu ─────────────────────────────────────── */
function DownloadMenu({ project, onClose }) {
  const handleZip = async () => {
    if (!project.previewData) { toast.error('Project data not loaded. Try again.'); return; }
    toast.loading('Packaging ZIP…', { id: 'dl' });
    await downloadProjectAsZip(project.previewData);
    toast.success('Downloaded!', { id: 'dl' });
    onClose();
  };

  const handleJson = () => {
    if (!project.previewData) { toast.error('Project data not loaded. Try again.'); return; }
    downloadProjectJson(project.previewData);
    toast.success('Project JSON downloaded!');
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.92, y: 6 }}
      transition={{ duration: 0.12 }}
      className="absolute right-0 bottom-full mb-2 rounded-xl overflow-hidden z-20"
      style={{
        background: 'rgba(18,18,28,0.98)',
        border: '1px solid rgba(255,255,255,0.1)',
        boxShadow: '0 16px 40px rgba(0,0,0,0.6)',
        minWidth: 180,
      }}
      onClick={e => e.stopPropagation()}
    >
      <button
        onClick={handleZip}
        className="flex items-center gap-2.5 w-full px-4 py-3 text-sm text-left transition-colors"
        style={{ color: '#c8c8d8' }}
        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
      >
        <Archive size={14} style={{ color: 'var(--color-accent)' }} />
        Download as ZIP
      </button>
      <button
        onClick={handleJson}
        className="flex items-center gap-2.5 w-full px-4 py-3 text-sm text-left transition-colors"
        style={{ color: '#c8c8d8', borderTop: '1px solid rgba(255,255,255,0.05)' }}
        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
      >
        <FileJson size={14} style={{ color: '#fbbf24' }} />
        Export as JSON
      </button>
    </motion.div>
  );
}

/* ── Preview Scroller — JS-driven bidirectional CSS transition ── */
/*
  Why JS instead of CSS keyframes?
  CSS custom properties inside keyframes can be unreliable (browsers
  snapshot them at animation-start, ignoring runtime changes).
  This component drives the animation with setTimeout + CSS transitions,
  giving us exact pixel control, real pauses, and reliable bidirectionality.

  Cycle:  Top → (10s ease-in-out) → Bottom → 1s pause
        → (10s ease-in-out) → Top → 1s pause → repeat
*/
function PreviewScroller({ isHovered, scrollDist, children }) {
  const wrapperRef = useRef(null);
  const cancelRef  = useRef(false);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;

    /* ── HOVER OFF: snap back to top ── */
    if (!isHovered) {
      cancelRef.current = true;
      el.style.transition = 'transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)';
      el.style.transform  = 'translateY(0)';
      return;
    }

    /* ── HOVER ON: start bidirectional loop ── */
    cancelRef.current = false;
    const dist = scrollDist > 0 ? scrollDist : 0;

    /* Start from top with no transition (instant reset) */
    el.style.transition = 'none';
    el.style.transform  = 'translateY(0)';

    const delay = (ms) =>
      new Promise((resolve) => {
        const id = setTimeout(resolve, ms);
        /* store timer id so we can break early if needed */
        el._scrollTimer = id;
      });

    const run = async () => {
      /* One frame delay so the browser paints the reset first */
      await delay(60);
      if (cancelRef.current) return;

      while (!cancelRef.current) {
        if (dist <= 0) {
          /* No scrollable content — just wait and retry */
          await delay(500);
          continue;
        }

        /* ── Scroll DOWN ── */
        el.style.transition = 'transform 10s cubic-bezier(0.45, 0, 0.55, 1)';
        el.style.transform  = `translateY(-${dist}px)`;
        await delay(10000);
        if (cancelRef.current) break;

        /* ── Pause at bottom ── */
        el.style.transition = 'none';
        await delay(1000);
        if (cancelRef.current) break;

        /* ── Scroll UP ── */
        el.style.transition = 'transform 10s cubic-bezier(0.45, 0, 0.55, 1)';
        el.style.transform  = 'translateY(0)';
        await delay(10000);
        if (cancelRef.current) break;

        /* ── Pause at top ── */
        el.style.transition = 'none';
        await delay(1000);
      }
    };

    run();

    return () => {
      cancelRef.current = true;
      clearTimeout(el._scrollTimer);
    };
  }, [isHovered, scrollDist]);

  return (
    <div
      ref={wrapperRef}
      style={{
        width: '100%',
        willChange: 'transform',
        transform: 'translateY(0)',
        backfaceVisibility: 'hidden',
        WebkitBackfaceVisibility: 'hidden',
      }}
    >
      {children}
    </div>
  );
}

/* ── Project Card ──────────────────────────────── */
function ProjectCard({ project, onOpen, onPreview, onDownload, onDelete, openDownloadMenu, projectDataCache, setOpenDownloadMenu }) {
  const [isHovered, setIsHovered] = useState(false);
  const [animationKey, setAnimationKey] = useState(0);
  const [scrollDist, setScrollDist]     = useState(0);
  const containerRef = useRef(null);
  const imgRef       = useRef(null);
  const st = STATUS_STYLES[project.status] || STATUS_STYLES.Archived;

  /* On image load: measure exact scroll distance in pixels */
  const handleImageLoad = () => {
    if (!imgRef.current || !containerRef.current) return;
    const img       = imgRef.current;
    const container = containerRef.current;
    const renderedH = img.naturalHeight * (img.offsetWidth / img.naturalWidth);
    const dist      = Math.max(0, renderedH - container.offsetHeight);
    setScrollDist(dist);
  };

  const handleMouseEnter = () => {
    setAnimationKey(k => k + 1); /* force PreviewScroller remount → clean restart */
    setIsHovered(true);
  };

  return (
    <div
      className="rounded-2xl overflow-hidden flex flex-col"
      style={{
        background: 'rgba(13,13,20,0.7)',
        border: `1px solid ${isHovered ? 'rgba(124,110,255,0.45)' : 'rgba(255,255,255,0.06)'}`,
        boxShadow: isHovered
          ? '0 16px 48px rgba(124,110,255,0.2), 0 0 0 1px rgba(124,110,255,0.08)'
          : '0 4px 20px rgba(0,0,0,0.3)',
        transition: 'border-color 0.25s ease, box-shadow 0.25s ease, transform 0.25s ease',
        transform: isHovered ? 'translateY(-5px)' : 'translateY(0)',
      }}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* ── PREVIEW AREA — completely unobstructed ── */}
      <div
        ref={containerRef}
        style={{
          width: '100%',
          aspectRatio: '16/10',
          position: 'relative',
          overflow: 'hidden',
          background: '#07070e',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          flexShrink: 0,
        }}
      >
        {project.thumbnail ? (
          /* Clip container — keeps image inside the aspect-ratio box */
          <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
            {/*
              key=animationKey remounts PreviewScroller on every hover-enter,
              guaranteeing the loop always starts fresh from the top.
            */}
            <PreviewScroller
              key={animationKey}
              isHovered={isHovered}
              scrollDist={scrollDist}
            >
              <img
                ref={imgRef}
                src={project.thumbnail}
                alt={project.name}
                draggable={false}
                onLoad={handleImageLoad}
                style={{
                  width: '100%',
                  display: 'block',
                  verticalAlign: 'top',
                  imageRendering: '-webkit-optimize-contrast',
                  backfaceVisibility: 'hidden',
                  WebkitBackfaceVisibility: 'hidden',
                }}
              />
            </PreviewScroller>
          </div>
        ) : (
          /* No-preview placeholder */
          <div
            style={{
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              background: '#0a0a0f',
            }}
          >
            <div
              style={{
                width: 48, height: 48, borderRadius: 12,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 8,
                background: 'rgba(124,110,255,0.08)',
                border: '1px solid rgba(124,110,255,0.15)',
              }}
            >
              <Folder size={20} style={{ color: 'var(--color-accent)' }} />
            </div>
            <span style={{ fontSize: 12, color: '#555568', fontWeight: 500 }}>No Preview</span>
          </div>
        )}

        <div
          style={{
            position: 'absolute', top: 0, left: 0, right: 0, height: 2,
            pointerEvents: 'none',
            background: 'linear-gradient(90deg, transparent 0%, rgba(124,110,255,0.85) 50%, transparent 100%)',
            opacity: isHovered ? 1 : 0,
            transition: 'opacity 0.3s ease',
          }}
        />
      </div>

      {/* ── INFO ── */}
      <div
        className="px-4 pt-3 pb-2 cursor-pointer"
        onClick={() => onOpen(project)}
        style={{ flex: '1 0 auto' }}
      >
        <div className="flex items-start justify-between gap-2 mb-1.5">
          <h3
            className="text-sm font-bold truncate"
            style={{
              color: isHovered ? '#c4bcff' : '#ffffff',
              transition: 'color 0.2s ease',
            }}
          >
            {project.name}
          </h3>
          <span
            className="badge flex-shrink-0"
            style={{
              background: st.bg,
              color: st.color,
              border: `1px solid ${st.border}`,
              fontSize: '10px',
              padding: '3px 8px',
            }}
          >
            {project.status}
          </span>
        </div>
        <div className="flex items-center text-xs" style={{ color: '#555568' }}>
          <Clock size={11} className="mr-1.5" />
          Modified {project.date}
        </div>
      </div>

      {/* ── ACTION BUTTONS — always below info, never on preview ── */}
      <div
        className="px-4 pb-4 pt-2 flex items-center gap-2"
        style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}
      >
        {/* Edit / Open in Studio */}
        <button
          id={`edit-project-${project.id}`}
          onClick={() => onOpen(project)}
          title="Open in Studio"
          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all"
          style={{ background: 'rgba(124,110,255,0.1)', border: '1px solid rgba(124,110,255,0.2)', color: '#a090ff' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(124,110,255,0.22)'; e.currentTarget.style.borderColor = 'rgba(124,110,255,0.45)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(124,110,255,0.1)'; e.currentTarget.style.borderColor = 'rgba(124,110,255,0.2)'; }}
        >
          <Edit2 size={12} /> Edit
        </button>

        {/* View Source Code */}
        <button
          id={`preview-project-${project.id}`}
          onClick={() => onPreview(project)}
          title="View Source Code"
          className="flex items-center justify-center rounded-xl transition-all"
          style={{ width: 36, height: 36, flexShrink: 0, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#888899' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.12)'; e.currentTarget.style.color = '#fff'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; e.currentTarget.style.color = '#888899'; }}
        >
          <Eye size={14} />
        </button>

        {/* Download (with dropdown) */}
        <div className="relative" style={{ flexShrink: 0 }}>
          <button
            id={`download-project-${project.id}`}
            onClick={e => { e.stopPropagation(); onDownload(project); }}
            title="Download Project"
            className="flex items-center justify-center rounded-xl transition-all"
            style={{ width: 36, height: 36, background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.2)', color: '#fbbf24' }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(251,191,36,0.2)'; e.currentTarget.style.borderColor = 'rgba(251,191,36,0.45)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(251,191,36,0.08)'; e.currentTarget.style.borderColor = 'rgba(251,191,36,0.2)'; }}
          >
            <Download size={14} />
          </button>
          <AnimatePresence>
            {openDownloadMenu === project.id && (
              <DownloadMenu
                project={{ ...project, previewData: projectDataCache[project.id] }}
                onClose={() => setOpenDownloadMenu(null)}
              />
            )}
          </AnimatePresence>
        </div>

        {/* Delete */}
        <button
          id={`delete-project-${project.id}`}
          onClick={() => onDelete(project)}
          title="Delete Project"
          className="flex items-center justify-center rounded-xl transition-all"
          style={{ width: 36, height: 36, flexShrink: 0, background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.2)', color: '#f87171' }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(248,113,113,0.22)'; e.currentTarget.style.borderColor = 'rgba(248,113,113,0.45)'; }}
          onMouseLeave={e => { e.currentTarget.style.background = 'rgba(248,113,113,0.08)'; e.currentTarget.style.borderColor = 'rgba(248,113,113,0.2)'; }}
        >
          <Trash2 size={14} />
        </button>
      </div>
    </div>
  );
}

/* ── Main ───────────────────────────────────────────────── */
export default function ProjectManagement() {
  const { projects, deleteProject, loadProjectById, loadProjects } = useAppContext();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [deletingProject, setDeletingProject] = useState(null);
  const [previewProject, setPreviewProject] = useState(null);
  const [showImport, setShowImport] = useState(false);
  const [openDownloadMenu, setOpenDownloadMenu] = useState(null);
  const [projectDataCache, setProjectDataCache] = useState({});

  const filtered = projects.filter(p =>
    !query || p.name.toLowerCase().includes(query.toLowerCase())
  );

  const ensureProjectData = async (project) => {
    if (projectDataCache[project.id]) {
      return { ...project, previewData: projectDataCache[project.id] };
    }
    try {
      const result = await api.getProjectById(project.id);
      const data = result.data;
      setProjectDataCache(prev => ({ ...prev, [project.id]: data }));
      return { ...project, previewData: data };
    } catch {
      return project;
    }
  };

  const handleOpen = async (project) => {
    toast.loading('Opening project…', { id: 'open' });
    try {
      await loadProjectById(project.id);
      toast.success(`Opened "${project.name}"`, { id: 'open' });
      navigate('/app/studio');
    } catch {
      toast.error('Failed to open project', { id: 'open' });
    }
  };

  const handlePreview = async (project) => {
    toast.loading('Loading preview…', { id: 'preview' });
    const withData = await ensureProjectData(project);
    toast.dismiss('preview');
    setPreviewProject(withData);
  };

  const handleDownload = async (project) => {
    const withData = await ensureProjectData(project);
    setOpenDownloadMenu(prev => prev === project.id ? null : project.id);
    setProjectDataCache(prev => ({ ...prev, [project.id]: withData.previewData }));
  };

  const handleConfirmDelete = async () => {
    if (!deletingProject) return;
    const name = deletingProject.name;
    try {
      await deleteProject(deletingProject.id);
      toast.success(`"${name}" deleted`);
    } catch {
      toast.error('Failed to delete project');
    } finally {
      setDeletingProject(null);
    }
  };

  React.useEffect(() => {
    const handler = () => setOpenDownloadMenu(null);
    if (openDownloadMenu) document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, [openDownloadMenu]);

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8"
      >
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Projects</h1>
          <p className="text-sm" style={{ color: '#7878a0' }}>
            Manage, preview, export, and organise your generated applications.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', width: 220 }}
          >
            <Search size={13} style={{ color: '#555568', flexShrink: 0 }} />
            <input
              id="project-search"
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Search projects…"
              className="bg-transparent border-none outline-none text-sm w-full"
              style={{ color: '#e8e8f0' }}
            />
          </div>
          <button
            id="import-project-btn"
            onClick={() => setShowImport(true)}
            className="btn-primary"
            style={{ padding: '9px 16px' }}
          >
            <Plus size={15} /> Import
          </button>
        </div>
      </motion.div>

      {/* Project Grid */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className={filtered.length > 0 ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6' : ''}
      >
        {filtered.length > 0 ? (
          <>
            {filtered.map((project, i) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.04, type: 'spring', stiffness: 300, damping: 25 }}
              >
                <ProjectCard
                  project={project}
                  onOpen={handleOpen}
                  onPreview={handlePreview}
                  onDownload={handleDownload}
                  onDelete={setDeletingProject}
                  openDownloadMenu={openDownloadMenu}
                  projectDataCache={projectDataCache}
                  setOpenDownloadMenu={setOpenDownloadMenu}
                />
              </motion.div>
            ))}
          </>
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-center w-full col-span-full">
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 mx-auto"
              style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
            >
              <Folder size={22} style={{ color: '#3a3a54' }} />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">
              {query ? 'No projects match' : 'No projects yet'}
            </h3>
            <p className="text-sm mx-auto" style={{ color: '#7878a0', maxWidth: 280 }}>
              {query
                ? `No project named "${query}" found.`
                : 'Generate your first app from Prompt Studio to see it here.'}
            </p>
          </div>
        )}
      </motion.div>

      {filtered.length > 0 && (
        <p className="mt-4 text-xs text-right" style={{ color: '#3a3a54' }}>
          Showing {filtered.length} of {projects.length} project{projects.length !== 1 ? 's' : ''}
        </p>
      )}

      {/* Modals */}
      <AnimatePresence>
        {deletingProject && (
          <DeleteConfirm
            project={deletingProject}
            onConfirm={handleConfirmDelete}
            onCancel={() => setDeletingProject(null)}
          />
        )}
        {previewProject && (
          <PreviewModal
            project={previewProject}
            onClose={() => setPreviewProject(null)}
          />
        )}
        {showImport && (
          <ImportModal
            onClose={() => setShowImport(false)}
            onImported={loadProjects}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
