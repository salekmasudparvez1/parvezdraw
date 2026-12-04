import {
  easeOut,
  MAX_ZOOM,
  MIN_ZOOM,
  type Bounds,
} from "@prof/common";
import { clamp } from "@prof/math";
import {
  getCommonBounds,
  getElementsInGroup,
  getNonDeletedElements,
  isElementLink,
  parseElementLinkFromURL,
} from "@prof/element";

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

export const DEFAULT_OVERSCROLL = 60;
export const SCROLL_TO_CONTENT_ANIMATION_KEY = "scrollToContent";
const DEFAULT_SCROLL_ANIMATION_DURATION = 300;
const SNAP_BACK_ANIMATION_DURATION = 200;

export type ViewportFit = "contain" | "scale-down" | "none";

export type ViewportTarget =
  | ExcalidrawElement
  | readonly ExcalidrawElement[]
  | ExcalidrawElement["id"]
  | Bounds;

export type SetViewportOptions = {
  target: ViewportTarget;
  fit?: ViewportFit;
  animation?: boolean | { duration?: number };
  offsets?: ViewportOffsets;
  lock?:
    | boolean
    | {
        zoom?: boolean;
        overscroll?: number;
      };
};

const isBoundsTuple = (target: unknown): target is Bounds =>
  Array.isArray(target) &&
  target.length === 4 &&
  target.every((n) => typeof n === "number");

export const resolveViewportTarget = (
  target: ViewportTarget,
  elementsMap: NonDeletedSceneElementsMap,
  appState: Pick<AppState, "selectedGroupIds">,
): {
  bounds: Bounds | null;
  type: "element" | "elements" | "bounds" | "link" | "unknown";
} => {
  if (isBoundsTuple(target)) {
    return { bounds: target, type: "bounds" };
  }

  if (typeof target === "string") {
    const isLink = isElementLink(target);
    const id = isLink ? parseElementLinkFromURL(target) : target;
    if (!id) {
      return { bounds: null, type: isLink ? "link" : "unknown" };
    }

    const element = elementsMap.get(id);
    if (element && !element.isDeleted) {
      return {
        bounds: getCommonBounds([element]),
        type: isLink ? "link" : "element",
      };
    }

    const groupElements = getElementsInGroup(elementsMap, id).filter(
      (el) => !el.isDeleted,
    );
    if (groupElements.length > 0) {
      return {
        bounds: getCommonBounds(groupElements),
        type: isLink ? "link" : "elements",
      };
    }

    return { bounds: null, type: isLink ? "link" : "unknown" };
  }

  if (Array.isArray(target)) {
    const nonDeleted = target.filter((el) => el && !el.isDeleted);
    if (!nonDeleted.length) {
      return { bounds: null, type: "elements" };
    }
    return { bounds: getCommonBounds(nonDeleted), type: "elements" };
  }

  if (target && typeof target === "object" && "id" in target) {
    if (target.isDeleted) {
      return { bounds: null, type: "element" };
    }
    return { bounds: getCommonBounds([target]), type: "element" };
  }

  void appState;
  return { bounds: null, type: "unknown" };
};

export const zoomToFitBounds = ({
  bounds,
  appState,
  fit = "scale-down",
  canvasOffsets,
}: {
  bounds: Bounds;
  appState: AppState;
  fit?: ViewportFit;
  canvasOffsets?: Offsets;
}) => {
  const [minX, minY, maxX, maxY] = bounds;
  const contentWidth = Math.max(1, maxX - minX);
  const contentHeight = Math.max(1, maxY - minY);

  const offsetTop = canvasOffsets?.top ?? 0;
  const offsetRight = canvasOffsets?.right ?? 0;
  const offsetBottom = canvasOffsets?.bottom ?? 0;
  const offsetLeft = canvasOffsets?.left ?? 0;

  const availableWidth = Math.max(1, appState.width - offsetLeft - offsetRight);
  const availableHeight = Math.max(1, appState.height - offsetTop - offsetBottom);

  let nextZoomValue: number = appState.zoom.value;

  if (fit === "contain") {
    const rawZoom = Math.min(
      availableWidth / contentWidth,
      availableHeight / contentHeight,
    );
    nextZoomValue = clamp(rawZoom, MIN_ZOOM, MAX_ZOOM);
  } else if (fit === "scale-down") {
    const rawZoom = Math.min(
      availableWidth / contentWidth,
      availableHeight / contentHeight,
      1,
    );
    nextZoomValue = clamp(rawZoom, MIN_ZOOM, MAX_ZOOM);
  }

  const nextZoom: AppState["zoom"] = {
    value: getNormalizedZoom(nextZoomValue) as NormalizedZoomValue,
  };

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  const viewportCenterX = offsetLeft + availableWidth / 2;
  const viewportCenterY = offsetTop + availableHeight / 2;

  const scrollX = viewportCenterX / nextZoom.value - centerX;
  const scrollY = viewportCenterY / nextZoom.value - centerY;

  return {
    appState: {
      ...appState,
      scrollX,
      scrollY,
      zoom: nextZoom,
      shouldCacheIgnoreZoom: false,
    },
  };
};

