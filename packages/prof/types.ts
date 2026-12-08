import type React from "react";
import type { WritableAtom } from "jotai";
import type { RoughCanvas } from "roughjs/bin/canvas";

import type {
  UserIdleState,
  TOOL_TYPE,
  EXPORT_IMAGE_TYPES,
  IMAGE_MIME_TYPES,
  MIME_TYPES,
  EditorInterface,
  Bounds,
  StrokeWidthKey,
} from "@prof/common";
import type { AppEventBus } from "@prof/common/appEventBus";
import type { LocalPoint, Radians } from "@prof/math";
import type { Mutable, ValueOf } from "@prof/common/utility-types";

import type {
  Arrowhead,
  ElementsMap,
  ExcalidrawBindableElement,
  ExcalidrawElement,
  ExcalidrawElementType,
  ExcalidrawFrameLikeElement,
  ExcalidrawIframeElement,
  ExcalidrawIframeLikeElement,
  ExcalidrawLinearElement,
  ExcalidrawTextElement,
  FileId,
  FontFamilyValues,
  GroupId,
  NonDeleted,
  NonDeletedExcalidrawElement,
  NonDeletedSceneElementsMap,
  OrderedExcalidrawElement,
  SceneElementsMap,
  StrokeRoundness,
  StrokeVariability,
  TextAlign,
  Theme,
  VerticalAlign,
} from "@prof/element/types";
import type {
  ApplyToOptions,
  CaptureUpdateActionType,
  ElementUpdate,
  LinearElementEditor,
  MaybeTransformHandleType,
  Scene,
  Store,
  StoreDelta,
  StoreIncrement,
} from "@prof/element";

import type { Action, ActionResult } from "./actions/types";
import type { ActionManager } from "./actions/manager";
import type { Spreadsheet } from "./charts";
import type { ClipboardData } from "./clipboard";
import type { ContextMenuItems } from "./components/ContextMenu";
import type { OnStateChange } from "./components/AppStateObserver";
import type { ImportedDataState } from "./data/types";
import type { ExportedElements } from "./data";
import type Library from "./data/library";
import type { LibraryPersistedData } from "./data/library";
import type { Emitter } from "@prof/common";
import type { Fonts } from "./fonts";
import type { History } from "./history";
import type { Language } from "./i18n";
import type { Renderer } from "./scene/Renderer";
import type { ExportType, ScrollBars } from "./scene/types";
import type { SnapLine } from "./snapping";
import type { SetViewportOptions } from "./viewport";
import type { AppFlowchart } from "./components/App.flowchart";

export type Primitive =
  | string
  | number
  | boolean
  | bigint
  | symbol
  | null
  | undefined;

export type JSONValue =
  | Primitive
  | JSONValue[]
  | { [key: string]: any }
  | object;

export type UserToFollow = {
  socketId: SocketId;
  username: string;
};

export type SocketId = string & { _brand: "SocketId" };

export type Collaborator = Readonly<{
  pointer?: CollaboratorPointer;
  button?: "up" | "down";
  selectedElementIds?: AppState["selectedElementIds"];
  username?: string | null;
  userState?: UserIdleState;
  color?: {
    background: string;
    stroke: string;
  };
  avatarUrl?: string;
  id?: string;
  socketId?: SocketId;
  isCurrentUser?: boolean;
  isInCall?: boolean;
  isSpeaking?: boolean;
  isMuted?: boolean;
}>;

export type CollaboratorPointer = {
  x: number;
  y: number;
  tool: "pointer" | "laser";
  laserColor?: string;
  renderCursor?: boolean;
};

export type DataURL = string & { _brand: "DataURL" };

export type BinaryFileData = {
  mimeType:
    | ValueOf<typeof IMAGE_MIME_TYPES>
    | typeof MIME_TYPES.binary;
  id: FileId;
  dataURL: DataURL;
  created: number;
  lastRetrieved?: number;
  version?: number;
};

export type BinaryFiles = Record<ExcalidrawElement["id"], BinaryFileData>;

export type ToolType = keyof typeof TOOL_TYPE;

export type ElementOrToolType = ExcalidrawElementType | ToolType | "custom";

