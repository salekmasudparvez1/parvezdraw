import { pointFrom, pointRotateRads } from "@prof/math";

import type { EditorInterface } from "@prof/common";
import type { GlobalPoint, Radians } from "@prof/math";
import type { ExcalidrawTextElement } from "@prof/element/types";

export const getTextBoxPadding = (zoom: number): number => {
  return 6 / Math.max(zoom, 0.1);
};

export const getTextAutoResizeHandle = (
  element: ExcalidrawTextElement,
  zoom: number,
  formFactor: EditorInterface["formFactor"],
): {
  start: GlobalPoint;
  end: GlobalPoint;
} | null => {
  if (element.autoResize) {
    return null;
  }

  const padding = getTextBoxPadding(zoom);
  const halfHandleLength = (formFactor === "phone" ? 12 : 8) / Math.max(zoom, 0.1);
  const offsetFromEdge = 4 / Math.max(zoom, 0.1);

  const cx = element.x + element.width / 2;
  const cy = element.y + element.height / 2;
  const center = pointFrom<GlobalPoint>(cx, cy);

  const handleX = element.x + element.width + padding + offsetFromEdge;
  const start = pointRotateRads(
    pointFrom<GlobalPoint>(handleX, cy - halfHandleLength),
    center,
    element.angle as Radians,
  );
  const end = pointRotateRads(
    pointFrom<GlobalPoint>(handleX, cy + halfHandleLength),
    center,
    element.angle as Radians,
  );

  return { start, end };
};

export const isPointHittingTextAutoResizeHandle = (
  point: Readonly<{ x: number; y: number }>,
  element: ExcalidrawTextElement,
  zoom: number,
  formFactor: EditorInterface["formFactor"],
): boolean => {
  const handle = getTextAutoResizeHandle(element, zoom, formFactor);
  if (!handle) {
    return false;
  }

  const midX = (handle.start[0] + handle.end[0]) / 2;
  const midY = (handle.start[1] + handle.end[1]) / 2;
  const threshold = (formFactor === "phone" ? 18 : 12) / Math.max(zoom, 0.1);

  return Math.hypot(point.x - midX, point.y - midY) <= threshold;
};
