import {
  Excalidraw,
  CaptureUpdateAction,
  useEditorInterface,
  ExcalidrawAPIProvider,
  useExcalidrawAPI,
} from "@prof/core";
import { trackEvent } from "@prof/core/analytics";
import {
  CommandPalette,
  DEFAULT_CATEGORIES,
} from "@prof/core/components/CommandPalette/CommandPalette";
import { ErrorDialog } from "@prof/core/components/ErrorDialog";
import { OverwriteConfirmDialog } from "@prof/core/components/OverwriteConfirm/OverwriteConfirm";
import {
  EVENT,
  FONT_FAMILY,
  STROKE_WIDTH,
  VERSION_TIMEOUT,
  arrayToMap,
  debounce,
  getVersion,
  getFrame,
  isTestEnv,
  preventUnload,
  randomId,
  resolvablePromise,
} from "@prof/common";
import polyfill from "@prof/core/polyfill";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { t } from "@prof/core/i18n";

import { GithubIcon } from "@prof/core/components/icons";
import {
  addToGroup,
  duplicateElements,
  getCommonBoundingBox,
  getNonDeletedElements,
  isInitializedImageElement,
  moveAllLeft,
  moveAllRight,
  newElementWith,
  newFrameElement,
  removeFromSelectedGroups,
  syncMovedIndices,
} from "@prof/element";
import { restoreAppState, restoreElements } from "@prof/core/data/restore";
import clsx from "clsx";
import {
  parseLibraryTokensFromUrl,
  useHandleLibrary,
} from "@prof/core/data/library";

import type {
  ExcalidrawElement,
  FileId,
  FontFamilyValues,
  NonDeletedExcalidrawElement,
  OrderedExcalidrawElement,
  StrokeStyle,
} from "@prof/element/types";
import type {
  AppState,
  ExcalidrawImperativeAPI,
  BinaryFiles,
  ExcalidrawInitialDataState,
  UIAppState,
  ExcalidrawProps,
  NormalizedZoomValue,
} from "@prof/core/types";
import type { ResolutionType } from "@prof/common/utility-types";
import type { ResolvablePromise } from "@prof/common/utils";

import CustomStats from "./CustomStats";
import { Provider, useAtomValue, appJotaiStore } from "./app-jotai";
import { STORAGE_KEYS, SYNC_BROWSER_TABS_TIMEOUT } from "./app_constants";
import { AppWelcomeScreen } from "./components/AppWelcomeScreen";
import { TopErrorBoundary } from "./components/TopErrorBoundary";
import { TopBar } from "./components/TopBar";
import { LeftSidebar, type SidebarEyePosition } from "./components/LeftSidebar";
import {
  PropertiesPanel,
  type RightSidebarTab,
} from "./components/PropertiesPanel";
import { BottomBar } from "./components/BottomBar";
import { SettingsModal } from "./components/SettingsModal";
import { updateStaleImageStatuses } from "./data/FileManager";
import { FileStatusStore } from "./data/fileStatusStore";
import { importFromLocalStorage } from "./data/localStorage";
import {
  LibraryIndexedDBAdapter,
  LibraryLocalStorageMigrationAdapter,
  LocalData,
  localStorageQuotaExceededAtom,
} from "./data/LocalData";
import { isBrowserStorageStateNewer } from "./data/tabSync";
import { useHandleAppTheme } from "./useHandleAppTheme";
import { getPreferredLanguage } from "./app-language/language-detector";
import { useAppLangCode } from "./app-language/language-state";
import DebugCanvas, {
  debugRenderer,
  isVisualDebuggerEnabled,
  loadSavedDebugState,
} from "./components/DebugCanvas";

import {
  exportToPNG,
  exportToSVG,
  exportToPDF,
  exportToJSON,
} from "./data/exportUtils";
import { RecentFilesPanel } from "./components/RecentFilesPanel";
import { useAutoSave } from "./hooks/useAutoSave";
import { RecentFiles, type RecentFile } from "./data/RecentFiles";
import { CanvasSearch } from "./components/CanvasSearch";
import { ColorPalettePanel } from "./components/ColorPalettePanel";
import {
  CanvasSetupModal,
  type CanvasSelectionResult,
} from "./components/CanvasSetupModal";

import "./index.scss";

polyfill();

window.EXCALIDRAW_THROTTLE_RENDER = true;

const RECENT_DOC_PREFIX = "visionsuite-doc-";

const initializeScene = async (): Promise<{
  scene: ExcalidrawInitialDataState | null;
}> => {
  const localDataState = importFromLocalStorage();

  const scene: Omit<ExcalidrawInitialDataState, "files"> & {
    scrollToContent?: boolean;
  } = {
    elements: restoreElements(localDataState?.elements, null, {
      repairBindings: true,
      deleteInvisibleElements: true,
    }),
    appState: restoreAppState(localDataState?.appState, null),
  };

  return { scene };
};

