import type React from "react";
import type { RoughCanvas } from "roughjs/bin/canvas";

import type {
  Bounds,
  EditorInterface,
  StrokeWidthKey,
  UserIdleState,
  ValueOf,
} from "@prof/common";
import type { Merge, ValueOf as UtilityValueOf } from "@prof/common/utility-types";
import type {
  Arrowhead,
  ExcalidrawBindableElement,
  ExcalidrawElement,
  ExcalidrawElementType,
  ExcalidrawFrameLikeElement,
  ExcalidrawIframeLikeElement,
  ExcalidrawLinearElement,
  ExcalidrawNonSelectionElement,
  ExcalidrawTextElement,
  FileId,
  FontFamilyValues,
  NonDeleted,
  NonDeletedExcalidrawElement,
  StrokeRoundness,
  StrokeVariability,
} from "@prof/element/types";
import type { Scene } from "@prof/element";
import type { LocalPoint } from "@prof/math";
import type { MaybeTransformHandleType } from "@prof/element";

import type { Action, ActionResult } from "./actions/types";
import type { ActionManager } from "./actions/manager";
import type { OnStateChange } from "./components/AppStateObserver";
import type { AppFlowchart } from "./components/App.flowchart";
import type { ContextMenuItems } from "./components/ContextMenu";
import type { ToolbarToolType } from "./components/Tools";
import type { Language } from "./i18n";
import type Library from "./data/library";
import type { Fonts } from "./fonts";
import type { Renderer } from "./scene/Renderer";
import type { SetViewportOptions } from "./viewport";
import type { ExportType } from "./scene/types";
import type { LinearElementEditor } from "@prof/element";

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
  | { [key: string]: JSONValue };

export type DataURL = string & { _brand: "DataURL" };
export type SocketId = string & { _brand: "SocketId" };
export type NormalizedZoomValue = number & { _brand: "normalizedZoom" };

export type Zoom = Readonly<{
  value: NormalizedZoomValue;
}>;

export type PointerCoords = Readonly<{
  x: number;
  y: number;
}>;

export type Gesture = {
  pointers: Map<number, PointerCoords>;
  lastCenter: { x: number; y: number } | null;
  initialDistance: number | null;
  initialScale: number | null;
};

export declare class GestureEvent extends UIEvent {
  readonly rotation: number;
  readonly scale: number;
}

export type UnsubscribeCallback = () => void;

export type KeyboardModifiersObject = {
  ctrlKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
  metaKey: boolean;
};

export type ToolType =
  | "selection"
  | "lasso"
  | "rectangle"
  | "diamond"
  | "ellipse"
  | "arrow"
  | "line"
  | "freedraw"
  | "text"
  | "image"
  | "eraser"
  | "hand"
  | "frame"
  | "magicframe"
  | "embeddable"
  | "laser";

export type ElementOrToolType = ExcalidrawElementType | ToolType | "custom";

export type ActiveTool =
  | {
      type: ToolType;
      customType: null;
      locked: boolean;
      fromSelection?: boolean;
      lastActiveTool: ActiveTool | null;
    }
  | {
      type: "custom";
      customType: string;
      locked: boolean;
      fromSelection?: boolean;
      lastActiveTool: ActiveTool | null;
    };

export type SidebarName = string;
export type SidebarTabName = string;

export type OpenSidebarState = {
  name: SidebarName;
  tab?: SidebarTabName;
} | null;

export type BinaryFileData = {
  mimeType: string;
  id: FileId;
  dataURL: DataURL;
  created: number;
  lastRetrieved?: number;
};

export type BinaryFiles = Record<ExcalidrawElement["id"], BinaryFileData>;

export interface LibraryItem {
  id: string;
  status: "published" | "unpublished";
  elements: readonly NonDeleted<ExcalidrawElement>[];
  name?: string;
  created: number;
  error?: string;
}

export type LibraryItems = readonly LibraryItem[];

export type LibraryItems_anyType =
  | LibraryItems
  | readonly NonDeleted<ExcalidrawElement>[]
  | readonly (readonly NonDeleted<ExcalidrawElement>[])[];

