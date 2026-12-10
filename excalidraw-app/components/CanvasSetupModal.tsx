import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowLeftRight,
  Check,
  Infinity as InfinityIcon,
  Maximize2,
  Search,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CANVAS_PRESETS,
  type CanvasPreset,
  type CanvasPresetCategory,
} from "../data/canvasPresets";

export interface CanvasSelectionResult {
  presetId: string;
  name: string;
  width: number;
  height: number;
  backgroundColor: string;
  clearExisting: boolean;
}

interface CanvasSetupModalProps {
  isOpen: boolean;
  mode: "create" | "resize";
  currentPresetId?: string | null;
  currentWidth?: number;
  currentHeight?: number;
  currentBackgroundColor: string;
  hasExistingContent: boolean;
  onClose: () => void;
  onApply: (result: CanvasSelectionResult) => void;
}

type CategoryFilter = "all" | CanvasPresetCategory;

const BACKGROUND_OPTIONS = [
  { color: "#ffffff", label: "Pure White" },
  { color: "#f8fafc", label: "Soft Paper" },
  { color: "#fefce8", label: "Warm Cream" },
  { color: "#f0f9ff", label: "Blueprint" },
  { color: "#1e1e1e", label: "Dark Studio" },
];

const getRatioDisplay = (w: number, h: number): string => {
  if (w <= 0 || h <= 0) return "Freeform";
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const d = gcd(Math.round(w), Math.round(h));
  const rw = Math.round(w) / d;
  const rh = Math.round(h) / d;
  if (rw <= 24 && rh <= 24) {
    return `${rw}:${rh}`;
  }
  return w >= h ? `${(w / h).toFixed(2)}:1` : `1:${(h / w).toFixed(2)}`;
};

const AspectRatioPreview: React.FC<{
  width: number;
  height: number;
  isInfinite?: boolean;
}> = ({ width, height, isInfinite }) => {
  if (isInfinite || width <= 0 || height <= 0) {
    return (
      <div className="vd-size-card__preview" aria-hidden="true">
        <InfinityIcon size={18} strokeWidth={1.75} />
      </div>
    );
  }

  const maxBox = 28;
  const scale = maxBox / Math.max(width, height);
  const w = Math.max(8, Math.round(width * scale));
  const h = Math.max(8, Math.round(height * scale));

  return (
    <div className="vd-size-card__preview" aria-hidden="true">
      <span
        className="vd-size-card__ratio-rect"
        style={{ width: w, height: h }}
      />
    </div>
  );
};

