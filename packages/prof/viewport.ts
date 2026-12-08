import { MIN_ZOOM, easeOut } from "@prof/common";
import {
  CaptureUpdateAction,
  getCommonBounds,
  getVisibleSceneBounds,
  isElementLink,
  parseElementLinkFromURL,
  type CaptureUpdateActionType,
} from "@prof/element";

import type React from "react";
import type { Bounds } from "@prof/common";
import type {
  ExcalidrawElement,
  NonDeletedSceneElementsMap,
} from "@prof/element/types";

import { AnimationController } from "./renderer/animation";
import { getNormalizedZoom } from "./scene/normalize";

import type {
  AppState,
  NormalizedZoomValue,
  Offsets,
  ScrollConstraints,
  ViewportOffsets,
} from "./types";

export const DEFAULT_OVERSCROLL = 48;
export const SCROLL_TO_CONTENT_ANIMATION_KEY = "scrollToContent";

export type ViewportFit = "contain" | "scale-down";

export interface SetViewportOptions {
  target: readonly ExcalidrawElement[] | Bounds | string;
  fit?: ViewportFit;
  offsets?: ViewportOffsets;
  lock?:
    | boolean
    | {
        zoom?: boolean;
        overscroll?: number;
      };
  animation?:
    | boolean
    | {
        duration?: number;
      };
}

const getUsableViewport = (
  appState: Pick<AppState, "width" | "height">,
  offsets?: Offsets,
) => {
  const top = offsets?.top ?? 0;
  const right = offsets?.right ?? 0;
  const bottom = offsets?.bottom ?? 0;
  const left = offsets?.left ?? 0;

  return {
    top,
    right,
    bottom,
    left,
    width: Math.max(1, appState.width - left - right),
    height: Math.max(1, appState.height - top - bottom),
  };
};

const computeTargetViewport = (
  bounds: Bounds,
  appState: Pick<AppState, "width" | "height" | "zoom">,
  opts?: {
    fit?: ViewportFit;
    offsets?: Offsets;
    minZoom?: number;
    maxZoom?: number;
    fitToViewport?: boolean;
  },
): {
  scrollX: number;
  scrollY: number;
  zoom: { value: NormalizedZoomValue };
} => {
  const [minX, minY, maxX, maxY] = bounds;
  const contentWidth = Math.max(1, maxX - minX);
  const contentHeight = Math.max(1, maxY - minY);
  const usable = getUsableViewport(appState, opts?.offsets);

  const fitZoom = Math.min(
    usable.width / contentWidth,
    usable.height / contentHeight,
  );
  const minZoom = opts?.minZoom ?? MIN_ZOOM;
  const maxZoom = opts?.maxZoom ?? 1;

  let nextZoom = appState.zoom.value as number;
  if (opts?.fit === "contain" || opts?.fitToViewport) {
    nextZoom = Math.max(minZoom, Math.min(maxZoom, fitZoom));
  } else if (opts?.fit === "scale-down") {
    nextZoom = Math.max(minZoom, Math.min(1, fitZoom));
  }

  const normalizedZoom = getNormalizedZoom(nextZoom);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  const viewportCenterX = usable.left + usable.width / 2;
  const viewportCenterY = usable.top + usable.height / 2;

  const scrollX = viewportCenterX / normalizedZoom - centerX;
  const scrollY = viewportCenterY / normalizedZoom - centerY;

  return {
    scrollX,
    scrollY,
    zoom: { value: normalizedZoom },
  };
};

export const zoomToFitBounds = ({
  bounds,
  appState,
  fitToViewport = false,
  fit,
  viewportZoomFactor = 0.7,
  canvasOffsets,
}: {
  bounds: Bounds;
  appState: AppState;
  fitToViewport?: boolean;
  fit?: ViewportFit;
  viewportZoomFactor?: number;
  canvasOffsets?: Offsets;
}): {
  captureUpdate: CaptureUpdateActionType;
  appState: Pick<
    AppState,
    "scrollX" | "scrollY" | "zoom" | "width" | "height" | "scrollConstraints" | "userToFollow"
  >;
} => {
  const [minX, minY, maxX, maxY] = bounds;
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  const usable = getUsableViewport(appState, canvasOffsets);

  const fitZoom = Math.min(
    (usable.width * viewportZoomFactor) / width,
    (usable.height * viewportZoomFactor) / height,
  );

  const shouldScaleUp = fit === "contain" || fitToViewport;
  const nextZoom = getNormalizedZoom(
    shouldScaleUp
      ? Math.max(MIN_ZOOM, fitZoom)
      : Math.max(MIN_ZOOM, Math.min(1, fitZoom)),
  );

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  const scrollX = (usable.left + usable.width / 2) / nextZoom - centerX;
  const scrollY = (usable.top + usable.height / 2) / nextZoom - centerY;

  const constrained = constrainScrollState({
    ...appState,
    scrollX,
    scrollY,
    zoom: { value: nextZoom },
  });

  return {
    captureUpdate: CaptureUpdateAction.EVENTUALLY,
    appState: {
      scrollX: constrained.scrollX,
      scrollY: constrained.scrollY,
      zoom: constrained.zoom,
      width: appState.width,
      height: appState.height,
      scrollConstraints: appState.scrollConstraints,
      userToFollow: null,
    },
  };
};