export const getConstrainedTargetViewport = (
  appState: AppState,
  bounds: Bounds,
  opts?: {
    fit?: ViewportFit;
    offsets?: Offsets;
    lock?: SetViewportOptions["lock"];
  },
): {
  scrollX: number;
  scrollY: number;
  zoom: AppState["zoom"];
  scrollConstraints: ScrollConstraints | null;
} => {
  const { appState: fitted } = zoomToFitBounds({
    bounds,
    appState,
    fit: opts?.fit ?? "scale-down",
    canvasOffsets: opts?.offsets,
  });

  let scrollConstraints: ScrollConstraints | null = null;
  if (opts?.lock) {
    const [minX, minY, maxX, maxY] = bounds;
    const lockConfig = typeof opts.lock === "object" ? opts.lock : {};
    scrollConstraints = {
      x: minX,
      y: minY,
      width: Math.max(1, maxX - minX),
      height: Math.max(1, maxY - minY),
      zoom: fitted.zoom.value,
      lockZoom: lockConfig.zoom ?? true,
      overscroll: lockConfig.overscroll ?? DEFAULT_OVERSCROLL,
    };
  }

  return {
    scrollX: fitted.scrollX,
    scrollY: fitted.scrollY,
    zoom: fitted.zoom,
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
  zoom: AppState["zoom"];
} => {
  const constraints = appState.scrollConstraints;
  if (!constraints) {
    return {
      scrollX: appState.scrollX,
      scrollY: appState.scrollY,
      zoom: appState.zoom,
    };
  }

  const nextZoomValue = constraints.lockZoom
    ? Math.max(appState.zoom.value, constraints.zoom)
    : appState.zoom.value;
  const nextZoom =
    nextZoomValue === appState.zoom.value
      ? appState.zoom
      : { value: getNormalizedZoom(nextZoomValue) as NormalizedZoomValue };

  const z = nextZoom.value;
  const sceneOverscroll = overscroll / z;
  const viewportWidthInScene = appState.width / z;
  const viewportHeightInScene = appState.height / z;

  const boxLeft = constraints.x;
  const boxTop = constraints.y;
  const boxRight = constraints.x + constraints.width;
  const boxBottom = constraints.y + constraints.height;

  // Center if viewport is larger than box, otherwise clamp edges inside box
  let minScrollX: number;
  let maxScrollX: number;
  if (viewportWidthInScene >= constraints.width) {
    const centeredX =
      viewportWidthInScene / 2 - (boxLeft + constraints.width / 2);
    minScrollX = centeredX - sceneOverscroll;
    maxScrollX = centeredX + sceneOverscroll;
  } else {
    minScrollX = viewportWidthInScene - boxRight - sceneOverscroll;
    maxScrollX = -boxLeft + sceneOverscroll;
  }

  let minScrollY: number;
  let maxScrollY: number;
  if (viewportHeightInScene >= constraints.height) {
    const centeredY =
      viewportHeightInScene / 2 - (boxTop + constraints.height / 2);
    minScrollY = centeredY - sceneOverscroll;
    maxScrollY = centeredY + sceneOverscroll;
  } else {
    minScrollY = viewportHeightInScene - boxBottom - sceneOverscroll;
    maxScrollY = -boxTop + sceneOverscroll;
  }

  return {
    scrollX: clamp(appState.scrollX, minScrollX, maxScrollX),
    scrollY: clamp(appState.scrollY, minScrollY, maxScrollY),
    zoom: nextZoom,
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
  const clamped = constrainScrollState(appState, 0);
  return (
    Math.abs(clamped.scrollX - appState.scrollX) > 0.5 ||
    Math.abs(clamped.scrollY - appState.scrollY) > 0.5 ||
    Math.abs(clamped.zoom.value - appState.zoom.value) > 0.001
  );
};

export const animateToConstraints = (
  appState: AppState,
  setState: (
    update: Partial<Pick<AppState, "scrollX" | "scrollY" | "zoom" | "shouldCacheIgnoreZoom">>,
  ) => void,
) => {
  if (!appState.scrollConstraints || !isViewportOverscrolled(appState)) {
    return;
  }

  const target = constrainScrollState(appState, 0);
  const startScrollX = appState.scrollX;
  const startScrollY = appState.scrollY;
  const startZoom = appState.zoom.value;

  AnimationController.cancel(SCROLL_TO_CONTENT_ANIMATION_KEY);
  AnimationController.start<{ elapsed: number }>(
    SCROLL_TO_CONTENT_ANIMATION_KEY,
    ({ deltaTime, state }) => {
      const elapsed = (state?.elapsed ?? 0) + deltaTime;
      const progress = Math.min(1, elapsed / SNAP_BACK_ANIMATION_DURATION);
      const t = easeOut(progress);

      setState({
        scrollX: startScrollX + (target.scrollX - startScrollX) * t,
        scrollY: startScrollY + (target.scrollY - startScrollY) * t,
        zoom: {
          value: getNormalizedZoom(
            startZoom + (target.zoom.value - startZoom) * t,
          ) as NormalizedZoomValue,
        },
        shouldCacheIgnoreZoom: progress < 1,
      });

      if (progress >= 1) {
        return null;
      }
      return { elapsed };
    },
  );
};

export const setViewportToBounds = (
  appState: AppState,
  bounds: Bounds,
  opts: {
    fit?: ViewportFit;
    animation?: boolean | { duration?: number };
    offsets?: Offsets;
  },
  setState: (
    update: Partial<
      Pick<AppState, "scrollX" | "scrollY" | "zoom" | "shouldCacheIgnoreZoom">
    >,
  ) => void,
  onDone?: () => void,
) => {
  const { appState: target } = zoomToFitBounds({
    bounds,
    appState,
    fit: opts.fit ?? "scale-down",
    canvasOffsets: opts.offsets,
  });

  AnimationController.cancel(SCROLL_TO_CONTENT_ANIMATION_KEY);

  const shouldAnimate = opts.animation !== false && !!opts.animation;
  const duration =
    typeof opts.animation === "object"
      ? opts.animation.duration ?? DEFAULT_SCROLL_ANIMATION_DURATION
      : DEFAULT_SCROLL_ANIMATION_DURATION;

  if (!shouldAnimate || duration <= 0) {
    setState({
      scrollX: target.scrollX,
      scrollY: target.scrollY,
      zoom: target.zoom,
      shouldCacheIgnoreZoom: false,
    });
    onDone?.();
    return;
  }

  const startScrollX = appState.scrollX;
  const startScrollY = appState.scrollY;
  const startZoom = appState.zoom.value;
  const targetScrollX = target.scrollX;
  const targetScrollY = target.scrollY;
  const targetZoom = target.zoom.value;

  AnimationController.start<{ elapsed: number }>(
    SCROLL_TO_CONTENT_ANIMATION_KEY,
    ({ deltaTime, state }) => {
      const elapsed = (state?.elapsed ?? 0) + deltaTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = easeOut(progress);

      setState({
        scrollX: startScrollX + (targetScrollX - startScrollX) * eased,
        scrollY: startScrollY + (targetScrollY - startScrollY) * eased,
        zoom: {
          value: getNormalizedZoom(
            startZoom + (targetZoom - startZoom) * eased,
          ) as NormalizedZoomValue,
        },
        shouldCacheIgnoreZoom: progress < 1,
      });

      if (progress >= 1) {
        onDone?.();
        return null;
      }

      return { elapsed };
    },
  );
};

export const getScrollToContentState = (
  elements: readonly ExcalidrawElement[],
  appState: AppState,
) => {
  const nonDeleted = getNonDeletedElements(elements);
  if (!nonDeleted.length) {
    return {
      scrollX: appState.scrollX,
      scrollY: appState.scrollY,
      zoom: appState.zoom,
    };
  }
  const bounds = getCommonBounds(nonDeleted);
  const { appState: nextAppState } = zoomToFitBounds({
    bounds,
    appState,
    fit: "scale-down",
  });
  return {
    scrollX: nextAppState.scrollX,
    scrollY: nextAppState.scrollY,
    zoom: nextAppState.zoom,
  };
};
