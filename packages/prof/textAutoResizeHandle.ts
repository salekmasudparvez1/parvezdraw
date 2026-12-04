import { DEFAULT_COLLISION_THRESHOLD, type EditorInterface } from "@prof/common";
import {
  distanceToLineSegment,
  lineSegment,
  pointFrom,
  pointRotateRads,
  type GlobalPoint,
} from "@prof/math";

import type { ExcalidrawTextElement } from "@prof/element/types";

const TEXT_BOX_PADDING = 4;
const AUTO_RESIZE_HANDLE_MIN_LENGTH = 10;
const AUTO_RESIZE_HANDLE_MARGIN = 6;

export const getTextBoxPadding = (zoomValue: number): number => {
  return TEXT_BOX_PADDING / zoomValue;
};

export const getTextAutoResizeHandle = (
  text: ExcalidrawTextElement,
  zoomValue: number,
  formFactor: EditorInterface["formFactor"],
): { start: GlobalPoint; end: GlobalPoint } | null => {
  if (formFactor === "phone" || text.autoResize) {
    return null;
  }

  const padding = getTextBoxPadding(zoomValue);
  const handleLength = Math.max(
    AUTO_RESIZE_HANDLE_MIN_LENGTH / zoomValue,
    Math.min(text.height * 0.5, 24 / zoomValue),
  );

  const cx = text.x + text.width / 2;
  const cy = text.y + text.height / 2;
  const center = pointFrom<GlobalPoint>(cx, cy);
  const handleX = text.x + text.width + padding + AUTO_RESIZE_HANDLE_MARGIN / zoomValue;

  const rawStart = pointFrom<GlobalPoint>(handleX, cy - handleLength / 2);
  const rawEnd = pointFrom<GlobalPoint>(handleX, cy + handleLength / 2);

  return {
    start: pointRotateRads(rawStart, center, text.angle),
    end: pointRotateRads(rawEnd, center, text.angle),
  };
};

export const isPointHittingTextAutoResizeHandle = (
  point: Readonly<{ x: number; y: number }>,
  text: ExcalidrawTextElement,
  zoomValue: number,
  formFactor: EditorInterface["formFactor"],
): boolean => {
  const handle = getTextAutoResizeHandle(text, zoomValue, formFactor);
  if (!handle) {
    return false;
  }

  const threshold = DEFAULT_COLLISION_THRESHOLD / zoomValue;
  const distance = distanceToLineSegment(
    pointFrom<GlobalPoint>(point.x, point.y),
    lineSegment(handle.start, handle.end),
  );

  return distance <= threshold;
};