export const getScrollToContentState = (
  elements: readonly ExcalidrawElement[],
  appState: Pick<
    AppState,
    "width" | "height" | "offsetLeft" | "offsetTop" | "zoom"
  >,
): {
  scrollX: number;
  scrollY: number;
} => {
  const nonDeleted = elements.filter((el) => !el.isDeleted);
  if (nonDeleted.length === 0) {
    return { scrollX: 0, scrollY: 0 };
  }

  const [minX, minY, maxX, maxY] = getCommonBounds(nonDeleted);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;
  const zoomValue = appState.zoom?.value || 1;

  return {
    scrollX: appState.width / 2 / zoomValue - centerX,
    scrollY: appState.height / 2 / zoomValue - centerY,
  };
};

export const resolveViewportTarget = (
  target: SetViewportOptions["target"],
  elementsMap: NonDeletedSceneElementsMap,
  _appState?: Pick<AppState, "width" | "height" | "zoom" | "scrollX" | "scrollY">,
): {
  bounds: Bounds | null;
  type: "bounds" | "elements" | "link";
} => {
  if (typeof target === "string") {
    const id = isElementLink(target)
      ? parseElementLinkFromURL(target)
      : target;
    if (!id) {
      return { bounds: null, type: "link" };
    }
    const element = elementsMap.get(id);
    if (element) {
      return { bounds: getCommonBounds([element]), type: "link" };
    }
    const groupElements = [...elementsMap.values()].filter((el) =>
      el.groupIds.includes(id),
    );
    if (groupElements.length > 0) {
      return { bounds: getCommonBounds(groupElements), type: "link" };
    }
    return { bounds: null, type: "link" };
  }

  if (
    Array.isArray(target) &&
    target.length === 4 &&
    typeof target[0] === "number"
  ) {
    return { bounds: target as unknown as Bounds, type: "bounds" };
  }

  const elements = (target as readonly ExcalidrawElement[]).filter(
    (el) => !el.isDeleted,
  );
  if (elements.length === 0) {
    return { bounds: null, type: "elements" };
  }

  return { bounds: getCommonBounds(elements), type: "elements" };
};

export const getConstrainedTargetViewport = (
  appState: Pick<
    AppState,
    "width" | "height" | "zoom" | "scrollX" | "scrollY"
  >,
  bounds: Bounds,
  opts?: {
    fit?: ViewportFit;
    offsets?: Offsets;
    lock?: SetViewportOptions["lock"];
  },
): {
  scrollX: number;
  scrollY: number;
  zoom: { value: NormalizedZoomValue };
  scrollConstraints: ScrollConstraints | null;
} => {
  const viewport = computeTargetViewport(bounds, appState, {
    fit: opts?.fit ?? "scale-down",
    offsets: opts?.offsets,
  });

  if (!opts?.lock) {
    return {
      ...viewport,
      scrollConstraints: null,
    };
  }

  const [minX, minY, maxX, maxY] = bounds;
  const lockOpts = typeof opts.lock === "object" ? opts.lock : {};

  const scrollConstraints: ScrollConstraints = {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
    zoom: viewport.zoom.value,
    lockZoom: lockOpts.zoom ?? false,
    overscroll: lockOpts.overscroll ?? DEFAULT_OVERSCROLL,
  };

  return {
    ...viewport,
    scrollConstraints,
  };
};