export type ActiveTool =
  | {
      type: ToolType;
      customType: null;
      locked: boolean;
      fromSelection?: boolean;
      lastActiveTool?: ActiveTool | null;
    }
  | {
      type: "custom";
      customType: string;
      locked: boolean;
      fromSelection?: boolean;
      lastActiveTool?: ActiveTool | null;
    };

export type NormalizedZoomValue = number & { _brand: "normalizedZoom" };

export type Zoom = Readonly<{
  value: NormalizedZoomValue;
}>;

export type PointerCoords = Readonly<{
  x: number;
  y: number;
}>;

export type NullableGridSize = number | null;

export type BoxSelectionMode = "contain" | "overlap";

export type SidebarName = string;
export type SidebarTabName = string;

export type Offsets = {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
};

export type ViewportUIName = "stylesPanel" | "sidebar";
export type ViewportUIDock = "top" | "bottom" | "side";

export type ViewportOffsetsOptions = {
  exclude?: ViewportUIName[];
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
  padding?: number;
  paddingTop?: number;
  paddingRight?: number;
  paddingBottom?: number;
  paddingLeft?: number;
  reserve?: {
    stylesPanel?: boolean;
    sidebar?: boolean;
  };
};

export type ViewportOffsets = Offsets & {
  ui?: boolean | ViewportOffsetsOptions;
};

export type ScrollConstraints = {
  x: number;
  y: number;
  width: number;
  height: number;
  zoom: NormalizedZoomValue;
  lockZoom?: boolean;
  overscroll: number;
};

export type SearchMatch = {
  id: ExcalidrawElement["id"];
  focus: boolean;
  matchedLines: {
    offsetX: number;
    offsetY: number;
    width: number;
    height: number;
    showOnCanvas: boolean;
  }[];
};

export type FrameNameBounds = {
  x: number;
  y: number;
  width: number;
  height: number;
  zoom: NormalizedZoomValue;
  versionNonce: number;
};

export type FrameNameBoundsCache = {
  get: (frameElement: ExcalidrawFrameLikeElement) => FrameNameBounds | null;
  _cache: Map<string, FrameNameBounds>;
};

export type EmbedsValidationStatus = Map<
  ExcalidrawIframeLikeElement["id"],
  boolean
>;

export type ElementsPendingErasure = Set<ExcalidrawElement["id"]>;

export type PendingExcalidrawElements = NonDeletedExcalidrawElement[];

export type GestureEvent = UIEvent & {
  scale: number;
  rotation: number;
};

export type Gesture = {
  pointers: Map<number, PointerCoords>;
  lastCenter: { x: number; y: number } | null;
  initialDistance: number | null;
  initialScale: number | null;
};

export interface KeyboardModifiersObject {
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  metaKey: boolean;
}

export interface LibraryItem {
  id: string;
  status: "published" | "unpublished";
  elements: readonly NonDeleted<ExcalidrawElement>[];
  created: number;
  name?: string;
  error?: string;
}

export type LibraryItems = readonly LibraryItem[];

export type LibraryItems_anyVersion = readonly (
  | LibraryItem
  | readonly NonDeleted<ExcalidrawElement>[]
)[];

export type LibraryItemsSource =
  | ((
      currentLibraryItems: LibraryItems,
    ) =>
      | Promise<LibraryItems_anyVersion | Blob>
      | LibraryItems_anyVersion
      | Blob)
  | Promise<LibraryItems_anyVersion | Blob>
  | LibraryItems_anyVersion
  | Blob;

