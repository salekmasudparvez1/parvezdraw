import React, { useState } from "react";
import {
  X,
  Sun,
  Moon,
  Monitor,
  Grid3X3,
  Magnet,
  Trash2,
  Keyboard,
  FolderClock,
  BoxSelect,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import type { Theme } from "@prof/element/types";

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  appTheme: Theme | "system";
  onThemeChange: (theme: Theme | "system") => void;
  gridEnabled: boolean;
  onGridToggle: () => void;
  snapEnabled: boolean;
  onSnapToggle: () => void;
  boxSelectionMode: "contain" | "overlap";
  onBoxSelectionModeChange: (mode: "contain" | "overlap") => void;
  onClearCanvas: () => void;
  onOpenRecentFiles: () => void;
}

const SHORTCUTS = [
  { keys: "V", label: "Select" },
  { keys: "H", label: "Hand / Pan" },
  { keys: "P", label: "Pen / Freedraw" },
  { keys: "R / D / O", label: "Rect / Diamond / Ellipse" },
  { keys: "L / A / T", label: "Line / Arrow / Text" },
  { keys: "Ctrl + K", label: "Search Objects" },
  { keys: "Ctrl + Z", label: "Undo" },
  { keys: "Ctrl + Shift + Z", label: "Redo" },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  appTheme,
  onThemeChange,
  gridEnabled,
  onGridToggle,
  snapEnabled,
  onSnapToggle,
  boxSelectionMode,
  onBoxSelectionModeChange,
  onClearCanvas,
  onOpenRecentFiles,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="vd-dialog-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={() => {
            setConfirmClear(false);
            onClose();
          }}
        >
          <motion.div
            className="vd-dialog"
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Workspace Settings"
          >
            <div className="vd-dialog-header">
              <span className="vd-dialog-title">Workspace Settings</span>
              <button
                type="button"
                className="vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm"
                onClick={() => {
                  setConfirmClear(false);
                  onClose();
                }}
                aria-label="Close settings"
              >
                <X size={16} />
              </button>
            </div>

            <div className="vd-dialog-body" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              {/* Theme */}
              <div>
                <div className="pd-properties-panel__section-title" style={{ marginBottom: 8 }}>
                  Appearance
                </div>
                <div className="vd-segmented-row">
                  <button
                    type="button"
                    className={`vd-chip-btn ${appTheme === "light" ? "vd-chip-btn--active" : ""}`}
                    onClick={() => onThemeChange("light")}
                  >
                    <Sun size={14} />
                    <span>Light</span>
                  </button>
                  <button
                    type="button"
                    className={`vd-chip-btn ${appTheme === "dark" ? "vd-chip-btn--active" : ""}`}
                    onClick={() => onThemeChange("dark")}
                  >
                    <Moon size={14} />
                    <span>Dark</span>
                  </button>
                  <button
                    type="button"
                    className={`vd-chip-btn ${appTheme === "system" ? "vd-chip-btn--active" : ""}`}
                    onClick={() => onThemeChange("system")}
                  >
                    <Monitor size={14} />
                    <span>System</span>
                  </button>
                </div>
              </div>

              {/* Canvas Aids */}
              <div>
                <div className="pd-properties-panel__section-title" style={{ marginBottom: 8 }}>
                  Canvas Aids
                </div>
                <div className="vd-toggle-row">
                  <button
                    type="button"
                    className={`vd-chip-btn ${gridEnabled ? "vd-chip-btn--active" : ""}`}
                    onClick={onGridToggle}
                  >
                    <Grid3X3 size={14} />
                    <span>Grid {gridEnabled ? "On" : "Off"}</span>
                  </button>
                  <button
                    type="button"
                    className={`vd-chip-btn ${snapEnabled ? "vd-chip-btn--active" : ""}`}
                    onClick={onSnapToggle}
                  >
                    <Magnet size={14} />
                    <span>Snap {snapEnabled ? "On" : "Off"}</span>
                  </button>
                </div>
                <div className="vd-toggle-row" style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className={`vd-chip-btn ${boxSelectionMode === "overlap" ? "vd-chip-btn--active" : ""}`}
                    onClick={() => onBoxSelectionModeChange("overlap")}
                  >
                    <BoxSelect size={14} />
                    <span>Box Select: Touch All</span>
                  </button>
                  <button
                    type="button"
                    className={`vd-chip-btn ${boxSelectionMode === "contain" ? "vd-chip-btn--active" : ""}`}
                    onClick={() => onBoxSelectionModeChange("contain")}
                  >
                    <span>Box Select: Full Inside</span>
                  </button>
                </div>
              </div>

              {/* Quick Actions */}
              <div>
                <div className="pd-properties-panel__section-title" style={{ marginBottom: 8 }}>
                  Document
                </div>
                <div className="vd-toggle-row">
                  <button
                    type="button"
                    className="vd-chip-btn"
                    onClick={() => {
                      onClose();
                      onOpenRecentFiles();
                    }}
                  >
                    <FolderClock size={14} />
                    <span>Recent Files</span>
                  </button>
                  {confirmClear ? (
                    <button
                      type="button"
                      className="vd-btn vd-btn--danger vd-btn--sm"
                      onClick={() => {
                        onClearCanvas();
                        setConfirmClear(false);
                        onClose();
                      }}
                    >
                      <Trash2 size={14} />
                      <span>Confirm Clear Canvas</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="vd-chip-btn"
                      onClick={() => setConfirmClear(true)}
                    >
                      <Trash2 size={14} />
                      <span>Clear Canvas</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Keyboard Shortcuts */}
              <div>
                <div className="pd-properties-panel__section-title" style={{ marginBottom: 8, display: "flex", alignItems: "center", gap: 6 }}>
                  <Keyboard size={13} />
                  <span>Shortcuts</span>
                </div>
                <div className="vd-shortcuts-grid">
                  {SHORTCUTS.map((s) => (
                    <div key={s.keys} className="vd-shortcut-row">
                      <span>{s.label}</span>
                      <kbd className="vd-topbar__kbd">{s.keys}</kbd>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
