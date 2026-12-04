import {
  COLOR_PALETTE,
  DEFAULT_EXPORT_PADDING,
  MIME_TYPES,
  cloneJSON,
} from "@prof/common";
import { getCommonBounds, getNonDeletedElements } from "@prof/element";
import { getDefaultAppState } from "@prof/core/appState";
import {
  copyBlobToClipboardAsPng,
  copyTextToSystemClipboard,
} from "@prof/core/clipboard";
import { canvasToBlob } from "@prof/core/data/blob";
import { restoreAppState, restoreElements } from "@prof/core/data/restore";
import {
  exportToCanvas as _exportToCanvas,
  exportToSvg as _exportToSvg,
} from "@prof/core/scene/export";

import type {
  ExcalidrawElement,
  ExcalidrawFrameLikeElement,
  NonDeleted,
} from "@prof/element/types";
import type { AppState, BinaryFiles } from "@prof/core/types";

export const exportToCanvas = async ({
  elements,
  appState,
  files,
  maxWidthOrHeight,
  getDimensions,
  exportPadding = DEFAULT_EXPORT_PADDING,
  exportingFrame = null,
}: {
  elements: readonly ExcalidrawElement[];
  appState?: Partial<AppState> | null;
  files: BinaryFiles | null;
  maxWidthOrHeight?: number;
  getDimensions?: (
    width: number,
    height: number,
  ) => { width: number; height: number; scale?: number };
  exportPadding?: number;
  exportingFrame?: NonDeleted<ExcalidrawFrameLikeElement> | null;
}): Promise<HTMLCanvasElement> => {
  const restoredElements = restoreElements(elements, null);
  const restoredAppState = restoreAppState(appState ?? undefined, null);
  const nonDeleted = getNonDeletedElements(restoredElements);

  const defaultAppState = getDefaultAppState();
  const mergedAppState: AppState = {
    ...defaultAppState,
    ...restoredAppState,
    exportBackground:
      appState?.exportBackground ?? defaultAppState.exportBackground,
    exportWithDarkMode:
      appState?.exportWithDarkMode ?? defaultAppState.exportWithDarkMode,
    exportScale: appState?.exportScale ?? 1,
    viewBackgroundColor:
      appState?.viewBackgroundColor ?? COLOR_PALETTE.white,
  };

  return _exportToCanvas(
    nonDeleted,
    mergedAppState,
    files || {},
    {
      exportBackground: mergedAppState.exportBackground,
      exportPadding,
      viewBackgroundColor: mergedAppState.viewBackgroundColor,
      exportingFrame,
    },
    (width, height) => {
      const canvas = document.createElement("canvas");
      if (maxWidthOrHeight) {
        if (width <= 0 || height <= 0) {
          canvas.width = 1;
          canvas.height = 1;
          return { canvas, scale: 1 };
        }
        const maxSide = Math.max(width, height);
        const scale = Math.min(1, maxWidthOrHeight / maxSide);
        canvas.width = Math.max(1, Math.floor(width * scale));
        canvas.height = Math.max(1, Math.floor(height * scale));
        return { canvas, scale };
      }
      if (getDimensions) {
        const dims = getDimensions(width, height);
        const scale = dims.scale ?? 1;
        canvas.width = dims.width;
        canvas.height = dims.height;
        return { canvas, scale };
      }
      const scale = mergedAppState.exportScale || 1;
      canvas.width = Math.max(1, Math.floor(width * scale));
      canvas.height = Math.max(1, Math.floor(height * scale));
      return { canvas, scale };
    },
  );
};

export const exportToBlob = async (opts: {
  elements: readonly ExcalidrawElement[];
  appState?: Partial<AppState> | null;
  files: BinaryFiles | null;
  mimeType?: string;
  quality?: number;
  maxWidthOrHeight?: number;
  getDimensions?: (
    width: number,
    height: number,
  ) => { width: number; height: number; scale?: number };
  exportPadding?: number;
  exportingFrame?: NonDeleted<ExcalidrawFrameLikeElement> | null;
}): Promise<Blob> => {
  const { mimeType = MIME_TYPES.png, quality } = opts;

  if (mimeType === MIME_TYPES.svg) {
    const svg = await exportToSvg(opts);
    const svgString = new XMLSerializer().serializeToString(svg);
    return new Blob([svgString], { type: MIME_TYPES.svg });
  }

  const canvas = await exportToCanvas(opts);
  return await canvasToBlob(canvas, mimeType, quality);
};

export const exportToSvg = async ({
  elements,
  appState = getDefaultAppState(),
  files = {},
  exportPadding = DEFAULT_EXPORT_PADDING,
  renderEmbeddables = false,
  exportingFrame = null,
  skipInliningFonts,
  reuseImages,
}: {
  elements: readonly ExcalidrawElement[];
  appState?: Partial<AppState> | null;
  files: BinaryFiles | null;
  exportPadding?: number;
  renderEmbeddables?: boolean;
  exportingFrame?: NonDeleted<ExcalidrawFrameLikeElement> | null;
  skipInliningFonts?: true;
  reuseImages?: boolean;
}): Promise<SVGSVGElement> => {
  const restoredElements = restoreElements(cloneJSON(elements), null);
  const restoredAppState = restoreAppState(appState ?? undefined, null);
  const nonDeleted = getNonDeletedElements(restoredElements);

  return _exportToSvg(
    nonDeleted,
    {
      ...restoredAppState,
      exportPadding,
      exportBackground: appState?.exportBackground ?? true,
      viewBackgroundColor:
        appState?.viewBackgroundColor ?? COLOR_PALETTE.white,
    },
    files || {},
    {
      renderEmbeddables,
      exportingFrame,
      skipInliningFonts,
      reuseImages,
    },
  );
};

export const exportToClipboard = async (
  opts: Parameters<typeof exportToBlob>[0] & {
    type: "png" | "svg" | "json";
  },
): Promise<void> => {
  if (opts.type === "svg") {
    const svg = await exportToSvg(opts);
    const svgString = new XMLSerializer().serializeToString(svg);
    await copyTextToSystemClipboard(svgString);
    return;
  }

  if (opts.type === "json") {
    await copyTextToSystemClipboard(
      JSON.stringify({
        type: "excalidraw",
        version: 2,
        elements: opts.elements,
        appState: opts.appState,
        files: opts.files,
      }),
    );
    return;
  }

  const blob = await exportToBlob({ ...opts, mimeType: MIME_TYPES.png });
  await copyBlobToClipboardAsPng(blob);
};

export { getCommonBounds };
