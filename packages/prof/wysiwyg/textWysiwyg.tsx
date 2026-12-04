import {
  KEYS,
  THEME,
  applyDarkModeFilter,
  getFontString,
  isRTL,
} from "@prof/common";
import {
  getContainerElement,
  getLineHeightInPx,
  getTextElementAngle,
  isBoundToContainer,
  measureText,
  wrapText,
} from "@prof/element";

import type { ExcalidrawTextElement } from "@prof/element/types";

import type { AppClassProperties } from "../types";

export const textWysiwyg = ({
  canvas,
  getViewportCoords,
  onChange,
  onSubmit,
  element,
  excalidrawContainer,
  app,
  initialCaretSceneCoords,
  autoSelect,
}: {
  canvas: HTMLCanvasElement;
  getViewportCoords: (x: number, y: number) => [number, number];
  onChange?: (text: string) => void;
  onSubmit: (data: { viaKeyboard: boolean; nextOriginalText: string }) => void;
  element: ExcalidrawTextElement;
  excalidrawContainer: HTMLDivElement | null;
  app: AppClassProperties;
  initialCaretSceneCoords?: { x: number; y: number } | null;
  autoSelect?: boolean;
}) => {
  const textEditorContainer =
    excalidrawContainer?.querySelector<HTMLDivElement>(
      ".excalidraw-textEditorContainer",
    ) ??
    excalidrawContainer ??
    document.body;

  const editable = document.createElement("textarea");
  editable.dir = "auto";
  editable.tabIndex = 0;
  editable.dataset.type = "wysiwyg";
  editable.className = "excalidraw-wysiwyg";
  editable.value = element.originalText;
  editable.wrap = isBoundToContainer(element) || !element.autoResize ? "soft" : "off";

  let submitted = false;

  const updateWysiwygStyle = () => {
    const appState = app.state;
    const latestElement =
      (app.scene
        .getElementsMapIncludingDeleted()
        .get(element.id) as ExcalidrawTextElement | undefined) ?? element;

    const elementsMap = app.scene.getNonDeletedElementsMap();
    const container = getContainerElement(latestElement, elementsMap);
    const zoom = appState.zoom.value;
    const fontSize = latestElement.fontSize * zoom;
    const lineHeightPx = getLineHeightInPx(
      latestElement.fontSize,
      latestElement.lineHeight,
    );

    const fontWeight = latestElement.customData?.fontWeight || "normal";
    const fontStyle = latestElement.customData?.fontStyle || "normal";
    const textDecoration = latestElement.customData?.textDecoration || "none";
    const textStrokeWidth = Number(latestElement.customData?.textStrokeWidth ?? 0);
    const textStrokeColor =
      latestElement.customData?.textStrokeColor || latestElement.strokeColor;

    const font = getFontString({
      fontSize,
      fontFamily: latestElement.fontFamily,
      customData: latestElement.customData,
    });

    const lines = editable.value.replace(/\r\n?/g, "\n");
    const unwrappedFont = getFontString({
      fontSize: latestElement.fontSize,
      fontFamily: latestElement.fontFamily,
      customData: latestElement.customData,
    });

    const maxWidth = container
      ? latestElement.width
      : !latestElement.autoResize
      ? latestElement.width
      : undefined;

    const wrappedText = maxWidth
      ? wrapText(lines, unwrappedFont, maxWidth)
      : lines;

    const metrics = measureText(
      wrappedText,
      unwrappedFont,
      latestElement.lineHeight,
    );

    const width = Math.max(
      (maxWidth ?? metrics.width) * zoom + 4,
      24,
    );
    const height = Math.max(
      Math.max(metrics.height, lineHeightPx) * zoom + 4,
      lineHeightPx * zoom + 4,
    );

    const [viewportX, viewportY] = getViewportCoords(
      latestElement.x,
      latestElement.y,
    );

    const angle = getTextElementAngle(latestElement, container);
    const color = applyDarkModeFilter(
      latestElement.strokeColor,
      appState.theme === THEME.DARK,
    );

    Object.assign(editable.style, {
      position: "fixed",
      left: `${viewportX + appState.offsetLeft}px`,
      top: `${viewportY + appState.offsetTop}px`,
      width: `${width}px`,
      height: `${height}px`,
      minHeight: `${lineHeightPx * zoom}px`,
      font,
      fontWeight,
      fontStyle,
      textDecoration,
      lineHeight: `${latestElement.lineHeight}`,
      textAlign: latestElement.textAlign,
      color,
      opacity: `${Math.max(0.05, latestElement.opacity / 100)}`,
      transform: angle ? `rotate(${angle}rad)` : "",
      transformOrigin: "center center",
      background: "transparent",
      border: "0",
      outline: "none",
      resize: "none",
      padding: "0",
      margin: "0",
      overflow: "hidden",
      whiteSpace: maxWidth ? "pre-wrap" : "pre",
      wordBreak: "normal",
      boxSizing: "border-box",
      zIndex: "var(--zIndex-wysiwyg, 10)",
      caretColor: color,
      WebkitTextStroke:
        textStrokeWidth > 0 && textStrokeColor !== "transparent"
          ? `${textStrokeWidth * zoom}px ${applyDarkModeFilter(
              textStrokeColor,
              appState.theme === THEME.DARK,
            )}`
          : "",
    });
    editable.dir = isRTL(editable.value) ? "rtl" : "ltr";
  };

  const cleanup = () => {
    window.removeEventListener("pointerdown", handleWindowPointerDown, true);
    editable.removeEventListener("input", handleInput);
    editable.removeEventListener("keydown", handleKeyDown);
    editable.removeEventListener("blur", handleBlur);
    editable.remove();
  };

  const submit = (viaKeyboard = false) => {
    if (submitted) {
      return;
    }
    submitted = true;
    const nextOriginalText = editable.value;
    cleanup();
    onSubmit({ viaKeyboard, nextOriginalText });
  };

  const handleInput = () => {
    onChange?.(editable.value);
    updateWysiwygStyle();
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === KEYS.ESCAPE) {
      event.preventDefault();
      event.stopPropagation();
      submit(true);
      return;
    }
    if (event.key === KEYS.ENTER && event[KEYS.CTRL_OR_CMD]) {
      event.preventDefault();
      event.stopPropagation();
      submit(true);
      return;
    }
    if (event.key === KEYS.TAB) {
      event.preventDefault();
      const start = editable.selectionStart;
      const end = editable.selectionEnd;
      editable.value =
        editable.value.slice(0, start) + "\t" + editable.value.slice(end);
      editable.selectionStart = editable.selectionEnd = start + 1;
      handleInput();
    }
  };

  const handleBlur = () => {
    // Allow interacting with color picker / style panel without losing editor focus unexpectedly
    requestAnimationFrame(() => {
      if (submitted) {
        return;
      }
      const active = document.activeElement;
      if (
        app.state.openPopup ||
        (active instanceof HTMLElement &&
          (active.closest(".vd-properties-panel") ||
            active.closest(".color-picker-container") ||
            active.closest(".excalidraw__color-picker")))
      ) {
        return;
      }
      submit(false);
    });
  };

  const handleWindowPointerDown = (event: PointerEvent) => {
    if (submitted) {
      return;
    }
    const target = event.target as HTMLElement | null;
    if (
      target === editable ||
      target?.closest(".vd-properties-panel") ||
      target?.closest(".color-picker-container") ||
      target?.closest(".excalidraw__color-picker")
    ) {
      return;
    }
    if (canvas.contains(target) || target === canvas) {
      submit(false);
    }
  };

  editable.addEventListener("input", handleInput);
  editable.addEventListener("keydown", handleKeyDown);
  editable.addEventListener("blur", handleBlur);
  window.addEventListener("pointerdown", handleWindowPointerDown, true);

  textEditorContainer.appendChild(editable);
  updateWysiwygStyle();
  editable.focus();

  if (autoSelect && editable.value.length > 0 && !initialCaretSceneCoords) {
    editable.select();
  } else if (editable.value.length > 0) {
    editable.selectionStart = editable.value.length;
    editable.selectionEnd = editable.value.length;
  }

  return () => submit(false);
};