export interface AppState {
  contextMenu: {
    items: ContextMenuItems;
    top: number;
    left: number;
  } | null;
  showWelcomeScreen: boolean;
  isLoading: boolean;
  errorMessage: React.ReactNode;
  activeEmbeddable: {
    element: NonDeletedExcalidrawElement;
    state: "hover" | "active";
  } | null;
  newElement: NonDeletedExcalidrawElement | null;
  editingTextElement: NonDeleted<ExcalidrawTextElement> | null;
  editingGroupId: GroupId | null;
  activeTool: ActiveTool;
  preferredSelectionTool: {
    type: "selection" | "lasso";
    initialized: boolean;
  };
  penMode: boolean;
  penDetected: boolean;
  exportBackground: boolean;
  exportEmbedScene: boolean;
  exportWithDarkMode: boolean;
  exportScale: number;
  currentItemStrokeColor: string;
  currentItemBackgroundColor: string;
  currentItemFillStyle: ExcalidrawElement["fillStyle"];
  currentItemStrokeWidthKey: StrokeWidthKey;
  currentItemStrokeStyle: ExcalidrawElement["strokeStyle"];
  currentItemStrokeVariability: StrokeVariability;
  currentItemRoughness: number;
  currentItemOpacity: number;
  currentItemFontFamily: FontFamilyValues;
  currentItemFontSize: number;
  currentItemTextAlign: TextAlign;
  currentItemStartArrowhead: Arrowhead | null;
  currentItemEndArrowhead: Arrowhead | null;
  currentHoveredFontFamily: FontFamilyValues | null;
  currentItemRoundness: StrokeRoundness;
  currentItemArrowType: "sharp" | "round" | "elbow";
  viewBackgroundColor: string;
  scrollX: number;
  scrollY: number;
  scrollConstraints: ScrollConstraints | null;
  cursorButton: "up" | "down";
  scrolledOutside: boolean;
  name: string | null;
  isResizing: boolean;
  isRotating: boolean;
  zoom: Zoom;
  openMenu: "canvas" | "shape" | null;
  openPopup:
    | "canvasBackground"
    | "elementBackground"
    | "elementStroke"
    | "fontFamily"
    | "compactStrokeStyles"
    | "compactArrowProperties"
    | "compactTextProperties"
    | "compactOtherProperties"
    | null;
  openSidebar: { name: SidebarName; tab?: SidebarTabName } | null;
  openDialog:
    | { name: "imageExport" }
    | { name: "jsonExport" }
    | { name: "help" }
    | { name: "ttd"; tab: "text-to-diagram" | "mermaid" }
    | { name: "commandPalette" }
    | { name: "settings" }
    | {
        name: "elementLinkSelector";
        sourceElementId: ExcalidrawElement["id"];
      }
    | {
        name: "charts";
        data: Spreadsheet;
        rawText: string;
      }
    | null;
  lastPointerDownWith: "mouse" | "pen" | "touch";
  selectedElementIds: Readonly<{ [id: string]: true }>;
  hoveredElementIds: Readonly<{ [id: string]: true }>;
  previousSelectedElementIds: { [id: string]: true };
  selectedElementsAreBeingDragged: boolean;
  shouldCacheIgnoreZoom: boolean;
  toast: {
    message: React.ReactNode;
    closable?: boolean;
    duration?: number;
  } | null;
  zenModeEnabled: boolean;
  theme: Theme;
  gridSize: number;
  gridStep: number;
  gridModeEnabled: boolean;
  viewModeEnabled: boolean;
  selectedGroupIds: { [groupId: string]: boolean };
  selectedLinearElement: LinearElementEditor | null;
  multiElement: NonDeleted<ExcalidrawLinearElement> | null;
  resizingElement: NonDeletedExcalidrawElement | null;
  selectionElement: NonDeletedExcalidrawElement | null;
  isBindingEnabled: boolean;
  bindingPreference: "enabled" | "disabled";
  isMidpointSnappingEnabled: boolean;
  defaultSidebarDockedPreference: boolean;
  stats: {
    open: boolean;
    panels: number;
  };
  suggestedBinding: {
    element: ExcalidrawBindableElement;
    midPoint?: LocalPoint | GlobalPoint;
  } | null;
  frameRendering: {
    enabled: boolean;
    clip: boolean;
    name: boolean;
    outline: boolean;
  };
  frameToHighlight: NonDeleted<ExcalidrawFrameLikeElement> | null;
  editingFrame: string | null;
  elementsToHighlight: readonly NonDeletedExcalidrawElement[] | null;
  showHyperlinkPopup: false | "info" | "editor";
  snapLines: readonly SnapLine[];
  originSnapOffset: { x: number; y: number } | null;
  objectsSnapModeEnabled: boolean;
  collaborators: Map<SocketId, Collaborator>;
  userToFollow: UserToFollow | null;
  followedBy: Set<SocketId>;
  isCropping: boolean;
  croppingElementId: ExcalidrawElement["id"] | null;
  searchMatches: {
    focusedId: ExcalidrawElement["id"] | null;
    matches: SearchMatch[];
  } | null;
  lockedMultiSelections: { [groupId: string]: true };
  activeLockedId: string | null;
  bindMode: "orbit" | "inside" | "skip";
  boxSelectionMode: BoxSelectionMode;
  fileHandle: FileSystemFileHandle | null;
  offsetTop: number;
  offsetLeft: number;
  width: number;
  height: number;
}

