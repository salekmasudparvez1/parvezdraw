/**
 * Vision Suite — Right Sidebar System (Inspector, Arrange, Layers & Activity Rail)
 */

import React, { useMemo, useState } from "react";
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
  ChevronsUp,
  ChevronsDown,
  MoveHorizontal,
  MoveVertical,
  SlidersHorizontal,
  LayoutGrid,
  PanelRightClose,
  PanelRightOpen,
  FolderClock,
  Square,
  Circle,
  Diamond,
  Minus,
  ArrowUpRight,
  Pen,
  Image as ImageIcon,
  Frame,
  Grid3X3,
  Magnet,
  Crosshair,
  RotateCcw,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { FONT_FAMILY, ROUNDNESS } from "@prof/common";
import type {
  ExcalidrawElement,
  FillStyle,
  FontFamilyValues,
  StrokeStyle,
  TextAlign,
} from "@prof/element/types";

export type RightSidebarTab = "style" | "arrange" | "layers";

export interface RightSidebarProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  activeTab: RightSidebarTab;
  onTabChange: (tab: RightSidebarTab) => void;
  selectedElements: readonly ExcalidrawElement[];
  allElements: readonly ExcalidrawElement[];
  canvasBackgroundColor: string;
  onCanvasBackgroundChange: (color: string) => void;
  gridEnabled: boolean;
  onGridToggle: () => void;
  snapEnabled: boolean;
  onSnapToggle: () => void;
  defaultStrokeColor: string;
  defaultBackgroundColor: string;
  defaultOpacity: number;
  onUpdateDefaultStyle: (updates: {
    strokeColor?: string;
    backgroundColor?: string;
    opacity?: number;
  }) => void;
  onUpdateElements: (ids: string[], updates: Record<string, any>) => void;
  onSelectElement: (id: string, focus?: boolean) => void;
  onDeleteElements: (ids: string[]) => void;
  onDuplicateElements: (ids: string[]) => void;
  onBringForward: (ids: string[]) => void;
  onSendBackward: (ids: string[]) => void;
  onBringToFront: (ids: string[]) => void;
  onSendToBack: (ids: string[]) => void;
  onAlignElements: (
    axis: "x" | "y",
    position: "start" | "center" | "end",
  ) => void;
  onDistributeElements: (axis: "x" | "y") => void;
  onGroupElements: (ids: string[]) => void;
  onUngroupElements: (ids: string[]) => void;
  onToggleLock: (ids: string[]) => void;
  onOpenRecentFiles: () => void;
}

const PRESET_COLORS = [
  "#1e293b",
  "#0078D4",
  "#0ea5e9",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#64748b",
  "#ffffff",
  "transparent",
];

const CANVAS_BG_PRESETS = [
  { color: "#ffffff", label: "Pure White" },
  { color: "#f8fafc", label: "Soft Paper" },
  { color: "#fefce8", label: "Warm Cream" },
  { color: "#f0f9ff", label: "Blueprint Ice" },
  { color: "#1e1e1e", label: "Dark Studio" },
  { color: "#111827", label: "Midnight" },
];

