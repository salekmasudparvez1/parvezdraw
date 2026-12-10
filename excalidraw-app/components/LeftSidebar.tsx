import React, { useEffect, useRef, useState } from "react";
import {
  Pen,
  Square,
  Circle,
  Type,
  Minus,
  ArrowUpRight,
  Diamond,
  Image,
  Eraser,
  Hand,
  MousePointer2,
  Frame,
  Target,
  Lasso,
  Palette,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";

interface ToolItem {
  id: string;
  icon: React.ReactNode;
  label: string;
  shortcut: string;
}

export interface SidebarEyePosition {
  left: number;
  top: number;
}

interface LeftSidebarProps {
  activeTool: string;
  onToolSelect: (toolId: string) => void;
  onColorPaletteOpen?: () => void;
  currentColor: string;
  isSidebarVisible: boolean;
  onToggleSidebar: () => void;
  eyePosition: SidebarEyePosition;
  onEyePositionChange: (position: SidebarEyePosition) => void;
}

const TOOLS: ToolItem[] = [
  { id: "freedraw", icon: <Pen size={17} />, label: "Pen", shortcut: "P" },
  { id: "eraser", icon: <Eraser size={17} />, label: "Eraser", shortcut: "E" },
  {
    id: "selection",
    icon: <MousePointer2 size={17} />,
    label: "Select",
    shortcut: "V",
  },
  { id: "hand", icon: <Hand size={17} />, label: "Hand", shortcut: "H" },
  {
    id: "rectangle",
    icon: <Square size={17} />,
    label: "Rectangle",
    shortcut: "R",
  },
  {
    id: "diamond",
    icon: <Diamond size={17} />,
    label: "Diamond",
    shortcut: "D",
  },
  {
    id: "ellipse",
    icon: <Circle size={17} />,
    label: "Ellipse",
    shortcut: "O",
  },
  { id: "line", icon: <Minus size={17} />, label: "Line", shortcut: "L" },
  {
    id: "arrow",
    icon: <ArrowUpRight size={17} />,
    label: "Arrow",
    shortcut: "A",
  },
  { id: "text", icon: <Type size={17} />, label: "Text", shortcut: "T" },
  { id: "image", icon: <Image size={17} />, label: "Image", shortcut: "I" },
  { id: "frame", icon: <Frame size={17} />, label: "Frame", shortcut: "F" },
  { id: "laser", icon: <Target size={17} />, label: "Laser", shortcut: "K" },
  { id: "lasso", icon: <Lasso size={17} />, label: "Lasso", shortcut: "S" },
];

const EYE_BUTTON_SIZE = 42;
const SIDEBAR_WIDTH = 54;
const TRAY_GAP = 8;
const CANVAS_TOP = 56;
const CANVAS_BOTTOM = 44;
const EDGE_MARGIN = 10;

const clampEyePosition = (
  pos: SidebarEyePosition,
  viewportWidth: number,
  viewportHeight: number,
): SidebarEyePosition => {
  const maxLeft = Math.max(EDGE_MARGIN, viewportWidth - EYE_BUTTON_SIZE - EDGE_MARGIN);
  const maxTop = Math.max(
    CANVAS_TOP,
    viewportHeight - CANVAS_BOTTOM - EYE_BUTTON_SIZE,
  );
  return {
    left: Math.min(Math.max(EDGE_MARGIN, pos.left), maxLeft),
    top: Math.min(Math.max(CANVAS_TOP, pos.top), maxTop),
  };
};

const PenAnchorIcon: React.FC<{ isOpen: boolean }> = ({ isOpen }) => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    aria-hidden="true"
    style={{
      transition: "transform 160ms cubic-bezier(0.16, 1, 0.3, 1)",
      transform: isOpen ? "rotate(-8deg) scale(1)" : "rotate(0deg) scale(0.96)",
    }}
  >
    <path
      d="M17.5 3.5a2.12 2.12 0 0 1 3 3L8.7 18.3l-4.2 1.2 1.2-4.2L17.5 3.5Z"
      stroke={isOpen ? "#38bdf8" : "#e2e8f0"}
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="m15.2 5.8 3 3"
      stroke="#38bdf8"
      strokeWidth="1.7"
      strokeLinecap="round"
    />
    <circle
      cx="19"
      cy="19"
      r="2"
      fill={isOpen ? "#38bdf8" : "#64748b"}
    />
  </svg>
);

const SidebarToolButton: React.FC<{
  tool: ToolItem;
  isActive: boolean;
  onClick: () => void;
}> = ({ tool, isActive, onClick }) => {
  return (
    <button
      type="button"
      className={`vd-tool-btn ${isActive ? "vd-tool-btn--active" : ""}`}
      onClick={onClick}
      title={`${tool.label} (${tool.shortcut})`}
      aria-label={`${tool.label} (${tool.shortcut})`}
      aria-pressed={isActive}
    >
      {tool.icon}
    </button>
  );
};