type GlobalPoint = [x: number, y: number] & {
  _brand: "excalimath__globalpoint";
};

export type StaticCanvasAppState = Readonly<
  Omit<
    Pick<
      AppState,
      | "zoom"
      | "scrollX"
      | "scrollY"
      | "width"
      | "height"
      | "viewModeEnabled"
      | "openDialog"
      | "hoveredElementIds"
      | "offsetLeft"
      | "offsetTop"
      | "theme"
      | "shouldCacheIgnoreZoom"
      | "exportScale"
      | "selectedElementsAreBeingDragged"
      | "gridSize"
      | "gridStep"
      | "frameRendering"
      | "selectedElementIds"
      | "frameToHighlight"
      | "editingGroupId"
      | "currentHoveredFontFamily"
      | "croppingElementId"
      | "suggestedBinding"
    >,
    never
  > & {
    viewBackgroundColor: string | null;
  }
>;

export type InteractiveCanvasAppState = Readonly<
  Pick<
    AppState,
    | "zoom"
    | "scrollX"
    | "scrollY"
    | "width"
    | "height"
    | "viewModeEnabled"
    | "activeTool"
    | "openDialog"
    | "editingGroupId"
    | "selectedElementIds"
    | "frameToHighlight"
    | "offsetLeft"
    | "offsetTop"
    | "theme"
    | "selectionElement"
    | "selectedGroupIds"
    | "selectedLinearElement"
    | "multiElement"
    | "newElement"
    | "isBindingEnabled"
    | "isMidpointSnappingEnabled"
    | "gridModeEnabled"
    | "suggestedBinding"
    | "isRotating"
    | "elementsToHighlight"
    | "collaborators"
    | "activeEmbeddable"
    | "snapLines"
    | "zenModeEnabled"
    | "editingTextElement"
    | "isCropping"
    | "croppingElementId"
    | "searchMatches"
    | "activeLockedId"
    | "hoveredElementIds"
    | "frameRendering"
    | "shouldCacheIgnoreZoom"
    | "exportScale"
    | "currentItemArrowType"
  >
>;

export type UIAppState = Readonly<
  Omit<
    AppState,
    | "cursorButton"
    | "scrollX"
    | "scrollY"
    | "zoom"
    | "shouldCacheIgnoreZoom"
    | "snapLines"
    | "originSnapOffset"
    | "suggestedBinding"
    | "frameToHighlight"
    | "elementsToHighlight"
  >
>;

export type ObservedElementsAppState = Pick<
  AppState,
  | "editingGroupId"
  | "selectedGroupIds"
  | "selectedElementIds"
  | "croppingElementId"
  | "lockedMultiSelections"
  | "activeLockedId"
> & {
  selectedLinearElement: {
    elementId: string;
    isEditing: boolean;
  } | null;
};

export type ObservedStandaloneAppState = Pick<
  AppState,
  "name" | "viewBackgroundColor"
>;

export type ObservedAppState = ObservedStandaloneAppState &
  ObservedElementsAppState;

export type PointerDownState = Readonly<{
  origin: Readonly<{ x: number; y: number }>;
  originInGrid: Readonly<{ x: number; y: number }>;
  withCmdOrCtrl: boolean;
  scrollbars: ReturnType<typeof import("./scene/scrollbars").isOverScrollBars>;
  lastCoords: { x: number; y: number };
  originalElements: Map<string, NonDeleted<ExcalidrawElement>>;
  resize: {
    handleType: MaybeTransformHandleType;
    isResizing: boolean;
    offset: { x: number; y: number };
    arrowDirection: "origin" | "end";
    center: { x: number; y: number };
  };
  hit: {
    element: NonDeleted<ExcalidrawElement> | null;
    allHitElements: NonDeleted<ExcalidrawElement>[];
    wasAddedToSelection: boolean;
    hasBeenDuplicated: boolean;
    hasHitCommonBoundingBoxOfSelectedElements: boolean;
  };
  drag: {
    hasOccurred: boolean;
    offset: { x: number; y: number } | null;
    origin: { x: number; y: number };
    blockDragging?: boolean;
  };
  eventListeners: {
    onMove: null | (((event: PointerEvent) => void) & { flush: () => void });
    onUp: null | ((event: PointerEvent) => void);
    onKeyUp: null | ((event: KeyboardEvent) => void);
    onKeyDown: null | ((event: KeyboardEvent) => void);
  };
  boxSelection: {
    hasOccurred: boolean;
  };
}>;

