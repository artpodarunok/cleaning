import DOMPurify from 'dompurify';

export interface SvgLayerInfo {
  id: string;
  label: string;
  visible: boolean;
  elementCount: number;
}

export interface SvgTextNodeInfo {
  index: number;
  layerId: string;
  value: string;
}

export interface SvgColorToken {
  color: string;
  count: number;
}

export function sanitizeSvg(rawSvg: string): string {
  return DOMPurify.sanitize(rawSvg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_TAGS: ['svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'text', 'tspan', 'defs', 'linearGradient', 'radialGradient', 'stop', 'clipPath', 'mask', 'pattern', 'filter'],
    ADD_ATTR: [
      'id',
      'viewBox',
      'width',
      'height',
      'xmlns',
      'preserveAspectRatio',
      'fill',
      'fill-opacity',
      'stroke',
      'stroke-width',
      'stroke-linecap',
      'stroke-linejoin',
      'stroke-dasharray',
      'stroke-opacity',
      'opacity',
      'transform',
      'x',
      'y',
      'x1',
      'y1',
      'x2',
      'y2',
      'cx',
      'cy',
      'r',
      'rx',
      'ry',
      'd',
      'points',
      'font-family',
      'font-size',
      'font-weight',
      'font-style',
      'letter-spacing',
      'text-anchor',
      'dominant-baseline',
      'data-layer-hidden',
    ],
  });
}

function parseSvgDocument(svgMarkup: string): { doc: Document; svgEl: SVGSVGElement } | null {
  const clean = sanitizeSvg(svgMarkup);
  const parser = new DOMParser();
  const doc = parser.parseFromString(clean, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl || doc.querySelector('parsererror')) {
    return null;
  }
  // Ensure direct graphic layers have stable IDs
  const groups = Array.from(svgEl.children).filter(
    (el) => el.tagName.toLowerCase() === 'g'
  );
  groups.forEach((group, idx) => {
    if (!group.getAttribute('id')) {
      group.setAttribute('id', `layer-${idx + 1}`);
    }
  });
  return { doc, svgEl };
}

function formatLayerLabel(id: string): string {
  return id
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function normalizeHex(val: string | null): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed === 'none' || trimmed === 'transparent' || trimmed.startsWith('url(')) {
    return null;
  }
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const r = trimmed[1];
    const g = trimmed[2];
    const b = trimmed[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

export function extractSvgMetadata(
  svgMarkup: string,
  hiddenLayerIds: string[] = []
): {
  sanitizedSvg: string;
  layers: SvgLayerInfo[];
  textNodes: SvgTextNodeInfo[];
  colors: SvgColorToken[];
} {
  const parsed = parseSvgDocument(svgMarkup);
  if (!parsed) {
    return { sanitizedSvg: '', layers: [], textNodes: [], colors: [] };
  }
  const { svgEl } = parsed;
  const hiddenSet = new Set(hiddenLayerIds);

  const groupElements = Array.from(svgEl.children).filter(
    (el) => el.tagName.toLowerCase() === 'g'
  );

  const layers: SvgLayerInfo[] = groupElements.map((g, idx) => {
    const id = g.getAttribute('id') || `layer-${idx + 1}`;
    return {
      id,
      label: formatLayerLabel(id),
      visible: !hiddenSet.has(id),
      elementCount: g.querySelectorAll('*').length || 1,
    };
  });

  const textEls = Array.from(svgEl.querySelectorAll('text'));
  const textNodes: SvgTextNodeInfo[] = textEls.map((el, index) => {
    const parentGroup = el.closest('svg > g');
    return {
      index,
      layerId: parentGroup?.getAttribute('id') || 'root',
      value: el.textContent || '',
    };
  });

  const colorCounts = new Map<string, number>();
  svgEl.querySelectorAll('*').forEach((el) => {
    const fillHex = normalizeHex(el.getAttribute('fill'));
    if (fillHex) colorCounts.set(fillHex, (colorCounts.get(fillHex) || 0) + 1);
    const strokeHex = normalizeHex(el.getAttribute('stroke'));
    if (strokeHex) colorCounts.set(strokeHex, (colorCounts.get(strokeHex) || 0) + 1);
  });

  const colors: SvgColorToken[] = Array.from(colorCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([color, count]) => ({ color, count }));

  const serialized = new XMLSerializer().serializeToString(svgEl);
  return {
    sanitizedSvg: sanitizeSvg(serialized),
    layers,
    textNodes,
    colors,
  };
}

export function applyLayerTransformsToSvg(
  svgMarkup: string,
  layerOrder: string[],
  hiddenLayerIds: string[],
  forExport = false
): string {
  const parsed = parseSvgDocument(svgMarkup);
  if (!parsed) return sanitizeSvg(svgMarkup);
  const { svgEl } = parsed;

  const groupMap = new Map<string, Element>();
  Array.from(svgEl.children)
    .filter((el) => el.tagName.toLowerCase() === 'g')
    .forEach((g, idx) => {
      const id = g.getAttribute('id') || `layer-${idx + 1}`;
      g.setAttribute('id', id);
      groupMap.set(id, g);
    });

  // Reorder existing <g> children according to layerOrder
  layerOrder.forEach((id) => {
    const el = groupMap.get(id);
    if (el) {
      svgEl.appendChild(el);
    }
  });

  const hiddenSet = new Set(hiddenLayerIds);
  Array.from(svgEl.children)
    .filter((el) => el.tagName.toLowerCase() === 'g')
    .forEach((g) => {
      const id = g.getAttribute('id') || '';
      if (hiddenSet.has(id)) {
        if (forExport) {
          g.remove();
        } else {
          g.setAttribute('opacity', '0');
          g.setAttribute('data-layer-hidden', 'true');
        }
      } else if (g.getAttribute('data-layer-hidden') === 'true') {
        g.removeAttribute('opacity');
        g.removeAttribute('data-layer-hidden');
      }
    });

  if (!forExport) {
    svgEl.setAttribute('width', '100%');
    svgEl.setAttribute('height', '100%');
  }

  return sanitizeSvg(new XMLSerializer().serializeToString(svgEl));
}

export function updateSvgTextNode(
  svgMarkup: string,
  textIndex: number,
  newValue: string
): string {
  const parsed = parseSvgDocument(svgMarkup);
  if (!parsed) return svgMarkup;
  const { svgEl } = parsed;
  const textEls = Array.from(svgEl.querySelectorAll('text'));
  if (textEls[textIndex]) {
    textEls[textIndex].textContent = newValue;
  }
  return sanitizeSvg(new XMLSerializer().serializeToString(svgEl));
}

export function replaceSvgColor(
  svgMarkup: string,
  oldHex: string,
  newHex: string
): string {
  const target = oldHex.toUpperCase();
  const parsed = parseSvgDocument(svgMarkup);
  if (!parsed) return svgMarkup;
  const { svgEl } = parsed;

  svgEl.querySelectorAll('*').forEach((el) => {
    const fillHex = normalizeHex(el.getAttribute('fill'));
    if (fillHex === target) {
      el.setAttribute('fill', newHex);
    }
    const strokeHex = normalizeHex(el.getAttribute('stroke'));
    if (strokeHex === target) {
      el.setAttribute('stroke', newHex);
    }
  });

  return sanitizeSvg(new XMLSerializer().serializeToString(svgEl));
}

export function downloadSvgFile(svgMarkup: string, filename: string) {
  const safeName = filename.toLowerCase().replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '') || 'dcl-house-cleaning-graphic';
  const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeName}.svg`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