export const LeftSidebar: React.FC<LeftSidebarProps> = ({
  activeTool,
  onToolSelect,
  onColorPaletteOpen,
  currentColor,
  isSidebarVisible,
  onToggleSidebar,
  eyePosition,
  onEyePositionChange,
}) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== "undefined" ? window.innerWidth : 1280,
    height: typeof window !== "undefined" ? window.innerHeight : 800,
  }));

  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startLeft: number;
    startTop: number;
    moved: boolean;
  } | null>(null);
  const dragFrameRef = useRef<number | null>(null);
  const pendingPositionRef = useRef<SidebarEyePosition | null>(null);

  useEffect(() => {
    const onResize = () => {
      const nextW = window.innerWidth;
      const nextH = window.innerHeight;
      setViewport({ width: nextW, height: nextH });
      const clamped = clampEyePosition(eyePosition, nextW, nextH);
      if (clamped.left !== eyePosition.left || clamped.top !== eyePosition.top) {
        onEyePositionChange(clamped);
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [eyePosition, onEyePositionChange]);

  const flushPosition = () => {
    dragFrameRef.current = null;
    if (pendingPositionRef.current) {
      onEyePositionChange(pendingPositionRef.current);
      pendingPositionRef.current = null;
    }
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState || event.pointerId !== dragState.pointerId) return;

    const offsetX = event.clientX - dragState.startX;
    const offsetY = event.clientY - dragState.startY;
    if (Math.hypot(offsetX, offsetY) > 4) {
      dragState.moved = true;
    }

    pendingPositionRef.current = clampEyePosition(
      {
        left: dragState.startLeft + offsetX,
        top: dragState.startTop + offsetY,
      },
      window.innerWidth,
      window.innerHeight,
    );

    if (dragFrameRef.current === null) {
      dragFrameRef.current = requestAnimationFrame(flushPosition);
    }
  };

  const finishPointer = (event: React.PointerEvent<HTMLButtonElement>) => {
    const dragState = dragStateRef.current;
    if (!dragState || event.pointerId !== dragState.pointerId) return;

    dragStateRef.current = null;
    setIsDragging(false);
    if (dragFrameRef.current !== null) {
      cancelAnimationFrame(dragFrameRef.current);
      dragFrameRef.current = null;
    }
    flushPosition();
    if (buttonRef.current?.hasPointerCapture(event.pointerId)) {
      buttonRef.current.releasePointerCapture(event.pointerId);
    }
    if (!dragState.moved) {
      onToggleSidebar();
    }
  };

  const isCompactViewport = viewport.width <= 768;
  const activeTrayWidth = isCompactViewport ? 98 : SIDEBAR_WIDTH;
  const clampedEye = clampEyePosition(eyePosition, viewport.width, viewport.height);
  const trayLeft = Math.min(
    Math.max(
      EDGE_MARGIN,
      clampedEye.left - (activeTrayWidth - EYE_BUTTON_SIZE) / 2,
    ),
    Math.max(EDGE_MARGIN, viewport.width - activeTrayWidth - EDGE_MARGIN),
  );
  const trayTop = clampedEye.top + EYE_BUTTON_SIZE + TRAY_GAP;
  const trayMaxHeight = Math.max(
    180,
    viewport.height - CANVAS_BOTTOM - trayTop - (isCompactViewport ? 12 : 0),
  );

  return (
    <>
      {/* Persistent, pixel-locked Pen Toggle anchor (never shifts on show/hide) */}
      <button
        ref={buttonRef}
        type="button"
        className={`vd-pen-anchor vd-no-select ${
          isSidebarVisible ? "vd-pen-anchor--open" : ""
        } ${isDragging ? "vd-pen-anchor--dragging" : ""}`}
        style={{
          left: clampedEye.left,
          top: clampedEye.top,
          cursor: isDragging ? "grabbing" : "grab",
          touchAction: "none",
        }}
        title={
          isSidebarVisible
            ? "Hide drawing tools (drag to reposition)"
            : "Show drawing tools (drag to reposition)"
        }
        aria-label={isSidebarVisible ? "Hide drawing tools" : "Show drawing tools"}
        aria-expanded={isSidebarVisible}
        onPointerDown={(event) => {
          event.preventDefault();
          buttonRef.current?.setPointerCapture(event.pointerId);
          setIsDragging(true);
          dragStateRef.current = {
            pointerId: event.pointerId,
            startX: event.clientX,
            startY: event.clientY,
            startLeft: clampedEye.left,
            startTop: clampedEye.top,
            moved: false,
          };
        }}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
      >
        <span className="vd-eye-grip" />
        <PenAnchorIcon isOpen={isSidebarVisible} />
      </button>

      {/* Smoothly animated tool tray anchored cleanly below the Pen button */}
      <AnimatePresence initial={false}>
        {isSidebarVisible && (
          <motion.nav
            key="vd-left-tool-tray"
            className="vd-sidebar vd-no-select"
            role="navigation"
            aria-label="Drawing tools"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            style={{
              left: trayLeft,
              top: trayTop,
              maxHeight: trayMaxHeight,
              transformOrigin: "top center",
            }}
          >
            <div className="vd-sidebar__section vd-sidebar__tools">
              {TOOLS.map((tool) => (
                <SidebarToolButton
                  key={tool.id}
                  tool={tool}
                  isActive={activeTool === tool.id}
                  onClick={() => onToolSelect(tool.id)}
                />
              ))}
            </div>

            <div className="vd-sidebar__section vd-sidebar__bottom">
              <button
                type="button"
                className="vd-tool-btn vd-tool-btn--color"
                onClick={onColorPaletteOpen}
                title="Color Palette"
                aria-label="Open Color Palette"
              >
                <div
                  className="vd-tool-btn__color-dot"
                  style={{ backgroundColor: currentColor }}
                />
                <Palette size={14} />
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </>
  );
};