export type UnsubscribeCallback = () => void;

export type OnUserFollowedPayload = {
  userToFollow: {
    socketId: SocketId;
    username: string;
  };
  action: "FOLLOW" | "UNFOLLOW";
};

export type OnExportProgress =
  | {
      type: "progress";
      message?: string;
      progress?: number | null;
    }
  | {
      type: "done";
      message?: never;
      progress?: never;
    };

export interface ExportOpts {
  exportBackground?: boolean;
  exportEmbedScene?: boolean;
  exportWithDarkMode?: boolean;
  exportScale?: number;
  exportPadding?: number;
  saveFileToDisk?: boolean;
  onExportToBackend?: (
    exportedElements: readonly NonDeletedExcalidrawElement[],
    appState: UIAppState,
    files: BinaryFiles,
  ) => void;
  renderCustomUI?: (
    exportedElements: readonly NonDeletedExcalidrawElement[],
    appState: UIAppState,
    files: BinaryFiles,
    canvas: HTMLCanvasElement,
  ) => React.JSX.Element | null;
}

export type GenerateDiagramToCode = (props: {
  frame: ExcalidrawFrameLikeElement;
  children: readonly ExcalidrawElement[];
}) => Promise<{ html: string }>;

export interface SceneData {
  elements?: ImportedDataState["elements"];
  appState?: ImportedDataState["appState"];
  collaborators?: Map<SocketId, Collaborator>;
  captureUpdate?: CaptureUpdateActionType;
}

export type ExcalidrawInitialDataState = ImportedDataState;

export type InteractionConfig =
  | boolean
  | {
      enabled?: {
        links?: boolean;
        embeds?: boolean;
        interactiveContent?: boolean;
        navigation?: boolean;
        browserZoom?: boolean;
      };
    };

export type UIConfig =
  | boolean
  | {
      docked?: boolean;
      visible?: boolean;
      [key: string]: any;
    };

export interface CanvasActions {
  changeViewBackgroundColor?: boolean;
  clearCanvas?: boolean;
  export?: false | { saveFileToDisk?: boolean; renderCustomUI?: ExportOpts["renderCustomUI"]; onExportToBackend?: ExportOpts["onExportToBackend"] };
  loadScene?: boolean;
  saveToActiveFile?: boolean;
  toggleTheme?: boolean | null;
  saveAsImage?: boolean;
}

export interface UIOptions {
  canvasActions?: CanvasActions;
  tools?: {
    image?: boolean;
  };
  getFormFactor?: (
    editorWidth: number,
    editorHeight: number,
  ) => EditorInterface["formFactor"];
  dockedSidebarBreakpoint?: number;
  welcomeScreen?: boolean;
}

export interface ImageOptions {
  maxWidthOrHeight?: number;
  maxFileSizeBytes?: number;
}

export type ExcalidrawImperativeAPIEventMap = {
  "editor:mount": [payload?: any];
  "editor:initialize": [payload?: any];
  "editor:unmount": [];
};

export type ExcalidrawLifecycleEventBehavior = {
  "editor:mount": { cardinality: "once"; replay: "last" };
  "editor:initialize": { cardinality: "once"; replay: "last" };
  "editor:unmount": { cardinality: "once"; replay: "last" };
};

