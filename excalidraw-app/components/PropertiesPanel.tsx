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
  Grid3X3,
  Magnet,
  RotateCcw,
  Bold,
  Italic,
  Underline,
  BoxSelect,
  X,
  Maximize2,
  ArrowLeftRight,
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
import { LayersPanel } from "./LayersPanel";

export type RightSidebarTab = "style" | "arrange" | "layers";

export interface RightSidebarProps {
  isOpen: boolean;
  onToggleOpen: () => void;
  activeTab: RightSidebarTab;
  onTabChange: (tab: RightSidebarTab) => void;
  selectedElements: readonly ExcalidrawElement[];
  allElements: readonly ExcalidrawElement[];
  selectedGroupIds: Readonly<{ [groupId: string]: boolean }>;
  canvasBackgroundColor: string;
  onCanvasBackgroundChange: (color: string) => void;
  gridEnabled: boolean;
  onGridToggle: () => void;
  snapEnabled: boolean;
  onSnapToggle: () => void;
  boxSelectionMode: "contain" | "overlap";
  onBoxSelectionModeChange: (mode: "contain" | "overlap") => void;
  artboardInfo?: {
    presetId?: string;
    width: number;
    height: number;
    name?: string;
  } | null;
  onOpenCanvasSetup?: () => void;
  onFlipCanvasOrientation?: () => void;
  defaultStrokeColor: string;
  defaultBackgroundColor: string;
  defaultOpacity: number;
  defaultStrokeWidth: number;
  defaultStrokeStyle: StrokeStyle;
  defaultFontFamily: FontFamilyValues;
  onUpdateDefaultStyle: (updates: {
    strokeColor?: string;
    backgroundColor?: string;
    opacity?: number;
    strokeWidth?: number;
    strokeStyle?: StrokeStyle;
    fontFamily?: FontFamilyValues;
  }) => void;
  onUpdateElements: (ids: string[], updates: Record<string, any>) => void;
  onSelectElements: (
    ids: string[],
    opts?: {
      focus?: boolean;
      groupIds?: Record<string, boolean>;
      editingGroupId?: string | null;
    },
  ) => void;
  onToggleVisibility: (ids: string[], hidden?: boolean) => void;
  onRenameElement: (id: string, name: string) => void;
  onRenameGroup: (groupId: string, name: string) => void;
  onDeleteElements: (ids: string[]) => void;
  onDuplicateElements: (ids: string[]) => void;
  onBringForward: (ids: string[]) => void;
  onSendBackward: (ids: string[]) => void;
  onBringToFront: (ids: string[]) => void;
  onSendToBack: (ids: string[]) => void;
  onReorderLayerBlock: (
    movingIds: string[],
    targetIds: string[],
    position: "before" | "after",
  ) => void;
  onAlignElements: (
    axis: "x" | "y",
    position: "start" | "center" | "end",
  ) => void;
  onDistributeElements: (axis: "x" | "y") => void;
  onGroupElements: (ids: string[]) => void;
  onUngroupElements: (ids: string[], specificGroupId?: string) => void;
  onToggleLock: (ids: string[], locked?: boolean) => void;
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

export const PropertiesPanel: React.FC<RightSidebarProps> = ({
  isOpen,
  onToggleOpen,
  activeTab,
  onTabChange,
  selectedElements,
  allElements,
  selectedGroupIds,
  canvasBackgroundColor,
  onCanvasBackgroundChange,
  gridEnabled,
  onGridToggle,
  snapEnabled,
  onSnapToggle,
  boxSelectionMode,
  onBoxSelectionModeChange,
  artboardInfo,
  onOpenCanvasSetup,
  onFlipCanvasOrientation,
  defaultStrokeColor,
  defaultBackgroundColor,
  defaultOpacity,
  defaultStrokeWidth,
  defaultStrokeStyle,
  defaultFontFamily,
  onUpdateDefaultStyle,
  onUpdateElements,
  onSelectElements,
  onToggleVisibility,
  onRenameElement,
  onRenameGroup,
  onDeleteElements,
  onDuplicateElements,
  onBringForward,
  onSendBackward,
  onBringToFront,
  onSendToBack,
  onReorderLayerBlock,
  onAlignElements,
  onDistributeElements,
  onGroupElements,
  onUngroupElements,
  onToggleLock,
  onOpenRecentFiles,
}) => {
  const nonDeletedElements = useMemo(
    () =>
      allElements.filter(
        (el) =>
          !el.isDeleted &&
          !(el.type === "text" && "containerId" in el && el.containerId),
      ),
    [allElements],
  );

  const selectedIds = useMemo(
    () => selectedElements.map((e) => e.id),
    [selectedElements],
  );
  const selectedIdSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const primary = selectedElements[0];
  const isMultiSelect = selectedElements.length > 1;
  const hasLocked = selectedElements.some((el) => el.locked);
  const hasGroup = selectedElements.some((el) => el.groupIds.length > 0);

  // Include both standalone text elements and bound text inside selected containers
  const textTargetElements = useMemo(() => {
    const directText = selectedElements.filter((el) => el.type === "text");
    const boundText = allElements.filter(
      (el) =>
        !el.isDeleted &&
        el.type === "text" &&
        "containerId" in el &&
        el.containerId &&
        selectedIdSet.has(el.containerId),
    );
    const seen = new Set<string>();
    const combined: ExcalidrawElement[] = [];
    for (const el of [...directText, ...boundText]) {
      if (!seen.has(el.id)) {
        seen.add(el.id);
        combined.push(el);
      }
    }
    return combined;
  }, [selectedElements, allElements, selectedIdSet]);

  const primaryText = textTargetElements[0] as any;
  const hasText = textTargetElements.length > 0;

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

  const handleTextBatchUpdate = (updates: Record<string, any>) => {
    if (textTargetElements.length > 0) {
      onUpdateElements(
        textTargetElements.map((el) => el.id),
        updates,
      );
    }
  };

  const handleTextCustomDataUpdate = (patch: Record<string, any>) => {
    if (textTargetElements.length === 0) return;
    // Update each text element preserving its own existing customData keys
    const byKey = new Map<string, string[]>();
    for (const el of textTargetElements) {
      const nextData = { ...(el.customData || {}), ...patch };
      const sig = JSON.stringify(nextData);
      const list = byKey.get(sig) || [];
      list.push(el.id);
      byKey.set(sig, list);
    }
    byKey.forEach((ids, sig) => {
      onUpdateElements(ids, { customData: JSON.parse(sig) });
    });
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
      {/* Mobile backdrop scrim when sheet is open */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="vd-mobile-sheet-backdrop"
            className="vd-mobile-sheet-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onToggleOpen}
          />
        )}
      </AnimatePresence>

      {/* Collapsible Inspector / Arrange / Layers Drawer */}
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            key="vd-right-drawer"
            className="vd-properties-panel"
            initial={{ opacity: 0.4, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0.4, x: 24 }}
            transition={{ duration: 0.17, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="vd-mobile-sheet-handle" onClick={onToggleOpen} aria-hidden="true">
              <span />
            </div>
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
                title="Collapse panel"
                aria-label="Collapse panel"
              >
                <span className="vd-desktop-only-icon"><PanelRightClose size={14} /></span>
                <span className="vd-mobile-only-icon"><X size={15} /></span>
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
                      {onOpenCanvasSetup && (
                        <Section title="Canvas Size" icon={<Maximize2 size={14} />}>
                          <div className="vd-canvas-size-summary">
                            <div className="vd-canvas-size-summary__name">
                              {artboardInfo?.name || "Infinite Whiteboard"}
                            </div>
                            <div className="vd-canvas-size-summary__dims vd-tabular">
                              {artboardInfo
                                ? `${Math.round(artboardInfo.width)} × ${Math.round(
                                    artboardInfo.height,
                                  )} px · ${
                                    artboardInfo.height >= artboardInfo.width
                                      ? "Portrait"
                                      : "Landscape"
                                  }`
                                : "Unbounded freeform workspace"}
                            </div>
                          </div>
                          <div className="vd-toggle-row">
                            <button
                              type="button"
                              className="vd-chip-btn vd-chip-btn--active"
                              onClick={onOpenCanvasSetup}
                            >
                              <Maximize2 size={12} />
                              <span>Change Size</span>
                            </button>
                            {artboardInfo && onFlipCanvasOrientation && (
                              <button
                                type="button"
                                className="vd-chip-btn"
                                onClick={onFlipCanvasOrientation}
                                title="Flip Portrait / Landscape"
                              >
                                <ArrowLeftRight size={12} />
                                <span>Flip</span>
                              </button>
                            )}
                          </div>
                        </Section>
                      )}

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
                        <div style={{ marginTop: 10 }}>
                          <span className="pd-properties-panel__label">
                            Area Box Selection
                          </span>
                          <div className="vd-segmented-row">
                            <button
                              type="button"
                              className={`vd-chip-btn ${
                                boxSelectionMode === "overlap"
                                  ? "vd-chip-btn--active"
                                  : ""
                              }`}
                              onClick={() => onBoxSelectionModeChange("overlap")}
                              title="Select everything touched or enclosed by the selection area"
                            >
                              <BoxSelect size={12} />
                              <span>Touch / Overlap</span>
                            </button>
                            <button
                              type="button"
                              className={`vd-chip-btn ${
                                boxSelectionMode === "contain"
                                  ? "vd-chip-btn--active"
                                  : ""
                              }`}
                              onClick={() => onBoxSelectionModeChange("contain")}
                              title="Only select items 100% inside the selection area"
                            >
                              <span>Full Contain</span>
                            </button>
                          </div>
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
                        <SliderInput
                          label="Stroke Width"
                          value={defaultStrokeWidth}
                          min={1}
                          max={20}
                          unit="px"
                          onChange={(strokeWidth) =>
                            onUpdateDefaultStyle({ strokeWidth })
                          }
                        />
                        <div style={{ marginBottom: 10 }}>
                          <span className="pd-properties-panel__label">Stroke Type</span>
                          <div className="vd-segmented-row">
                            {(["solid", "dashed", "dotted"] as StrokeStyle[]).map(
                              (style) => (
                                <button
                                  key={style}
                                  type="button"
                                  className={`vd-chip-btn ${
                                    defaultStrokeStyle === style
                                      ? "vd-chip-btn--active"
                                      : ""
                                  }`}
                                  onClick={() =>
                                    onUpdateDefaultStyle({ strokeStyle: style })
                                  }
                                >
                                  {style.charAt(0).toUpperCase() + style.slice(1)}
                                </button>
                              ),
                            )}
                          </div>
                        </div>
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
                        <div>
                          <span className="pd-properties-panel__label">Default Font</span>
                          <div className="vd-segmented-row">
                            {[
                              { val: FONT_FAMILY.Excalifont as FontFamilyValues, label: "Hand" },
                              { val: FONT_FAMILY.Nunito as FontFamilyValues, label: "Sans" },
                              { val: FONT_FAMILY.Cascadia as FontFamilyValues, label: "Code" },
                              { val: FONT_FAMILY["Lilita One"] as FontFamilyValues, label: "Bold" },
                            ].map((font) => (
                              <button
                                key={font.val}
                                type="button"
                                className={`vd-chip-btn ${
                                  defaultFontFamily === font.val
                                    ? "vd-chip-btn--active"
                                    : ""
                                }`}
                                onClick={() =>
                                  onUpdateDefaultStyle({ fontFamily: font.val })
                                }
                              >
                                {font.label}
                              </button>
                            ))}
                          </div>
                        </div>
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

                      {hasText && primaryText && (
                        <Section title="Typography & Font Stroke" icon={<Type size={14} />}>
                          <SliderInput
                            label="Font Size"
                            value={primaryText.fontSize || 20}
                            min={10}
                            max={96}
                            unit="px"
                            onChange={(v) => handleTextBatchUpdate({ fontSize: v })}
                          />
                          <div className="vd-segmented-row">
                            {(["left", "center", "right"] as TextAlign[]).map(
                              (align) => (
                                <button
                                  key={align}
                                  type="button"
                                  className={`vd-chip-btn ${
                                    primaryText.textAlign === align
                                      ? "vd-chip-btn--active"
                                      : ""
                                  }`}
                                  onClick={() =>
                                    handleTextBatchUpdate({ textAlign: align })
                                  }
                                >
                                  {align.charAt(0).toUpperCase() + align.slice(1)}
                                </button>
                              ),
                            )}
                          </div>

                          <div style={{ marginTop: 8 }}>
                            <span className="pd-properties-panel__label">Font Family</span>
                            <div className="vd-action-grid-2">
                              {[
                                { val: FONT_FAMILY.Excalifont as FontFamilyValues, label: "Handwritten" },
                                { val: FONT_FAMILY.Nunito as FontFamilyValues, label: "Clean Sans" },
                                { val: FONT_FAMILY.Cascadia as FontFamilyValues, label: "Monospace" },
                                { val: FONT_FAMILY["Lilita One"] as FontFamilyValues, label: "Display" },
                              ].map((font) => (
                                <button
                                  key={font.val}
                                  type="button"
                                  className={`vd-chip-btn ${
                                    primaryText.fontFamily === font.val
                                      ? "vd-chip-btn--active"
                                      : ""
                                  }`}
                                  onClick={() =>
                                    handleTextBatchUpdate({ fontFamily: font.val })
                                  }
                                >
                                  {font.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div style={{ marginTop: 8 }}>
                            <span className="pd-properties-panel__label">Font Style</span>
                            <div className="vd-segmented-row">
                              <button
                                type="button"
                                className={`vd-chip-btn ${
                                  primaryText.customData?.bold
                                    ? "vd-chip-btn--active"
                                    : ""
                                }`}
                                onClick={() =>
                                  handleTextCustomDataUpdate({
                                    bold: !primaryText.customData?.bold,
                                  })
                                }
                                aria-pressed={Boolean(primaryText.customData?.bold)}
                              >
                                <Bold size={13} />
                                <span>Bold</span>
                              </button>
                              <button
                                type="button"
                                className={`vd-chip-btn ${
                                  primaryText.customData?.italic
                                    ? "vd-chip-btn--active"
                                    : ""
                                }`}
                                onClick={() =>
                                  handleTextCustomDataUpdate({
                                    italic: !primaryText.customData?.italic,
                                  })
                                }
                                aria-pressed={Boolean(primaryText.customData?.italic)}
                              >
                                <Italic size={13} />
                                <span>Italic</span>
                              </button>
                              <button
                                type="button"
                                className={`vd-chip-btn ${
                                  primaryText.customData?.underline
                                    ? "vd-chip-btn--active"
                                    : ""
                                }`}
                                onClick={() =>
                                  handleTextCustomDataUpdate({
                                    underline: !primaryText.customData?.underline,
                                  })
                                }
                                aria-pressed={Boolean(primaryText.customData?.underline)}
                              >
                                <Underline size={13} />
                                <span>Underline</span>
                              </button>
                            </div>
                          </div>

                          <div style={{ marginTop: 10 }}>
                            <ColorPickerRow
                              label="Text Outline Color"
                              value={
                                (primaryText.customData?.textStrokeColor as string) ||
                                "#0f172a"
                              }
                              allowTransparent
                              onChange={(color) =>
                                handleTextCustomDataUpdate({
                                  textStrokeColor: color,
                                  textStrokeWidth:
                                    color === "transparent"
                                      ? 0
                                      : Math.max(
                                          1,
                                          Number(
                                            primaryText.customData?.textStrokeWidth ||
                                              1.5,
                                          ),
                                        ),
                                })
                              }
                            />
                            <SliderInput
                              label="Text Stroke Width"
                              value={Number(
                                primaryText.customData?.textStrokeWidth ?? 0,
                              )}
                              min={0}
                              max={12}
                              step={0.5}
                              unit="px"
                              onChange={(w) =>
                                handleTextCustomDataUpdate({
                                  textStrokeWidth: w,
                                  textStrokeColor:
                                    primaryText.customData?.textStrokeColor ||
                                    "#0f172a",
                                })
                              }
                            />
                            <div className="vd-segmented-row">
                              {(["solid", "dashed", "dotted"] as StrokeStyle[]).map(
                                (style) => (
                                  <button
                                    key={style}
                                    type="button"
                                    className={`vd-chip-btn ${
                                      (primaryText.customData?.textStrokeStyle ||
                                        "solid") === style
                                        ? "vd-chip-btn--active"
                                        : ""
                                    }`}
                                    onClick={() =>
                                      handleTextCustomDataUpdate({
                                        textStrokeStyle: style,
                                      })
                                    }
                                  >
                                    {style.charAt(0).toUpperCase() + style.slice(1)}
                                  </button>
                                ),
                              )}
                            </div>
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
                <LayersPanel
                  allElements={allElements}
                  selectedElements={selectedElements}
                  selectedGroupIds={selectedGroupIds}
                  onSelectElements={onSelectElements}
                  onToggleVisibility={onToggleVisibility}
                  onToggleLock={onToggleLock}
                  onRenameElement={onRenameElement}
                  onRenameGroup={onRenameGroup}
                  onDeleteElements={onDeleteElements}
                  onDuplicateElements={onDuplicateElements}
                  onGroupElements={onGroupElements}
                  onUngroupElements={onUngroupElements}
                  onBringForward={onBringForward}
                  onSendBackward={onSendBackward}
                  onBringToFront={onBringToFront}
                  onSendToBack={onSendToBack}
                  onReorderLayerBlock={onReorderLayerBlock}
                />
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