export const CanvasSetupModal: React.FC<CanvasSetupModalProps> = ({
  isOpen,
  mode,
  currentPresetId,
  currentWidth,
  currentHeight,
  currentBackgroundColor,
  hasExistingContent,
  onClose,
  onApply,
}) => {
  const [category, setCategory] = useState<CategoryFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPresetId, setSelectedPresetId] = useState<string>("a4");
  const [widthInput, setWidthInput] = useState<number>(794);
  const [heightInput, setHeightInput] = useState<number>(1123);
  const [backgroundColor, setBackgroundColor] = useState<string>(
    currentBackgroundColor || "#ffffff",
  );
  const [clearExisting, setClearExisting] = useState<boolean>(mode === "create");

  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery("");
    setBackgroundColor(currentBackgroundColor || "#ffffff");
    setClearExisting(mode === "create");

    if (currentPresetId === "infinite") {
      setSelectedPresetId("infinite");
      setWidthInput(0);
      setHeightInput(0);
    } else if (
      currentWidth &&
      currentHeight &&
      currentWidth > 0 &&
      currentHeight > 0
    ) {
      setSelectedPresetId(currentPresetId || "custom");
      setWidthInput(currentWidth);
      setHeightInput(currentHeight);
    } else {
      setSelectedPresetId("a4");
      setWidthInput(794);
      setHeightInput(1123);
    }
  }, [
    isOpen,
    mode,
    currentPresetId,
    currentWidth,
    currentHeight,
    currentBackgroundColor,
  ]);

  const filteredPresets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CANVAS_PRESETS.filter((preset) => {
      if (category !== "all" && preset.category !== category) {
        return false;
      }
      if (!q) return true;
      return (
        preset.name.toLowerCase().includes(q) ||
        preset.subtitle.toLowerCase().includes(q) ||
        preset.ratioLabel.toLowerCase().includes(q) ||
        `${preset.width}x${preset.height}`.includes(q) ||
        `${preset.width}×${preset.height}`.includes(q)
      );
    });
  }, [category, searchQuery]);

  const isInfinite = selectedPresetId === "infinite";
  const selectedPreset = useMemo(
    () => CANVAS_PRESETS.find((p) => p.id === selectedPresetId),
    [selectedPresetId],
  );

  const safeWidth = isInfinite
    ? 0
    : Math.min(12000, Math.max(100, Math.round(widthInput || 1080)));
  const safeHeight = isInfinite
    ? 0
    : Math.min(12000, Math.max(100, Math.round(heightInput || 1080)));

  const handleSelectPreset = (preset: CanvasPreset) => {
    setSelectedPresetId(preset.id);
    if (preset.id === "infinite") {
      setWidthInput(0);
      setHeightInput(0);
    } else {
      setWidthInput(preset.width);
      setHeightInput(preset.height);
    }
  };

  const handleSwapOrientation = () => {
    if (isInfinite) return;
    setWidthInput(safeHeight);
    setHeightInput(safeWidth);
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const orientationLabel = isInfinite
      ? ""
      : safeWidth === safeHeight
        ? ""
        : safeWidth > safeHeight
          ? " Landscape"
          : " Portrait";
    const resolvedName = isInfinite
      ? "Infinite Whiteboard"
      : selectedPreset && selectedPreset.id !== "custom"
        ? `${selectedPreset.name}${
            selectedPreset.width === safeWidth &&
            selectedPreset.height === safeHeight
              ? ""
              : orientationLabel
          } (${safeWidth}×${safeHeight})`
        : `Custom (${safeWidth}×${safeHeight})`;

    onApply({
      presetId: isInfinite ? "infinite" : selectedPresetId || "custom",
      name: resolvedName,
      width: safeWidth,
      height: safeHeight,
      backgroundColor,
      clearExisting: mode === "create" ? true : clearExisting,
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="vd-dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
        >
          <motion.div
            className="vd-dialog vd-canvas-setup-dialog"
            initial={{ opacity: 0, scale: 0.97, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Select Canvas Size"
          >
            {/* Header */}
            <div className="vd-dialog-header">
              <div className="vd-canvas-setup__heading">
                <span className="vd-dialog-title">
                  {mode === "create" ? "Choose Canvas Size" : "Canvas Dimensions"}
                </span>
                <span className="vd-canvas-setup__subtitle">
                  Pick a print sheet, social post, Reels frame, or custom dimensions
                </span>
              </div>
              <button
                type="button"
                className="vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm"
                onClick={onClose}
                aria-label="Close canvas size picker"
              >
                <X size={16} />
              </button>
            </div>

            {/* Category Tabs + Search */}
            <div className="vd-canvas-setup__toolbar">
              <div className="vd-canvas-setup__tabs" role="tablist">
                {(
                  [
                    { id: "all", label: "All Sizes" },
                    { id: "print", label: "Print" },
                    { id: "social", label: "Social" },
                    { id: "video", label: "Video & Deck" },
                    { id: "freeform", label: "Infinite" },
                  ] as { id: CategoryFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={category === tab.id}
                    className={`vd-canvas-setup__tab ${
                      category === tab.id ? "vd-canvas-setup__tab--active" : ""
                    }`}
                    onClick={() => setCategory(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="vd-canvas-setup__search">
                <Search size={13} className="vd-layers-search__icon" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search A4, Reels, 1080..."
                  aria-label="Search canvas sizes"
                />
              </div>
            </div>

            {/* Split Workspace Body */}
            <form className="vd-canvas-setup__body" onSubmit={handleSubmit}>
              {/* Left: Preset Grid */}
              <div className="vd-canvas-setup__grid">
                {filteredPresets.map((preset) => {
                  const isActive = selectedPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={`vd-size-card ${
                        isActive ? "vd-size-card--active" : ""
                      }`}
                      onClick={() => handleSelectPreset(preset)}
                      onDoubleClick={() => {
                        handleSelectPreset(preset);
                        onApply({
                          presetId: preset.id,
                          name:
                            preset.id === "infinite"
                              ? "Infinite Whiteboard"
                              : `${preset.name} (${preset.width}×${preset.height})`,
                          width: preset.width,
                          height: preset.height,
                          backgroundColor,
                          clearExisting: mode === "create" ? true : clearExisting,
                        });
                      }}
                    >
                      <AspectRatioPreview
                        width={preset.width}
                        height={preset.height}
                        isInfinite={preset.id === "infinite"}
                      />
                      <div className="vd-size-card__info">
                        <div className="vd-size-card__name">{preset.name}</div>
                        <div className="vd-size-card__meta vd-tabular">
                          {preset.id === "infinite" ? (
                            <span>Unbounded · Freehand</span>
                          ) : (
                            <>
                              <span>
                                {preset.width} × {preset.height} px
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{preset.ratioLabel}</span>
                              {preset.physicalLabel && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{preset.physicalLabel}</span>
                                </>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right: Custom Dimensions & Artboard Settings */}
              <div className="vd-canvas-setup__inspector">
                <div className="vd-canvas-setup__preview-stage">
                  {isInfinite ? (
                    <div className="vd-canvas-setup__stage-infinite">
                      <Maximize2 size={24} strokeWidth={1.5} />
                      <span>Infinite Whiteboard</span>
                    </div>
                  ) : (
                    <div className="vd-canvas-setup__stage-frame">
                      <div
                        className="vd-canvas-setup__stage-sheet"
                        style={{
                          aspectRatio: `${safeWidth} / ${safeHeight}`,
                          background: backgroundColor,
                        }}
                      />
                      <div className="vd-canvas-setup__stage-dims vd-tabular">
                        {safeWidth} × {safeHeight} px ·{" "}
                        {getRatioDisplay(safeWidth, safeHeight)}
                      </div>
                    </div>
                  )}
                </div>

                <div className="vd-canvas-setup__fields">
                  <div className="vd-canvas-setup__dims-row">
                    <label className="vd-canvas-setup__field">
                      <span>Width (px)</span>
                      <input
                        type="number"
                        className="vd-input vd-input--sm vd-tabular"
                        min={100}
                        max={12000}
                        disabled={isInfinite}
                        value={isInfinite ? "" : widthInput}
                        placeholder="Auto"
                        onChange={(e) => {
                          setSelectedPresetId("custom");
                          setWidthInput(Number(e.target.value));
                        }}
                      />
                    </label>

                    <button
                      type="button"
                      className="vd-btn vd-btn--secondary vd-btn--icon vd-btn--sm vd-canvas-setup__swap"
                      disabled={isInfinite}
                      onClick={handleSwapOrientation}
                      title="Swap Portrait / Landscape"
                      aria-label="Swap width and height"
                    >
                      <ArrowLeftRight size={14} />
                    </button>

                    <label className="vd-canvas-setup__field">
                      <span>Height (px)</span>
                      <input
                        type="number"
                        className="vd-input vd-input--sm vd-tabular"
                        min={100}
                        max={12000}
                        disabled={isInfinite}
                        value={isInfinite ? "" : heightInput}
                        placeholder="Auto"
                        onChange={(e) => {
                          setSelectedPresetId("custom");
                          setHeightInput(Number(e.target.value));
                        }}
                      />
                    </label>
                  </div>

                  {!isInfinite && (
                    <div className="vd-segmented-row">
                      <button
                        type="button"
                        className={`vd-chip-btn ${
                          safeHeight >= safeWidth ? "vd-chip-btn--active" : ""
                        }`}
                        onClick={() => {
                          if (safeWidth > safeHeight) {
                            setWidthInput(safeHeight);
                            setHeightInput(safeWidth);
                          }
                        }}
                      >
                        Portrait
                      </button>
                      <button
                        type="button"
                        className={`vd-chip-btn ${
                          safeWidth > safeHeight ? "vd-chip-btn--active" : ""
                        }`}
                        onClick={() => {
                          if (safeHeight > safeWidth) {
                            setWidthInput(safeHeight);
                            setHeightInput(safeWidth);
                          }
                        }}
                      >
                        Landscape
                      </button>
                    </div>
                  )}

                  <div>
                    <span className="pd-properties-panel__label">
                      Canvas Paper Color
                    </span>
                    <div className="vd-canvas-setup__swatches">
                      {BACKGROUND_OPTIONS.map((opt) => (
                        <button
                          key={opt.color}
                          type="button"
                          className={`pd-color-swatch ${
                            backgroundColor === opt.color
                              ? "pd-color-swatch--active"
                              : ""
                          }`}
                          style={{ background: opt.color }}
                          onClick={() => setBackgroundColor(opt.color)}
                          title={opt.label}
                          aria-label={opt.label}
                        />
                      ))}
                    </div>
                  </div>

                  {mode === "resize" && hasExistingContent && (
                    <label className="vd-canvas-setup__checkbox">
                      <input
                        type="checkbox"
                        checked={clearExisting}
                        onChange={(e) => setClearExisting(e.target.checked)}
                      />
                      <span>Clear existing drawings on apply</span>
                    </label>
                  )}
                </div>

                <div className="vd-canvas-setup__actions">
                  <button
                    type="button"
                    className="vd-btn vd-btn--secondary vd-btn--sm"
                    onClick={onClose}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="vd-btn vd-btn--primary vd-btn--sm vd-canvas-setup__cta"
                  >
                    <Check size={14} />
                    <span>
                      {mode === "create" ? "Create Canvas" : "Apply Size"}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