export type CollaboratorPointer = {
  x: number;
  y: number;
  tool?: "pointer" | "laser";
  renderCursor?: boolean;
  laserColor?: string;
};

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

export type NullableGridSize = number | null;

export type Offsets = {
  top: number;
  right: number;
  bottom: number;
  left: number;
};

export type ViewportUIDock = "top" | "bottom" | "side";
export type ViewportUIName = "stylesPanel" | "sidebar";

export type ViewportOffsetsOptions = Partial<Offsets> & {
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

export type ViewportOffsets = Partial<Offsets> & {
  ui?: boolean | ViewportOffsetsOptions;
};

export type ScrollConstraints = {
  x: number;
  y: number;
  width: number;
  height: number;
  zoom: NormalizedZoomValue;
  lockZoom: boolean;
  overscroll: number;
};

export type SuggestedBinding = {
  type: "element";
  element: ExcalidrawBindableElement;
  focusPoint: LocalPoint;
};

export type SearchMatch = {
  id: string;
  focus: boolean;
  matchedLines: {
    lineNumber: number;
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
  zoom: number;
  versionNonce: number;
};

export type FrameNameBoundsCache = {
  get: (frameElement: ExcalidrawElement) => FrameNameBounds | null;
  _cache: Map<string, FrameNameBounds>;
};

export type EmbedsValidationStatus = Map<
  ExcalidrawIframeLikeElement["id"],
  boolean
> | null;

export type ElementsPendingErasure = Set<ExcalidrawElement["id"]>;
export type PendingExcalidrawElements = ExcalidrawElement[];

export type SnapLine =
  | {
      type: "points";
      points: readonly LocalPoint[];
    }
  | {
      type: "gap";
      direction: "horizontal" | "vertical";
      gap: {
        startBounds: Bounds;
        endBounds: Bounds;
        startSide: readonly [LocalPoint, LocalPoint];
        endSide: readonly [LocalPoint, LocalPoint];
        length: number;
      };
      points: readonly LocalPoint[];
    };

export type UserToFollow = {
  socketId: SocketId;
  username: string;
};

export type OnUserFollowedPayload = {
  userToFollow: UserToFollow;
  action: "FOLLOW" | "UNFOLLOW";
};

export type ExcalidrawImperativeAPIEventMap = {
  "editor:mount": () => void;
  "editor:initialize": () => void;
  "editor:unmount": () => void;
};

export type PointerDownState = Readonly<{
  origin: { x: number; y: number };
  originInGrid: { x: number; y: number };
  withCmdOrCtrl: boolean;
  scrollbars: ReturnType<typeof import("./scene/scrollbars").isOverScrollBars>;
  lastCoords: { x: number; y: number };
  originalElements: Map<string, NonDeletedExcalidrawElement>;
  resize: {
    handleType: MaybeTransformHandleType;
    isResizing: boolean;
    offset: { x: number; y: number };
    arrowDirection: "origin" | "end";
    center: { x: number; y: number };
  };
  hit: {
    element: NonDeletedExcalidrawElement | null;
    allHitElements: NonDeletedExcalidrawElement[];
    wasAddedToSelection: boolean;
    hasBeenDuplicated: boolean;
    hasHitCommonBoundingBoxOfSelectedElements: boolean;
  };
  drag: {
    hasOccurred: boolean;
    offset: { x: number; y: number } | null;
    origin: { x: number; y: number };
    blockDragging: boolean;
  };
  eventListeners: {
    onMove: ((event: PointerEvent) => void) | null;
    onUp: ((event: PointerEvent) => void) | null;
    onKeyUp: ((event: KeyboardEvent) => void) | null;
    onKeyDown: ((event: KeyboardEvent) => void) | null;
  };
  boxSelection: {
    hasOccurred: boolean;
  };
}>;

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
  newElement: NonDeleted<ExcalidrawNonSelectionElement> | null;
  resizingElement: NonDeletedExcalidrawElement | null;
  multiElement: NonDeleted<ExcalidrawLinearElement> | null;
  selectionElement: NonDeletedExcalidrawElement | null;
  isBindingEnabled: boolean;
  bindingPreference: "enabled" | "disabled";
  isMidpointSnappingEnabled: boolean;
  startBoundElement: NonDeleted<ExcalidrawBindableElement> | null;
  suggestedBinding: SuggestedBinding | null;
  frameToHighlight: NonDeleted<ExcalidrawFrameLikeElement> | null;
  editingFrame: string | null;
  elementsToHighlight: NonDeletedExcalidrawElement[] | null;
  editingTextElement: NonDeletedExcalidrawElement | null;
  editingLinearElement: any;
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
  currentItemTextAlign: ExcalidrawTextElement["textAlign"];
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
    | "canvasColorPicker"
    | "canvasBackground"
    | "strokeColor"
    | "backgroundColor"
    | "compactStrokeStyles"
    | "compactTextProperties"
    | "compactOtherProperties"
    | "compactArrowProperties"
    | null;
  openSidebar: OpenSidebarState;
  openDialog:
    | null
    | { name: "imageExport" | "jsonExport" | "help" }
    | {
        name: "ttd";
        tab: "text-to-diagram" | "mermaid";
      }
    | {
        name: "commandPalette";
      }
    | {
        name: "elementLinkSelector";
        sourceElementId: ExcalidrawElement["id"];
      };
  defaultSidebarDockedPreference: boolean;
  lastPointerDownWith: string;
  selectedElementIds: Readonly<{ [id: string]: true }>;
  hoveredElementIds: Readonly<{ [id: string]: true }>;
  previousSelectedElementIds: { [id: string]: true };
  selectedElementsAreBeingDragged: boolean;
  shouldCacheIgnoreZoom: boolean;
  toast: {
    message: string;
    closable?: boolean;
    duration?: number;
  } | null;
  zenModeEnabled: boolean;
  theme: "light" | "dark";
  gridSize: number;
  gridStep: number;
  gridModeEnabled: boolean;
  viewModeEnabled: boolean;
  selectedGroupIds: { [groupId: string]: boolean };
  editingGroupId: string | null;
  width: number;
  height: number;
  offsetTop: number;
  offsetLeft: number;
  fileHandle: any;
  collaborators: Map<SocketId, Collaborator>;
  stats: {
    open: boolean;
    panels: number;
  };
  showHyperlinkPopup: false | "info" | "editor";
  selectedLinearElement: InstanceType<typeof LinearElementEditor> | null;
  snapLines: readonly SnapLine[];
  originSnapOffset: {
    x: number;
    y: number;
  } | null;
  objectsSnapModeEnabled: boolean;
  userToFollow: UserToFollow | null;
  followedBy: Set<SocketId>;
  frameRendering: {
    enabled: boolean;
    name: boolean;
    outline: boolean;
    clip: boolean;
  };
  isCropping: boolean;
  croppingElementId: ExcalidrawElement["id"] | null;
  searchMatches: Readonly<{
    focusedId: ExcalidrawElement["id"] | null;
    matches: readonly SearchMatch[];
  }> | null;
  lockedMultiSelections: { [groupId: string]: boolean };
  activeLockedId: ExcalidrawElement["id"] | null;
  bindMode: "inside" | "orbit" | "skip";
  boxSelectionMode: "contain" | "overlap";
  files?: BinaryFiles;
}

export type UIAppState = Omit<
  AppState,
  "offsetLeft" | "offsetTop" | "zoom" | "scrollX" | "scrollY"
> & {
  zoom?: Zoom;
  scrollX?: number;
  scrollY?: number;
};

export type StaticCanvasAppState = Readonly<
  Pick<
    AppState,
    | "shouldCacheIgnoreZoom"
    | "viewBackgroundColor"
    | "exportScale"
    | "theme"
    | "scrollX"
    | "scrollY"
    | "width"
    | "height"
    | "offsetLeft"
    | "offsetTop"
    | "zoom"
    | "selectedElementIds"
    | "selectedGroupIds"
    | "gridSize"
    | "gridStep"
    | "gridModeEnabled"
    | "frameRendering"
    | "editingFrame"
    | "frameToHighlight"
    | "elementsToHighlight"
    | "searchMatches"
    | "viewModeEnabled"
  >
>;

export type InteractiveCanvasAppState = Readonly<
  Pick<
    AppState,
    | "activeEmbeddable"
    | "editingTextElement"
    | "editingLinearElement"
    | "selectedLinearElement"
    | "selectionElement"
    | "selectedGroupIds"
    | "editingGroupId"
    | "selectedElementIds"
    | "hoveredElementIds"
    | "selectedElementsAreBeingDragged"
    | "isRotating"
    | "isResizing"
    | "isCropping"
    | "croppingElementId"
    | "activeLockedId"
    | "lockedMultiSelections"
    | "snapLines"
    | "suggestedBinding"
    | "shouldCacheIgnoreZoom"
    | "scrollX"
    | "scrollY"
    | "width"
    | "height"
    | "offsetLeft"
    | "offsetTop"
    | "zoom"
    | "theme"
    | "viewBackgroundColor"
    | "viewModeEnabled"
    | "zenModeEnabled"
    | "activeTool"
    | "contextMenu"
    | "frameRendering"
    | "frameToHighlight"
    | "elementsToHighlight"
    | "searchMatches"
    | "userToFollow"
    | "followedBy"
    | "collaborators"
    | "openDialog"
    | "multiElement"
    | "newElement"
    | "showHyperlinkPopup"
  >
>;

export type ExcalidrawInitialDataState = Readonly<{
  type?: string;
  version?: number;
  source?: string;
  elements?: readonly ExcalidrawElement[] | null;
  appState?: Readonly<Partial<AppState>> | null;
  files?: BinaryFiles;
  libraryItems?: LibraryItems_anyType;
  scrollToContent?: boolean;
}>;

export type ImportedDataState = ExcalidrawInitialDataState;

export type SceneData = {
  elements?: readonly ExcalidrawElement[] | null;
  appState?: Partial<AppState> | null;
  collaborators?: Map<SocketId, Collaborator>;
  captureUpdate?: import("@prof/element").CaptureUpdateActionType;
};

export type ExportOpts = {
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
  ) => React.ReactNode;
};

