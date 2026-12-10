import {
  FONT_FAMILY,
  KEYS,
  getFontString,
  getLineHeight,
} from "@prof/common";
import { wrapText } from "@prof/element";

import type {
  ExcalidrawTextElement,
  FontString,
} from "@prof/element/types";

import type { AppClassProperties } from "../types";

interface TextWysiwygParams {
  canvas: HTMLCanvasElement;
  getViewportCoords: (x: number, y: number) => [number, number];
  onChange: (nextOriginalText: string) => void;
  onSubmit: (data: {
    viaKeyboard: boolean;
    nextOriginalText: string;
  }) => void;
  element: ExcalidrawTextElement;
  excalidrawContainer: HTMLDivElement | null;
  app: AppClassProperties;
  initialCaretSceneCoords?: { x: number; y: number } | null;
  autoSelect?: boolean;
}

export const textWysiwyg = ({
  getViewportCoords,
  onChange,
  onSubmit,
  element,
  excalidrawContainer,
  app,
  autoSelect = false,
}: TextWysiwygParams): (() => void) => {
  const container =
    excalidrawContainer?.querySelector<HTMLDivElement>(
      ".excalidraw-textEditorContainer",
    ) ??
    excalidrawContainer ??
    document.body;

  const editable = document.createElement("textarea");
  editable.className = "excalidraw-wysiwyg";
  editable.dir = "auto";
  editable.tabIndex = 0;
  editable.value = element.originalText ?? element.text ?? "";

  let submitted = false;

  const updateStyle = () => {
    const appState = app.state;
    const zoomValue = appState.zoom.value;
    const [viewportX, viewportY] = getViewportCoords(element.x, element.y);

    const fontString = getFontString({
      fontSize: element.fontSize,
      fontFamily: element.fontFamily,
      customData: element.customData,
    }) as FontString;

    const lineHeight = element.lineHeight || getLineHeight(element.fontFamily);
    const width = Math.max(element.width, 40) * zoomValue;
    const height = Math.max(element.height, element.fontSize * lineHeight) * zoomValue;

    Object.assign(editable.style, {
      position: "fixed",
      left: `${viewportX + appState.offsetLeft}px`,
      top: `${viewportY + appState.offsetTop}px`,
      width: `${width}px`,
      minHeight: `${height}px`,
      font: fontString,
      fontSize: `${element.fontSize * zoomValue}px`,
      fontWeight: element.customData?.bold ? "700" : "400",
      fontStyle: element.customData?.italic ? "italic" : "normal",
      textDecoration: element.customData?.underline ? "underline" : "none",
      lineHeight: `${lineHeight}`,
      textAlign: element.textAlign,
      color: element.strokeColor,
      background: "transparent",
      border: "0",
      outline: "none",
      padding: "0",
      margin: "0",
      resize: "none",
      overflow: "hidden",
      whiteSpace: element.autoResize ? "pre" : "pre-wrap",
      wordBreak: "normal",
      transformOrigin: "center center",
      transform: element.angle ? `rotate(${element.angle}rad)` : "",
      zIndex: "100",
    });

    if (element.fontFamily === FONT_FAMILY.Helvetica) {
      editable.style.fontFamily = "Helvetica, Arial, sans-serif";
    }
  };

  updateStyle();

  const submitTextArea = (viaKeyboard: boolean) => {
    if (submitted) {
      return;
    }
    submitted = true;
    cleanup();
    onSubmit({
      viaKeyboard,
      nextOriginalText: editable.value,
    });
  };

  const handleInput = () => {
    const wrapped = element.autoResize
      ? editable.value
      : wrapText(
          editable.value,
          getFontString({
            fontSize: element.fontSize,
            fontFamily: element.fontFamily,
            customData: element.customData,
          }) as FontString,
          Math.max(element.width, 1),
        );
    onChange(editable.value);
    if (wrapped !== undefined) {
      editable.style.height = "auto";
      editable.style.height = `${editable.scrollHeight}px`;
    }
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    event.stopPropagation();
    if (
      event.key === KEYS.ESCAPE ||
      (event[KEYS.CTRL_OR_CMD] && event.key === KEYS.ENTER)
    ) {
      event.preventDefault();
      submitTextArea(true);
    }
  };

  const handleBlur = () => {
    submitTextArea(false);
  };

  const stopWheelPropagation = (event: WheelEvent) => {
    event.stopPropagation();
  };

  const cleanup = () => {
    editable.removeEventListener("input", handleInput);
    editable.removeEventListener("keydown", handleKeyDown);
    editable.removeEventListener("blur", handleBlur);
    editable.removeEventListener("wheel", stopWheelPropagation);
    if (editable.parentNode) {
      editable.parentNode.removeChild(editable);
    }
  };

  editable.addEventListener("input", handleInput);
  editable.addEventListener("keydown", handleKeyDown);
  editable.addEventListener("blur", handleBlur);
  editable.addEventListener("wheel", stopWheelPropagation);

  container.appendChild(editable);

  requestAnimationFrame(() => {
    if (!submitted) {
      editable.focus();
      if (autoSelect && editable.value.length > 0) {
        editable.select();
      }
    }
  });

  return () => {
    submitTextArea(false);
  };
};