const Section: React.FC<{
  title: string;
  icon: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}> = ({ title, icon, defaultOpen = true, children }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="pd-properties-panel__section">
      <button
        type="button"
        className="pd-properties-panel__section-header"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        <div className="pd-properties-panel__section-title">
          {icon}
          <span>{title}</span>
        </div>
        <ChevronDown
          size={14}
          style={{
            transition: "transform 150ms ease",
            transform: isOpen ? "rotate(0deg)" : "rotate(-90deg)",
          }}
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            style={{ overflow: "hidden" }}
          >
            <div className="pd-properties-panel__section-content">
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const ColorPickerRow: React.FC<{
  value: string;
  onChange: (color: string) => void;
  label?: string;
  allowTransparent?: boolean;
  presets?: { color: string; label?: string }[];
}> = ({ value, onChange, label, allowTransparent = false, presets }) => {
  const [showPresets, setShowPresets] = useState(false);
  const isTransparent = value === "transparent";
  const hexValue = isTransparent ? "#ffffff" : value.startsWith("#") ? value : "#1e293b";

  const colorList = presets
    ? presets
    : PRESET_COLORS.filter((c) => allowTransparent || c !== "transparent").map(
        (color) => ({ color, label: color }),
      );

  return (
    <div className="pd-properties-panel__color-picker">
      {label && <span className="pd-properties-panel__label">{label}</span>}
      <div className="pd-properties-panel__color-input">
        <button
          type="button"
          className={`pd-color-swatch ${isTransparent ? "pd-color-swatch--transparent" : ""}`}
          style={isTransparent ? undefined : { background: value }}
          onClick={() => setShowPresets((prev) => !prev)}
          title="Toggle color swatches"
          aria-label="Toggle color swatches"
        />
        <input
          type="color"
          className="vd-native-color-input"
          value={hexValue.length === 7 ? hexValue : "#1e293b"}
          onChange={(e) => onChange(e.target.value)}
          title="Pick custom color"
          aria-label="Pick custom color"
        />
        <input
          type="text"
          className="vd-input vd-input--sm"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          style={{ flex: 1, fontFamily: "var(--vd-font-mono)" }}
          aria-label={label || "Hex color"}
        />
      </div>

      <AnimatePresence initial={false}>
        {showPresets && (
          <motion.div
            className="pd-properties-panel__presets"
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.14 }}
          >
            {colorList.map(({ color, label: colorLabel }) => (
              <button
                key={color}
                type="button"
                className={`pd-color-swatch ${
                  color === "transparent" ? "pd-color-swatch--transparent" : ""
                } ${value === color ? "pd-color-swatch--active" : ""}`}
                style={color === "transparent" ? undefined : { background: color }}
                onClick={() => {
                  onChange(color);
                  setShowPresets(false);
                }}
                title={colorLabel || color}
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
    <div className="pd-properties-panel__slider">
      <div className="vd-slider-header">
        <span className="pd-properties-panel__label">{label}</span>
        <span className="pd-properties-panel__value vd-tabular">
          {Math.round(value)}
          {unit}
        </span>
      </div>
      <div className="pd-properties-panel__slider-input">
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

const getElementLayerIcon = (type: string) => {
  switch (type) {
    case "rectangle":
      return <Square size={13} />;
    case "ellipse":
      return <Circle size={13} />;
    case "diamond":
      return <Diamond size={13} />;
    case "line":
      return <Minus size={13} />;
    case "arrow":
      return <ArrowUpRight size={13} />;
    case "freedraw":
      return <Pen size={13} />;
    case "text":
      return <Type size={13} />;
    case "image":
      return <ImageIcon size={13} />;
    case "frame":
    case "magicframe":
      return <Frame size={13} />;
    default:
      return <Square size={13} />;
  }
};

const getElementDisplayLabel = (el: ExcalidrawElement, index: number) => {
  if ("text" in el && typeof el.text === "string" && el.text.trim()) {
    const line = el.text.trim().split("\n")[0];
    return line.length > 22 ? `${line.slice(0, 22)}...` : line;
  }
  if ("name" in el && typeof el.name === "string" && el.name.trim()) {
    return el.name.trim();
  }
  const formatted = el.type.charAt(0).toUpperCase() + el.type.slice(1);
  return `${formatted} ${index}`;
};

export const PropertiesPanel: React.FC<RightSidebarProps> = ({
  isOpen,
  onToggleOpen,
  activeTab,
  onTabChange,
  selectedElements,
  allElements,
  canvasBackgroundColor,
  onCanvasBackgroundChange,
  gridEnabled,
  onGridToggle,
  snapEnabled,
  onSnapToggle,
  defaultStrokeColor,
  defaultBackgroundColor,
  defaultOpacity,
  onUpdateDefaultStyle,
  onUpdateElements,
  onSelectElement,
  onDeleteElements,
  onDuplicateElements,
  onBringForward,
  onSendBackward,
  onBringToFront,
  onSendToBack,
  onAlignElements,
  onDistributeElements,
  onGroupElements,
  onUngroupElements,
  onToggleLock,
  onOpenRecentFiles,
}) => {
  const nonDeletedElements = useMemo(
    () => allElements.filter((el) => !el.isDeleted),
    [allElements],
  );
  const reversedLayers = useMemo(
    () => [...nonDeletedElements].reverse(),
    [nonDeletedElements],
  );

  const selectedIds = useMemo(
    () => selectedElements.map((e) => e.id),
    [selectedElements],
  );
  const primary = selectedElements[0];
  const isMultiSelect = selectedElements.length > 1;
  const hasLocked = selectedElements.some((el) => el.locked);
  const hasGroup = selectedElements.some((el) => el.groupIds.length > 0);
  const hasText = selectedElements.some((el) => el.type === "text");
  const supportsRoundness = selectedElements.some(
    (el) =>
      el.type === "rectangle" ||
      el.type === "diamond" ||
      el.type === "line" ||
      el.type === "arrow",
  );

  const handleBatchUpdate = (updates: Record<string, any>) => {
    if (selectedIds.length > 0) {
      onUpdateElements(selectedIds, updates);
    }
  };

  const handleRoundnessChange = (mode: "sharp" | "round") => {
    if (!primary) return;
    if (mode === "sharp") {
      handleBatchUpdate({ roundness: null });
    } else {
      const roundnessType =
        primary.type === "rectangle"
          ? ROUNDNESS.ADAPTIVE_RADIUS
          : ROUNDNESS.PROPORTIONAL_RADIUS;
      handleBatchUpdate({ roundness: { type: roundnessType } });
    }
  };

  const railItems: { id: RightSidebarTab; icon: React.ReactNode; label: string }[] = [
    { id: "style", icon: <SlidersHorizontal size={16} />, label: "Properties" },
    { id: "arrange", icon: <LayoutGrid size={16} />, label: "Arrange & Align" },
    { id: "layers", icon: <Layers size={16} />, label: "Layers" },
  ];

  return (
    <aside className="vd-right-dock vd-no-select" aria-label="Right sidebars">
      {/* Collapsible Inspector / Arrange / Layers Drawer */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="vd-right-drawer"
            className="vd-properties-panel"
            initial={{ x: 268, opacity: 0.4 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 268, opacity: 0.4 }}
            transition={{ duration: 0.17, ease: [0.16, 1, 0.3, 1] }}
          >
            {/* Header */}
            <div className="pd-properties-panel__header">
              <div className="vd-right-header-info">
                <span className="pd-properties-panel__title">
                  {activeTab === "layers"
                    ? `Layers (${nonDeletedElements.length})`
                    : selectedElements.length === 0
                      ? "Canvas"
                      : isMultiSelect
                        ? `${selectedElements.length} Selected`
                        : primary?.type || "Element"}
                </span>
              </div>
              <button
                type="button"
                className="vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm"
                onClick={onToggleOpen}
                title="Collapse right sidebar"
                aria-label="Collapse right sidebar"
              >
                <PanelRightClose size={14} />
              </button>
            </div>

            {/* Segmented Switcher */}
            <div className="pd-properties-panel__tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "style"}
                className={`pd-properties-panel__tab ${
                  activeTab === "style" ? "pd-properties-panel__tab--active" : ""
                }`}
                onClick={() => onTabChange("style")}
              >
                <Palette size={13} />
                <span>Style</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "arrange"}
                className={`pd-properties-panel__tab ${
                  activeTab === "arrange" ? "pd-properties-panel__tab--active" : ""
                }`}
                onClick={() => onTabChange("arrange")}
              >
                <AlignLeft size={13} />
                <span>Arrange</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "layers"}
                className={`pd-properties-panel__tab ${
                  activeTab === "layers" ? "pd-properties-panel__tab--active" : ""
                }`}
                onClick={() => onTabChange("layers")}
              >
                <Layers size={13} />
                <span>Layers</span>
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="pd-properties-panel__content">
              {activeTab === "style" && (
                <>
                  {selectedElements.length === 0 ? (
                    <>
                      <Section title="Canvas Background" icon={<Paintbrush size={14} />}>
                        <ColorPickerRow
                          value={canvasBackgroundColor}
                          onChange={onCanvasBackgroundChange}
                          presets={CANVAS_BG_PRESETS}
                        />
                        <div className="vd-toggle-row">
                          <button
                            type="button"
                            className={`vd-chip-btn ${gridEnabled ? "vd-chip-btn--active" : ""}`}
                            onClick={onGridToggle}
                          >
                            <Grid3X3 size={13} />
                            <span>Show Grid</span>
                          </button>
                          <button
                            type="button"
                            className={`vd-chip-btn ${snapEnabled ? "vd-chip-btn--active" : ""}`}
                            onClick={onSnapToggle}
                          >
                            <Magnet size={13} />
                            <span>Snap</span>
                          </button>
                        </div>
                      </Section>

                      <Section title="Default New Shape" icon={<PenLine size={14} />}>
                        <ColorPickerRow
                          label="Stroke"
                          value={defaultStrokeColor}
                          onChange={(strokeColor) =>
                            onUpdateDefaultStyle({ strokeColor })
                          }
                        />
                        <ColorPickerRow
                          label="Fill"
                          value={defaultBackgroundColor}
                          allowTransparent
                          onChange={(backgroundColor) =>
                            onUpdateDefaultStyle({ backgroundColor })
                          }
                        />
                        <SliderInput
                          label="Opacity"
                          value={defaultOpacity}
                          min={0}
                          max={100}
                          unit="%"
                          onChange={(opacity) => onUpdateDefaultStyle({ opacity })}
                        />
                      </Section>
                    </>
                  ) : (
                    <>
                      <Section title="Stroke" icon={<PenLine size={14} />}>
                        <ColorPickerRow
                          label="Color"
                          value={primary.strokeColor || "#1e293b"}
                          onChange={(v) => handleBatchUpdate({ strokeColor: v })}
                        />
                        <SliderInput
                          label="Width"
                          value={primary.strokeWidth ?? 2}
                          min={1}
                          max={20}
                          unit="px"
                          onChange={(v) => handleBatchUpdate({ strokeWidth: v })}
                        />
                        <div className="vd-segmented-row">
                          {(["solid", "dashed", "dotted"] as StrokeStyle[]).map(
                            (style) => (
                              <button
                                key={style}
                                type="button"
                                className={`vd-chip-btn ${
                                  primary.strokeStyle === style
                                    ? "vd-chip-btn--active"
                                    : ""
                                }`}
                                onClick={() =>
                                  handleBatchUpdate({ strokeStyle: style })
                                }
                              >
                                {style.charAt(0).toUpperCase() + style.slice(1)}
                              </button>
                            ),
                          )}
                        </div>
                      </Section>

                      <Section title="Fill & Opacity" icon={<Paintbrush size={14} />}>
                        <ColorPickerRow
                          label="Background"
                          value={primary.backgroundColor || "transparent"}
                          allowTransparent
                          onChange={(v) =>
                            handleBatchUpdate({ backgroundColor: v })
                          }
                        />
                        <div className="vd-segmented-row">
                          {(
                            [
                              { id: "hachure", label: "Hachure" },
                              { id: "cross-hatch", label: "Cross" },
                              { id: "solid", label: "Solid" },
                            ] as { id: FillStyle; label: string }[]
                          ).map((fill) => (
                            <button
                              key={fill.id}
                              type="button"
                              className={`vd-chip-btn ${
                                primary.fillStyle === fill.id
                                  ? "vd-chip-btn--active"
                                  : ""
                              }`}
                              onClick={() =>
                                handleBatchUpdate({ fillStyle: fill.id })
                              }
                            >
                              {fill.label}
                            </button>
                          ))}
                        </div>
                        <SliderInput
                          label="Opacity"
                          value={primary.opacity ?? 100}
                          min={0}
                          max={100}
                          unit="%"
                          onChange={(v) =>
                            handleBatchUpdate({ opacity: Math.round(v) })
                          }
                        />
                      </Section>

                      <Section title="Sloppiness & Edges" icon={<SlidersHorizontal size={14} />}>
                        <div className="vd-segmented-row">
                          {[
                            { val: 0, label: "Architect" },
                            { val: 1, label: "Artist" },
                            { val: 2, label: "Sketch" },
                          ].map((r) => (
                            <button
                              key={r.val}
                              type="button"
                              className={`vd-chip-btn ${
                                primary.roughness === r.val
                                  ? "vd-chip-btn--active"
                                  : ""
                              }`}
                              onClick={() =>
                                handleBatchUpdate({ roughness: r.val })
                              }
                            >
                              {r.label}
                            </button>
                          ))}
                        </div>
                        {supportsRoundness && (
                          <div className="vd-segmented-row" style={{ marginTop: 8 }}>
                            <button
                              type="button"
                              className={`vd-chip-btn ${
                                !primary.roundness ? "vd-chip-btn--active" : ""
                              }`}
                              onClick={() => handleRoundnessChange("sharp")}
                            >
                              Sharp Corners
                            </button>
                            <button
                              type="button"
                              className={`vd-chip-btn ${
                                primary.roundness ? "vd-chip-btn--active" : ""
                              }`}
                              onClick={() => handleRoundnessChange("round")}
                            >
                              Rounded
                            </button>
                          </div>
                        )}
                      </Section>

                      {hasText && primary.type === "text" && (
                        <Section title="Typography" icon={<Type size={14} />}>
                          <SliderInput
                            label="Font Size"
                            value={primary.fontSize || 20}
                            min={10}
                            max={72}
                            unit="px"
                            onChange={(v) => handleBatchUpdate({ fontSize: v })}
                          />
                          <div className="vd-segmented-row">
                            {(["left", "center", "right"] as TextAlign[]).map(
                              (align) => (
                                <button
                                  key={align}
                                  type="button"
                                  className={`vd-chip-btn ${
                                    primary.textAlign === align
                                      ? "vd-chip-btn--active"
                                      : ""
                                  }`}
                                  onClick={() =>
                                    handleBatchUpdate({ textAlign: align })
                                  }
                                >
                                  {align.charAt(0).toUpperCase() + align.slice(1)}
                                </button>
                              ),
                            )}
                          </div>
                          <div className="vd-segmented-row" style={{ marginTop: 8 }}>
                            {[
                              { val: FONT_FAMILY.Excalifont as FontFamilyValues, label: "Hand" },
                              { val: FONT_FAMILY.Nunito as FontFamilyValues, label: "Sans" },
                              { val: FONT_FAMILY.Cascadia as FontFamilyValues, label: "Code" },
                            ].map((font) => (
                              <button
                                key={font.val}
                                type="button"
                                className={`vd-chip-btn ${
                                  primary.fontFamily === font.val
                                    ? "vd-chip-btn--active"
                                    : ""
                                }`}
                                onClick={() =>
                                  handleBatchUpdate({ fontFamily: font.val })
                                }
                              >
                                {font.label}
                              </button>
                            ))}
                          </div>
                        </Section>
                      )}
                    </>
                  )}
                </>
              )}

              {activeTab === "arrange" && (
                <>
                  <Section title="Align Selection" icon={<AlignLeft size={14} />}>
                    <div className="pd-properties-panel__align-grid">
                      <button
                        type="button"
                        className="vd-btn vd-btn--icon vd-btn--ghost"
                        title="Align left"
                        disabled={selectedElements.length < 2}
                        onClick={() => onAlignElements("x", "start")}
                      >
                        <AlignLeft size={15} />
                      </button>
                      <button
                        type="button"
                        className="vd-btn vd-btn--icon vd-btn--ghost"
                        title="Align center horizontally"
                        disabled={selectedElements.length < 2}
                        onClick={() => onAlignElements("x", "center")}
                      >
                        <AlignCenter size={15} />
                      </button>
                      <button
                        type="button"
                        className="vd-btn vd-btn--icon vd-btn--ghost"
                        title="Align right"
                        disabled={selectedElements.length < 2}
                        onClick={() => onAlignElements("x", "end")}
                      >
                        <AlignRight size={15} />
                      </button>
                      <div className="pd-divider--vertical" />
                      <button
                        type="button"
                        className="vd-btn vd-btn--icon vd-btn--ghost"
                        title="Align top"
                        disabled={selectedElements.length < 2}
                        onClick={() => onAlignElements("y", "start")}
                      >
                        <AlignStartVertical size={15} />
                      </button>
                      <button
                        type="button"
                        className="vd-btn vd-btn--icon vd-btn--ghost"
                        title="Align middle vertically"
                        disabled={selectedElements.length < 2}
                        onClick={() => onAlignElements("y", "center")}
                      >
                        <AlignCenterVertical size={15} />
                      </button>
                      <button
                        type="button"
                        className="vd-btn vd-btn--icon vd-btn--ghost"
                        title="Align bottom"
                        disabled={selectedElements.length < 2}
                        onClick={() => onAlignElements("y", "end")}
                      >
                        <AlignEndVertical size={15} />
                      </button>
                    </div>
                    {selectedElements.length < 2 && (
                      <p className="vd-helper-text">
                        Select 2+ elements to align
                      </p>
                    )}
                  </Section>

                  <Section title="Distribute Spacing" icon={<MoveHorizontal size={14} />}>
                    <div className="vd-toggle-row">
                      <button
                        type="button"
                        className="vd-chip-btn"
                        disabled={selectedElements.length < 3}
                        onClick={() => onDistributeElements("x")}
                      >
                        <MoveHorizontal size={13} />
                        <span>Horizontal</span>
                      </button>
                      <button
                        type="button"
                        className="vd-chip-btn"
                        disabled={selectedElements.length < 3}
                        onClick={() => onDistributeElements("y")}
                      >
                        <MoveVertical size={13} />
                        <span>Vertical</span>
                      </button>
                    </div>
                    {selectedElements.length < 3 && (
                      <p className="vd-helper-text">
                        Select 3+ elements to distribute evenly
                      </p>
                    )}
                  </Section>

                  <Section title="Layer Order" icon={<Layers size={14} />}>
                    <div className="vd-action-grid-2">
                      <button
                        type="button"
                        className="vd-chip-btn"
                        disabled={selectedIds.length === 0}
                        onClick={() => onBringToFront(selectedIds)}
                      >
                        <ChevronsUp size={13} />
                        <span>To Front</span>
                      </button>
                      <button
                        type="button"
                        className="vd-chip-btn"
                        disabled={selectedIds.length === 0}
                        onClick={() => onBringForward(selectedIds)}
                      >
                        <MoveUp size={13} />
                        <span>Forward</span>
                      </button>
                      <button
                        type="button"
                        className="vd-chip-btn"
                        disabled={selectedIds.length === 0}
                        onClick={() => onSendBackward(selectedIds)}
                      >
                        <MoveDown size={13} />
                        <span>Backward</span>
                      </button>
                      <button
                        type="button"
                        className="vd-chip-btn"
                        disabled={selectedIds.length === 0}
                        onClick={() => onSendToBack(selectedIds)}
                      >
                        <ChevronsDown size={13} />
                        <span>To Back</span>
                      </button>
                    </div>
                  </Section>

                  <Section title="Group & Actions" icon={<Group size={14} />}>
                    <div className="vd-action-grid-2">
                      <button
                        type="button"
                        className="vd-chip-btn"
                        disabled={selectedIds.length < 2}
                        onClick={() => onGroupElements(selectedIds)}
                      >
                        <Group size={13} />
                        <span>Group</span>
                      </button>
                      <button
                        type="button"
                        className="vd-chip-btn"
                        disabled={!hasGroup}
                        onClick={() => onUngroupElements(selectedIds)}
                      >
                        <Ungroup size={13} />
                        <span>Ungroup</span>
                      </button>
                      <button
                        type="button"
                        className="vd-chip-btn"
                        disabled={selectedIds.length === 0}
                        onClick={() => onToggleLock(selectedIds)}
                      >
                        {hasLocked ? <Unlock size={13} /> : <Lock size={13} />}
                        <span>{hasLocked ? "Unlock" : "Lock"}</span>
                      </button>
                      <button
                        type="button"
                        className="vd-chip-btn"
                        disabled={selectedIds.length === 0}
                        onClick={() => onDuplicateElements(selectedIds)}
                      >
                        <Copy size={13} />
                        <span>Duplicate</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      className="vd-btn vd-btn--danger vd-btn--sm"
                      style={{ width: "100%", marginTop: 8 }}
                      disabled={selectedIds.length === 0}
                      onClick={() => onDeleteElements(selectedIds)}
                    >
                      <Trash2 size={13} />
                      <span>Delete Selected</span>
                    </button>
                  </Section>

                  {primary && (
                    <Section title="Transform" icon={<RotateCcw size={14} />} defaultOpen={false}>
                      <div className="vd-metrics-grid vd-tabular">
                        <div>
                          <span>X</span>
                          <strong>{Math.round(primary.x)}</strong>
                        </div>
                        <div>
                          <span>Y</span>
                          <strong>{Math.round(primary.y)}</strong>
                        </div>
                        <div>
                          <span>W</span>
                          <strong>{Math.round(primary.width)}</strong>
                        </div>
                        <div>
                          <span>H</span>
                          <strong>{Math.round(primary.height)}</strong>
                        </div>
                      </div>
                    </Section>
                  )}
                </>
              )}

              {activeTab === "layers" && (
                <div className="vd-layers-list">
                  {reversedLayers.length === 0 ? (
                    <div className="pd-properties-panel__empty">
                      <Layers size={28} strokeWidth={1.5} />
                      <p>No objects on canvas yet. Pick a tool on the left to draw.</p>
                    </div>
                  ) : (
                    reversedLayers.map((el, idx) => {
                      const isSelected = selectedIds.includes(el.id);
                      const zNumber = reversedLayers.length - idx;
                      return (
                        <div
                          key={el.id}
                          className={`vd-layer-item ${
                            isSelected ? "vd-layer-item--active" : ""
                          }`}
                          onClick={() => onSelectElement(el.id, false)}
                        >
                          <span className="vd-layer-item__icon">
                            {getElementLayerIcon(el.type)}
                          </span>
                          <span className="vd-layer-item__name">
                            {getElementDisplayLabel(el, zNumber)}
                          </span>
                          <div className="vd-layer-item__actions">
                            <button
                              type="button"
                              className="vd-layer-action"
                              title="Focus on canvas"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectElement(el.id, true);
                              }}
                            >
                              <Crosshair size={12} />
                            </button>
                            <button
                              type="button"
                              className="vd-layer-action"
                              title={el.locked ? "Unlock" : "Lock"}
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleLock([el.id]);
                              }}
                            >
                              {el.locked ? <Lock size={12} /> : <Unlock size={12} />}
                            </button>
                            <button
                              type="button"
                              className="vd-layer-action vd-layer-action--danger"
                              title="Delete"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteElements([el.id]);
                              }}
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Slim Right Activity Rail — always visible for instant switching */}
      <div className="vd-right-rail" role="toolbar" aria-label="Right sidebar panels">
        <button
          type="button"
          className="vd-right-rail__btn"
          onClick={onToggleOpen}
          title={isOpen ? "Collapse right sidebar" : "Expand right sidebar"}
          aria-label={isOpen ? "Collapse right sidebar" : "Expand right sidebar"}
        >
          {isOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
        </button>

        <div className="vd-right-rail__divider" />

        {railItems.map((item) => {
          const active = isOpen && activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`vd-right-rail__btn ${
                active ? "vd-right-rail__btn--active" : ""
              }`}
              onClick={() => {
                if (active) {
                  onToggleOpen();
                } else {
                  onTabChange(item.id);
                  if (!isOpen) onToggleOpen();
                }
              }}
              title={item.label}
              aria-label={item.label}
              aria-pressed={active}
            >
              {item.icon}
            </button>
          );
        })}

        <div style={{ flex: 1 }} />

        <button
          type="button"
          className="vd-right-rail__btn"
          onClick={onOpenRecentFiles}
          title="Recent Files"
          aria-label="Recent Files"
        >
          <FolderClock size={16} />
        </button>
      </div>
    </aside>
  );
};
