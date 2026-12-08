import {
  DEFAULT_EXPORT_PADDING,
  EXPORT_DATA_TYPES,
  MIME_TYPES,
} from "@prof/common";

import { getDefaultAppState } from "@prof/core/appState";
import { copyTextToSystemClipboard } from "@prof/core/clipboard";
import { canvasToBlob } from "@prof/core/data/blob";
import { serializeAsJSON } from "@prof/core/data/json";
import {
  exportToCanvas as sceneExportToCanvas,
  exportToSvg as sceneExportToSvg,
} from "@prof/core/scene/export";

import type {
  ExcalidrawFrameLikeElement,
  NonDeleted,
  NonDeletedExcalidrawElement,
} from "@prof/element/types";

import type { AppState, BinaryFiles } from "@prof/core/types";

export interface ExportToCanvasOpts {
  elements: readonly NonDeletedExcalidrawElement[];
  appState?: Partial<AppState>;
  files: BinaryFiles | null;
  maxWidthOrHeight?: number;
  exportPadding?: number;
  exportingFrame?: NonDeleted<ExcalidrawFrameLikeElement> | null;
  getDimensions?: (
    width: number,
    height: number,
  ) => { width: number; height: number; scale?: number };
}

export interface ExportToSvgOpts {
  elements: readonly NonDeletedExcalidrawElement[];
  appState?: Partial<AppState>;
  files: BinaryFiles | null;
  exportPadding?: number;
  renderEmbeddables?: boolean;
  exportingFrame?: NonDeleted<ExcalidrawFrameLikeElement> | null;
  skipInliningFonts?: true;
  reuseImages?: boolean;
}

export interface ExportToBlobOpts extends ExportToCanvasOpts {
  mimeType?: string;
  quality?: number;
}

export interface ExportToClipboardOpts extends ExportToCanvasOpts {
  type: "png" | "svg" | "json";
  mimeType?: string;
  quality?: number;
}

export const exportToCanvas = async ({
  elements,
  appState,
  files,
  maxWidthOrHeight,
  exportPadding = DEFAULT_EXPORT_PADDING,
  exportingFrame,
  getDimensions,
}: ExportToCanvasOpts): Promise<HTMLCanvasElement> => {
  const defaultAppState = getDefaultAppState();
  const mergedAppState: AppState = {
    ...defaultAppState,
    offsetTop: 0,
    offsetLeft: 0,
    width: 0,
    height: 0,
    ...appState,
  };

  const createCanvas = (width: number, height: number) => {
    const canvas = document.createElement("canvas");
    let scale = mergedAppState.exportScale || 1;
    let targetWidth = width * scale;
    let targetHeight = height * scale;

    if (getDimensions) {
      const dims = getDimensions(width, height);
      targetWidth = dims.width;
      targetHeight = dims.height;
      scale = dims.scale ?? (width > 0 ? dims.width / width : 1);
    } else if (maxWidthOrHeight && Math.max(width, height) > 0) {
      const maxDim = Math.max(width, height);
      if (maxDim * scale > maxWidthOrHeight || maxWidthOrHeight > 0) {
        scale = Math.min(scale, maxWidthOrHeight / maxDim);
        targetWidth = Math.max(1, Math.round(width * scale));
        targetHeight = Math.max(1, Math.round(height * scale));
      }
    }

    canvas.width = Math.max(1, targetWidth);
    canvas.height = Math.max(1, targetHeight);

    return { canvas, scale };
  };

  return sceneExportToCanvas(
    elements,
    mergedAppState,
    files || {},
    {
      exportBackground: mergedAppState.exportBackground,
      exportPadding,
      viewBackgroundColor: mergedAppState.viewBackgroundColor,
      exportingFrame,
    },
    createCanvas,
  );
};

export const exportToSvg = async ({
  elements,
  appState,
  files,
  exportPadding = DEFAULT_EXPORT_PADDING,
  renderEmbeddables = false,
  exportingFrame = null,
  skipInliningFonts,
  reuseImages,
}: ExportToSvgOpts): Promise<SVGSVGElement> => {
  const defaultAppState = getDefaultAppState();
  const mergedAppState: AppState = {
    ...defaultAppState,
    offsetTop: 0,
    offsetLeft: 0,
    width: 0,
    height: 0,
    ...appState,
  };

  return sceneExportToSvg(
    elements,
    {
      ...mergedAppState,
      exportPadding,
    },
    files,
    {
      renderEmbeddables,
      exportingFrame,
      skipInliningFonts,
      reuseImages,
    },
  );
};

export const exportToBlob = async (
  opts: ExportToBlobOpts,
): Promise<Blob> => {
  const canvas = await exportToCanvas(opts);
  const { mimeType = MIME_TYPES.png, quality } = opts;

  if (mimeType === MIME_TYPES.png && quality == null) {
    return canvasToBlob(canvas);
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Couldn't export canvas to blob"));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality,
    );
  });
};

export const exportToClipboard = async (
  opts: ExportToClipboardOpts,
): Promise<void> => {
  if (opts.type === "svg") {
    const svg = await exportToSvg(opts);
    const serialized = new XMLSerializer().serializeToString(svg);
    await copyTextToSystemClipboard(serialized);
    return;
  }

  if (opts.type === "json") {
    const defaultAppState = getDefaultAppState();
    const json = serializeAsJSON(
      opts.elements,
      {
        ...defaultAppState,
        ...opts.appState,
      },
      opts.files || {},
      "local",
    );
    await copyTextToSystemClipboard(json);
    return;
  }

  const blob = await exportToBlob(opts);
  if ("ClipboardItem" in window && navigator.clipboard?.write) {
    await navigator.clipboard.write([
      new window.ClipboardItem({
        [blob.type || MIME_TYPES.png]: blob,
      }),
    ]);
  } else {
    const defaultAppState = getDefaultAppState();
    await copyTextToSystemClipboard(
      JSON.stringify({
        type: EXPORT_DATA_TYPES.excalidrawClipboard,
        elements: opts.elements,
        appState: { ...defaultAppState, ...opts.appState },
        files: opts.files || {},
      }),
    );
  }
};
