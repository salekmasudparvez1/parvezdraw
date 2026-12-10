/**
 * Vision Suite — Bottom Bar
 */

import React from "react";
import {
  ZoomIn,
  ZoomOut,
  Maximize2,
  PanelRight,
  SlidersHorizontal,
  Layers,
} from "lucide-react";
import type { RightSidebarTab } from "./PropertiesPanel";

interface BottomBarProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onZoomReset: () => void;
  onZoomToFit: () => void;
  selectedCount?: number;
  elementCount?: number;
  rightSidebarOpen?: boolean;
  rightSidebarTab?: RightSidebarTab;
  onOpenPanelTab?: (tab: RightSidebarTab) => void;
  onRightSidebarToggle?: () => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  zoom,
  onZoomIn,
  onZoomOut,
  onZoomReset,
  onZoomToFit,
  selectedCount = 0,
  elementCount = 0,
  rightSidebarOpen = false,
  rightSidebarTab = "style",
  onOpenPanelTab,
  onRightSidebarToggle,
}) => {
  const zoomPercent = Math.round(zoom * 100);

  return (
    <div className="vd-bottombar" role="status" aria-label="Canvas status">
      {/* Left — Zoom controls */}
      <div className="vd-bottombar__left">
        <button
          type="button"
          className="vd-status-item vd-bottombar__zoom-btn"
          onClick={onZoomOut}
          title="Zoom out"
          aria-label="Zoom out"
        >
          <ZoomOut size={12} />
        </button>

        <button
          type="button"
          className="vd-status-item vd-bottombar__zoom-value vd-tabular"
          onClick={onZoomReset}
          title="Reset zoom to 100%"
          aria-label={`Zoom level: ${zoomPercent}%`}
        >
          {zoomPercent}%
        </button>

        <button
          type="button"
          className="vd-status-item vd-bottombar__zoom-btn"
          onClick={onZoomIn}
          title="Zoom in"
          aria-label="Zoom in"
        >
          <ZoomIn size={12} />
        </button>

        <button
          type="button"
          className="vd-status-item vd-bottombar__zoom-btn vd-bottombar__fit-btn"
          onClick={onZoomToFit}
          title="Zoom to fit canvas"
          aria-label="Zoom to fit"
        >
          <Maximize2 size={12} />
        </button>
      </div>

      {/* Mobile quick sheet switchers */}
      {onOpenPanelTab && (
        <div className="vd-bottombar__mobile-tabs">
          <button
            type="button"
            className={`vd-bottombar__sheet-btn ${
              rightSidebarOpen && rightSidebarTab === "style"
                ? "vd-bottombar__sheet-btn--active"
                : ""
            }`}
            onClick={() => onOpenPanelTab("style")}
          >
            <SlidersHorizontal size={13} />
            <span>Style</span>
          </button>
          <button
            type="button"
            className={`vd-bottombar__sheet-btn ${
              rightSidebarOpen && rightSidebarTab === "layers"
                ? "vd-bottombar__sheet-btn--active"
                : ""
            }`}
            onClick={() => onOpenPanelTab("layers")}
          >
            <Layers size={13} />
            <span>Layers</span>
          </button>
        </div>
      )}

      {/* Right — Selection & Object Count */}
      <div className="vd-bottombar__right">
        {selectedCount > 0 && (
          <span className="vd-status-item vd-status-item--active vd-tabular">
            {selectedCount} <span className="vd-bottombar__desktop-label">selected</span>
          </span>
        )}
        <span
          className="vd-status-item vd-tabular vd-bottombar__desktop-label"
          aria-label={`${elementCount} elements on canvas`}
        >
          {elementCount} {elementCount === 1 ? "object" : "objects"}
        </span>
        {onRightSidebarToggle && (
          <button
            type="button"
            className={`vd-status-item vd-bottombar__zoom-btn vd-bottombar__desktop-label ${
              rightSidebarOpen ? "vd-status-item--active" : ""
            }`}
            onClick={onRightSidebarToggle}
            title={rightSidebarOpen ? "Hide Inspector" : "Show Inspector"}
            aria-label="Toggle Inspector"
          >
            <PanelRight size={12} />
          </button>
        )}
      </div>
    </div>
  );
};
