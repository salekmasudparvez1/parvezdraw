/**
 * Vision Suite — Top Navigation Bar
 */

import React, { useState, useRef, useCallback } from "react";
import {
  Search,
  Settings,
  Sun,
  Moon,
  Grid3X3,
  Magnet,
  FolderOpen,
  FolderClock,
  Save,
  FileImage,
  FileCode,
  FileText,
  ChevronDown,
  Mic,
  MicOff,
  Circle,
  Pencil,
  PanelRight,
  PanelLeft,
  MoreHorizontal,
  Maximize2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import type { Theme } from "@prof/element/types";

interface TopBarProps {
  theme: Theme | "system";
  onThemeToggle: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onExportPNG: () => void;
  onExportSVG: () => void;
  onExportPDF: () => void;
  onExportJSON: () => void;
  onSettingsOpen: () => void;
  onSearchOpen: () => void;
  onRecentFilesOpen: () => void;
  sidebarOpen: boolean;
  onSidebarToggle: () => void;
  rightSidebarOpen: boolean;
  onRightSidebarToggle: () => void;
  workspaceName?: string;
  onWorkspaceNameChange?: (name: string) => void;
  isSaved?: boolean;
  gridEnabled?: boolean;
  onGridToggle?: () => void;
  snapEnabled?: boolean;
  onSnapToggle?: () => void;
  canvasSizeLabel?: string;
  onCanvasSizeOpen?: () => void;
  onNewFile?: () => void;
  onOpenFile?: () => void;
  onSaveFile?: () => void;
  isRecording?: boolean;
  onToggleRecording?: () => void;
  audioEnabled?: boolean;
  onToggleAudio?: () => void;
  recordingTime?: string;
}

const BrandLogo: React.FC = () => (
  <svg width="22" height="22" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="tb-logo-grad" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#0078D4" />
        <stop offset="100%" stopColor="#0ea5e9" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="28" height="28" rx="7" fill="url(#tb-logo-grad)" />
    <path
      d="M9 11.5L14.5 21.5L23 10.5"
      stroke="#ffffff"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="22.5" cy="21.5" r="2.2" fill="#38bdf8" />
  </svg>
);

export const TopBar: React.FC<TopBarProps> = ({
  theme,
  onThemeToggle,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onExportPNG,
  onExportSVG,
  onExportPDF,
  onExportJSON,
  onSettingsOpen,
  onSearchOpen,
  onRecentFilesOpen,
  sidebarOpen,
  onSidebarToggle,
  rightSidebarOpen,
  onRightSidebarToggle,
  workspaceName = "Untitled",
  onWorkspaceNameChange,
  isSaved = true,
  gridEnabled = false,
  onGridToggle,
  snapEnabled = false,
  onSnapToggle,
  canvasSizeLabel = "Infinite",
  onCanvasSizeOpen,
  onNewFile,
  onOpenFile,
  onSaveFile,
  isRecording = false,
  onToggleRecording,
  audioEnabled = true,
  onToggleAudio,
  recordingTime = "00:00",
}) => {
  const isDark = theme === "dark";
  const [fileMenuOpen, setFileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editName, setEditName] = useState(workspaceName);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleNameSubmit = useCallback(() => {
    if (editName.trim()) {
      onWorkspaceNameChange?.(editName.trim());
    } else {
      setEditName(workspaceName);
    }
    setIsEditingName(false);
  }, [editName, workspaceName, onWorkspaceNameChange]);

  const handleNameKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        handleNameSubmit();
      } else if (e.key === "Escape") {
        setEditName(workspaceName);
        setIsEditingName(false);
      }
    },
    [handleNameSubmit, workspaceName],
  );

  return (
    <div className="vd-topbar" role="banner">
      {/* Left section */}
      <div className="vd-topbar__left">
        {/* Logo */}
        <div className="vd-topbar__logo" title="Vision Suite">
          <BrandLogo />
          <span className="vd-topbar__brand">Vision Suite</span>
        </div>

        <div className="vd-divider--vertical" />

        {/* File Menu */}
        <div className="vd-topbar__dropdown">
          <button
            type="button"
            className="vd-btn vd-btn--ghost vd-btn--sm"
            onClick={() => setFileMenuOpen(!fileMenuOpen)}
            title="File menu"
            aria-label="File menu"
            aria-expanded={fileMenuOpen}
          >
            <span>File</span>
            <ChevronDown size={12} />
          </button>

          <AnimatePresence>
            {fileMenuOpen && (
              <>
                <div
                  className="vd-topbar__dropdown-backdrop"
                  onClick={() => setFileMenuOpen(false)}
                />
                <motion.div
                  className="vd-menu"
                  initial={{ opacity: 0, y: -4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.12 }}
                  style={{
                    position: "absolute",
                    top: "100%",
                    left: 0,
                    marginTop: 4,
                    minWidth: 210,
                  }}
                >
                  <div className="vd-menu-label">File</div>
                  <button
                    type="button"
                    className="vd-menu-item"
                    onClick={() => {
                      onNewFile?.();
                      setFileMenuOpen(false);
                    }}
                  >
                    <FileText size={14} />
                    <span>New File</span>
                    <span className="vd-menu-item__shortcut">Ctrl+N</span>
                  </button>
                  <button
                    type="button"
                    className="vd-menu-item"
                    onClick={() => {
                      onOpenFile?.();
                      setFileMenuOpen(false);
                    }}
                  >
                    <FolderOpen size={14} />
                    <span>Open File</span>
                    <span className="vd-menu-item__shortcut">Ctrl+O</span>
                  </button>
                  <button
                    type="button"
                    className="vd-menu-item"
                    onClick={() => {
                      onRecentFilesOpen();
                      setFileMenuOpen(false);
                    }}
                  >
                    <FolderClock size={14} />
                    <span>Recent Files</span>
                  </button>
                  <div className="vd-menu-separator" />
                  <button
                    type="button"
                    className="vd-menu-item"
                    onClick={() => {
                      onSaveFile?.();
                      setFileMenuOpen(false);
                    }}
                  >
                    <Save size={14} />
                    <span>Save (.vs)</span>
                    <span className="vd-menu-item__shortcut">Ctrl+S</span>
                  </button>
                  <div className="vd-menu-separator" />
                  <div className="vd-menu-label">Export</div>
                  <button
                    type="button"
                    className="vd-menu-item"
                    onClick={() => {
                      onExportPNG();
                      setFileMenuOpen(false);
                    }}
                  >
                    <FileImage size={14} />
                    <span>Export as PNG</span>
                  </button>
                  <button
                    type="button"
                    className="vd-menu-item"
                    onClick={() => {
                      onExportSVG();
                      setFileMenuOpen(false);
                    }}
                  >
                    <FileCode size={14} />
                    <span>Export as SVG</span>
                  </button>
                  <button
                    type="button"
                    className="vd-menu-item"
                    onClick={() => {
                      onExportPDF();
                      setFileMenuOpen(false);
                    }}
                  >
                    <FileText size={14} />
                    <span>Export as PDF</span>
                  </button>
                  <button
                    type="button"
                    className="vd-menu-item"
                    onClick={() => {
                      onExportJSON();
                      setFileMenuOpen(false);
                    }}
                  >
                    <FileCode size={14} />
                    <span>Export as JSON</span>
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>

        <div className="vd-divider--vertical" />

        {/* Workspace Name */}
        <div className="vd-topbar__workspace">
          {isEditingName ? (
            <input
              ref={inputRef}
              className="vd-topbar__name-input"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              onBlur={handleNameSubmit}
              onKeyDown={handleNameKeyDown}
              autoFocus
              maxLength={50}
            />
          ) : (
            <button
              type="button"
              className="vd-topbar__workspace-name"
              onClick={() => {
                setEditName(workspaceName);
                setIsEditingName(true);
                setTimeout(() => inputRef.current?.select(), 0);
              }}
              title="Click to rename workspace"
            >
              {workspaceName}
              <Pencil size={10} className="vd-topbar__edit-icon" />
            </button>
          )}
          <span className="vd-topbar__save-status">
            {isSaved ? (
              <span className="vd-topbar__saved">Saved</span>
            ) : (
              <span className="vd-topbar__saving">Saving...</span>
            )}
          </span>
        </div>

        <div className="vd-divider--vertical" />

        {/* Undo/Redo */}
        <button
          type="button"
          className="vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm"
          onClick={onUndo}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          aria-label="Undo"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 7v6h6" />
            <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
          </svg>
        </button>
        <button
          type="button"
          className="vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm"
          onClick={onRedo}
          disabled={!canRedo}
          title="Redo (Ctrl+Shift+Z)"
          aria-label="Redo"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 7v6h-6" />
            <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3L21 13" />
          </svg>
        </button>

        <div className="vd-divider--vertical vd-topbar__desktop-only" />

        {/* Grid / Snap */}
        <button
          type="button"
          className={`vd-btn vd-btn--ghost vd-btn--sm vd-topbar__desktop-only ${gridEnabled ? "vd-btn--active" : ""}`}
          onClick={onGridToggle}
          title="Toggle grid"
          aria-pressed={gridEnabled}
        >
          <Grid3X3 size={14} />
          <span>Grid</span>
        </button>
        <button
          type="button"
          className={`vd-btn vd-btn--ghost vd-btn--sm vd-topbar__desktop-only ${snapEnabled ? "vd-btn--active" : ""}`}
          onClick={onSnapToggle}
          title="Toggle object snapping"
          aria-pressed={snapEnabled}
        >
          <Magnet size={14} />
          <span>Snap</span>
        </button>
      </div>

      {/* Center — Search & Canvas Size */}
      <div className="vd-topbar__center">
        {onCanvasSizeOpen && (
          <button
            type="button"
            className="vd-btn vd-btn--ghost vd-btn--sm vd-topbar__size-btn vd-topbar__desktop-only"
            onClick={onCanvasSizeOpen}
            title="Change fixed canvas size (A4, Reels, Post, Custom)"
          >
            <Maximize2 size={13} />
            <span className="vd-tabular">{canvasSizeLabel}</span>
          </button>
        )}
        <button
          type="button"
          className="vd-btn vd-btn--ghost vd-topbar__search"
          onClick={onSearchOpen}
          title="Search canvas objects (Ctrl+K)"
        >
          <Search size={13} />
          <span className="vd-topbar__search-label">Search</span>
          <kbd className="vd-topbar__kbd">Ctrl+K</kbd>
        </button>
      </div>

      {/* Right — Recording + Layout Toggles + Theme + Settings */}
      <div className="vd-topbar__right">
        <button
          type="button"
          className={`vd-btn vd-btn--ghost vd-btn--sm vd-topbar__desktop-only ${isRecording ? "vd-recording-active" : ""}`}
          onClick={onToggleRecording}
          title={isRecording ? "Stop recording" : "Start recording (60fps)"}
        >
          {isRecording ? (
            <span className="vd-recording-indicator">
              <span className="vd-recording-dot" />
              <span className="vd-recording-time vd-tabular">{recordingTime}</span>
            </span>
          ) : (
            <>
              <Circle size={12} fill="#ef4444" color="#ef4444" />
              <span>Record</span>
            </>
          )}
        </button>

        <button
          type="button"
          className={`vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm vd-topbar__desktop-only ${!audioEnabled ? "vd-recording-muted" : ""}`}
          onClick={onToggleAudio}
          title={audioEnabled ? "Microphone on" : "Microphone off"}
          aria-label={audioEnabled ? "Mute microphone" : "Unmute microphone"}
        >
          {audioEnabled ? <Mic size={14} /> : <MicOff size={14} />}
        </button>

        <div className="vd-divider--vertical vd-topbar__desktop-only" />

        <button
          type="button"
          className={`vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm vd-topbar__desktop-only ${sidebarOpen ? "vd-btn--active" : ""}`}
          onClick={onSidebarToggle}
          title={sidebarOpen ? "Hide left tools" : "Show left tools"}
          aria-label={sidebarOpen ? "Hide left tools" : "Show left tools"}
          aria-pressed={sidebarOpen}
        >
          <PanelLeft size={15} />
        </button>

        <button
          type="button"
          className={`vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm ${rightSidebarOpen ? "vd-btn--active" : ""}`}
          onClick={onRightSidebarToggle}
          title={rightSidebarOpen ? "Hide inspector" : "Show inspector"}
          aria-label={rightSidebarOpen ? "Hide inspector" : "Show inspector"}
          aria-pressed={rightSidebarOpen}
        >
          <PanelRight size={15} />
        </button>

        <button
          type="button"
          className="vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm vd-topbar__desktop-only"
          onClick={onThemeToggle}
          title={`Switch to ${isDark ? "light" : "dark"} mode`}
          aria-label={`Switch to ${isDark ? "light" : "dark"} mode`}
        >
          {isDark ? <Sun size={15} /> : <Moon size={15} />}
        </button>

        <button
          type="button"
          className="vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm vd-topbar__desktop-only"
          onClick={onSettingsOpen}
          title="Settings & Shortcuts"
          aria-label="Settings & Shortcuts"
        >
          <Settings size={15} />
        </button>

        {/* Mobile / Compact Overflow Menu */}
        <div className="vd-topbar__dropdown vd-topbar__mobile-only">
          <button
            type="button"
            className="vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm"
            onClick={() => setMoreMenuOpen((prev) => !prev)}
            title="More options"
            aria-label="More options"
            aria-expanded={moreMenuOpen}
          >
            <MoreHorizontal size={16} />
          </button>

          <AnimatePresence>
            {moreMenuOpen && (
              <>
                <div
                  className="vd-topbar__dropdown-backdrop"
                  onClick={() => setMoreMenuOpen(false)}
                />
                <motion.div
                  className="vd-menu"
                  initial={{ opacity: 0, y: -4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.98 }}
                  transition={{ duration: 0.12 }}
                  style={{
                    position: "absolute",
                    top: "100%",
                    right: 0,
                    marginTop: 4,
                    minWidth: 205,
                  }}
                >
                  {onCanvasSizeOpen && (
                    <button
                      type="button"
                      className="vd-menu-item"
                      onClick={() => {
                        onCanvasSizeOpen();
                        setMoreMenuOpen(false);
                      }}
                    >
                      <Maximize2 size={14} />
                      <span>Canvas Size ({canvasSizeLabel})</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="vd-menu-item"
                    onClick={() => {
                      onSearchOpen();
                      setMoreMenuOpen(false);
                    }}
                  >
                    <Search size={14} />
                    <span>Search Objects</span>
                  </button>
                  <button
                    type="button"
                    className={`vd-menu-item ${sidebarOpen ? "vd-menu-item--active" : ""}`}
                    onClick={() => {
                      onSidebarToggle();
                      setMoreMenuOpen(false);
                    }}
                  >
                    <PanelLeft size={14} />
                    <span>{sidebarOpen ? "Hide Tool Tray" : "Show Tool Tray"}</span>
                  </button>
                  <button
                    type="button"
                    className={`vd-menu-item ${gridEnabled ? "vd-menu-item--active" : ""}`}
                    onClick={() => {
                      onGridToggle?.();
                      setMoreMenuOpen(false);
                    }}
                  >
                    <Grid3X3 size={14} />
                    <span>{gridEnabled ? "Hide Grid" : "Show Grid"}</span>
                  </button>
                  <button
                    type="button"
                    className={`vd-menu-item ${snapEnabled ? "vd-menu-item--active" : ""}`}
                    onClick={() => {
                      onSnapToggle?.();
                      setMoreMenuOpen(false);
                    }}
                  >
                    <Magnet size={14} />
                    <span>{snapEnabled ? "Snap On" : "Snap Off"}</span>
                  </button>
                  <div className="vd-menu-separator" />
                  <button
                    type="button"
                    className={`vd-menu-item ${isRecording ? "vd-menu-item--active" : ""}`}
                    onClick={() => {
                      onToggleRecording?.();
                      setMoreMenuOpen(false);
                    }}
                  >
                    <Circle size={12} fill="#ef4444" color="#ef4444" />
                    <span>{isRecording ? `Stop (${recordingTime})` : "Start Recording"}</span>
                  </button>
                  <button
                    type="button"
                    className="vd-menu-item"
                    onClick={() => {
                      onToggleAudio?.();
                      setMoreMenuOpen(false);
                    }}
                  >
                    {audioEnabled ? <Mic size={14} /> : <MicOff size={14} />}
                    <span>{audioEnabled ? "Mic On" : "Mic Off"}</span>
                  </button>
                  <div className="vd-menu-separator" />
                  <button
                    type="button"
                    className="vd-menu-item"
                    onClick={() => {
                      onThemeToggle();
                      setMoreMenuOpen(false);
                    }}
                  >
                    {isDark ? <Sun size={14} /> : <Moon size={14} />}
                    <span>{isDark ? "Light Mode" : "Dark Mode"}</span>
                  </button>
                  <button
                    type="button"
                    className="vd-menu-item"
                    onClick={() => {
                      onSettingsOpen();
                      setMoreMenuOpen(false);
                    }}
                  >
                    <Settings size={14} />
                    <span>Settings & Shortcuts</span>
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};
