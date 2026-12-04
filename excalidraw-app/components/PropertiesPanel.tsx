/**
 * Vision Suite — Right Properties Panel
 *
 * Context-aware panel for both selected elements AND active tool defaults.
 * Supports Stroke (color, type, width) for every element/tool including Font/Text,
 * Font Family, Font Styles (Bold, Italic, Underline), Fill, Opacity, Roughness,
 * Roundness, Arrowheads, Alignment, and Layer management.
 */

import React, { useState } from "react";
import {
  Palette,
  PenLine,
  Paintbrush,
  Type,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  Layers,
  ChevronDown,
  Copy,
  Trash2,
  Lock,
  Unlock,
  Group,
  Ungroup,
  MoveUp,
  MoveDown,
  MoveHorizontal,
  MoveVertical,
  Bold,
  Italic,
  Underline,
  SlidersHorizontal,
  X,
  ArrowRight,
  Ban,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { FONT_FAMILY, ROUNDNESS } from "@prof/common";
import {
  hasBackground,
  hasStrokeColor,
  hasStrokeStyle,
  hasStrokeWidth,
  canChangeRoundness,
  canHaveArrowheads,
  isTextElement,
  hasBoundTextElement,
} from "@prof/element";

import type {
  Arrowhead,
  ExcalidrawElement,
  ExcalidrawTextElement,
  FillStyle,
  FontFamilyValues,
  StrokeStyle,
  TextAlign,
} from "@prof/element/types";
import type { AppState } from "@prof/core/types";

export interface TextStyleDefaults {
  fontWeight: "normal" | "bold";
  fontStyle: "normal" | "italic";
  textDecoration: "none" | "underline";
  textStrokeWidth: number;
  textStrokeColor: string;
  textStrokeStyle: StrokeStyle;
}

interface PropertiesPanelProps {
  isOpen: boolean;
  onClose: () => void;
  activeTool: string;
  appState: AppState | null;
  allElements: readonly ExcalidrawElement[];
  selectedElements: ExcalidrawElement[];
  textDefaults: TextStyleDefaults;
  onTextDefaultsChange: (updates: Partial<TextStyleDefaults>) => void;
  onUpdateElements: (
    ids: string[],
    updates: Partial<ExcalidrawElement>,
  ) => void;
  onUpdateAppState: (updates: Partial<AppState>) => void;
  onAlignElements: (
    alignment: { axis: "x" | "y"; position: "start" | "center" | "end" },
  ) => void;
  onDistributeElements: (distribution: {
    axis: "x" | "y";
    space: "between";
  }) => void;
  onDeleteElements: (ids: string[]) => void;
  onDuplicateElements: (ids: string[]) => void;
  onBringForward: (ids: string[]) => void;
  onSendBackward: (ids: string[]) => void;
  onGroupElements: (ids: string[]) => void;
  onUngroupElements: (ids: string[]) => void;
  onToggleLock: (ids: string[]) => void;
}

const PRESET_COLORS = [
  "#1e1e1e",
  "#e03131",
  "#2f9e44",
  "#1971c2",
  "#f08c00",
  "#6741d9",
  "#006a4e",
  "#f42a41",
  "#0c8599",
  "#868e96",
  "#ffec99",
  "#ffffff",
];

const FONT_OPTIONS: { label: string; value: FontFamilyValues }[] = [
  { label: "Excalifont (Hand)", value: FONT_FAMILY.Excalifont },
  { label: "Nunito (Rounded)", value: FONT_FAMILY.Nunito },
  { label: "Virgil (Classic)", value: FONT_FAMILY.Virgil },
  { label: "Helvetica (Clean)", value: FONT_FAMILY.Helvetica },
  { label: "Cascadia (Mono)", value: FONT_FAMILY.Cascadia },
  { label: "Lilita One (Display)", value: FONT_FAMILY["Lilita One"] },
  { label: "Comic Shanns", value: FONT_FAMILY["Comic Shanns"] },
  { label: "Liberation Sans", value: FONT_FAMILY["Liberation Sans"] },
  { label: "Assistant", value: FONT_FAMILY.Assistant },
];

const STROKE_WIDTH_PRESETS = [
  { label: "Thin", value: 1 },
  { label: "Med", value: 2 },
  { label: "Bold", value: 4 },
  { label: "Heavy", value: 8 },
];

const FONT_SIZE_PRESETS = [
  { label: "S", value: 16 },
  { label: "M", value: 20 },
  { label: "L", value: 28 },
  { label: "XL", value: 36 },
];

const ARROWHEAD_OPTIONS: { label: string; value: Arrowhead | null }[] = [
  { label: "None", value: null },
  { label: "Arrow", value: "arrow" },
  { label: "Triangle", value: "triangle" },
  { label: "Dot", value: "dot" },
  { label: "Bar", value: "bar" },
  { label: "Diamond", value: "diamond" },
];

const TOOL_LABELS: Record<string, string> = {
  selection: "Canvas Defaults",
  hand: "Canvas Defaults",
  rectangle: "Rectangle Defaults",
  diamond: "Diamond Defaults",
  ellipse: "Ellipse Defaults",
  line: "Line Defaults",
  arrow: "Arrow Defaults",
  freedraw: "Pen / Freedraw Defaults",
  text: "Text & Font Defaults",
  frame: "Frame Defaults",
  lasso: "Lasso Selection",
  eraser: "Eraser Tool",
  laser: "Laser Pointer",
};

const Section: React.FC<{
  title: string;
  icon: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, icon, defaultOpen = true, children }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="vd-properties-panel__section">
      <button
        type="button"
        className="vd-properties-panel__section-header"
        onClick={() => setIsOpen(!isOpen)}
      >
        <div className="vd-properties-panel__section-title">
          {icon}
          <span>{title}</span>
        </div>
        <motion.div
          animate={{ rotate: isOpen ? 0 : -90 }}
          transition={{ duration: 0.15 }}
        >
          <ChevronDown size={14} />
        </motion.div>
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
            style={{ overflow: "hidden" }}
          >
            <div className="vd-properties-panel__section-content">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ColorPicker: React.FC<{
  value: string;
  onChange: (color: string) => void;
  label?: string;
  allowTransparent?: boolean;
}> = ({ value, onChange, label, allowTransparent = false }) => {
  const [showPresets, setShowPresets] = useState(false);
  const safeHex =
    value && value !== "transparent" && /^#[0-9a-f]{3,8}$/i.test(value)
      ? value.length === 4
        ? `#${value[1]}${value[1]}${value[2]}${value[2]}${value[3]}${value[3]}`
        : value.slice(0, 7)
      : "#1e1e1e";

  return (
    <div className="vd-properties-panel__color-picker">
      {label && (
        <span className="vd-properties-panel__sublabel">{label}</span>
      )}
      <div className="vd-properties-panel__color-input">
        <button
          type="button"
          className={`vd-color-swatch ${value === "transparent" ? "vd-color-swatch--transparent" : ""}`}
          style={value !== "transparent" ? { background: value } : undefined}
          onClick={() => setShowPresets(!showPresets)}
          title="Toggle color palette"
        />
        <input
          type="color"
          className="vd-color-native"
          value={safeHex}
          onChange={(e) => onChange(e.target.value)}
          title="Pick custom color"
        />
        <input
          type="text"
          className="vd-input vd-input--sm"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ flex: 1 }}
        />
        {allowTransparent && (
          <button
            type="button"
            className={`vd-btn vd-btn--icon vd-btn--sm ${value === "transparent" ? "vd-btn--active" : "vd-btn--ghost"}`}
            onClick={() => onChange("transparent")}
            title="Transparent"
          >
            <Ban size={13} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {showPresets && (
          <motion.div
            className="vd-properties-panel__presets"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
          >
            {allowTransparent && (
              <button
                type="button"
                className={`vd-color-swatch vd-color-swatch--transparent ${value === "transparent" ? "vd-color-swatch--active" : ""}`}
                onClick={() => {
                  onChange("transparent");
                  setShowPresets(false);
                }}
                title="Transparent"
              />
            )}
            {PRESET_COLORS.map((color) => (
              <button
                type="button"
                key={color}
                className={`vd-color-swatch ${value === color ? "vd-color-swatch--active" : ""}`}
                style={{ background: color }}
                onClick={() => {
                  onChange(color);
                  setShowPresets(false);
                }}
                title={color}
              />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const SliderInput: React.FC<{
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}> = ({ label, value, min, max, step = 1, unit = "", onChange }) => {
  return (
    <div className="vd-properties-panel__slider">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 4,
        }}
      >
        <span className="vd-properties-panel__sublabel" style={{ margin: 0 }}>
          {label}
        </span>
        <span className="vd-properties-panel__value">
          {Math.round(value)}
          {unit}
        </span>
      </div>
      <div className="vd-properties-panel__slider-input">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="vd-range"
        />
      </div>
    </div>
  );
};

const StrokePreviewIcon: React.FC<{ kind: StrokeStyle }> = ({ kind }) => {
  const dashArray =
    kind === "dashed" ? "6 4" : kind === "dotted" ? "1.5 3.5" : undefined;
  return (
    <svg width="24" height="10" viewBox="0 0 24 10" fill="none">
      <line
        x1="2"
        y1="5"
        x2="22"
        y2="5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray={dashArray}
      />
    </svg>
  );
};

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({
  isOpen,
  onClose,
  activeTool,
  appState,
  allElements,
  selectedElements,
  textDefaults,
  onTextDefaultsChange,
  onUpdateElements,
  onUpdateAppState,
  onAlignElements,
  onDistributeElements,
  onDeleteElements,
  onDuplicateElements,
  onBringForward,
  onSendBackward,
  onGroupElements,
  onUngroupElements,
  onToggleLock,
}) => {
  const [activeTab, setActiveTab] = useState<"style" | "align" | "layer">(
    "style",
  );

  if (!isOpen) {
    return null;
  }

  const hasSelection = selectedElements.length > 0;
  const primaryElement = selectedElements[0];
  const isMultiSelect = selectedElements.length > 1;
  const selectedIds = selectedElements.map((el) => el.id);

  // Also resolve any bound text elements inside selected containers
  const boundTextElements: ExcalidrawTextElement[] = selectedElements
    .map((el) => {
      if (isTextElement(el)) {
        return el;
      }
      if (hasBoundTextElement(el)) {
        const textBinding = el.boundElements?.find((b) => b.type === "text");
        if (textBinding) {
          const found = allElements.find(
            (candidate) =>
              !candidate.isDeleted &&
              candidate.id === textBinding.id &&
              isTextElement(candidate),
          );
          return found as ExcalidrawTextElement | undefined;
        }
      }
      return undefined;
    })
    .filter((el): el is ExcalidrawTextElement => Boolean(el));

  const primaryTextElement = boundTextElements[0] ?? null;

  // Determine which sections should be visible based on selection or active tool
  const effectiveTypes = hasSelection
    ? selectedElements.map((el) => el.type)
    : [activeTool === "selection" || activeTool === "hand" ? "rectangle" : activeTool];

  const showStrokeSection = effectiveTypes.some(
    (t) => hasStrokeColor(t as any) || hasStrokeWidth(t as any) || hasStrokeStyle(t as any),
  );
  const showStrokeWidthAndType = effectiveTypes.some(
    (t) => t !== "text" && (hasStrokeWidth(t as any) || hasStrokeStyle(t as any)),
  );
  const showFillSection = effectiveTypes.some((t) => hasBackground(t as any));
  const showRoundness = effectiveTypes.some((t) => canChangeRoundness(t as any));
  const showArrowheads = effectiveTypes.some((t) => canHaveArrowheads(t as any));
  const showRoughness = effectiveTypes.some(
    (t) => t !== "text" && t !== "freedraw" && t !== "image" && t !== "frame",
  );
  const showTypographySection =
    activeTool === "text" ||
    boundTextElements.length > 0 ||
    effectiveTypes.some((t) => t === "text");

  // Current effective values
  const strokeColor = hasSelection
    ? primaryElement.strokeColor
    : appState?.currentItemStrokeColor ?? "#1e1e1e";
  const strokeWidth = hasSelection
    ? primaryElement.strokeWidth
    : appState?.currentItemStrokeWidth ?? 2;
  const strokeStyle: StrokeStyle = hasSelection
    ? primaryElement.strokeStyle
    : appState?.currentItemStrokeStyle ?? "solid";

  const backgroundColor = hasSelection
    ? primaryElement.backgroundColor
    : appState?.currentItemBackgroundColor ?? "transparent";
  const fillStyle: FillStyle = hasSelection
    ? primaryElement.fillStyle
    : appState?.currentItemFillStyle ?? "solid";
  const opacity = hasSelection
    ? primaryElement.opacity
    : appState?.currentItemOpacity ?? 100;
  const roughness = hasSelection
    ? primaryElement.roughness
    : appState?.currentItemRoughness ?? 1;
  const isRound = hasSelection
    ? primaryElement.roundness !== null
    : appState?.currentItemRoundness === "round";

  const startArrowhead =
    hasSelection && "startArrowhead" in primaryElement
      ? primaryElement.startArrowhead
      : appState?.currentItemStartArrowhead ?? null;
  const endArrowhead =
    hasSelection && "endArrowhead" in primaryElement
      ? primaryElement.endArrowhead
      : appState?.currentItemEndArrowhead ?? "arrow";

  // Typography effective values (from selected text/bound text or tool defaults)
  const fontFamily: FontFamilyValues =
    primaryTextElement?.fontFamily ??
    appState?.currentItemFontFamily ??
    FONT_FAMILY.Excalifont;
  const fontSize: number =
    primaryTextElement?.fontSize ?? appState?.currentItemFontSize ?? 20;
  const textAlign: TextAlign =
    primaryTextElement?.textAlign ?? appState?.currentItemTextAlign ?? "left";
  const fontWeight: "normal" | "bold" =
    (primaryTextElement?.customData?.fontWeight as "normal" | "bold") ??
    textDefaults.fontWeight;
  const fontStyle: "normal" | "italic" =
    (primaryTextElement?.customData?.fontStyle as "normal" | "italic") ??
    textDefaults.fontStyle;
  const textDecoration: "none" | "underline" =
    (primaryTextElement?.customData?.textDecoration as
      | "none"
      | "underline") ?? textDefaults.textDecoration;
  const textStrokeWidth: number =
    primaryTextElement?.customData?.textStrokeWidth !== undefined
      ? Number(primaryTextElement.customData.textStrokeWidth)
      : textDefaults.textStrokeWidth;
  const textStrokeColor: string =
    (primaryTextElement?.customData?.textStrokeColor as string) ??
    textDefaults.textStrokeColor;
  const textStrokeStyle: StrokeStyle =
    (primaryTextElement?.customData?.textStrokeStyle as StrokeStyle) ??
    textDefaults.textStrokeStyle;

  const isLocked =
    hasSelection && selectedElements.every((el) => el.locked);

  // Helpers that update selected elements AND tool defaults simultaneously
  const applyElementAndAppState = (
    elementUpdates: Partial<ExcalidrawElement>,
    appStateUpdates?: Partial<AppState>,
  ) => {
    if (hasSelection) {
      onUpdateElements(selectedIds, elementUpdates);
    }
    if (appStateUpdates) {
      onUpdateAppState(appStateUpdates);
    }
  };

  const applyTextProperty = (
    textUpdates: Partial<ExcalidrawTextElement>,
    appStateUpdates?: Partial<AppState>,
  ) => {
    if (boundTextElements.length > 0) {
      onUpdateElements(
        boundTextElements.map((el) => el.id),
        textUpdates as Partial<ExcalidrawElement>,
      );
    }
    if (appStateUpdates) {
      onUpdateAppState(appStateUpdates);
    }
  };

  const applyTextCustomStyle = (updates: Partial<TextStyleDefaults>) => {
    onTextDefaultsChange(updates);
    if (boundTextElements.length > 0) {
      boundTextElements.forEach((txt) => {
        onUpdateElements([txt.id], {
          customData: {
            ...(txt.customData ?? {}),
            ...updates,
          },
        });
      });
    }
  };

  const panelSubtitle = hasSelection
    ? isMultiSelect
      ? `${selectedElements.length} selected`
      : primaryElement.type
    : TOOL_LABELS[activeTool] ?? `${activeTool} tool`;

  return (
    <aside
      className="vd-properties-panel"
      aria-label="Element & Tool Properties"
    >
      {/* Header */}
      <div className="vd-properties-panel__header">
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <SlidersHorizontal size={15} />
          <span className="vd-properties-panel__title">Properties</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
          <span className="vd-properties-panel__badge">{panelSubtitle}</span>
          <button
            type="button"
            className="vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm"
            onClick={onClose}
            title="Hide Properties Panel"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="vd-properties-panel__tabs">
        <button
          type="button"
          className={`vd-properties-panel__tab ${activeTab === "style" ? "vd-properties-panel__tab--active" : ""}`}
          onClick={() => setActiveTab("style")}
        >
          <Palette size={14} />
          Style
        </button>
        <button
          type="button"
          className={`vd-properties-panel__tab ${activeTab === "align" ? "vd-properties-panel__tab--active" : ""}`}
          onClick={() => setActiveTab("align")}
        >
          <AlignLeft size={14} />
          Align
        </button>
        <button
          type="button"
          className={`vd-properties-panel__tab ${activeTab === "layer" ? "vd-properties-panel__tab--active" : ""}`}
          onClick={() => setActiveTab("layer")}
        >
          <Layers size={14} />
          Layer
        </button>
      </div>

      {/* Content */}
      <div className="vd-properties-panel__content">
        {activeTab === "style" && (
          <>
            {/* Stroke Section */}
            {showStrokeSection && (
              <Section
                title={
                  effectiveTypes.every((t) => t === "text")
                    ? "Text Color"
                    : "Stroke"
                }
                icon={<PenLine size={14} />}
              >
                <ColorPicker
                  value={strokeColor}
                  onChange={(color) =>
                    applyElementAndAppState(
                      { strokeColor: color },
                      { currentItemStrokeColor: color },
                    )
                  }
                  label={
                    effectiveTypes.every((t) => t === "text")
                      ? "Text Fill Color"
                      : "Stroke Color"
                  }
                  allowTransparent={!effectiveTypes.every((t) => t === "text")}
                />

                {showStrokeWidthAndType && (
                  <>
                    <span className="vd-properties-panel__sublabel">
                      Stroke Type
                    </span>
                    <div className="vd-properties-panel__segmented">
                      {(["solid", "dashed", "dotted"] as StrokeStyle[]).map(
                        (style) => (
                          <button
                            key={style}
                            type="button"
                            className={`vd-properties-panel__seg-btn ${strokeStyle === style ? "vd-properties-panel__seg-btn--active" : ""}`}
                            onClick={() =>
                              applyElementAndAppState(
                                { strokeStyle: style },
                                { currentItemStrokeStyle: style },
                              )
                            }
                            title={`Stroke type: ${style}`}
                          >
                            <StrokePreviewIcon kind={style} />
                          </button>
                        ),
                      )}
                    </div>

                    <span className="vd-properties-panel__sublabel">
                      Stroke Width
                    </span>
                    <div className="vd-properties-panel__segmented vd-properties-panel__segmented--4">
                      {STROKE_WIDTH_PRESETS.map((preset) => (
                        <button
                          key={preset.value}
                          type="button"
                          className={`vd-properties-panel__seg-btn ${strokeWidth === preset.value ? "vd-properties-panel__seg-btn--active" : ""}`}
                          onClick={() =>
                            applyElementAndAppState(
                              { strokeWidth: preset.value },
                              { currentItemStrokeWidth: preset.value },
                            )
                          }
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                    <SliderInput
                      label="Custom Width"
                      value={strokeWidth}
                      min={1}
                      max={20}
                      unit="px"
                      onChange={(val) =>
                        applyElementAndAppState(
                          { strokeWidth: val },
                          { currentItemStrokeWidth: val },
                        )
                      }
                    />
                  </>
                )}
              </Section>
            )}

            {/* Font & Typography + Font Stroke Section */}
            {showTypographySection && (
              <Section title="Font & Text Style" icon={<Type size={14} />}>
                <span className="vd-properties-panel__sublabel">
                  Font Family
                </span>
                <select
                  className="vd-select vd-select--sm"
                  value={fontFamily}
                  onChange={(e) => {
                    const nextFamily = Number(
                      e.target.value,
                    ) as FontFamilyValues;
                    applyTextProperty(
                      { fontFamily: nextFamily },
                      { currentItemFontFamily: nextFamily },
                    );
                  }}
                >
                  {FONT_OPTIONS.map((font) => (
                    <option key={font.value} value={font.value}>
                      {font.label}
                    </option>
                  ))}
                </select>

                <span className="vd-properties-panel__sublabel">
                  Font Style
                </span>
                <div className="vd-properties-panel__segmented">
                  <button
                    type="button"
                    className={`vd-properties-panel__seg-btn ${fontWeight === "bold" ? "vd-properties-panel__seg-btn--active" : ""}`}
                    onClick={() =>
                      applyTextCustomStyle({
                        fontWeight: fontWeight === "bold" ? "normal" : "bold",
                      })
                    }
                    title="Bold"
                  >
                    <Bold size={13} />
                    <span>Bold</span>
                  </button>
                  <button
                    type="button"
                    className={`vd-properties-panel__seg-btn ${fontStyle === "italic" ? "vd-properties-panel__seg-btn--active" : ""}`}
                    onClick={() =>
                      applyTextCustomStyle({
                        fontStyle: fontStyle === "italic" ? "normal" : "italic",
                      })
                    }
                    title="Italic"
                  >
                    <Italic size={13} />
                    <span>Italic</span>
                  </button>
                  <button
                    type="button"
                    className={`vd-properties-panel__seg-btn ${textDecoration === "underline" ? "vd-properties-panel__seg-btn--active" : ""}`}
                    onClick={() =>
                      applyTextCustomStyle({
                        textDecoration:
                          textDecoration === "underline"
                            ? "none"
                            : "underline",
                      })
                    }
                    title="Underline"
                  >
                    <Underline size={13} />
                    <span>Under</span>
                  </button>
                </div>

                <span className="vd-properties-panel__sublabel">Font Size</span>
                <div className="vd-properties-panel__segmented vd-properties-panel__segmented--4">
                  {FONT_SIZE_PRESETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      className={`vd-properties-panel__seg-btn ${Math.round(fontSize) === preset.value ? "vd-properties-panel__seg-btn--active" : ""}`}
                      onClick={() =>
                        applyTextProperty(
                          { fontSize: preset.value },
                          { currentItemFontSize: preset.value },
                        )
                      }
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <SliderInput
                  label="Custom Size"
                  value={fontSize}
                  min={8}
                  max={120}
                  unit="px"
                  onChange={(val) =>
                    applyTextProperty(
                      { fontSize: val },
                      { currentItemFontSize: val },
                    )
                  }
                />

                <span className="vd-properties-panel__sublabel">
                  Text Align
                </span>
                <div className="vd-properties-panel__segmented">
                  {(["left", "center", "right"] as TextAlign[]).map((align) => (
                    <button
                      key={align}
                      type="button"
                      className={`vd-properties-panel__seg-btn ${textAlign === align ? "vd-properties-panel__seg-btn--active" : ""}`}
                      onClick={() =>
                        applyTextProperty(
                          { textAlign: align },
                          { currentItemTextAlign: align },
                        )
                      }
                      title={`Align ${align}`}
                    >
                      {align === "left" ? (
                        <AlignLeft size={14} />
                      ) : align === "center" ? (
                        <AlignCenter size={14} />
                      ) : (
                        <AlignRight size={14} />
                      )}
                    </button>
                  ))}
                </div>

                <div
                  className="vd-divider"
                  style={{ margin: "8px 0 10px" }}
                />

                <SliderInput
                  label="Font Stroke Width"
                  value={textStrokeWidth}
                  min={0}
                  max={10}
                  step={0.5}
                  unit="px"
                  onChange={(val) =>
                    applyTextCustomStyle({ textStrokeWidth: val })
                  }
                />

                <span className="vd-properties-panel__sublabel">
                  Font Stroke Type
                </span>
                <div className="vd-properties-panel__segmented">
                  {(["solid", "dashed", "dotted"] as StrokeStyle[]).map(
                    (style) => (
                      <button
                        key={style}
                        type="button"
                        className={`vd-properties-panel__seg-btn ${textStrokeStyle === style ? "vd-properties-panel__seg-btn--active" : ""}`}
                        onClick={() =>
                          applyTextCustomStyle({ textStrokeStyle: style })
                        }
                        title={`Font stroke type: ${style}`}
                      >
                        <StrokePreviewIcon kind={style} />
                      </button>
                    ),
                  )}
                </div>

                <ColorPicker
                  value={textStrokeColor}
                  onChange={(color) =>
                    applyTextCustomStyle({ textStrokeColor: color })
                  }
                  label="Font Stroke Color"
                />
              </Section>
            )}

            {/* Fill & Appearance Section */}
            <Section title="Fill & Appearance" icon={<Paintbrush size={14} />}>
              {showFillSection && (
                <>
                  <ColorPicker
                    value={backgroundColor}
                    onChange={(color) =>
                      applyElementAndAppState(
                        { backgroundColor: color },
                        { currentItemBackgroundColor: color },
                      )
                    }
                    label="Fill Color"
                    allowTransparent
                  />

                  <span className="vd-properties-panel__sublabel">
                    Fill Pattern
                  </span>
                  <div className="vd-properties-panel__segmented vd-properties-panel__segmented--4">
                    {(
                      [
                        { id: "solid", label: "Solid" },
                        { id: "hachure", label: "Line" },
                        { id: "cross-hatch", label: "Cross" },
                        { id: "zigzag", label: "Zig" },
                      ] as { id: FillStyle; label: string }[]
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        className={`vd-properties-panel__seg-btn ${fillStyle === item.id ? "vd-properties-panel__seg-btn--active" : ""}`}
                        onClick={() =>
                          applyElementAndAppState(
                            { fillStyle: item.id },
                            { currentItemFillStyle: item.id },
                          )
                        }
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </>
              )}

              <SliderInput
                label="Opacity"
                value={opacity}
                min={0}
                max={100}
                unit="%"
                onChange={(val) =>
                  applyElementAndAppState(
                    { opacity: val },
                    { currentItemOpacity: val },
                  )
                }
              />

              {showRoughness && (
                <>
                  <span className="vd-properties-panel__sublabel">
                    Sloppiness / Roughness
                  </span>
                  <div className="vd-properties-panel__segmented">
                    {[
                      { label: "Clean", value: 0 },
                      { label: "Artist", value: 1 },
                      { label: "Sketch", value: 2 },
                    ].map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`vd-properties-panel__seg-btn ${roughness === opt.value ? "vd-properties-panel__seg-btn--active" : ""}`}
                        onClick={() =>
                          applyElementAndAppState(
                            { roughness: opt.value },
                            { currentItemRoughness: opt.value },
                          )
                        }
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </>
              )}

              {showRoundness && (
                <>
                  <span className="vd-properties-panel__sublabel">
                    Corners
                  </span>
                  <div className="vd-properties-panel__segmented vd-properties-panel__segmented--2">
                    <button
                      type="button"
                      className={`vd-properties-panel__seg-btn ${!isRound ? "vd-properties-panel__seg-btn--active" : ""}`}
                      onClick={() =>
                        applyElementAndAppState(
                          { roundness: null },
                          { currentItemRoundness: "sharp" },
                        )
                      }
                    >
                      Sharp
                    </button>
                    <button
                      type="button"
                      className={`vd-properties-panel__seg-btn ${isRound ? "vd-properties-panel__seg-btn--active" : ""}`}
                      onClick={() =>
                        applyElementAndAppState(
                          {
                            roundness: {
                              type:
                                primaryElement?.type === "line" ||
                                activeTool === "line"
                                  ? ROUNDNESS.PROPORTIONAL_RADIUS
                                  : ROUNDNESS.ADAPTIVE_RADIUS,
                            },
                          },
                          { currentItemRoundness: "round" },
                        )
                      }
                    >
                      Round
                    </button>
                  </div>
                </>
              )}
            </Section>

            {/* Arrowheads */}
            {showArrowheads && (
              <Section title="Arrowheads" icon={<ArrowRight size={14} />}>
                <span className="vd-properties-panel__sublabel">Start</span>
                <select
                  className="vd-select vd-select--sm"
                  value={startArrowhead ?? ""}
                  onChange={(e) => {
                    const val = (e.target.value || null) as Arrowhead | null;
                    applyElementAndAppState(
                      { startArrowhead: val } as any,
                      { currentItemStartArrowhead: val },
                    );
                  }}
                >
                  {ARROWHEAD_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value ?? ""}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <span className="vd-properties-panel__sublabel">End</span>
                <select
                  className="vd-select vd-select--sm"
                  value={endArrowhead ?? ""}
                  onChange={(e) => {
                    const val = (e.target.value || null) as Arrowhead | null;
                    applyElementAndAppState(
                      { endArrowhead: val } as any,
                      { currentItemEndArrowhead: val },
                    );
                  }}
                >
                  {ARROWHEAD_OPTIONS.map((opt) => (
                    <option key={opt.label} value={opt.value ?? ""}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </Section>
            )}
          </>
        )}

        {activeTab === "align" && (
          <>
            {selectedElements.length < 2 ? (
              <div
                className="vd-properties-panel__empty"
                style={{ padding: "32px 12px" }}
              >
                <AlignLeft size={28} strokeWidth={1.5} />
                <p>Select 2 or more elements to align or distribute them</p>
              </div>
            ) : (
              <>
                <Section title="Alignment" icon={<AlignLeft size={14} />}>
                  <div className="vd-properties-panel__align-grid">
                    <button
                      type="button"
                      className="vd-btn vd-btn--icon vd-btn--ghost"
                      title="Align left"
                      onClick={() =>
                        onAlignElements({ axis: "x", position: "start" })
                      }
                    >
                      <AlignLeft size={16} />
                    </button>
                    <button
                      type="button"
                      className="vd-btn vd-btn--icon vd-btn--ghost"
                      title="Align center horizontally"
                      onClick={() =>
                        onAlignElements({ axis: "x", position: "center" })
                      }
                    >
                      <AlignCenter size={16} />
                    </button>
                    <button
                      type="button"
                      className="vd-btn vd-btn--icon vd-btn--ghost"
                      title="Align right"
                      onClick={() =>
                        onAlignElements({ axis: "x", position: "end" })
                      }
                    >
                      <AlignRight size={16} />
                    </button>
                    <div className="vd-divider--vertical" />
                    <button
                      type="button"
                      className="vd-btn vd-btn--icon vd-btn--ghost"
                      title="Align top"
                      onClick={() =>
                        onAlignElements({ axis: "y", position: "start" })
                      }
                    >
                      <AlignStartVertical size={16} />
                    </button>
                    <button
                      type="button"
                      className="vd-btn vd-btn--icon vd-btn--ghost"
                      title="Align center vertically"
                      onClick={() =>
                        onAlignElements({ axis: "y", position: "center" })
                      }
                    >
                      <AlignCenterVertical size={16} />
                    </button>
                    <button
                      type="button"
                      className="vd-btn vd-btn--icon vd-btn--ghost"
                      title="Align bottom"
                      onClick={() =>
                        onAlignElements({ axis: "y", position: "end" })
                      }
                    >
                      <AlignEndVertical size={16} />
                    </button>
                  </div>
                </Section>

                <Section
                  title="Distribution"
                  icon={<MoveHorizontal size={14} />}
                >
                  <div className="vd-properties-panel__align-grid">
                    <button
                      type="button"
                      className="vd-btn vd-btn--ghost vd-btn--sm"
                      disabled={selectedElements.length < 3}
                      onClick={() =>
                        onDistributeElements({ axis: "x", space: "between" })
                      }
                      title="Distribute horizontally (3+ elements)"
                    >
                      <MoveHorizontal size={15} />
                      <span>Horizontal</span>
                    </button>
                    <button
                      type="button"
                      className="vd-btn vd-btn--ghost vd-btn--sm"
                      disabled={selectedElements.length < 3}
                      onClick={() =>
                        onDistributeElements({ axis: "y", space: "between" })
                      }
                      title="Distribute vertically (3+ elements)"
                    >
                      <MoveVertical size={15} />
                      <span>Vertical</span>
                    </button>
                  </div>
                </Section>
              </>
            )}
          </>
        )}

        {activeTab === "layer" && (
          <>
            {!hasSelection ? (
              <div
                className="vd-properties-panel__empty"
                style={{ padding: "32px 12px" }}
              >
                <Layers size={28} strokeWidth={1.5} />
                <p>Select an element to arrange, group, lock, or duplicate</p>
              </div>
            ) : (
              <>
                <Section title="Arrange" icon={<Layers size={14} />}>
                  <div className="vd-properties-panel__layer-actions">
                    <button
                      type="button"
                      className="vd-btn vd-btn--ghost vd-btn--sm"
                      onClick={() => onBringForward(selectedIds)}
                    >
                      <MoveUp size={14} />
                      Bring Forward
                    </button>
                    <button
                      type="button"
                      className="vd-btn vd-btn--ghost vd-btn--sm"
                      onClick={() => onSendBackward(selectedIds)}
                    >
                      <MoveDown size={14} />
                      Send Backward
                    </button>
                  </div>
                </Section>

                <Section title="Group & Lock" icon={<Group size={14} />}>
                  <div className="vd-properties-panel__layer-actions">
                    <button
                      type="button"
                      className="vd-btn vd-btn--ghost vd-btn--sm"
                      onClick={() => onGroupElements(selectedIds)}
                      disabled={selectedElements.length < 2}
                    >
                      <Group size={14} />
                      Group
                    </button>
                    <button
                      type="button"
                      className="vd-btn vd-btn--ghost vd-btn--sm"
                      onClick={() => onUngroupElements(selectedIds)}
                      disabled={
                        !selectedElements.some((el) => el.groupIds.length > 0)
                      }
                    >
                      <Ungroup size={14} />
                      Ungroup
                    </button>
                    <button
                      type="button"
                      className="vd-btn vd-btn--ghost vd-btn--sm"
                      onClick={() => onToggleLock(selectedIds)}
                    >
                      {isLocked ? <Unlock size={14} /> : <Lock size={14} />}
                      {isLocked ? "Unlock" : "Lock"}
                    </button>
                  </div>
                </Section>

                <Section title="Actions" icon={<Copy size={14} />}>
                  <div className="vd-properties-panel__layer-actions">
                    <button
                      type="button"
                      className="vd-btn vd-btn--ghost vd-btn--sm"
                      onClick={() => onDuplicateElements(selectedIds)}
                    >
                      <Copy size={14} />
                      Duplicate
                    </button>
                    <button
                      type="button"
                      className="vd-btn vd-btn--ghost vd-btn--sm vd-btn--danger"
                      onClick={() => onDeleteElements(selectedIds)}
                    >
                      <Trash2 size={14} />
                      Delete
                    </button>
                  </div>
                </Section>
              </>
            )}
          </>
        )}
      </div>
    </aside>
  );
};