export const constrainScrollState = (
  appState: Pick<
    AppState,
    "scrollX" | "scrollY" | "zoom" | "width" | "height" | "scrollConstraints"
  >,
  overscroll = 0,
): {
  scrollX: number;
  scrollY: number;
  zoom: { value: NormalizedZoomValue };
} => {
  const constraints = appState.scrollConstraints;
  if (!constraints) {
    return {
      scrollX: appState.scrollX,
      scrollY: appState.scrollY,
      zoom: appState.zoom,
    };
  }

  const clampedZoom = constraints.lockZoom
    ? constraints.zoom
    : getNormalizedZoom(Math.max(appState.zoom.value, constraints.zoom));

  const extraX = overscroll / clampedZoom;
  const extraY = overscroll / clampedZoom;
  const viewportWidth = appState.width / clampedZoom;
  const viewportHeight = appState.height / clampedZoom;

  let scrollX = appState.scrollX;
  let scrollY = appState.scrollY;

  const boxLeft = constraints.x - extraX;
  const boxRight = constraints.x + constraints.width + extraX;
  const boxTop = constraints.y - extraY;
  const boxBottom = constraints.y + constraints.height + extraY;

  if (viewportWidth <= boxRight - boxLeft) {
    const minScrollX = viewportWidth - boxRight;
    const maxScrollX = -boxLeft;
    scrollX = Math.max(minScrollX, Math.min(maxScrollX, scrollX));
  } else {
    const center = constraints.x + constraints.width / 2;
    scrollX = viewportWidth / 2 - center;
  }

  if (viewportHeight <= boxBottom - boxTop) {
    const minScrollY = viewportHeight - boxBottom;
    const maxScrollY = -boxTop;
    scrollY = Math.max(minScrollY, Math.min(maxScrollY, scrollY));
  } else {
    const center = constraints.y + constraints.height / 2;
    scrollY = viewportHeight / 2 - center;
  }

  return {
    scrollX,
    scrollY,
    zoom: { value: clampedZoom },
  };
};

export const isViewportOverscrolled = (
  appState: Pick<
    AppState,
    "scrollX" | "scrollY" | "zoom" | "width" | "height" | "scrollConstraints"
  >,
): boolean => {
  if (!appState.scrollConstraints) {
    return false;
  }
  const tight = constrainScrollState(appState, 0);
  const EPSILON = 0.5;
  return (
    Math.abs(tight.scrollX - appState.scrollX) > EPSILON ||
    Math.abs(tight.scrollY - appState.scrollY) > EPSILON ||
    Math.abs(tight.zoom.value - appState.zoom.value) > 0.001
  );
};

export const setViewportToBounds = (
  appState: AppState,
  bounds: Bounds,
  opts: {
    fit?: ViewportFit;
    offsets?: Offsets;
    animation?: SetViewportOptions["animation"];
  },
  setAppState: React.Component<any, AppState>["setState"],
  onComplete?: () => void,
) => {
  const targetViewport = computeTargetViewport(bounds, appState, {
    fit: opts.fit ?? "scale-down",
    offsets: opts.offsets,
  });

  const duration =
    typeof opts.animation === "object"
      ? opts.animation.duration ?? 250
      : opts.animation
      ? 250
      : 0;

  AnimationController.cancel(SCROLL_TO_CONTENT_ANIMATION_KEY);

  if (duration <= 0) {
    setAppState({
      ...targetViewport,
      scrolledOutside: false,
    });
    onComplete?.();
    return;
  }

  const startScrollX = appState.scrollX;
  const startScrollY = appState.scrollY;
  const startZoom = appState.zoom.value;

  AnimationController.start<{ elapsed: number }>(
    SCROLL_TO_CONTENT_ANIMATION_KEY,
    ({ deltaTime, state }) => {
      const elapsed = (state?.elapsed ?? 0) + deltaTime;
      const t = Math.min(1, elapsed / duration);
      const eased = easeOut(t);

      const nextScrollX =
        startScrollX + (targetViewport.scrollX - startScrollX) * eased;
      const nextScrollY =
        startScrollY + (targetViewport.scrollY - startScrollY) * eased;
      const nextZoom = getNormalizedZoom(
        startZoom + (targetViewport.zoom.value - startZoom) * eased,
      );

      setAppState({
        scrollX: nextScrollX,
        scrollY: nextScrollY,
        zoom: { value: nextZoom },
        scrolledOutside: false,
      });

      if (t >= 1) {
        onComplete?.();
        return null;
      }

      return { elapsed };
    },
  );
};

export const animateToConstraints = (
  appState: AppState,
  setAppState: React.Component<any, AppState>["setState"],
) => {
  if (!appState.scrollConstraints || !isViewportOverscrolled(appState)) {
    return;
  }

  const target = constrainScrollState(appState, 0);
  const startScrollX = appState.scrollX;
  const startScrollY = appState.scrollY;
  const startZoom = appState.zoom.value;
  const duration = 180;

  AnimationController.cancel(SCROLL_TO_CONTENT_ANIMATION_KEY);
  AnimationController.start<{ elapsed: number }>(
    SCROLL_TO_CONTENT_ANIMATION_KEY,
    ({ deltaTime, state }) => {
      const elapsed = (state?.elapsed ?? 0) + deltaTime;
      const t = Math.min(1, elapsed / duration);
      const eased = easeOut(t);

      setAppState({
        scrollX: startScrollX + (target.scrollX - startScrollX) * eased,
        scrollY: startScrollY + (target.scrollY - startScrollY) * eased,
        zoom: {
          value: getNormalizedZoom(
            startZoom + (target.zoom.value - startZoom) * eased,
          ),
        },
      });

      if (t >= 1) {
        return null;
      }
      return { elapsed };
    },
  );
};

export { getVisibleSceneBounds };