const ExcalidrawWrapper = () => {
  const excalidrawAPI = useExcalidrawAPI();

  const [errorMessage, setErrorMessage] = useState("");
  const [recentFilesOpen, setRecentFilesOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 768 : true,
  );
  const [sidebarEyePosition, setSidebarEyePosition] =
    useState<SidebarEyePosition>({ left: 14, top: 60 });

  const [rightSidebarOpen, setRightSidebarOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 900 : true,
  );
  const [rightSidebarTab, setRightSidebarTab] =
    useState<RightSidebarTab>("style");

  const [activeTool, setActiveTool] = useState("selection");
  const [searchOpen, setSearchOpen] = useState(false);
  const [colorPaletteOpen, setColorPaletteOpen] = useState(false);
  const [canvasSetupOpen, setCanvasSetupOpen] = useState(false);
  const [canvasSetupMode, setCanvasSetupMode] = useState<"create" | "resize">(
    "create",
  );
  const [currentColor, setCurrentColor] = useState("#0078D4");
  const [workspaceName, setWorkspaceName] = useState("Untitled");
  const [isRecording, setIsRecording] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [recordingTime, setRecordingTime] = useState("00:00");

  // Reactive scene state synced from Excalidraw onChange
  const [sceneElements, setSceneElements] = useState<
    readonly ExcalidrawElement[]
  >([]);
  const [selectedIdsMap, setSelectedIdsMap] = useState<
    Readonly<{ [id: string]: true }>
  >({});
  const [selectedGroupIds, setSelectedGroupIds] = useState<
    Readonly<{ [id: string]: boolean }>
  >({});
  const [zoom, setZoom] = useState(1);
  const [gridEnabled, setGridEnabled] = useState(false);
  const [snapEnabled, setSnapEnabled] = useState(false);
  const [boxSelectionMode, setBoxSelectionMode] = useState<"contain" | "overlap">(
    "overlap",
  );
  const [canvasBgColor, setCanvasBgColor] = useState("#ffffff");
  const [defaultBgColor, setDefaultBgColor] = useState("transparent");
  const [defaultOpacity, setDefaultOpacity] = useState(100);
  const [defaultStrokeWidth, setDefaultStrokeWidth] = useState(2);
  const [defaultStrokeStyle, setDefaultStrokeStyle] =
    useState<StrokeStyle>("solid");
  const [defaultFontFamily, setDefaultFontFamily] =
    useState<FontFamilyValues>(FONT_FAMILY.Excalifont);

  const selectedIdsKeyRef = useRef("");
  const selectedGroupKeyRef = useRef("");

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const recordingStartTimeRef = useRef<number>(0);

  const { editorTheme, appTheme, setAppTheme } = useHandleAppTheme();
  const [langCode, setLangCode] = useAppLangCode();
  useEditorInterface();

  // Keep DOM dark theme attribute & classes synchronized
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", editorTheme);
    if (editorTheme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [editorTheme]);

  // Global Ctrl+K / Cmd+K search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  // Canvas ref for recording feature
  const canvasContainerRef = useRef<HTMLDivElement>(null);
  const [canvasRef, setCanvasRef] = useState<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const findCanvas = () => {
      if (canvasContainerRef.current) {
        const canvas = canvasContainerRef.current.querySelector("canvas");
        if (canvas) {
          setCanvasRef(canvas);
        }
      }
    };
    findCanvas();
    const timer = setTimeout(findCanvas, 800);
    return () => clearTimeout(timer);
  }, []);

  useAutoSave(excalidrawAPI);

  const focusExcalidrawCanvas = useCallback(() => {
    const target = canvasContainerRef.current?.querySelector(
      ".excalidraw",
    ) as HTMLElement | null;
    target?.focus?.();
  }, []);

  // Handle tool selection from left sidebar
  const handleToolSelect = useCallback(
    (toolId: string) => {
      setActiveTool(toolId);
      if (excalidrawAPI) {
        excalidrawAPI.setActiveTool({ type: toolId as any });
      }
    },
    [excalidrawAPI],
  );

  // Undo/Redo targeting Excalidraw canvas
  const handleUndo = useCallback(() => {
    focusExcalidrawCanvas();
    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "z",
        code: "KeyZ",
        ctrlKey: true,
        bubbles: true,
      }),
    );
  }, [focusExcalidrawCanvas]);

  const handleRedo = useCallback(() => {
    focusExcalidrawCanvas();
    document.dispatchEvent(
      new KeyboardEvent("keydown", {
        key: "z",
        code: "KeyZ",
        ctrlKey: true,
        shiftKey: true,
        bubbles: true,
      }),
    );
  }, [focusExcalidrawCanvas]);

  // Recording functions
  const formatRecordingTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs
      .toString()
      .padStart(2, "0")}`;
  };

  const toggleRecording = useCallback(async () => {
    if (isRecording) {
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== "inactive"
      ) {
        mediaRecorderRef.current.stop();
      }
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      setIsRecording(false);
      setRecordingTime("00:00");
    } else {
      if (!canvasRef) return;
      try {
        const videoStream = canvasRef.captureStream(60);
        let combinedStream: MediaStream;
        if (audioEnabled) {
          try {
            const audioStream = await navigator.mediaDevices.getUserMedia({
              audio: {
                echoCancellation: true,
                noiseSuppression: true,
                sampleRate: 48000,
              },
            });
            combinedStream = new MediaStream([
              ...videoStream.getVideoTracks(),
              ...audioStream.getAudioTracks(),
            ]);
          } catch {
            combinedStream = videoStream;
          }
        } else {
          combinedStream = videoStream;
        }
        const mimeTypes = [
          "video/webm;codecs=vp9,opus",
          "video/webm;codecs=vp8,opus",
          "video/webm",
        ];
        let mimeType = "";
        for (const type of mimeTypes) {
          if (MediaRecorder.isTypeSupported(type)) {
            mimeType = type;
            break;
          }
        }
        const recorder = new MediaRecorder(combinedStream, {
          mimeType: mimeType || undefined,
          videoBitsPerSecond: 8000000,
          audioBitsPerSecond: 256000,
        });
        recordingChunksRef.current = [];
        recorder.ondataavailable = (e) => {
          if (e.data.size > 0) recordingChunksRef.current.push(e.data);
        };
        recorder.onstop = () => {
          const blob = new Blob(recordingChunksRef.current, {
            type: mimeType || "video/webm",
          });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `vision-suite-${new Date()
            .toISOString()
            .slice(0, 19)
            .replace(/:/g, "-")}.webm`;
          a.click();
          URL.revokeObjectURL(url);
        };
        recorder.start(500);
        mediaRecorderRef.current = recorder;
        recordingStartTimeRef.current = Date.now();
        setIsRecording(true);
        recordingTimerRef.current = setInterval(() => {
          setRecordingTime(
            formatRecordingTime(
              Math.floor((Date.now() - recordingStartTimeRef.current) / 1000),
            ),
          );
        }, 1000);
      } catch (err) {
        console.error("Recording failed:", err);
      }
    }
  }, [isRecording, canvasRef, audioEnabled]);

  const initialStatePromiseRef = useRef<{
    promise: ResolvablePromise<ExcalidrawInitialDataState | null>;
  }>({ promise: null! });
  if (!initialStatePromiseRef.current.promise) {
    initialStatePromiseRef.current.promise =
      resolvablePromise<ExcalidrawInitialDataState | null>();
  }

  const debugCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    trackEvent("load", "frame", getFrame());
    setTimeout(() => {
      trackEvent("load", "version", getVersion());
    }, VERSION_TIMEOUT);
  }, []);

  useHandleLibrary({
    excalidrawAPI,
    adapter: LibraryIndexedDBAdapter,
    migrationAdapter: LibraryLocalStorageMigrationAdapter,
  });

  const [, forceRefresh] = useState(false);

  useEffect(() => {
    if (isTestEnv()) {
      const debugState = loadSavedDebugState();
      if (debugState.enabled && !window.visualDebug) {
        window.visualDebug = { data: [] };
      } else {
        delete window.visualDebug;
      }
      forceRefresh((prev) => !prev);
    }
  }, [excalidrawAPI]);

  const loadImages = useCallback(
    (data: ResolutionType<typeof initializeScene>, isInitialLoad = false) => {
      if (!data.scene || !excalidrawAPI) {
        return;
      }

      const fileIds =
        data.scene.elements?.reduce((acc, element) => {
          if (isInitializedImageElement(element)) {
            return acc.concat(element.fileId);
          }
          return acc;
        }, [] as FileId[]) || [];

      if (isInitialLoad) {
        if (fileIds.length) {
          LocalData.fileStorage
            .getFiles(fileIds)
            .then(async ({ loadedFiles, erroredFiles }) => {
              if (loadedFiles.length) {
                excalidrawAPI.addFiles(loadedFiles);
              }
              updateStaleImageStatuses({
                excalidrawAPI,
                erroredFiles,
                elements: excalidrawAPI.getSceneElementsIncludingDeleted(),
              });
            });
        }
        LocalData.fileStorage.clearObsoleteFiles({
          currentFileIds: fileIds,
        });
      }
    },
    [excalidrawAPI],
  );

  useEffect(() => {
    if (!excalidrawAPI) {
      return;
    }

    initializeScene().then(async (data) => {
      loadImages(data, true);
      initialStatePromiseRef.current.promise.resolve(data.scene);
      const nonDeleted = (data.scene?.elements || []).filter(
        (el) => !el.isDeleted,
      );
      if (nonDeleted.length === 0) {
        setCanvasSetupMode("create");
        setCanvasSetupOpen(true);
      }
    });

    const onHashChange = async (event: HashChangeEvent) => {
      event.preventDefault();
      const libraryUrlTokens = parseLibraryTokensFromUrl();
      if (!libraryUrlTokens) {
        excalidrawAPI.updateScene({ appState: { isLoading: true } });

        initializeScene().then((data) => {
          loadImages(data);
          if (data.scene) {
            excalidrawAPI.updateScene({
              elements: restoreElements(data.scene.elements, null, {
                repairBindings: true,
              }),
              appState: restoreAppState(data.scene.appState, null),
              captureUpdate: CaptureUpdateAction.IMMEDIATELY,
            });
          }
        });
      }
    };

    const syncData = debounce(() => {
      if (isTestEnv()) {
        return;
      }
      if (!document.hidden) {
        if (isBrowserStorageStateNewer(STORAGE_KEYS.VERSION_DATA_STATE)) {
          const localDataState = importFromLocalStorage();
          setLangCode(getPreferredLanguage());
          excalidrawAPI.updateScene({
            ...localDataState,
            captureUpdate: CaptureUpdateAction.NEVER,
          });
          LibraryIndexedDBAdapter.load().then((data) => {
            if (data) {
              excalidrawAPI.updateLibrary({
                libraryItems: data.libraryItems,
              });
            }
          });
        }

        if (isBrowserStorageStateNewer(STORAGE_KEYS.VERSION_FILES)) {
          const elements = excalidrawAPI.getSceneElementsIncludingDeleted();
          const currFiles = excalidrawAPI.getFiles();
          const fileIds =
            elements?.reduce((acc, element) => {
              if (
                isInitializedImageElement(element) &&
                !currFiles[element.fileId]
              ) {
                return acc.concat(element.fileId);
              }
              return acc;
            }, [] as FileId[]) || [];
          if (fileIds.length) {
            LocalData.fileStorage
              .getFiles(fileIds)
              .then(({ loadedFiles, erroredFiles }) => {
                if (loadedFiles.length) {
                  excalidrawAPI.addFiles(loadedFiles);
                }
                updateStaleImageStatuses({
                  excalidrawAPI,
                  erroredFiles,
                  elements: excalidrawAPI.getSceneElementsIncludingDeleted(),
                });
              });
          }
        }
      }
    }, SYNC_BROWSER_TABS_TIMEOUT);

    const onUnload = () => {
      LocalData.flushSave();
    };

    const visibilityChange = (event: FocusEvent | Event) => {
      if (event.type === EVENT.BLUR || document.hidden) {
        LocalData.flushSave();
      }
      if (
        event.type === EVENT.VISIBILITY_CHANGE ||
        event.type === EVENT.FOCUS
      ) {
        syncData();
      }
    };

    window.addEventListener(EVENT.HASHCHANGE, onHashChange, false);
    window.addEventListener(EVENT.UNLOAD, onUnload, false);
    window.addEventListener(EVENT.BLUR, visibilityChange, false);
    document.addEventListener(EVENT.VISIBILITY_CHANGE, visibilityChange, false);
    window.addEventListener(EVENT.FOCUS, visibilityChange, false);
    return () => {
      window.removeEventListener(EVENT.HASHCHANGE, onHashChange, false);
      window.removeEventListener(EVENT.UNLOAD, onUnload, false);
      window.removeEventListener(EVENT.BLUR, visibilityChange, false);
      window.removeEventListener(EVENT.FOCUS, visibilityChange, false);
      document.removeEventListener(
        EVENT.VISIBILITY_CHANGE,
        visibilityChange,
        false,
      );
    };
  }, [excalidrawAPI, setLangCode, loadImages]);

  useEffect(() => {
    const unloadHandler = (event: BeforeUnloadEvent) => {
      LocalData.flushSave();

      if (
        excalidrawAPI &&
        LocalData.fileStorage.shouldPreventUnload(
          excalidrawAPI.getSceneElements(),
        )
      ) {
        if (import.meta.env.VITE_APP_DISABLE_PREVENT_UNLOAD !== "true") {
          preventUnload(event);
        }
      }
    };
    window.addEventListener(EVENT.BEFORE_UNLOAD, unloadHandler);
    return () => {
      window.removeEventListener(EVENT.BEFORE_UNLOAD, unloadHandler);
    };
  }, [excalidrawAPI]);

  const onChange = (
    elements: readonly ExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => {
    // Sync reactive UI state cleanly without unnecessary churn
    setSceneElements(elements);

    const nextTool = appState.activeTool?.type || "selection";
    setActiveTool((prev) => (prev === nextTool ? prev : nextTool));

    const nextZoom = appState.zoom?.value ?? 1;
    setZoom((prev) => (prev === nextZoom ? prev : nextZoom));

    const nextGrid = Boolean(appState.gridModeEnabled);
    setGridEnabled((prev) => (prev === nextGrid ? prev : nextGrid));

    const nextSnap = Boolean(appState.objectsSnapModeEnabled);
    setSnapEnabled((prev) => (prev === nextSnap ? prev : nextSnap));

    if (appState.viewBackgroundColor) {
      setCanvasBgColor((prev) =>
        prev === appState.viewBackgroundColor ? prev : appState.viewBackgroundColor,
      );
    }
    if (appState.currentItemStrokeColor) {
      setCurrentColor((prev) =>
        prev === appState.currentItemStrokeColor
          ? prev
          : appState.currentItemStrokeColor,
      );
    }
    if (appState.currentItemBackgroundColor) {
      setDefaultBgColor((prev) =>
        prev === appState.currentItemBackgroundColor
          ? prev
          : appState.currentItemBackgroundColor,
      );
    }
    if (typeof appState.currentItemOpacity === "number") {
      setDefaultOpacity((prev) =>
        prev === appState.currentItemOpacity ? prev : appState.currentItemOpacity,
      );
    }
    if (appState.currentItemStrokeWidthKey) {
      const resolvedStrokeWidth = STROKE_WIDTH[appState.currentItemStrokeWidthKey];
      setDefaultStrokeWidth((prev) =>
        prev === resolvedStrokeWidth ? prev : resolvedStrokeWidth,
      );
    }
    if (appState.currentItemStrokeStyle) {
      setDefaultStrokeStyle((prev) =>
        prev === appState.currentItemStrokeStyle
          ? prev
          : appState.currentItemStrokeStyle,
      );
    }
    if (appState.currentItemFontFamily) {
      setDefaultFontFamily((prev) =>
        prev === appState.currentItemFontFamily
          ? prev
          : appState.currentItemFontFamily,
      );
    }
    if (appState.boxSelectionMode) {
      setBoxSelectionMode((prev) =>
        prev === appState.boxSelectionMode ? prev : appState.boxSelectionMode,
      );
    }

    const nextSelKey = Object.keys(appState.selectedElementIds || {})
      .sort()
      .join(",");
    if (nextSelKey !== selectedIdsKeyRef.current) {
      selectedIdsKeyRef.current = nextSelKey;
      setSelectedIdsMap(appState.selectedElementIds || {});
    }

    const nextGroupKey = Object.entries(appState.selectedGroupIds || {})
      .filter(([, v]) => Boolean(v))
      .map(([k]) => k)
      .sort()
      .join(",");
    if (nextGroupKey !== selectedGroupKeyRef.current) {
      selectedGroupKeyRef.current = nextGroupKey;
      setSelectedGroupIds(appState.selectedGroupIds || {});
    }

    if (!LocalData.isSavePaused()) {
      LocalData.save(elements, appState, files, () => {
        if (excalidrawAPI) {
          let didChange = false;

          const updated = excalidrawAPI
            .getSceneElementsIncludingDeleted()
            .map((element) => {
              if (
                LocalData.fileStorage.shouldUpdateImageElementStatus(element)
              ) {
                const newElement = newElementWith(element, { status: "saved" });
                if (newElement !== element) {
                  didChange = true;
                }
                return newElement;
              }
              return element;
            });

          if (didChange) {
            excalidrawAPI.updateScene({
              elements: updated,
              captureUpdate: CaptureUpdateAction.NEVER,
            });
          }
        }
      });
    }

    if (debugCanvasRef.current && excalidrawAPI) {
      debugRenderer(
        debugCanvasRef.current,
        appState,
        elements as readonly OrderedExcalidrawElement[],
        window.devicePixelRatio,
      );
    }
  };

  const selectedElements = useMemo(
    () =>
      sceneElements.filter(
        (el) => !el.isDeleted && Boolean(selectedIdsMap[el.id]),
      ),
    [sceneElements, selectedIdsMap],
  );

  const nonDeletedCount = useMemo(
    () =>
      sceneElements.filter(
        (el) => !el.isDeleted && !el.customData?.isArtboard,
      ).length,
    [sceneElements],
  );

  const artboardFrame = useMemo(
    () =>
      sceneElements.find(
        (el) =>
          !el.isDeleted &&
          (el.type === "frame" || el.type === "magicframe") &&
          Boolean(el.customData?.isArtboard),
      ) ?? null,
    [sceneElements],
  );

  const artboardInfo = useMemo(() => {
    if (!artboardFrame) return null;
    return {
      presetId:
        typeof artboardFrame.customData?.presetId === "string"
          ? artboardFrame.customData.presetId
          : undefined,
      width: artboardFrame.width,
      height: artboardFrame.height,
      name:
        ("name" in artboardFrame && artboardFrame.name) ||
        `${Math.round(artboardFrame.width)}×${Math.round(artboardFrame.height)}`,
    };
  }, [artboardFrame]);

  const canvasSizeLabel = useMemo(() => {
    if (!artboardInfo) return "Infinite";
    const w = Math.round(artboardInfo.width);
    const h = Math.round(artboardInfo.height);
    if (artboardInfo.presetId === "a4") return `A4 · ${w}×${h}`;
    if (artboardInfo.presetId === "a3") return `A3 · ${w}×${h}`;
    if (artboardInfo.presetId === "a5") return `A5 · ${w}×${h}`;
    if (artboardInfo.presetId === "reels") return `Reels · ${w}×${h}`;
    if (artboardInfo.presetId === "ig-post") return `Post · ${w}×${h}`;
    return `${w}×${h}`;
  }, [artboardInfo]);

  const handleApplyCanvasSize = useCallback(
    (result: CanvasSelectionResult) => {
      if (!excalidrawAPI) return;
      setCanvasSetupOpen(false);
      setCanvasBgColor(result.backgroundColor);

      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      const keptElements = result.clearExisting
        ? []
        : all.filter((el) => !el.customData?.isArtboard);

      if (result.width <= 0 || result.height <= 0) {
        excalidrawAPI.updateScene({
          elements: keptElements,
          appState: {
            viewBackgroundColor: result.backgroundColor,
            selectedElementIds: {},
          },
          captureUpdate: CaptureUpdateAction.IMMEDIATELY,
        });
        return;
      }

      const nextFrame =
        artboardFrame && !result.clearExisting
          ? newElementWith(artboardFrame, {
              name: result.name,
              x: -result.width / 2,
              y: -result.height / 2,
              width: result.width,
              height: result.height,
              locked: true,
              customData: {
                ...(artboardFrame.customData || {}),
                isArtboard: true,
                presetId: result.presetId,
                width: result.width,
                height: result.height,
              },
            } as any)
          : newFrameElement({
              name: result.name,
              x: -result.width / 2,
              y: -result.height / 2,
              width: result.width,
              height: result.height,
              locked: true,
              customData: {
                isArtboard: true,
                presetId: result.presetId,
                width: result.width,
                height: result.height,
              },
            });

      const nextElements = [nextFrame, ...keptElements];
      const movedMap = arrayToMap([nextFrame]);
      syncMovedIndices(nextElements, movedMap);

      excalidrawAPI.updateScene({
        elements: nextElements,
        appState: {
          viewBackgroundColor: result.backgroundColor,
          selectedElementIds: {},
          frameRendering: {
            enabled: true,
            clip: true,
            name: true,
            outline: true,
          },
        },
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });

      setTimeout(() => {
        excalidrawAPI.setViewport({
          target: [nextFrame],
          fit: "contain",
          offsets: { top: 28, right: 28, bottom: 28, left: 28 },
          animation: true,
        });
      }, 50);
    },
    [excalidrawAPI],
  );

  const handleFlipCanvasOrientation = useCallback(() => {
    if (!excalidrawAPI || !artboardFrame) return;
    const nextW = artboardFrame.height;
    const nextH = artboardFrame.width;
    const all = excalidrawAPI.getSceneElementsIncludingDeleted();
    const flipped = newElementWith(artboardFrame, {
      x: -nextW / 2,
      y: -nextH / 2,
      width: nextW,
      height: nextH,
      name: `${Math.round(nextW)}×${Math.round(nextH)}`,
      customData: {
        ...(artboardFrame.customData || {}),
        width: nextW,
        height: nextH,
      },
    } as any);
    const updated = all.map((el) =>
      el.id === artboardFrame.id ? flipped : el,
    );
    excalidrawAPI.updateScene({
      elements: updated,
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
    setTimeout(() => {
      excalidrawAPI.setViewport({
        target: [flipped],
        fit: "contain",
        offsets: { top: 28, right: 28, bottom: 28, left: 28 },
        animation: true,
      });
    }, 50);
  }, [excalidrawAPI, artboardFrame]);

  // Right Sidebar Actions (wired with CaptureUpdateAction.IMMEDIATELY for Undo/Redo)
  const handleUpdateElements = useCallback(
    (ids: string[], updates: Record<string, any>) => {
      if (!excalidrawAPI || ids.length === 0) return;
      const idSet = new Set(ids);
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      const updated = all.map((el) =>
        idSet.has(el.id) ? newElementWith(el, updates as any) : el,
      );
      excalidrawAPI.updateScene({
        elements: updated,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [excalidrawAPI],
  );

  const handleDeleteElements = useCallback(
    (ids: string[]) => {
      if (!excalidrawAPI || ids.length === 0) return;
      const idSet = new Set(ids);
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      const updated = all.map((el) =>
        idSet.has(el.id) ? newElementWith(el, { isDeleted: true }) : el,
      );
      excalidrawAPI.updateScene({
        elements: updated,
        appState: { selectedElementIds: {} },
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [excalidrawAPI],
  );

  const handleDuplicateElements = useCallback(
    (ids: string[]) => {
      if (!excalidrawAPI || ids.length === 0) return;
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      const state = excalidrawAPI.getAppState();
      const targetMap = new Map<string, ExcalidrawElement>();
      for (const el of all) {
        if (!el.isDeleted && ids.includes(el.id)) {
          targetMap.set(el.id, el);
        }
      }
      const { duplicatedElements, elementsWithDuplicates } = duplicateElements({
        type: "in-place",
        elements: all,
        idsOfElementsToDuplicate: targetMap,
        appState: {
          editingGroupId: state.editingGroupId,
          selectedGroupIds: state.selectedGroupIds,
        },
        randomizeSeed: true,
        overrides: ({ origElement }) => ({
          x: origElement.x + 16,
          y: origElement.y + 16,
        }),
      });
      const nextSelected: { [id: string]: true } = {};
      for (const d of duplicatedElements) {
        nextSelected[d.id] = true;
      }
      excalidrawAPI.updateScene({
        elements: elementsWithDuplicates,
        appState: { selectedElementIds: nextSelected },
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [excalidrawAPI],
  );

  const handleShiftZOrder = useCallback(
    (ids: string[], mode: "forward" | "backward" | "front" | "back") => {
      if (!excalidrawAPI || ids.length === 0) return;
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      const state = excalidrawAPI.getAppState();

      if (mode === "front" || mode === "back") {
        const nextElements =
          mode === "front"
            ? moveAllRight(all, state)
            : moveAllLeft(all, state);
        excalidrawAPI.updateScene({
          elements: nextElements,
          captureUpdate: CaptureUpdateAction.IMMEDIATELY,
        });
        return;
      }

      const idSet = new Set(ids);
      const next = [...all];
      if (mode === "forward") {
        for (let i = next.length - 2; i >= 0; i--) {
          if (idSet.has(next[i].id) && !idSet.has(next[i + 1].id)) {
            const tmp = next[i];
            next[i] = next[i + 1];
            next[i + 1] = tmp;
          }
        }
      } else {
        for (let i = 1; i < next.length; i++) {
          if (idSet.has(next[i].id) && !idSet.has(next[i - 1].id)) {
            const tmp = next[i];
            next[i] = next[i - 1];
            next[i - 1] = tmp;
          }
        }
      }
      const movedMap = arrayToMap(next.filter((el) => idSet.has(el.id)));
      syncMovedIndices(next, movedMap);
      excalidrawAPI.updateScene({
        elements: next,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [excalidrawAPI],
  );

  const handleAlignElements = useCallback(
    (axis: "x" | "y", position: "start" | "center" | "end") => {
      if (!excalidrawAPI) return;
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      const nonDeleted = getNonDeletedElements(all);
      const state = excalidrawAPI.getAppState();
      const selected = nonDeleted.filter((el) => state.selectedElementIds[el.id]);
      if (selected.length < 2) return;

      const commonBox = getCommonBoundingBox(selected);
      const [minKey, maxKey]: ["minX" | "minY", "maxX" | "maxY"] =
        axis === "x" ? ["minX", "maxX"] : ["minY", "maxY"];

      const updatesById = new Map<string, ExcalidrawElement>();
      for (const el of selected) {
        const box = getCommonBoundingBox([el]);
        let delta = 0;
        if (position === "start") {
          delta = commonBox[minKey] - box[minKey];
        } else if (position === "end") {
          delta = commonBox[maxKey] - box[maxKey];
        } else {
          delta =
            (commonBox[minKey] + commonBox[maxKey]) / 2 -
            (box[minKey] + box[maxKey]) / 2;
        }
        if (delta !== 0) {
          updatesById.set(
            el.id,
            newElementWith(el, { [axis]: el[axis] + delta } as any),
          );
        }
      }
      if (updatesById.size === 0) return;

      excalidrawAPI.updateScene({
        elements: all.map((el) => updatesById.get(el.id) ?? el),
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [excalidrawAPI],
  );

  const handleDistributeElements = useCallback(
    (axis: "x" | "y") => {
      if (!excalidrawAPI) return;
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      const nonDeleted = getNonDeletedElements(all);
      const state = excalidrawAPI.getAppState();
      const selected = nonDeleted.filter((el) => state.selectedElementIds[el.id]);
      if (selected.length < 3) return;

      const [startKey, midKey, extentKey] =
        axis === "x"
          ? (["minX", "midX", "width"] as const)
          : (["minY", "midY", "height"] as const);

      const commonBox = getCommonBoundingBox(selected);
      const boxes = selected
        .map((el) => ({ el, box: getCommonBoundingBox([el]) }))
        .sort((a, b) => a.box[midKey] - b.box[midKey]);

      const totalSpan = boxes.reduce((acc, item) => acc + item.box[extentKey], 0);
      const gap = (commonBox[extentKey] - totalSpan) / (boxes.length - 1);

      let cursor = commonBox[startKey];
      const updatesById = new Map<string, ExcalidrawElement>();
      for (const { el, box } of boxes) {
        const delta = cursor - box[startKey];
        cursor += box[extentKey] + gap;
        if (delta !== 0) {
          updatesById.set(
            el.id,
            newElementWith(el, { [axis]: el[axis] + delta } as any),
          );
        }
      }

      if (updatesById.size > 0) {
        excalidrawAPI.updateScene({
          elements: all.map((el) => updatesById.get(el.id) ?? el),
          captureUpdate: CaptureUpdateAction.IMMEDIATELY,
        });
      }
    },
    [excalidrawAPI],
  );

  const handleGroupElements = useCallback(
    (ids: string[]) => {
      if (!excalidrawAPI || ids.length < 2) return;
      const state = excalidrawAPI.getAppState();
      const newGroupId = randomId();
      const idSet = new Set(ids);
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      const updated = all.map((el) =>
        idSet.has(el.id)
          ? newElementWith(el, {
              groupIds: addToGroup(el.groupIds, newGroupId, state.editingGroupId),
            })
          : el,
      );
      excalidrawAPI.updateScene({
        elements: updated,
        appState: {
          selectedGroupIds: { ...state.selectedGroupIds, [newGroupId]: true },
        },
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [excalidrawAPI],
  );

  const handleUngroupElements = useCallback(
    (ids: string[], specificGroupId?: string) => {
      if (!excalidrawAPI || ids.length === 0) return;
      const state = excalidrawAPI.getAppState();
      const idSet = new Set(ids);
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();

      const hasSelectedGroups = Object.values(state.selectedGroupIds || {}).some(
        Boolean,
      );
      const groupsToRemove = specificGroupId
        ? { [specificGroupId]: true }
        : hasSelectedGroups
        ? state.selectedGroupIds
        : (() => {
            const out: Record<string, boolean> = {};
            for (const el of all) {
              if (idSet.has(el.id) && el.groupIds.length > 0) {
                const outermost = el.groupIds.at(-1);
                if (outermost) out[outermost] = true;
              }
            }
            return out;
          })();

      const updated = all.map((el) =>
        idSet.has(el.id)
          ? newElementWith(el, {
              groupIds: removeFromSelectedGroups(el.groupIds, groupsToRemove),
            })
          : el,
      );
      const nextSelectedGroups = { ...(state.selectedGroupIds || {}) };
      for (const gid of Object.keys(groupsToRemove)) {
        delete nextSelectedGroups[gid];
      }
      excalidrawAPI.updateScene({
        elements: updated,
        appState: { selectedGroupIds: nextSelectedGroups },
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [excalidrawAPI],
  );

  const handleToggleLock = useCallback(
    (ids: string[], locked?: boolean) => {
      if (!excalidrawAPI || ids.length === 0) return;
      const idSet = new Set(ids);
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      const targetLocked =
        typeof locked === "boolean"
          ? locked
          : all.some((el) => idSet.has(el.id) && !el.locked);
      const updated = all.map((el) =>
        idSet.has(el.id) ? newElementWith(el, { locked: targetLocked }) : el,
      );
      excalidrawAPI.updateScene({
        elements: updated,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [excalidrawAPI],
  );

  const handleToggleVisibility = useCallback(
    (ids: string[], hidden?: boolean) => {
      if (!excalidrawAPI || ids.length === 0) return;
      const idSet = new Set(ids);
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      // Include bound text children of toggled containers
      for (const el of all) {
        if ("containerId" in el && el.containerId && idSet.has(el.containerId)) {
          idSet.add(el.id);
        }
      }
      const nextHidden =
        typeof hidden === "boolean"
          ? hidden
          : all.some((el) => idSet.has(el.id) && !el.customData?.hidden);

      const updated = all.map((el) =>
        idSet.has(el.id)
          ? newElementWith(el, {
              customData: { ...(el.customData || {}), hidden: nextHidden },
            })
          : el,
      );

      const state = excalidrawAPI.getAppState();
      let nextSelectedIds: Readonly<{ [id: string]: true }> =
        state.selectedElementIds;
      if (nextHidden) {
        const mutableSelected: { [id: string]: true } = {
          ...state.selectedElementIds,
        };
        idSet.forEach((id) => {
          delete mutableSelected[id];
        });
        nextSelectedIds = mutableSelected;
      }

      excalidrawAPI.updateScene({
        elements: updated,
        appState: nextHidden ? { selectedElementIds: nextSelectedIds } : undefined,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [excalidrawAPI],
  );

  const handleRenameElement = useCallback(
    (id: string, name: string) => {
      if (!excalidrawAPI) return;
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      const updated = all.map((el) => {
        if (el.id !== id) return el;
        const isFrame = el.type === "frame" || el.type === "magicframe";
        return newElementWith(el, {
          ...(isFrame ? { name } : {}),
          customData: { ...(el.customData || {}), layerName: name },
        } as any);
      });
      excalidrawAPI.updateScene({
        elements: updated,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [excalidrawAPI],
  );

  const handleRenameGroup = useCallback(
    (groupId: string, name: string) => {
      if (!excalidrawAPI) return;
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      const updated = all.map((el) => {
        if (!el.groupIds.includes(groupId)) return el;
        return newElementWith(el, {
          customData: {
            ...(el.customData || {}),
            groupNames: {
              ...(el.customData?.groupNames || {}),
              [groupId]: name,
            },
          },
        });
      });
      excalidrawAPI.updateScene({
        elements: updated,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [excalidrawAPI],
  );

  const handleReorderLayerBlock = useCallback(
    (
      movingIds: string[],
      targetIds: string[],
      position: "before" | "after",
    ) => {
      if (!excalidrawAPI || movingIds.length === 0 || targetIds.length === 0) {
        return;
      }
      const all = excalidrawAPI.getSceneElementsIncludingDeleted();
      const movingSet = new Set(movingIds);
      const targetSet = new Set(targetIds);

      // Keep bound text children attached right next to their containers
      for (const el of all) {
        if ("containerId" in el && el.containerId) {
          if (movingSet.has(el.containerId)) {
            movingSet.add(el.id);
          }
          if (targetSet.has(el.containerId)) {
            targetSet.add(el.id);
          }
        }
      }

      const movingElements = all.filter((el) => movingSet.has(el.id));
      const remaining = all.filter((el) => !movingSet.has(el.id));

      // Layers panel displays reversed Z-order:
      // visual "before" (higher in layers list) = closer to end of scene array (more in front)
      // visual "after" (lower in layers list) = closer to start of scene array (more behind)
      let insertIndex = -1;
      if (position === "before") {
        for (let i = remaining.length - 1; i >= 0; i--) {
          if (targetSet.has(remaining[i].id)) {
            insertIndex = i + 1;
            break;
          }
        }
      } else {
        for (let i = 0; i < remaining.length; i++) {
          if (targetSet.has(remaining[i].id)) {
            insertIndex = i;
            break;
          }
        }
      }

      if (insertIndex === -1) return;

      const next = [
        ...remaining.slice(0, insertIndex),
        ...movingElements,
        ...remaining.slice(insertIndex),
      ];
      const movedMap = arrayToMap(movingElements);
      syncMovedIndices(next, movedMap);
      excalidrawAPI.updateScene({
        elements: next,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
    },
    [excalidrawAPI],
  );

  const handleSelectElements = useCallback(
    (
      ids: string[],
      opts?: {
        focus?: boolean;
        groupIds?: Record<string, boolean>;
        editingGroupId?: string | null;
      },
    ) => {
      if (!excalidrawAPI) return;
      const nextSelected: { [id: string]: true } = {};
      for (const id of ids) {
        nextSelected[id] = true;
      }
      excalidrawAPI.updateScene({
        appState: {
          selectedElementIds: nextSelected,
          selectedGroupIds: opts?.groupIds ?? {},
          editingGroupId: opts?.editingGroupId ?? null,
        },
      });
      if (opts?.focus && ids.length > 0) {
        const targets = excalidrawAPI
          .getSceneElements()
          .filter((el) => ids.includes(el.id));
        if (targets.length > 0) {
          excalidrawAPI.setViewport({
            target: targets,
            fit: "scale-down",
            animation: true,
          });
        }
      }
    },
    [excalidrawAPI],
  );

  const handleSelectElement = useCallback(
    (id: string, focus = false) => {
      handleSelectElements([id], { focus });
    },
    [handleSelectElements],
  );

  const handleGridToggle = useCallback(() => {
    if (!excalidrawAPI) return;
    const current = excalidrawAPI.getAppState().gridModeEnabled;
    excalidrawAPI.updateScene({
      appState: { gridModeEnabled: !current },
    });
  }, [excalidrawAPI]);

  const handleSnapToggle = useCallback(() => {
    if (!excalidrawAPI) return;
    const current = excalidrawAPI.getAppState().objectsSnapModeEnabled;
    excalidrawAPI.updateScene({
      appState: { objectsSnapModeEnabled: !current },
    });
  }, [excalidrawAPI]);

  const handleSaveFile = useCallback(() => {
    if (!excalidrawAPI) return;
    const elements = excalidrawAPI.getSceneElements();
    const state = excalidrawAPI.getAppState();
    const payload = {
      type: "vision-suite",
      version: 1,
      elements,
      appState: { viewBackgroundColor: state.viewBackgroundColor },
    };
    const json = JSON.stringify(payload);
    const storageKey = `${RECENT_DOC_PREFIX}${workspaceName}`;
    try {
      localStorage.setItem(storageKey, json);
      RecentFiles.addRecentFile({
        id: storageKey,
        name: workspaceName,
        storageKey,
        elementCount: elements.length,
      });
    } catch {
      // Ignore storage quota errors
    }

    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${workspaceName}.vs`;
    a.click();
    URL.revokeObjectURL(url);
  }, [excalidrawAPI, workspaceName]);

  const handleOpenRecentFile = useCallback(
    (file: RecentFile) => {
      setRecentFilesOpen(false);
      if (!excalidrawAPI || !file.storageKey) return;
      try {
        const raw = localStorage.getItem(file.storageKey);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed?.elements) {
          excalidrawAPI.updateScene({
            elements: restoreElements(parsed.elements, null, {
              repairBindings: true,
            }),
            appState: parsed.appState
              ? restoreAppState(parsed.appState, null)
              : undefined,
            captureUpdate: CaptureUpdateAction.IMMEDIATELY,
          });
          setWorkspaceName(file.name || "Untitled");
        }
      } catch (err) {
        console.error("Failed to load recent file:", err);
      }
    },
    [excalidrawAPI],
  );

  const renderCustomStats = (
    elements: readonly NonDeletedExcalidrawElement[],
    appState: UIAppState,
  ) => {
    return (
      <CustomStats
        setToast={(message) => excalidrawAPI!.setToast({ message })}
        appState={appState}
        elements={elements}
      />
    );
  };

  const localStorageQuotaExceeded = useAtomValue(localStorageQuotaExceededAtom);

  const onExport: Required<ExcalidrawProps>["onExport"] = useCallback(
    async function* () {
      let snapshot = FileStatusStore.getSnapshot();
      const { pending, total } = FileStatusStore.getPendingCount(
        snapshot.value,
      );
      if (pending === 0) {
        return;
      }

      yield {
        type: "progress",
        progress: (total - pending) / total,
        message: `Loading images (${total - pending}/${total})...`,
      };

      while (true) {
        snapshot = await FileStatusStore.pull(snapshot.version);
        const { pending: nowPending, total: nowTotal } =
          FileStatusStore.getPendingCount(snapshot.value);

        yield {
          type: "progress",
          progress: (nowTotal - nowPending) / nowTotal,
          message: `Loading images (${nowTotal - nowPending}/${nowTotal})...`,
        };

        if (nowPending === 0) {
          await new Promise((r) => setTimeout(r, 500));
          yield {
            type: "progress",
            message: `Preparing export...`,
          };
          return;
        }
      }
    },
    [],
  );

  return (
    <div
      style={{ height: "100%" }}
      className={clsx(
        "excalidraw-app",
        "pd-app",
        editorTheme === "dark" && "vd-theme--dark",
      )}
    >
      {/* Top Navigation Bar */}
      <TopBar
        theme={appTheme}
        onThemeToggle={() =>
          setAppTheme(editorTheme === "dark" ? "light" : "dark")
        }
        canUndo={true}
        canRedo={true}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onExportPNG={() => {
          if (excalidrawAPI) {
            exportToPNG({
              elements: excalidrawAPI.getSceneElements(),
              appState: excalidrawAPI.getAppState(),
              files: excalidrawAPI.getFiles(),
            });
          }
        }}
        onExportSVG={() => {
          if (excalidrawAPI) {
            exportToSVG({
              elements: excalidrawAPI.getSceneElements(),
              appState: excalidrawAPI.getAppState(),
              files: excalidrawAPI.getFiles(),
            });
          }
        }}
        onExportPDF={() => {
          if (excalidrawAPI) {
            exportToPDF({
              elements: excalidrawAPI.getSceneElements(),
              appState: excalidrawAPI.getAppState(),
              files: excalidrawAPI.getFiles(),
            });
          }
        }}
        onExportJSON={() => {
          if (excalidrawAPI) {
            exportToJSON({
              elements: excalidrawAPI.getSceneElements(),
              appState: excalidrawAPI.getAppState(),
              files: excalidrawAPI.getFiles(),
            });
          }
        }}
        onSettingsOpen={() => setSettingsOpen(true)}
        onSearchOpen={() => setSearchOpen(true)}
        onRecentFilesOpen={() => setRecentFilesOpen(true)}
        sidebarOpen={sidebarOpen}
        onSidebarToggle={() => setSidebarOpen((prev) => !prev)}
        rightSidebarOpen={rightSidebarOpen}
        onRightSidebarToggle={() => setRightSidebarOpen((prev) => !prev)}
        workspaceName={workspaceName}
        onWorkspaceNameChange={setWorkspaceName}
        isSaved={true}
        gridEnabled={gridEnabled}
        onGridToggle={handleGridToggle}
        snapEnabled={snapEnabled}
        onSnapToggle={handleSnapToggle}
        canvasSizeLabel={canvasSizeLabel}
        onCanvasSizeOpen={() => {
          setCanvasSetupMode("resize");
          setCanvasSetupOpen(true);
        }}
        onNewFile={() => {
          setCanvasSetupMode("create");
          setCanvasSetupOpen(true);
        }}
        onOpenFile={() => {
          const input = document.createElement("input");
          input.type = "file";
          input.accept = ".vs,.parvezdraw,.excalidraw";
          input.onchange = (e) => {
            const file = (e.target as HTMLInputElement).files?.[0];
            if (file) {
              const reader = new FileReader();
              reader.onload = (ev) => {
                try {
                  const data = JSON.parse(ev.target?.result as string);
                  if (excalidrawAPI && data.elements) {
                    const name = file.name.replace(
                      /\.(vs|parvezdraw|excalidraw)$/,
                      "",
                    );
                    excalidrawAPI.updateScene({
                      elements: restoreElements(data.elements, null, {
                        repairBindings: true,
                      }),
                      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
                    });
                    setWorkspaceName(name);
                    const storageKey = `${RECENT_DOC_PREFIX}${name}`;
                    localStorage.setItem(storageKey, JSON.stringify(data));
                    RecentFiles.addRecentFile({
                      id: storageKey,
                      name,
                      storageKey,
                      elementCount: data.elements.length,
                    });
                  }
                } catch {
                  console.error("Failed to open file");
                }
              };
              reader.readAsText(file);
            }
          };
          input.click();
        }}
        onSaveFile={handleSaveFile}
        isRecording={isRecording}
        onToggleRecording={toggleRecording}
        audioEnabled={audioEnabled}
        onToggleAudio={() => setAudioEnabled((prev) => !prev)}
        recordingTime={recordingTime}
      />

      {/* Unified Pixel-Locked Left Sidebar & Pen Anchor */}
      <LeftSidebar
        activeTool={activeTool}
        onToolSelect={handleToolSelect}
        onColorPaletteOpen={() => setColorPaletteOpen(true)}
        currentColor={currentColor}
        isSidebarVisible={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        eyePosition={sidebarEyePosition}
        onEyePositionChange={setSidebarEyePosition}
      />

      {/* Canvas Container */}
      <div
        ref={canvasContainerRef}
        className={clsx(
          "vd-canvas-container",
          rightSidebarOpen && "vd-canvas-container--inspector-open",
        )}
      >
        <Excalidraw
          onChange={onChange}
          onExport={onExport}
          initialData={initialStatePromiseRef.current.promise}
          langCode={langCode}
          renderCustomStats={renderCustomStats}
          detectScroll={false}
          handleKeyboardGlobally={true}
          autoFocus={true}
          theme={editorTheme}
          onThemeChange={setAppTheme}
          UIOptions={{
            canvasActions: {
              toggleTheme: false,
              export: false,
              saveToActiveFile: false,
              loadScene: false,
              changeViewBackgroundColor: false,
              clearCanvas: false,
              saveAsImage: false,
            },
            tools: {
              image: false,
            },
          }}
          onLinkOpen={(element, event) => {
            if (element.link) {
              event.preventDefault();
              excalidrawAPI?.setViewport({
                target: element.link,
                fit: "scale-down",
                animation: true,
              });
            }
          }}
        >
          <AppWelcomeScreen />
          <OverwriteConfirmDialog>
            <OverwriteConfirmDialog.Actions.ExportToImage />
            <OverwriteConfirmDialog.Actions.SaveToDisk />
          </OverwriteConfirmDialog>

          {localStorageQuotaExceeded && (
            <div className="alert alert--danger">
              {t("alerts.localStorageQuotaExceeded")}
            </div>
          )}

          {errorMessage && (
            <ErrorDialog onClose={() => setErrorMessage("")}>
              {errorMessage}
            </ErrorDialog>
          )}

          <CommandPalette
            customCommandPaletteItems={[
              {
                label: "GitHub",
                icon: GithubIcon,
                category: DEFAULT_CATEGORIES.links,
                predicate: true,
                keywords: ["issues", "bugs", "requests", "report", "features"],
                perform: () => {
                  window.open(
                    "https://github.com/excalidraw/excalidraw",
                    "_blank",
                    "noopener noreferrer",
                  );
                },
              },
            ]}
          />
          {isVisualDebuggerEnabled() && excalidrawAPI && (
            <DebugCanvas
              appState={excalidrawAPI.getAppState()}
              scale={window.devicePixelRatio}
              ref={debugCanvasRef}
            />
          )}
        </Excalidraw>
      </div>

      {/* Right Sidebars (Collapsible Inspector/Arrange/Layers + Slim Activity Rail) */}
      <PropertiesPanel
        isOpen={rightSidebarOpen}
        onToggleOpen={() => setRightSidebarOpen((prev) => !prev)}
        activeTab={rightSidebarTab}
        onTabChange={setRightSidebarTab}
        selectedElements={selectedElements}
        allElements={sceneElements}
        selectedGroupIds={selectedGroupIds}
        canvasBackgroundColor={canvasBgColor}
        onCanvasBackgroundChange={(color) => {
          setCanvasBgColor(color);
          excalidrawAPI?.updateScene({
            appState: { viewBackgroundColor: color },
          });
        }}
        gridEnabled={gridEnabled}
        onGridToggle={handleGridToggle}
        snapEnabled={snapEnabled}
        onSnapToggle={handleSnapToggle}
        boxSelectionMode={boxSelectionMode}
        onBoxSelectionModeChange={(mode) => {
          setBoxSelectionMode(mode);
          excalidrawAPI?.updateScene({
            appState: { boxSelectionMode: mode },
          });
        }}
        artboardInfo={artboardInfo}
        onOpenCanvasSetup={() => {
          setCanvasSetupMode("resize");
          setCanvasSetupOpen(true);
        }}
        onFlipCanvasOrientation={handleFlipCanvasOrientation}
        defaultStrokeColor={currentColor}
        defaultBackgroundColor={defaultBgColor}
        defaultOpacity={defaultOpacity}
        defaultStrokeWidth={defaultStrokeWidth}
        defaultStrokeStyle={defaultStrokeStyle}
        defaultFontFamily={defaultFontFamily}
        onUpdateDefaultStyle={(updates) => {
          if (!excalidrawAPI) return;
          const nextStroke = updates.strokeColor ?? currentColor;
          const nextBg = updates.backgroundColor ?? defaultBgColor;
          const nextOpacity = updates.opacity ?? defaultOpacity;
          const nextStrokeWidth = updates.strokeWidth ?? defaultStrokeWidth;
          const nextStrokeStyle = updates.strokeStyle ?? defaultStrokeStyle;
          const nextFontFamily = updates.fontFamily ?? defaultFontFamily;

          if (updates.strokeColor !== undefined) {
            setCurrentColor(updates.strokeColor);
          }
          if (updates.backgroundColor !== undefined) {
            setDefaultBgColor(updates.backgroundColor);
          }
          if (updates.opacity !== undefined) {
            setDefaultOpacity(updates.opacity);
          }
          if (updates.strokeWidth !== undefined) {
            setDefaultStrokeWidth(updates.strokeWidth);
          }
          if (updates.strokeStyle !== undefined) {
            setDefaultStrokeStyle(updates.strokeStyle);
          }
          if (updates.fontFamily !== undefined) {
            setDefaultFontFamily(updates.fontFamily);
          }
          const strokeWidthKey =
            nextStrokeWidth <= 1
              ? "thin"
              : nextStrokeWidth >= 4
                ? "bold"
                : "medium";
          excalidrawAPI.updateScene({
            appState: {
              currentItemStrokeColor: nextStroke,
              currentItemBackgroundColor: nextBg,
              currentItemOpacity: nextOpacity,
              currentItemStrokeWidthKey: strokeWidthKey,
              currentItemStrokeStyle: nextStrokeStyle,
              currentItemFontFamily: nextFontFamily,
            },
          });
        }}
        onUpdateElements={handleUpdateElements}
        onSelectElements={handleSelectElements}
        onToggleVisibility={handleToggleVisibility}
        onRenameElement={handleRenameElement}
        onRenameGroup={handleRenameGroup}
        onDeleteElements={handleDeleteElements}
        onDuplicateElements={handleDuplicateElements}
        onBringForward={(ids) => handleShiftZOrder(ids, "forward")}
        onSendBackward={(ids) => handleShiftZOrder(ids, "backward")}
        onBringToFront={(ids) => handleShiftZOrder(ids, "front")}
        onSendToBack={(ids) => handleShiftZOrder(ids, "back")}
        onReorderLayerBlock={handleReorderLayerBlock}
        onAlignElements={handleAlignElements}
        onDistributeElements={handleDistributeElements}
        onGroupElements={handleGroupElements}
        onUngroupElements={handleUngroupElements}
        onToggleLock={handleToggleLock}
        onOpenRecentFiles={() => setRecentFilesOpen(true)}
      />

      {/* Bottom Status Bar */}
      <BottomBar
        zoom={zoom}
        onZoomIn={() => {
          if (excalidrawAPI) {
            const next = Math.min(
              excalidrawAPI.getAppState().zoom.value * 1.2,
              5,
            ) as NormalizedZoomValue;
            excalidrawAPI.updateScene({ appState: { zoom: { value: next } } });
          }
        }}
        onZoomOut={() => {
          if (excalidrawAPI) {
            const next = Math.max(
              excalidrawAPI.getAppState().zoom.value / 1.2,
              0.1,
            ) as NormalizedZoomValue;
            excalidrawAPI.updateScene({ appState: { zoom: { value: next } } });
          }
        }}
        onZoomReset={() => {
          if (excalidrawAPI) {
            excalidrawAPI.updateScene({
              appState: { zoom: { value: 1 as NormalizedZoomValue } },
            });
          }
        }}
        onZoomToFit={() => {
          if (excalidrawAPI) {
            const elements = excalidrawAPI.getSceneElements();
            if (elements.length > 0) {
              excalidrawAPI.setViewport({
                target: elements,
                fit: "scale-down",
                animation: true,
              });
            }
          }
        }}
        selectedCount={selectedElements.length}
        elementCount={nonDeletedCount}
        rightSidebarOpen={rightSidebarOpen}
        rightSidebarTab={rightSidebarTab}
        onOpenPanelTab={(tab) => {
          if (rightSidebarOpen && rightSidebarTab === tab) {
            setRightSidebarOpen(false);
          } else {
            setRightSidebarTab(tab);
            setRightSidebarOpen(true);
          }
        }}
        onRightSidebarToggle={() => setRightSidebarOpen((prev) => !prev)}
      />

      {/* Settings & Shortcuts Modal */}
      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        appTheme={appTheme}
        onThemeChange={setAppTheme}
        gridEnabled={gridEnabled}
        onGridToggle={handleGridToggle}
        snapEnabled={snapEnabled}
        onSnapToggle={handleSnapToggle}
        boxSelectionMode={boxSelectionMode}
        onBoxSelectionModeChange={(mode) => {
          setBoxSelectionMode(mode);
          excalidrawAPI?.updateScene({
            appState: { boxSelectionMode: mode },
          });
        }}
        onClearCanvas={() => {
          excalidrawAPI?.updateScene({
            elements: [],
            appState: { selectedElementIds: {} },
            captureUpdate: CaptureUpdateAction.IMMEDIATELY,
          });
        }}
        onOpenRecentFiles={() => setRecentFilesOpen(true)}
      />

      <RecentFilesPanel
        isOpen={recentFilesOpen}
        onClose={() => setRecentFilesOpen(false)}
        onOpenFile={handleOpenRecentFile}
      />

      <CanvasSearch
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectElement={(id) => handleSelectElement(id, true)}
        elements={sceneElements as any[]}
      />

      <ColorPalettePanel
        isOpen={colorPaletteOpen}
        onClose={() => setColorPaletteOpen(false)}
        onSelectColor={(color) => {
          setCurrentColor(color);
          if (excalidrawAPI) {
            const state = excalidrawAPI.getAppState();
            const sel = state.selectedElementIds;
            const elements = excalidrawAPI.getSceneElementsIncludingDeleted();
            const updatedElements = elements.map((el) =>
              sel[el.id] ? newElementWith(el, { strokeColor: color }) : el,
            );
            excalidrawAPI.updateScene({
              elements: updatedElements,
              appState: { currentItemStrokeColor: color },
              captureUpdate: CaptureUpdateAction.IMMEDIATELY,
            });
          }
          setColorPaletteOpen(false);
        }}
        currentColor={currentColor}
      />

      <CanvasSetupModal
        isOpen={canvasSetupOpen}
        mode={canvasSetupMode}
        currentPresetId={artboardInfo?.presetId || "infinite"}
        currentWidth={artboardInfo?.width}
        currentHeight={artboardInfo?.height}
        currentBackgroundColor={canvasBgColor}
        hasExistingContent={nonDeletedCount > 0}
        onClose={() => setCanvasSetupOpen(false)}
        onApply={handleApplyCanvasSize}
      />
    </div>
  );
};

const ExcalidrawApp = () => {
  return (
    <TopErrorBoundary>
      <Provider store={appJotaiStore}>
        <ExcalidrawAPIProvider>
          <ExcalidrawWrapper />
        </ExcalidrawAPIProvider>
      </Provider>
    </TopErrorBoundary>
  );
};

export default ExcalidrawApp;