export type UIOptions = {
  canvasActions?: {
    changeViewBackgroundColor?: boolean;
    clearCanvas?: boolean;
    export?: false | ExportOpts;
    loadScene?: boolean;
    saveToActiveFile?: boolean;
    toggleTheme?: boolean | null;
    saveAsImage?: boolean;
  };
  tools?: {
    image?: boolean;
  };
  dockedSidebarBreakpoint?: number;
  welcomeScreen?: boolean;
  getFormFactor?: (width: number, height: number) => EditorInterface["formFactor"];
};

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

export type ImageOptions = {
  maxWidthOrHeight?: number;
  maxFileSizeBytes?: number;
};

export type GenerateDiagramToCode = (props: {
  frame: ExcalidrawFrameLikeElement;
  children: readonly ExcalidrawElement[];
}) => Promise<{ html: string }>;

export interface AppProps {
  id?: string;
  onChange?: (
    elements: readonly ExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => void;
  onIncrement?: (event: any) => void;
  initialData?:
    | ExcalidrawInitialDataState
    | null
    | Promise<ExcalidrawInitialDataState | null>;
  initialState?: {
    viewport?: Omit<SetViewportOptions, "animation" | "lock"> & {
      lock?: SetViewportOptions["lock"];
    };
  };
  onExcalidrawAPI?: (api: ExcalidrawImperativeAPI) => void;
  onMount?: () => void;
  onUnmount?: () => void;
  onInitialize?: () => void;
  isCollaborating?: boolean;
  onPointerUpdate?: (payload: {
    pointer: CollaboratorPointer;
    button: "down" | "up";
    pointersMap: Gesture["pointers"];
  }) => void;
  onPaste?: (
    data: import("./clipboard").ClipboardData,
    event: ClipboardEvent | null,
  ) => Promise<boolean> | boolean;
  renderTopLeftUI?: (
    isMobile: boolean,
    appState: UIAppState,
  ) => React.ReactNode | null;
  renderTopRightUI?: (
    isMobile: boolean,
    appState: UIAppState,
  ) => React.ReactNode | null;
  langCode?: Language["code"];
  viewModeEnabled?: boolean;
  interaction?: InteractionConfig;
  ui?: boolean;
  zenModeEnabled?: boolean;
  gridModeEnabled?: boolean;
  libraryReturnUrl?: string;
  theme?: AppState["theme"];
  onThemeChange?: (theme: AppState["theme"]) => void;
  name?: string;
  renderCustomStats?: (
    elements: readonly NonDeletedExcalidrawElement[],
    appState: UIAppState,
  ) => React.ReactNode;
  UIOptions: Merge<
    UIOptions,
    {
      canvasActions: Required<NonNullable<UIOptions["canvasActions"]>>;
      tools: Required<NonNullable<UIOptions["tools"]>>;
    }
  >;
  detectScroll?: boolean;
  handleKeyboardGlobally?: boolean;
  onLibraryChange?: (libraryItems: LibraryItems) => void | Promise<any>;
  autoFocus?: boolean;
  generateIdForFile?: (file: File) => string | Promise<string>;
  onLinkOpen?: (
    element: NonDeletedExcalidrawElement,
    event: CustomEvent<{ nativeEvent: MouseEvent | React.PointerEvent<HTMLElement> }>,
  ) => void;
  generateLinkForSelection?: (
    id: string,
    type: "element" | "group",
  ) => string;
  onPointerDown?: (
    activeTool: AppState["activeTool"],
    pointerDownState: PointerDownState,
    event: React.PointerEvent<HTMLElement>,
  ) => void;
  onPointerUp?: (
    activeTool: AppState["activeTool"],
    pointerDownState: PointerDownState,
    event: PointerEvent,
  ) => void;
  onScrollChange?: (
    scrollX: number,
    scrollY: number,
    zoom: AppState["zoom"],
  ) => void;
  onDuplicate?: (
    nextElements: readonly ExcalidrawElement[],
    elements: readonly ExcalidrawElement[],
  ) => void | readonly ExcalidrawElement[];
  onExport?: (
    type: ExportType,
    elements: readonly NonDeletedExcalidrawElement[],
    appState: AppState,
    files: BinaryFiles,
  ) => void;
  children?: React.ReactNode;
  validateEmbeddable?: boolean | string[] | RegExp | ((link: string) => boolean);
  renderEmbeddable?: (
    element: NonDeleted<ExcalidrawIframeLikeElement>,
    appState: AppState,
  ) => React.ReactNode | null;
  aiEnabled?: boolean;
  showDeprecatedFonts?: boolean;
  renderScrollbars?: boolean;
  imageOptions: Required<ImageOptions>;
}

export type ExcalidrawProps = Partial<Omit<AppProps, "UIOptions" | "imageOptions">> & {
  UIOptions?: UIOptions;
  imageOptions?: ImageOptions;
};

export interface ExcalidrawImperativeAPI {
  isDestroyed: boolean;
  updateScene: (sceneData: SceneData) => void;
  applyDeltas: (deltas: any) => void;
  mutateElement: AppClassProperties["scene"]["mutateElement"];
  updateLibrary: Library["updateLibrary"];
  addFiles: (data: BinaryFileData[]) => void;
  resetScene: (opts?: { resetLoadingState?: boolean }) => void;
  getSceneElementsIncludingDeleted: () => readonly ExcalidrawElement[];
  getSceneElementsMapIncludingDeleted: () => ReturnType<
    Scene["getElementsMapIncludingDeleted"]
  >;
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
  setActiveTool: AppClassProperties["setActiveTool"];
  setCursor: (cursor: string) => void;
  resetCursor: () => void;
  getEditorInterface: () => EditorInterface;
  updateFrameRendering: AppClassProperties["updateFrameRendering"];
  toggleSidebar: AppClassProperties["toggleSidebar"];
  onChange: (
    callback: (
      elements: readonly ExcalidrawElement[],
      appState: AppState,
      files: BinaryFiles,
    ) => void,
  ) => UnsubscribeCallback;
  onIncrement: (callback: (event: any) => void) => UnsubscribeCallback;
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
    callback: (
      scrollX: number,
      scrollY: number,
      zoom: AppState["zoom"],
    ) => void,
  ) => UnsubscribeCallback;
  onUserFollow: (
    callback: (payload: OnUserFollowedPayload) => void,
  ) => UnsubscribeCallback;
  onStateChange: OnStateChange;
  onEvent: <K extends keyof ExcalidrawImperativeAPIEventMap>(
    event: K,
    callback: ExcalidrawImperativeAPIEventMap[K],
  ) => UnsubscribeCallback;
}