export interface ExcalidrawImperativeAPI {
  isDestroyed: boolean;
  updateScene: <K extends keyof AppState>(sceneData: {
    elements?: SceneData["elements"];
    appState?: Pick<AppState, K> | null;
    collaborators?: SceneData["collaborators"];
    captureUpdate?: SceneData["captureUpdate"];
  }) => void;
  applyDeltas: (
    deltas: StoreDelta[],
    options?: ApplyToOptions,
  ) => [SceneElementsMap, AppState, boolean];
  mutateElement: <TElement extends Mutable<ExcalidrawElement>>(
    element: TElement,
    updates: ElementUpdate<TElement>,
    informMutation?: boolean,
  ) => void;
  updateLibrary: Library["updateLibrary"];
  addFiles: (data: BinaryFileData[]) => void;
  resetScene: (opts?: { resetLoadingState: boolean }) => void;
  getSceneElementsIncludingDeleted: () => readonly ExcalidrawElement[];
  getSceneElementsMapIncludingDeleted: () => SceneElementsMap;
  history: {
    clear: () => void;
  };
  setViewport: (opts: SetViewportOptions | null) => void;
  getViewportOffsets: (opts?: ViewportOffsetsOptions) => Offsets;
  getSceneElements: () => readonly NonDeletedExcalidrawElement[];
  getAppState: () => AppState;
  getFiles: () => BinaryFiles;
  getName: () => string;
  registerAction: (action: Action) => void;
  refresh: () => void;
  setToast: (toast: AppState["toast"]) => void;
  id: string;
  setActiveTool: (
    tool: ({ type: ToolType } | { type: "custom"; customType: string }) & {
      locked?: boolean;
      fromSelection?: boolean;
    },
    opts?: {
      keepSelection?: boolean;
      toggle?: boolean;
    },
  ) => void;
  setCursor: (cursor: string) => void;
  resetCursor: () => void;
  getEditorInterface: () => EditorInterface;
  updateFrameRendering: (opts: Partial<AppState["frameRendering"]>) => void;
  toggleSidebar: (opts: {
    name: SidebarName | null;
    tab?: SidebarTabName;
    force?: boolean;
  }) => boolean;
  onChange: (
    callback: (
      elements: readonly ExcalidrawElement[],
      appState: AppState,
      files: BinaryFiles,
    ) => void,
  ) => UnsubscribeCallback;
  onIncrement: (
    callback: (event: StoreIncrement) => void,
  ) => UnsubscribeCallback;
  onPointerDown: (
    callback: (
      activeTool: AppState["activeTool"],
      pointerDownState: PointerDownState,
      event: React.PointerEvent<HTMLElement>,
    ) => void,
  ) => UnsubscribeCallback;
  onPointerUp: (
    callback: (
      activeTool: AppState["activeTool"],
      pointerDownState: PointerDownState,
      event: PointerEvent,
    ) => void,
  ) => UnsubscribeCallback;
  onScrollChange: (
    callback: (scrollX: number, scrollY: number, zoom: AppState["zoom"]) => void,
  ) => UnsubscribeCallback;
  onUserFollow: (
    callback: (payload: OnUserFollowedPayload) => void,
  ) => UnsubscribeCallback;
  onStateChange: OnStateChange;
  onEvent: AppEventBus<
    ExcalidrawImperativeAPIEventMap,
    ExcalidrawLifecycleEventBehavior
  >["on"];
}

