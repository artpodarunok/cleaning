import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CloudUpload,
  Download,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  LogIn,
  Palette,
  Sparkles,
  Trash2,
  Type,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { useAuth } from '../contexts/AuthContext';
import { STUDIO_BRAND_SWATCHES, SVG_TEMPLATES } from '../data/neatifyData';
import {
  applyLayerTransformsToSvg,
  downloadSvgFile,
  extractSvgMetadata,
  replaceSvgColor,
  sanitizeSvg,
  updateSvgTextNode,
} from '../lib/studioSvgUtils';

interface GraphicsStudioViewProps {
  onBackHome: () => void;
}

interface SavedSvgProject {
  id: string;
  title: string;
  prompt: string;
  aspectRatio: '1:1' | '4:3' | '16:9' | '3:4';
  sourceType: 'template' | 'generated';
  svgMarkup: string;
  hiddenLayerIds: string[];
  layerOrder: string[];
}

type InspectorTab = 'layers' | 'text' | 'colors';

function makeProjectId(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  return 'svg_' + Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function GraphicsStudioView({ onBackHome }: GraphicsStudioViewProps) {
  const { user, authReady, signingIn, signIn } = useAuth();

  const initialTemplate = SVG_TEMPLATES[0];
  const initialMeta = useMemo(
    () => extractSvgMetadata(initialTemplate.svg, []),
    [initialTemplate.svg]
  );

  const [projectId, setProjectId] = useState<string | null>(null);
  const [title, setTitle] = useState(initialTemplate.title);
  const [prompt, setPrompt] = useState(initialTemplate.prompt);
  const [aspectRatio, setAspectRatio] = useState<'1:1' | '4:3' | '16:9' | '3:4'>(
    initialTemplate.aspectRatio
  );
  const [sourceType, setSourceType] = useState<'template' | 'generated'>('template');
  const [rawSvg, setRawSvg] = useState(initialTemplate.svg);
  const [layerOrder, setLayerOrder] = useState<string[]>(
    initialMeta.layers.map((l) => l.id)
  );
  const [hiddenLayerIds, setHiddenLayerIds] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<InspectorTab>('layers');
  const [selectedColor, setSelectedColor] = useState<string>('');

  const [generating, setGenerating] = useState(false);
  const [generateError, setGenerateError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedProjects, setSavedProjects] = useState<SavedSvgProject[]>([]);
  const [loadingSaved, setLoadingSaved] = useState(false);

  const metadata = useMemo(
    () => extractSvgMetadata(rawSvg, hiddenLayerIds),
    [rawSvg, hiddenLayerIds]
  );

  const orderedLayers = useMemo(() => {
    const map = new Map(metadata.layers.map((l) => [l.id, l]));
    const result = layerOrder
      .map((id) => map.get(id))
      .filter((l): l is NonNullable<typeof l> => Boolean(l));
    metadata.layers.forEach((l) => {
      if (!layerOrder.includes(l.id)) result.push(l);
    });
    return result;
  }, [metadata.layers, layerOrder]);

  const renderedSvg = useMemo(
    () => applyLayerTransformsToSvg(rawSvg, layerOrder, hiddenLayerIds, false),
    [rawSvg, layerOrder, hiddenLayerIds]
  );

  useEffect(() => {
    if (!selectedColor && metadata.colors.length > 0) {
      setSelectedColor(metadata.colors[0].color);
    }
  }, [metadata.colors, selectedColor]);

  // Load saved Firestore projects for verified signed-in user
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setSavedProjects([]);
      return;
    }
    const uid = user.uid;
    let cancelled = false;
    setLoadingSaved(true);

    (async () => {
      try {
        const q = query(
          collection(db, 'svgProjects'),
          where('ownerId', '==', uid),
          limit(25)
        );
        const snap = await getDocs(q);
        if (cancelled) return;
        const rows: SavedSvgProject[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: String(data.title || 'Untitled'),
            prompt: String(data.prompt || ''),
            aspectRatio: (data.aspectRatio || '1:1') as SavedSvgProject['aspectRatio'],
            sourceType: (data.sourceType || 'template') as SavedSvgProject['sourceType'],
            svgMarkup: String(data.svgMarkup || ''),
            hiddenLayerIds: Array.isArray(data.hiddenLayerIds) ? data.hiddenLayerIds : [],
            layerOrder: Array.isArray(data.layerOrder) ? data.layerOrder : [],
          };
        });
        setSavedProjects(rows);
      } catch (err) {
        try {
          handleFirestoreError(err, OperationType.LIST, 'svgProjects');
        } catch {
          // ignore after logging
        }
      } finally {
        if (!cancelled) setLoadingSaved(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  const loadTemplate = (templateId: string) => {
    const tpl = SVG_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    const meta = extractSvgMetadata(tpl.svg, []);
    setProjectId(null);
    setTitle(tpl.title);
    setPrompt(tpl.prompt);
    setAspectRatio(tpl.aspectRatio);
    setSourceType('template');
    setRawSvg(tpl.svg);
    setLayerOrder(meta.layers.map((l) => l.id));
    setHiddenLayerIds([]);
    setSelectedColor(meta.colors[0]?.color || '');
    setGenerateError(null);
    setSaveStatus(null);
  };

  const loadSavedProject = (proj: SavedSvgProject) => {
    const meta = extractSvgMetadata(proj.svgMarkup, proj.hiddenLayerIds);
    setProjectId(proj.id);
    setTitle(proj.title);
    setPrompt(proj.prompt);
    setAspectRatio(proj.aspectRatio);
    setSourceType(proj.sourceType);
    setRawSvg(proj.svgMarkup);
    setLayerOrder(
      proj.layerOrder.length > 0 ? proj.layerOrder : meta.layers.map((l) => l.id)
    );
    setHiddenLayerIds(proj.hiddenLayerIds);
    setSelectedColor(meta.colors[0]?.color || '');
    setGenerateError(null);
    setSaveStatus(null);
  };

  const hostedAiDisabled = import.meta.env.VITE_DCL_DISABLE_HOSTED_AI === '1';

  const handleGenerate = async () => {
    if (hostedAiDisabled) return;
    const cleanPrompt = prompt.trim();
    if (cleanPrompt.length < 4) {
      setGenerateError('Enter at least 4 characters describing the graphic you want to create.');
      return;
    }
    setGenerating(true);
    setGenerateError(null);
    setSaveStatus(null);
    try {
      const response = await fetch('/api/studio/generate-svg', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: cleanPrompt, aspectRatio }),
      });
      const data = await response.json();
      if (!response.ok) {
        setGenerateError(data.error || `Generation failed (HTTP ${response.status}).`);
        return;
      }
      const cleanSvg = sanitizeSvg(String(data.svg || ''));
      const meta = extractSvgMetadata(cleanSvg, []);
      if (meta.sanitizedSvg.length < 20) {
        setGenerateError('The returned SVG could not be parsed cleanly.');
        return;
      }
      setProjectId(null);
      setTitle(cleanPrompt.slice(0, 48));
      setSourceType('generated');
      setRawSvg(meta.sanitizedSvg);
      setLayerOrder(meta.layers.map((l) => l.id));
      setHiddenLayerIds([]);
      setSelectedColor(meta.colors[0]?.color || '');
      setActiveTab('layers');
    } catch (err) {
      setGenerateError(
        err instanceof Error ? err.message : 'Unable to reach the SVG generation server.'
      );
    } finally {
      setGenerating(false);
    }
  };

  const toggleLayerVisibility = (id: string) => {
    setHiddenLayerIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const moveLayer = (id: string, direction: 'up' | 'down') => {
    // Higher index renders on top in SVG DOM order
    setLayerOrder((prev) => {
      const current = prev.length > 0 ? [...prev] : metadata.layers.map((l) => l.id);
      const idx = current.indexOf(id);
      if (idx === -1) return current;
      const swapIdx = direction === 'up' ? idx + 1 : idx - 1;
      if (swapIdx < 0 || swapIdx >= current.length) return current;
      const next = [...current];
      [next[idx], next[swapIdx]] = [next[swapIdx], next[idx]];
      return next;
    });
  };

  const handleTextChange = (index: number, value: string) => {
    setRawSvg((prev) => updateSvgTextNode(prev, index, value));
  };

  const handleColorReplace = (newHex: string) => {
    if (!selectedColor) return;
    setRawSvg((prev) => replaceSvgColor(prev, selectedColor, newHex));
    setSelectedColor(newHex.toUpperCase());
  };

  const handleExportSvg = () => {
    const finalSvg = applyLayerTransformsToSvg(rawSvg, layerOrder, hiddenLayerIds, true);
    downloadSvgFile(finalSvg, title || 'dcl-house-cleaning-graphic');
  };

  const handleSaveCloud = async () => {
    if (!user || !user.emailVerified) {
      await signIn();
      return;
    }
    setSaving(true);
    setSaveStatus(null);
    const id = projectId || makeProjectId();
    const safeTitle = (title.trim() || 'DCL House Cleaning Graphic').slice(0, 80);
    const safePrompt = prompt.trim().slice(0, 600);
    const safeSvg = rawSvg.slice(0, 250000);
    const safeOrder = layerOrder.slice(0, 40);
    const safeHidden = hiddenLayerIds.slice(0, 40);
    const path = `svgProjects/${id}`;

    try {
      const ref = doc(db, 'svgProjects', id);
      const existingMatch = savedProjects.find((p) => p.id === id);
      if (!existingMatch) {
        await setDoc(ref, {
          ownerId: user.uid,
          title: safeTitle,
          prompt: safePrompt,
          aspectRatio,
          sourceType,
          svgMarkup: safeSvg,
          hiddenLayerIds: safeHidden,
          layerOrder: safeOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        const { getDoc, updateDoc } = await import('firebase/firestore');
        const snap = await getDoc(ref);
        if (snap.exists()) {
          await updateDoc(ref, {
            title: safeTitle,
            prompt: safePrompt,
            aspectRatio,
            sourceType,
            svgMarkup: safeSvg,
            hiddenLayerIds: safeHidden,
            layerOrder: safeOrder,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(ref, {
            ownerId: user.uid,
            title: safeTitle,
            prompt: safePrompt,
            aspectRatio,
            sourceType,
            svgMarkup: safeSvg,
            hiddenLayerIds: safeHidden,
            layerOrder: safeOrder,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      setProjectId(id);
      setSavedProjects((prev) => {
        const updated: SavedSvgProject = {
          id,
          title: safeTitle,
          prompt: safePrompt,
          aspectRatio,
          sourceType,
          svgMarkup: safeSvg,
          hiddenLayerIds: safeHidden,
          layerOrder: safeOrder,
        };
        const rest = prev.filter((p) => p.id !== id);
        return [updated, ...rest];
      });
      setSaveStatus('Saved to your DCL House Cleaning Services account.');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, path);
      } catch {
        setSaveStatus('Unable to save right now. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProject = async (id: string) => {
    if (!user) return;
    try {
      await deleteDoc(doc(db, 'svgProjects', id));
      setSavedProjects((prev) => prev.filter((p) => p.id !== id));
      if (projectId === id) setProjectId(null);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, `svgProjects/${id}`);
      } catch {
        setSaveStatus('Unable to delete project.');
      }
    }
  };

  return (
    <main className="min-h-screen bg-[#E6F3E3] pt-28 pb-16 px-4 md:px-10 lg:px-12">
      <div className="max-w-[1380px] mx-auto">
        {/* Top Studio Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <button
              type="button"
              onClick={onBackHome}
              className="focus-dark inline-flex items-center gap-2 text-sm font-medium text-[#003A26] hover:underline mb-2 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to 3D Site
            </button>
            <h1 className="font-display font-medium text-3xl sm:text-4xl text-[#0B1E1B]">
              Brand Graphics{' '}
              <span className="font-editorial text-[#007942] text-4xl sm:text-5xl">
                Studio
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value.slice(0, 80))}
              aria-label="Project title"
              placeholder="Project title"
              className="h-11 px-4 rounded-xl bg-white border border-[#0B1E1B]/12 text-sm font-medium text-[#0B1E1B] w-48 sm:w-56 focus:border-[#003A26] outline-none"
            />
            <button
              type="button"
              onClick={() => void handleSaveCloud()}
              disabled={saving || signingIn}
              className="focus-dark h-11 px-4 rounded-xl bg-[#003A26] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#004c32] disabled:opacity-65 transition-colors whitespace-nowrap cursor-pointer"
            >
              {user ? (
                saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CloudUpload className="w-4 h-4" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              {user ? (saving ? 'Saving...' : 'Save to Cloud') : 'Sign in to Save'}
            </button>
            <button
              type="button"
              onClick={handleExportSvg}
              className="focus-dark h-11 px-4 rounded-xl bg-white border border-[#003A26]/20 text-[#003A26] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#0B1E1B] hover:text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Export .svg
            </button>
          </div>
        </div>

        {saveStatus && (
          <div className="mb-5 inline-flex items-center gap-2 text-xs font-medium text-[#003A26] bg-white border border-[#06A054]/30 rounded-xl px-3.5 py-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#06A054]" />
            {saveStatus}
          </div>
        )}

        {/* 3-Column Studio Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left: Prompt Composer, Starter Templates & Saved Cloud Projects */}
          <aside className="lg:col-span-3 space-y-5">
            <div className="bg-white rounded-3xl p-5 border border-[#0B1E1B]/8">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#007942] mb-3">
                Generate Layered SVG
              </p>
              <label htmlFor="studio-prompt" className="sr-only">
                Graphic description prompt
              </label>
              <textarea
                id="studio-prompt"
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value.slice(0, 600))}
                placeholder="Describe a layered badge, seal, diagram, or promo card..."
                className="w-full rounded-xl bg-[#F5F8F4] border border-[#0B1E1B]/10 p-3 text-sm text-[#0B1E1B] placeholder:text-[#0B1E1B]/45 outline-none focus:border-[#003A26] resize-none mb-3"
              />
              <div className="grid grid-cols-4 gap-1.5 mb-3" role="group" aria-label="Aspect ratio">
                {(['1:1', '4:3', '16:9', '3:4'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`py-1.5 rounded-lg text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                      aspectRatio === ratio
                        ? 'bg-[#03343C] text-white'
                        : 'bg-[#F1F1F1] text-[#0B1E1B]/75 hover:bg-[#E6F3E3]'
                    }`}
                  >
                    {ratio}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void handleGenerate()}
                disabled={generating || hostedAiDisabled}
                className="w-full h-11 rounded-xl bg-[#003A26] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#004c32] disabled:opacity-65 transition-colors cursor-pointer"
              >
                {generating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating layers...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-[#B5F534]" />
                    Generate with AI
                  </>
                )}
              </button>

              {hostedAiDisabled && (
                <p className="mt-3 text-xs text-[#0B1E1B]/70">
                  AI generation is not available in this hosted preview. You can still edit and download the included SVG templates.
                </p>
              )}

              {generateError && (
                <div
                  role="alert"
                  className="mt-3 rounded-xl bg-[#0B1E1B] text-white p-3 text-xs leading-relaxed flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 text-[#B5F534] shrink-0 mt-0.5" />
                  <span>{generateError}</span>
                </div>
              )}
            </div>

            {/* Starter Layered Templates */}
            <div className="bg-white rounded-3xl p-5 border border-[#0B1E1B]/8">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1E1B]/55 mb-3">
                Editable Starter Templates
              </p>
              <div className="space-y-2">
                {SVG_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => loadTemplate(tpl.id)}
                    className={`w-full text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                      title === tpl.title && projectId === null
                        ? 'bg-[#E6F3E3] border-[#003A26]/30'
                        : 'bg-[#F8FAF7] border-transparent hover:border-[#0B1E1B]/12'
                    }`}
                  >
                    <p className="text-sm font-semibold text-[#0B1E1B]">{tpl.title}</p>
                    <p className="text-xs text-[#0B1E1B]/60 mt-0.5">{tpl.description}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Saved Cloud Projects */}
            {user && (
              <div className="bg-white rounded-3xl p-5 border border-[#0B1E1B]/8">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#0B1E1B]/55 mb-3">
                  Saved in Your Account
                </p>
                {loadingSaved ? (
                  <p className="text-xs text-[#0B1E1B]/55">Loading saved graphics...</p>
                ) : savedProjects.length === 0 ? (
                  <p className="text-xs text-[#0B1E1B]/55">
                    No saved projects yet. Click Save to Cloud to keep your edits.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {savedProjects.map((proj) => (
                      <div
                        key={proj.id}
                        className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-[#F8FAF7] border border-[#0B1E1B]/6"
                      >
                        <button
                          type="button"
                          onClick={() => loadSavedProject(proj)}
                          className="text-left min-w-0 flex-1 cursor-pointer"
                        >
                          <p className="text-xs font-semibold text-[#0B1E1B] truncate">
                            {proj.title}
                          </p>
                          <p className="text-[11px] text-[#0B1E1B]/50 tabular-nums">
                            {proj.aspectRatio} · {proj.sourceType}
                          </p>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteProject(proj.id)}
                          aria-label={`Delete ${proj.title}`}
                          className="p-1.5 text-[#0B1E1B]/45 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </aside>

          {/* Center: Live Sanitized SVG Canvas */}
          <div className="lg:col-span-6">
            <div
              className="rounded-3xl bg-white border border-[#0B1E1B]/8 p-6 sm:p-10 min-h-[460px] lg:min-h-[600px] flex flex-col items-center justify-center relative overflow-hidden"
              style={{
                backgroundImage:
                  'radial-gradient(rgba(0, 58, 38, 0.12) 1px, transparent 1px)',
                backgroundSize: '20px 20px',
              }}
            >
              <div className="w-full max-w-[560px] mx-auto flex items-center justify-center">
                <div
                  className="w-full [&_svg]:w-full [&_svg]:h-auto [&_svg]:max-h-[520px] [&_svg]:rounded-xl [&_svg]:shadow-[0_18px_48px_rgba(11,30,27,0.12)]"
                  dangerouslySetInnerHTML={{ __html: renderedSvg }}
                />
              </div>
              <p className="mt-6 text-xs text-[#0B1E1B]/55 tabular-nums">
                {orderedLayers.length} layers · {metadata.textNodes.length} text nodes ·{' '}
                {aspectRatio} ratio · Sanitized SVG
              </p>
            </div>
          </div>

          {/* Right: Layer Stack, Live Text & Color Inspector */}
          <aside className="lg:col-span-3 bg-white rounded-3xl p-5 border border-[#0B1E1B]/8">
            <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#F1F1F1] mb-5" role="tablist">
              {(
                [
                  { id: 'layers', label: 'Layers', icon: Layers },
                  { id: 'text', label: 'Text', icon: Type },
                  { id: 'colors', label: 'Colors', icon: Palette },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={activeTab === id}
                  onClick={() => setActiveTab(id)}
                  className={`py-2 px-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    activeTab === id
                      ? 'bg-white text-[#003A26] shadow-sm'
                      : 'text-[#0B1E1B]/65 hover:text-[#0B1E1B]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </button>
              ))}
            </div>

            {activeTab === 'layers' && (
              <div className="space-y-2">
                {orderedLayers.length === 0 ? (
                  <p className="text-xs text-[#0B1E1B]/55">
                    No named &lt;g&gt; layers detected in this SVG.
                  </p>
                ) : (
                  [...orderedLayers].reverse().map((layer, revIdx) => {
                    const isTop = revIdx === 0;
                    const isBottom = revIdx === orderedLayers.length - 1;
                    return (
                      <div
                        key={layer.id}
                        className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border transition-colors ${
                          layer.visible
                            ? 'bg-[#F8FAF7] border-[#0B1E1B]/8'
                            : 'bg-[#F1F1F1]/60 border-transparent opacity-65'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleLayerVisibility(layer.id)}
                          aria-label={`${layer.visible ? 'Hide' : 'Show'} ${layer.label}`}
                          className="p-1 text-[#003A26] hover:bg-[#E6F3E3] rounded-md cursor-pointer"
                        >
                          {layer.visible ? (
                            <Eye className="w-4 h-4" />
                          ) : (
                            <EyeOff className="w-4 h-4 text-[#0B1E1B]/45" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#0B1E1B] truncate">
                            {layer.label}
                          </p>
                          <p className="text-[11px] text-[#0B1E1B]/50 tabular-nums">
                            {layer.elementCount} shapes
                          </p>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            disabled={isTop}
                            onClick={() => moveLayer(layer.id, 'up')}
                            aria-label={`Bring ${layer.label} forward`}
                            className="p-1 text-[#0B1E1B]/60 hover:text-[#003A26] disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={isBottom}
                            onClick={() => moveLayer(layer.id, 'down')}
                            aria-label={`Send ${layer.label} backward`}
                            className="p-1 text-[#0B1E1B]/60 hover:text-[#003A26] disabled:opacity-25 cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'text' && (
              <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                {metadata.textNodes.length === 0 ? (
                  <p className="text-xs text-[#0B1E1B]/55">
                    No editable &lt;text&gt; elements found in this graphic.
                  </p>
                ) : (
                  metadata.textNodes.map((node) => (
                    <div key={node.index}>
                      <label className="block text-[11px] font-medium text-[#0B1E1B]/55 mb-1 capitalize">
                        {node.layerId.replace(/[-_]+/g, ' ')}
                      </label>
                      <input
                        type="text"
                        value={node.value}
                        onChange={(e) => handleTextChange(node.index, e.target.value)}
                        className="w-full h-10 px-3 rounded-lg bg-[#F5F8F4] border border-[#0B1E1B]/10 text-xs text-[#0B1E1B] focus:border-[#003A26] outline-none"
                      />
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'colors' && (
              <div className="space-y-5">
                <div>
                  <p className="text-xs font-medium text-[#0B1E1B]/60 mb-2.5">
                    Select color to replace
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {metadata.colors.map((c) => (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => setSelectedColor(c.color)}
                        title={`${c.color} (${c.count} uses)`}
                        className={`w-9 h-9 rounded-lg border-2 transition-transform cursor-pointer ${
                          selectedColor === c.color
                            ? 'border-[#0B1E1B] scale-110'
                            : 'border-[#0B1E1B]/15'
                        }`}
                        style={{ backgroundColor: c.color }}
                      />
                    ))}
                  </div>
                </div>

                {selectedColor && (
                  <div className="pt-4 border-t border-[#0B1E1B]/10 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#0B1E1B]">
                        Replace <span className="font-mono">{selectedColor}</span>
                      </span>
                      <input
                        type="color"
                        value={selectedColor}
                        onChange={(e) => handleColorReplace(e.target.value)}
                        aria-label="Pick custom replacement color"
                        className="w-9 h-8 rounded cursor-pointer border-0 bg-transparent"
                      />
                    </div>

                    <div>
                      <p className="text-[11px] font-medium text-[#0B1E1B]/55 mb-2">
                        DCL brand swatches
                      </p>
                      <div className="grid grid-cols-2 gap-1.5">
                        {STUDIO_BRAND_SWATCHES.map((sw) => (
                          <button
                            key={sw.hex}
                            type="button"
                            onClick={() => handleColorReplace(sw.hex)}
                            className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#F5F8F4] hover:bg-[#E6F3E3] text-left cursor-pointer"
                          >
                            <span
                              className="w-4 h-4 rounded border border-[#0B1E1B]/15 shrink-0"
                              style={{ backgroundColor: sw.hex }}
                            />
                            <span className="text-[11px] font-medium text-[#0B1E1B] truncate">
                              {sw.name}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </aside>
        </div>
      </div>
    </main>
  );
}