export type AppClassProperties = {
  props: AppProps;
  state: AppState;
  canvas: HTMLCanvasElement;
  interactiveCanvas: HTMLCanvasElement | null;
  rc: RoughCanvas;
  unmounted: boolean;
  actionManager: ActionManager;
  editorInterface: EditorInterface;
  scene: Scene;
  fonts: Fonts;
  renderer: Renderer;
  library: Library;
  id: string;
  files: BinaryFiles;
  imageCache: Map<
    FileId,
    {
      image: HTMLImageElement | Promise<HTMLImageElement>;
      mimeType: string;
    }
  >;
  excalidrawContainerValue: {
    container: HTMLDivElement | null;
    id: string;
  };
  flowchart: AppFlowchart;
  setState: React.Component<any, AppState>["setState"];
  setAppState: React.Component<any, AppState>["setState"];
  syncActionResult: (res: ActionResult) => void;
  addFiles: (files: BinaryFileData[]) => void;
  setActiveTool: (
    tool:
      | {
          type: ToolbarToolType | "custom" | ToolType;
          customType?: string | null;
          locked?: boolean;
          fromSelection?: boolean;
        }
      | ActiveTool,
  ) => void;
  setOpenDialog: (dialogType: AppState["openDialog"]) => void;
  togglePenMode: (force: boolean | null) => void;
  toggleLock: (source?: "keyboard" | "ui") => void;
  toggleSidebar: (props: { name: SidebarName; tab?: SidebarTabName; force?: boolean }) => boolean;
  updateFrameRendering: (
    opts:
      | Partial<AppState["frameRendering"]>
      | ((
          prevState: AppState["frameRendering"],
        ) => Partial<AppState["frameRendering"]>),
  ) => void;
  setViewport: (opts: SetViewportOptions | null) => void;
  getViewportOffsets: (opts?: ViewportOffsetsOptions) => Offsets;
  focusContainer: () => void;
  startTextEditing: (opts: {
    sceneX: number;
    sceneY: number;
    container?: ExcalidrawElement;
    insertAtParentCenter?: boolean;
  }) => void;
  setPlugins: (plugins: {
    diagramToCode?: { generate: GenerateDiagramToCode };
  }) => void;
  isInteractionEnabled: (props?: Pick<AppProps, "interaction">) => boolean;
  isNavigationEnabled: (props?: Pick<AppProps, "interaction">) => boolean;
  isLinksEnabled: (props?: Pick<AppProps, "interaction">) => boolean;
  isEmbedsEnabled: (props?: Pick<AppProps, "interaction">) => boolean;
  isDefaultUIEnabled: (props?: Pick<AppProps, "ui">) => boolean;
  onStateChange: OnStateChange;
  setToast: (toast: AppState["toast"]) => void;
  refresh: () => void;
  getName: () => string;
  revealIfHidden: (elements: NonDeletedExcalidrawElement[]) => void;
  frameNameBoundsCache: FrameNameBoundsCache;
  pasteFromClipboard: (event: ClipboardEvent | null) => Promise<void>;
  copyToClipboard: (elements?: readonly NonDeletedExcalidrawElement[], appState?: AppState, files?: BinaryFiles) => void;
  selectShapeTool: (type: ToolType) => void;
  resetActiveTool: () => void;
};