export interface ExcalidrawProps {
  onChange?: (
    elements: readonly ExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => void;
  onIncrement?: (event: StoreIncrement) => void;
  onThemeChange?: (theme: Theme | "system") => void;
  onExport?: (
    type: string,
    ...args: any[]
  ) => void | Promise<void> | AsyncGenerator<OnExportProgress, void, unknown>;
  initialData?:
    | ExcalidrawInitialDataState
    | null
    | Promise<ExcalidrawInitialDataState | null>
    | (() => ExcalidrawInitialDataState | null | Promise<ExcalidrawInitialDataState | null>);
  initialState?: {
    viewport?: SetViewportOptions;
  };
  excalidrawAPI?: (api: ExcalidrawImperativeAPI) => void;
  onExcalidrawAPI?: (api: ExcalidrawImperativeAPI | null) => void;
  onMount?: (payload?: any) => void;
  onUnmount?: () => void;
  onInitialize?: (api?: ExcalidrawImperativeAPI) => void;
  isCollaborating?: boolean;
  onPointerUpdate?: (payload: {
    pointer: CollaboratorPointer;
    button: "down" | "up";
    pointersMap: Gesture["pointers"];
  }) => void;
  onPaste?: (
    data: ClipboardData,
    event: ClipboardEvent | null,
  ) => Promise<boolean> | boolean;
  onDuplicate?: <T extends ExcalidrawElement>(
    nextElements: T[],
    prevElements: readonly T[],
  ) => T[] | void;
  renderTopLeftUI?: (
    isMobile: boolean,
    appState: UIAppState,
  ) => React.JSX.Element | null;
  renderTopRightUI?: (
    isMobile: boolean,
    appState: UIAppState,
  ) => React.JSX.Element | null;
  langCode?: Language["code"];
  viewModeEnabled?: boolean;
  interaction?: InteractionConfig;
  ui?: UIConfig;
  zenModeEnabled?: boolean;
  gridModeEnabled?: boolean;
  objectsSnapModeEnabled?: boolean;
  libraryReturnUrl?: string;
  theme?: Theme;
  name?: string;
  renderCustomStats?: (
    elements: readonly NonDeletedExcalidrawElement[],
    appState: UIAppState,
  ) => React.ReactNode;
  UIOptions?: UIOptions;
  detectScroll?: boolean;
  handleKeyboardGlobally?: boolean;
  onLibraryChange?: (libraryItems: LibraryItems) => void | Promise<any>;
  autoFocus?: boolean;
  generateIdForFile?: (file: File) => string | Promise<string>;
  onLinkOpen?: (
    element: NonDeletedExcalidrawElement,
    event: CustomEvent<{ nativeEvent: MouseEvent | React.PointerEvent<HTMLCanvasElement> }>,
  ) => void;
  generateLinkForSelection?: (
    id: string,
    type: "element" | "group",
  ) => string;
  onPointerDown?: (
    activeTool: AppState["activeTool"],
    pointerDownState: PointerDownState,
  ) => void;
  onPointerUp?: (
    activeTool: AppState["activeTool"],
    pointerDownState: PointerDownState,
  ) => void;
  onScrollChange?: (scrollX: number, scrollY: number, zoom: Zoom) => void;
  validateEmbeddable?:
    | boolean
    | string[]
    | RegExp
    | RegExp[]
    | ((link: string) => boolean | undefined);
  renderEmbeddable?: (
    element: NonDeleted<ExcalidrawIframeLikeElement>,
    appState: AppState,
  ) => React.ReactNode;
  aiEnabled?: boolean;
  showDeprecatedFonts?: boolean;
  renderScrollbars?: boolean;
  imageOptions?: ImageOptions;
  children?: React.ReactNode;
}

export type AppProps = ExcalidrawProps & {
  UIOptions: {
    canvasActions: Required<CanvasActions>;
    tools: {
      image: boolean;
    };
    getFormFactor?: UIOptions["getFormFactor"];
    dockedSidebarBreakpoint?: number;
    welcomeScreen?: boolean;
  };
  imageOptions: Required<ImageOptions>;
  detectScroll: boolean;
  handleKeyboardGlobally: boolean;
  isCollaborating: boolean;
  children?: React.ReactNode;
};

export type ImageCacheEntry = {
  image: HTMLImageElement | Promise<HTMLImageElement>;
  mimeType: Exclude<BinaryFileData["mimeType"], typeof MIME_TYPES.binary>;
};

export interface AppClassProperties {
  canvas: HTMLCanvasElement;
  interactiveCanvas: HTMLCanvasElement | null;
  rc: RoughCanvas;
  unmounted: boolean;
  actionManager: ActionManager;
  editorInterface: EditorInterface;
  scene: Scene;
  fonts: Fonts;
  renderer: Renderer;
  visibleElements: readonly NonDeletedExcalidrawElement[];
  library: Library;
  id: string;
  files: BinaryFiles;
  imageCache: Map<FileId, ImageCacheEntry>;
  state: AppState;
  props: AppProps;
  api: ExcalidrawImperativeAPI;
  bindModeHandler: ReturnType<typeof setTimeout> | null;
  lastPointerMoveCoords: { x: number; y: number } | null;
  lastPointerMoveEvent: PointerEvent | null;
  lastPointerUpEvent: React.PointerEvent<HTMLElement> | PointerEvent | null;
  lastViewportPosition: { x: number; y: number };
  onPointerDownEmitter: Emitter<
    [
      activeTool: AppState["activeTool"],
      pointerDownState: PointerDownState,
      event: React.PointerEvent<HTMLElement>,
    ]
  >;
  plugins: {
    diagramToCode?: {
      generate: GenerateDiagramToCode;
    };
  };
  setPlugins: (plugins: Partial<AppClassProperties["plugins"]>) => void;
  onMagicframeToolSelect: () => void;
  onInsertElements: (elements: readonly ExcalidrawElement[]) => void;
  addElementsFromPasteOrLibrary: (opts: {
    elements: readonly ExcalidrawElement[];
    files: BinaryFiles | null;
    position: { clientX: number; clientY: number } | "cursor" | "center";
    retainSeed?: boolean;
    fit?: SetViewportOptions["fit"];
    preserveFrameChildrenOrder?: boolean;
  }) => void;
  updateEditorAtom: <Value, Args extends unknown[], Result>(
    atom: WritableAtom<Value, Args, Result>,
    ...args: Args
  ) => Result;
  flowchart: AppFlowchart;
  excalidrawContainerValue: {
    container: HTMLDivElement | null;
    id: string;
  };
  focusContainer: () => void;
  setAppState: React.Component<any, AppState>["setState"];
  setState: React.Component<any, AppState>["setState"];
  syncActionResult: (actionResult: ActionResult) => void;
  updateScene: ExcalidrawImperativeAPI["updateScene"];
  applyDeltas: ExcalidrawImperativeAPI["applyDeltas"];
  mutateElement: ExcalidrawImperativeAPI["mutateElement"];
  getName: () => string;
  setName?: (name: string) => void;
  onExportImage: (
    type: keyof typeof EXPORT_IMAGE_TYPES,
    elements: ExportedElements,
    opts: { exportingFrame: NonDeleted<ExcalidrawFrameLikeElement> | null },
  ) => Promise<void>;
  togglePenMode: (force: boolean | null) => void;
  toggleLock: (source?: "keyboard" | "ui") => void;
  setActiveTool: ExcalidrawImperativeAPI["setActiveTool"];
  getEffectiveGridSize: () => NullableGridSize;
  getViewportOffsets: (opts?: ViewportOffsetsOptions) => Offsets;
  setViewport: (opts: SetViewportOptions | null) => void;
  setOpenDialog: (dialogType: AppState["openDialog"]) => void;
  setToast: (toast: AppState["toast"]) => void;
  toggleSidebar: ExcalidrawImperativeAPI["toggleSidebar"];
  updateFrameRendering: ExcalidrawImperativeAPI["updateFrameRendering"];
  addFiles: (data: BinaryFileData[]) => void;
  triggerRender: (force?: boolean) => void;
  isNavigationEnabled: () => boolean;
  isInteractionEnabled: (props?: AppProps) => boolean;
  isLinksEnabled: () => boolean;
  isDefaultUIEnabled: () => boolean;
  onStateChange: OnStateChange;
  onEvent: AppEventBus<
    ExcalidrawImperativeAPIEventMap,
    ExcalidrawLifecycleEventBehavior
  >["on"];
  sessionExportThemeOverride?: AppState["theme"];
  dismissLinearEditor: () => void;
  setSelectedElements?: (elements: readonly NonDeletedExcalidrawElement[]) => void;
  startTextEditor?: (opts: any) => void;
  libraryItemsFromStorage?: LibraryItems;
  defaultLibraries?: any;
  getSceneElementsIncludingDeleted: () => readonly ExcalidrawElement[];
  getSceneElements: () => readonly NonDeletedExcalidrawElement[];
  getSceneElementsMapIncludingDeleted: () => SceneElementsMap;
  refresh: () => void;
  showTextEditor?: (...args: any[]) => any;
  revealIfHidden?: (elements: NonDeletedExcalidrawElement[]) => void;
  onMagicFrameFinish?: (...args: any[]) => any;
  pasteFromClipboard: (event: ClipboardEvent) => Promise<void>;
  copyToClipboard?: (elements?: readonly NonDeletedExcalidrawElement[]) => Promise<void>;
}

export type App = AppClassProperties;
