import React, { useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Circle,
  Copy,
  Crosshair,
  Diamond,
  Eye,
  EyeOff,
  Folder,
  FolderOpen,
  Frame,
  GripVertical,
  Group,
  Image as ImageIcon,
  Layers,
  Lock,
  Minus,
  Pen,
  Pencil,
  Search,
  Square,
  Trash2,
  Type,
  Ungroup,
  Unlock,
  X,
} from "lucide-react";
import type { ExcalidrawElement } from "@prof/element/types";

export interface LayersPanelProps {
  allElements: readonly ExcalidrawElement[];
  selectedElements: readonly ExcalidrawElement[];
  selectedGroupIds: Readonly<{ [groupId: string]: boolean }>;
  onSelectElements: (
    ids: string[],
    opts?: {
      focus?: boolean;
      groupIds?: Record<string, boolean>;
      editingGroupId?: string | null;
    },
  ) => void;
  onToggleVisibility: (ids: string[], hidden?: boolean) => void;
  onToggleLock: (ids: string[], locked?: boolean) => void;
  onRenameElement: (id: string, name: string) => void;
  onRenameGroup: (groupId: string, name: string) => void;
  onDeleteElements: (ids: string[]) => void;
  onDuplicateElements: (ids: string[]) => void;
  onGroupElements: (ids: string[]) => void;
  onUngroupElements: (ids: string[], specificGroupId?: string) => void;
  onBringForward: (ids: string[]) => void;
  onSendBackward: (ids: string[]) => void;
  onBringToFront: (ids: string[]) => void;
  onSendToBack: (ids: string[]) => void;
  onReorderLayerBlock: (
    movingIds: string[],
    targetIds: string[],
    position: "before" | "after",
  ) => void;
}

type LayerFilter = "all" | "selected" | "hidden" | "locked";

type LayerTreeNode =
  | {
      kind: "element";
      id: string;
      element: ExcalidrawElement;
      label: string;
      memberIds: string[];
      parentGroupIds: string[];
      depth: number;
    }
  | {
      kind: "group";
      id: string;
      groupId: string;
      label: string;
      children: LayerTreeNode[];
      memberIds: string[];
      depth: number;
    }
  | {
      kind: "frame";
      id: string;
      frame: ExcalidrawElement;
      label: string;
      children: LayerTreeNode[];
      memberIds: string[];
      depth: number;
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

const getElementLabel = (
  el: ExcalidrawElement,
  boundTextMap: Map<string, ExcalidrawElement>,
  fallbackIndex: number,
) => {
  const customName = el.customData?.layerName;
  if (typeof customName === "string" && customName.trim()) {
    return customName.trim();
  }
  if ("text" in el && typeof el.text === "string" && el.text.trim()) {
    const line = el.text.trim().split("\n")[0];
    return line.length > 26 ? `${line.slice(0, 26)}...` : line;
  }
  const boundText = boundTextMap.get(el.id);
  if (
    boundText &&
    "text" in boundText &&
    typeof boundText.text === "string" &&
    boundText.text.trim()
  ) {
    const line = boundText.text.trim().split("\n")[0];
    return line.length > 26 ? `${line.slice(0, 26)}...` : line;
  }
  if ("name" in el && typeof el.name === "string" && el.name.trim()) {
    return el.name.trim();
  }
  const typeName = el.type.charAt(0).toUpperCase() + el.type.slice(1);
  return `${typeName} ${fallbackIndex}`;
};

const getGroupLabel = (
  groupId: string,
  members: ExcalidrawElement[],
  groupCounter: number,
) => {
  for (const member of members) {
    const customName = member.customData?.groupNames?.[groupId];
    if (typeof customName === "string" && customName.trim()) {
      return customName.trim();
    }
  }
  return `Group ${groupCounter}`;
};

const buildGroupHierarchy = (
  orderedElements: ExcalidrawElement[],
  groupDepthOffset: number,
  depth: number,
  boundTextMap: Map<string, ExcalidrawElement>,
  indexById: Map<string, number>,
  groupCounterRef: { count: number },
): LayerTreeNode[] => {
  const nodes: LayerTreeNode[] = [];
  const consumedGroupIds = new Set<string>();

  for (const el of orderedElements) {
    // Excalidraw stores groupIds [innermost, ..., outermost]
    // At groupDepthOffset = 0, check outermost: el.groupIds.length - 1 - groupDepthOffset
    const groupIdx = el.groupIds.length - 1 - groupDepthOffset;
    const targetGroupId = groupIdx >= 0 ? el.groupIds[groupIdx] : undefined;

    if (targetGroupId) {
      if (consumedGroupIds.has(targetGroupId)) {
        continue;
      }
      consumedGroupIds.add(targetGroupId);

      const groupMembers = orderedElements.filter(
        (candidate) => candidate.groupIds[candidate.groupIds.length - 1 - groupDepthOffset] === targetGroupId,
      );

      groupCounterRef.count += 1;
      const groupNumber = groupCounterRef.count;
      const children = buildGroupHierarchy(
        groupMembers,
        groupDepthOffset + 1,
        depth + 1,
        boundTextMap,
        indexById,
        groupCounterRef,
      );

      nodes.push({
        kind: "group",
        id: `group:${targetGroupId}`,
        groupId: targetGroupId,
        label: getGroupLabel(targetGroupId, groupMembers, groupNumber),
        children,
        memberIds: groupMembers.map((m) => m.id),
        depth,
      });
    } else {
      nodes.push({
        kind: "element",
        id: el.id,
        element: el,
        label: getElementLabel(el, boundTextMap, indexById.get(el.id) ?? 1),
        memberIds: [el.id],
        parentGroupIds: [...el.groupIds],
        depth,
      });
    }
  }

  return nodes;
};

export const LayersPanel: React.FC<LayersPanelProps> = ({
  allElements,
  selectedElements,
  selectedGroupIds,
  onSelectElements,
  onToggleVisibility,
  onToggleLock,
  onRenameElement,
  onRenameGroup,
  onDeleteElements,
  onDuplicateElements,
  onGroupElements,
  onUngroupElements,
  onBringForward,
  onSendBackward,
  onBringToFront,
  onSendToBack,
  onReorderLayerBlock,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<LayerFilter>("all");
  const [multiSelectMode, setMultiSelectMode] = useState(false);
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState("");
  const [draggedIds, setDraggedIds] = useState<string[] | null>(null);
  const [dropTarget, setDropTarget] = useState<{
    nodeId: string;
    position: "before" | "after";
  } | null>(null);

  const nonDeleted = useMemo(
    () =>
      allElements.filter((el) => !el.isDeleted && !el.customData?.isArtboard),
    [allElements],
  );

  const elementMap = useMemo(() => {
    const map = new Map<string, ExcalidrawElement>();
    for (const el of nonDeleted) {
      map.set(el.id, el);
    }
    return map;
  }, [nonDeleted]);

  const boundTextMap = useMemo(() => {
    const map = new Map<string, ExcalidrawElement>();
    for (const el of nonDeleted) {
      if (el.type === "text" && "containerId" in el && el.containerId) {
        map.set(el.containerId, el);
      }
    }
    return map;
  }, [nonDeleted]);

  // Top-most layer first (visual Z-order), skipping bound text children as standalone rows
  const displayElements = useMemo(
    () =>
      [...nonDeleted]
        .reverse()
        .filter((el) => !(el.type === "text" && "containerId" in el && el.containerId)),
    [nonDeleted],
  );

  const selectedIdSet = useMemo(
    () => new Set(selectedElements.map((e) => e.id)),
    [selectedElements],
  );

  const selectedIds = useMemo(
    () => selectedElements.map((e) => e.id),
    [selectedElements],
  );

  const treeNodes = useMemo(() => {
    const indexById = new Map<string, number>();
    displayElements.forEach((el, idx) => {
      indexById.set(el.id, displayElements.length - idx);
    });

    const frameIds = new Set(
      displayElements
        .filter((el) => el.type === "frame" || el.type === "magicframe")
        .map((el) => el.id),
    );

    const childrenByFrame = new Map<string, ExcalidrawElement[]>();
    const rootPool: ExcalidrawElement[] = [];

    for (const el of displayElements) {
      if (el.frameId && frameIds.has(el.frameId)) {
        const list = childrenByFrame.get(el.frameId) || [];
        list.push(el);
        childrenByFrame.set(el.frameId, list);
      } else {
        rootPool.push(el);
      }
    }

    const groupCounterRef = { count: 0 };
    const topNodes: LayerTreeNode[] = [];
    const consumedGroups = new Set<string>();

    for (const el of rootPool) {
      if (el.type === "frame" || el.type === "magicframe") {
        const frameChildrenRaw = childrenByFrame.get(el.id) || [];
        const frameChildren = buildGroupHierarchy(
          frameChildrenRaw,
          0,
          1,
          boundTextMap,
          indexById,
          groupCounterRef,
        );
        topNodes.push({
          kind: "frame",
          id: `frame:${el.id}`,
          frame: el,
          label: getElementLabel(el, boundTextMap, indexById.get(el.id) ?? 1),
          children: frameChildren,
          memberIds: [el.id, ...frameChildrenRaw.map((c) => c.id)],
          depth: 0,
        });
        continue;
      }

      const outerGroupId = el.groupIds.at(-1);
      if (outerGroupId) {
        if (consumedGroups.has(outerGroupId)) {
          continue;
        }
        consumedGroups.add(outerGroupId);
        const groupMembers = rootPool.filter(
          (candidate) => candidate.groupIds.at(-1) === outerGroupId,
        );
        groupCounterRef.count += 1;
        const groupNumber = groupCounterRef.count;
        const children = buildGroupHierarchy(
          groupMembers,
          1,
          1,
          boundTextMap,
          indexById,
          groupCounterRef,
        );
        topNodes.push({
          kind: "group",
          id: `group:${outerGroupId}`,
          groupId: outerGroupId,
          label: getGroupLabel(outerGroupId, groupMembers, groupNumber),
          children,
          memberIds: groupMembers.map((m) => m.id),
          depth: 0,
        });
      } else {
        topNodes.push({
          kind: "element",
          id: el.id,
          element: el,
          label: getElementLabel(el, boundTextMap, indexById.get(el.id) ?? 1),
          memberIds: [el.id],
          parentGroupIds: [],
          depth: 0,
        });
      }
    }

    return topNodes;
  }, [displayElements, boundTextMap]);

  const queryLower = searchQuery.trim().toLowerCase();

  const matchesElementFilter = (el: ExcalidrawElement, label: string) => {
    if (queryLower) {
      const textVal =
        "text" in el && typeof el.text === "string" ? el.text.toLowerCase() : "";
      if (
        !label.toLowerCase().includes(queryLower) &&
        !el.type.toLowerCase().includes(queryLower) &&
        !textVal.includes(queryLower)
      ) {
        return false;
      }
    }
    if (filterMode === "selected") return selectedIdSet.has(el.id);
    if (filterMode === "hidden") return Boolean(el.customData?.hidden);
    if (filterMode === "locked") return Boolean(el.locked);
    return true;
  };

  const filterTree = (nodes: LayerTreeNode[]): LayerTreeNode[] => {
    const result: LayerTreeNode[] = [];
    for (const node of nodes) {
      if (node.kind === "element") {
        if (matchesElementFilter(node.element, node.label)) {
          result.push(node);
        }
      } else if (node.kind === "group") {
        const filteredChildren = filterTree(node.children);
        const groupNameMatches =
          queryLower.length > 0 && node.label.toLowerCase().includes(queryLower);
        if (groupNameMatches || filteredChildren.length > 0) {
          result.push({
            ...node,
            children: groupNameMatches ? node.children : filteredChildren,
          });
        }
      } else {
        const filteredChildren = filterTree(node.children);
        const selfMatches = matchesElementFilter(node.frame, node.label);
        if (selfMatches || filteredChildren.length > 0) {
          result.push({
            ...node,
            children: selfMatches && !queryLower ? node.children : filteredChildren,
          });
        }
      }
    }
    return result;
  };

  const visibleNodes = useMemo(
    () => filterTree(treeNodes),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [treeNodes, queryLower, filterMode, selectedIdSet],
  );

  // Flat ordered list of all element IDs for Shift+click range selection
  const flatDisplayIds = useMemo(
    () => displayElements.map((e) => e.id),
    [displayElements],
  );

  const toggleCollapse = (nodeId: string) => {
    setCollapsedIds((prev) => ({ ...prev, [nodeId]: !prev[nodeId] }));
  };

  const startRename = (key: string, currentLabel: string) => {
    setEditingKey(key);
    setEditingDraft(currentLabel);
  };

  const commitRename = (node: LayerTreeNode) => {
    const trimmed = editingDraft.trim();
    if (trimmed) {
      if (node.kind === "group") {
        onRenameGroup(node.groupId, trimmed);
      } else if (node.kind === "frame") {
        onRenameElement(node.frame.id, trimmed);
      } else {
        onRenameElement(node.element.id, trimmed);
      }
    }
    setEditingKey(null);
  };

  const handleElementClick = (
    e: React.MouseEvent,
    el: ExcalidrawElement,
  ) => {
    const isToggle = e.metaKey || e.ctrlKey || multiSelectMode;
    if (e.shiftKey && selectedIds.length > 0) {
      const anchor = selectedIds[selectedIds.length - 1];
      const startIdx = flatDisplayIds.indexOf(anchor);
      const endIdx = flatDisplayIds.indexOf(el.id);
      if (startIdx !== -1 && endIdx !== -1) {
        const [minIdx, maxIdx] =
          startIdx < endIdx ? [startIdx, endIdx] : [endIdx, startIdx];
        const rangeIds = flatDisplayIds.slice(minIdx, maxIdx + 1);
        const merged = Array.from(new Set([...selectedIds, ...rangeIds]));
        onSelectElements(merged, { editingGroupId: el.groupIds[0] ?? null });
        return;
      }
    }
    if (isToggle) {
      const next = selectedIdSet.has(el.id)
        ? selectedIds.filter((id) => id !== el.id)
        : [...selectedIds, el.id];
      onSelectElements(next, {
        editingGroupId: el.groupIds[0] ?? null,
      });
      return;
    }
    onSelectElements([el.id], {
      editingGroupId: el.groupIds[0] ?? null,
    });
  };

  const handleGroupClick = (
    e: React.MouseEvent,
    groupId: string,
    memberIds: string[],
  ) => {
    const isToggle = e.metaKey || e.ctrlKey || multiSelectMode;
    if (isToggle) {
      const allSelected = memberIds.every((id) => selectedIdSet.has(id));
      const nextIds = allSelected
        ? selectedIds.filter((id) => !memberIds.includes(id))
        : Array.from(new Set([...selectedIds, ...memberIds]));
      const nextGroups = { ...selectedGroupIds };
      if (allSelected) {
        delete nextGroups[groupId];
      } else {
        nextGroups[groupId] = true;
      }
      onSelectElements(nextIds, {
        groupIds: nextGroups,
        editingGroupId: null,
      });
      return;
    }

    onSelectElements(memberIds, {
      groupIds: { [groupId]: true },
      editingGroupId: null,
    });
  };

  const countStats = useMemo(() => {
    let groups = 0;
    const seenGroups = new Set<string>();
    let hidden = 0;
    let locked = 0;
    for (const el of displayElements) {
      if (el.customData?.hidden) hidden++;
      if (el.locked) locked++;
      for (const gid of el.groupIds) {
        if (!seenGroups.has(gid)) {
          seenGroups.add(gid);
          groups++;
        }
      }
    }
    return { total: displayElements.length, groups, hidden, locked };
  }, [displayElements]);

  const anySelectedHidden = selectedElements.some((el) => el.customData?.hidden);
  const anySelectedLocked = selectedElements.some((el) => el.locked);
  const anySelectedGrouped = selectedElements.some((el) => el.groupIds.length > 0);

  const renderNode = (node: LayerTreeNode): React.ReactNode => {
    const indentPx = node.depth * 14;

    if (node.kind === "group") {
      const isCollapsed = Boolean(collapsedIds[node.id]) && !queryLower;
      const members = node.memberIds
        .map((id) => elementMap.get(id))
        .filter(Boolean) as ExcalidrawElement[];
      const allHidden =
        members.length > 0 && members.every((m) => Boolean(m.customData?.hidden));
      const allLocked =
        members.length > 0 && members.every((m) => Boolean(m.locked));
      const isSelected =
        Boolean(selectedGroupIds[node.groupId]) ||
        (members.length > 0 && members.every((m) => selectedIdSet.has(m.id)));
      const isEditing = editingKey === node.id;
      const isDropBefore =
        dropTarget?.nodeId === node.id && dropTarget.position === "before";
      const isDropAfter =
        dropTarget?.nodeId === node.id && dropTarget.position === "after";

      return (
        <div key={node.id} className="vd-layer-branch">
          <div
            className={`vd-layer-item vd-layer-item--group ${
              isSelected ? "vd-layer-item--active" : ""
            } ${allHidden ? "vd-layer-item--hidden" : ""} ${
              isDropBefore ? "vd-layer-item--drop-before" : ""
            } ${isDropAfter ? "vd-layer-item--drop-after" : ""}`}
            style={{ paddingLeft: 6 + indentPx }}
            draggable={!isEditing}
            onDragStart={(e) => {
              e.stopPropagation();
              setDraggedIds(node.memberIds);
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (!draggedIds || draggedIds.some((id) => node.memberIds.includes(id))) {
                return;
              }
              const rect = e.currentTarget.getBoundingClientRect();
              const position =
                e.clientY - rect.top < rect.height / 2 ? "before" : "after";
              setDropTarget({ nodeId: node.id, position });
            }}
            onDragLeave={() => setDropTarget(null)}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              if (
                draggedIds &&
                dropTarget?.nodeId === node.id &&
                !draggedIds.some((id) => node.memberIds.includes(id))
              ) {
                onReorderLayerBlock(draggedIds, node.memberIds, dropTarget.position);
              }
              setDraggedIds(null);
              setDropTarget(null);
            }}
            onDragEnd={() => {
              setDraggedIds(null);
              setDropTarget(null);
            }}
            onClick={(e) => handleGroupClick(e, node.groupId, node.memberIds)}
            onDoubleClick={(e) => {
              e.stopPropagation();
              startRename(node.id, node.label);
            }}
          >
            <button
              type="button"
              className="vd-layer-chevron"
              onClick={(e) => {
                e.stopPropagation();
                toggleCollapse(node.id);
              }}
              aria-label={isCollapsed ? "Expand group" : "Collapse group"}
            >
              {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
            </button>

            <span className="vd-layer-item__icon vd-layer-item__icon--group">
              {isCollapsed ? <Folder size={13} /> : <FolderOpen size={13} />}
            </span>

            {isEditing ? (
              <input
                type="text"
                className="vd-layer-rename-input"
                value={editingDraft}
                autoFocus
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setEditingDraft(e.target.value)}
                onBlur={() => commitRename(node)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") commitRename(node);
                  if (e.key === "Escape") setEditingKey(null);
                }}
              />
            ) : (
              <span className="vd-layer-item__name" title={node.label}>
                <span className="vd-layer-item__title-text">{node.label}</span>
                <span className="vd-layer-item__count vd-tabular">
                  {node.memberIds.length}
                </span>
              </span>
            )}

            <div className="vd-layer-item__actions">
              <button
                type="button"
                className="vd-layer-action"
                title="Rename group"
                onClick={(e) => {
                  e.stopPropagation();
                  startRename(node.id, node.label);
                }}
              >
                <Pencil size={11} />
              </button>
              <button
                type="button"
                className="vd-layer-action"
                title="Ungroup"
                onClick={(e) => {
                  e.stopPropagation();
                  onUngroupElements(node.memberIds, node.groupId);
                }}
              >
                <Ungroup size={11} />
              </button>
              <button
                type="button"
                className={`vd-layer-action ${allHidden ? "vd-layer-action--active" : ""}`}
                title={allHidden ? "Show group" : "Hide group"}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleVisibility(node.memberIds, !allHidden);
                }}
              >
                {allHidden ? <EyeOff size={12} /> : <Eye size={12} />}
              </button>
              <button
                type="button"
                className={`vd-layer-action ${allLocked ? "vd-layer-action--active" : ""}`}
                title={allLocked ? "Unlock group" : "Lock group"}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleLock(node.memberIds, !allLocked);
                }}
              >
                {allLocked ? <Lock size={11} /> : <Unlock size={11} />}
              </button>
            </div>
          </div>

          {!isCollapsed && (
            <div className="vd-layer-children">
              {node.children.map((child) => renderNode(child))}
            </div>
          )}
        </div>
      );
    }

    if (node.kind === "frame") {
      const el = node.frame;
      const isCollapsed = Boolean(collapsedIds[node.id]) && !queryLower;
      const isHidden = Boolean(el.customData?.hidden);
      const isLocked = Boolean(el.locked);
      const isSelected = selectedIdSet.has(el.id);
      const isEditing = editingKey === node.id;

      return (
        <div key={node.id} className="vd-layer-branch">
          <div
            className={`vd-layer-item vd-layer-item--frame ${
              isSelected ? "vd-layer-item--active" : ""
            } ${isHidden ? "vd-layer-item--hidden" : ""}`}
            style={{ paddingLeft: 6 + indentPx }}
            onClick={(e) => handleElementClick(e, el)}
            onDoubleClick={(e) => {
              e.stopPropagation();
              startRename(node.id, node.label);
            }}
          >
            <button
              type="button"
              className="vd-layer-chevron"
              onClick={(e) => {
                e.stopPropagation();
                toggleCollapse(node.id);
              }}
              aria-label={isCollapsed ? "Expand frame" : "Collapse frame"}
            >
              {node.children.length > 0 ? (
                isCollapsed ? (
                  <ChevronRight size={12} />
                ) : (
                  <ChevronDown size={12} />
                )
              ) : (
                <span style={{ width: 12, display: "inline-block" }} />
              )}
            </button>

            <span className="vd-layer-item__icon">
              <Frame size={13} />
            </span>

            {isEditing ? (
              <input
                type="text"
                className="vd-layer-rename-input"
                value={editingDraft}
                autoFocus
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => setEditingDraft(e.target.value)}
                onBlur={() => commitRename(node)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") commitRename(node);
                  if (e.key === "Escape") setEditingKey(null);
                }}
              />
            ) : (
              <span className="vd-layer-item__name" title={node.label}>
                <span className="vd-layer-item__title-text">{node.label}</span>
                {node.children.length > 0 && (
                  <span className="vd-layer-item__count vd-tabular">
                    {node.children.length}
                  </span>
                )}
              </span>
            )}

            <div className="vd-layer-item__actions">
              <button
                type="button"
                className="vd-layer-action"
                title="Focus frame"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectElements([el.id], { focus: true });
                }}
              >
                <Crosshair size={11} />
              </button>
              <button
                type="button"
                className={`vd-layer-action ${isHidden ? "vd-layer-action--active" : ""}`}
                title={isHidden ? "Show frame" : "Hide frame"}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleVisibility(node.memberIds, !isHidden);
                }}
              >
                {isHidden ? <EyeOff size={12} /> : <Eye size={12} />}
              </button>
              <button
                type="button"
                className={`vd-layer-action ${isLocked ? "vd-layer-action--active" : ""}`}
                title={isLocked ? "Unlock" : "Lock"}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleLock([el.id], !isLocked);
                }}
              >
                {isLocked ? <Lock size={11} /> : <Unlock size={11} />}
              </button>
              <button
                type="button"
                className="vd-layer-action vd-layer-action--danger"
                title="Delete frame"
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteElements(node.memberIds);
                }}
              >
                <Trash2 size={11} />
              </button>
            </div>
          </div>

          {!isCollapsed && node.children.length > 0 && (
            <div className="vd-layer-children">
              {node.children.map((child) => renderNode(child))}
            </div>
          )}
        </div>
      );
    }

    // Standard single element row
    const el = node.element;
    const isHidden = Boolean(el.customData?.hidden);
    const isLocked = Boolean(el.locked);
    const isSelected = selectedIdSet.has(el.id);
    const isEditing = editingKey === node.id;
    const isDropBefore =
      dropTarget?.nodeId === node.id && dropTarget.position === "before";
    const isDropAfter =
      dropTarget?.nodeId === node.id && dropTarget.position === "after";

    return (
      <div
        key={node.id}
        className={`vd-layer-item ${isSelected ? "vd-layer-item--active" : ""} ${
          isHidden ? "vd-layer-item--hidden" : ""
        } ${isDropBefore ? "vd-layer-item--drop-before" : ""} ${
          isDropAfter ? "vd-layer-item--drop-after" : ""
        }`}
        style={{ paddingLeft: 6 + indentPx }}
        draggable={!isEditing}
        onDragStart={(e) => {
          e.stopPropagation();
          const moving =
            isSelected && selectedIds.length > 1 ? selectedIds : [el.id];
          setDraggedIds(moving);
          e.dataTransfer.effectAllowed = "move";
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!draggedIds || draggedIds.includes(el.id)) return;
          const rect = e.currentTarget.getBoundingClientRect();
          const position =
            e.clientY - rect.top < rect.height / 2 ? "before" : "after";
          setDropTarget({ nodeId: node.id, position });
        }}
        onDragLeave={() => setDropTarget(null)}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (
            draggedIds &&
            dropTarget?.nodeId === node.id &&
            !draggedIds.includes(el.id)
          ) {
            onReorderLayerBlock(draggedIds, [el.id], dropTarget.position);
          }
          setDraggedIds(null);
          setDropTarget(null);
        }}
        onDragEnd={() => {
          setDraggedIds(null);
          setDropTarget(null);
        }}
        onClick={(e) => handleElementClick(e, el)}
        onDoubleClick={(e) => {
          e.stopPropagation();
          startRename(node.id, node.label);
        }}
      >
        <span className="vd-layer-drag-handle" aria-hidden="true">
          <GripVertical size={11} />
        </span>

        <span
          className="vd-layer-item__icon"
          style={{
            borderColor:
              el.strokeColor && el.strokeColor !== "transparent"
                ? el.strokeColor
                : undefined,
          }}
        >
          {getElementLayerIcon(el.type)}
        </span>

        {isEditing ? (
          <input
            type="text"
            className="vd-layer-rename-input"
            value={editingDraft}
            autoFocus
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => setEditingDraft(e.target.value)}
            onBlur={() => commitRename(node)}
            onKeyDown={(e) => {
              e.stopPropagation();
              if (e.key === "Enter") commitRename(node);
              if (e.key === "Escape") setEditingKey(null);
            }}
          />
        ) : (
          <span className="vd-layer-item__name" title={`${node.label} (Double-click to rename)`}>
            {node.label}
          </span>
        )}

        <div className="vd-layer-item__actions">
          <button
            type="button"
            className="vd-layer-action"
            title="Focus on canvas"
            onClick={(e) => {
              e.stopPropagation();
              onSelectElements([el.id], { focus: true });
            }}
          >
            <Crosshair size={11} />
          </button>
          <button
            type="button"
            className={`vd-layer-action ${isHidden ? "vd-layer-action--active" : ""}`}
            title={isHidden ? "Show layer" : "Hide layer"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleVisibility([el.id], !isHidden);
            }}
          >
            {isHidden ? <EyeOff size={12} /> : <Eye size={12} />}
          </button>
          <button
            type="button"
            className={`vd-layer-action ${isLocked ? "vd-layer-action--active" : ""}`}
            title={isLocked ? "Unlock" : "Lock"}
            onClick={(e) => {
              e.stopPropagation();
              onToggleLock([el.id], !isLocked);
            }}
          >
            {isLocked ? <Lock size={11} /> : <Unlock size={11} />}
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
            <Trash2 size={11} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="vd-layers-manager">
      {/* Search + Multi-select toggle */}
      <div className="vd-layers-toolbar">
        <div className="vd-layers-search">
          <Search size={12} className="vd-layers-search__icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter layers or groups..."
            aria-label="Filter layers or groups"
          />
          {searchQuery && (
            <button
              type="button"
              className="vd-layers-search__clear"
              onClick={() => setSearchQuery("")}
              aria-label="Clear filter"
            >
              <X size={11} />
            </button>
          )}
        </div>
        <button
          type="button"
          className={`vd-chip-btn vd-layers-multi-btn ${
            multiSelectMode ? "vd-chip-btn--active" : ""
          }`}
          onClick={() => setMultiSelectMode((prev) => !prev)}
          title="Multi-select layers (tap multiple items)"
          aria-pressed={multiSelectMode}
        >
          {multiSelectMode ? <Check size={12} /> : <CheckSquare size={12} />}
          <span>Multi</span>
        </button>
      </div>

      {/* Filter strip */}
      <div className="vd-layers-filters">
        {(
          [
            { id: "all", label: `All (${countStats.total})` },
            { id: "selected", label: `Selected (${selectedIds.length})` },
            { id: "hidden", label: `Hidden (${countStats.hidden})` },
            { id: "locked", label: `Locked (${countStats.locked})` },
          ] as { id: LayerFilter; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`vd-layers-filter-btn vd-tabular ${
              filterMode === tab.id ? "vd-layers-filter-btn--active" : ""
            }`}
            onClick={() => setFilterMode(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Selected Batch Action Bar */}
      {selectedIds.length > 0 && (
        <div className="vd-layers-batch-bar">
          <button
            type="button"
            className="vd-layer-batch-btn"
            disabled={selectedIds.length < 2}
            onClick={() => onGroupElements(selectedIds)}
            title="Group selected layers"
          >
            <Group size={13} />
            <span>Group</span>
          </button>
          <button
            type="button"
            className="vd-layer-batch-btn"
            disabled={!anySelectedGrouped}
            onClick={() => onUngroupElements(selectedIds)}
            title="Ungroup selected"
          >
            <Ungroup size={13} />
          </button>
          <button
            type="button"
            className="vd-layer-batch-btn"
            onClick={() => onBringForward(selectedIds)}
            onDoubleClick={() => onBringToFront(selectedIds)}
            title="Bring Forward (double-click: To Front)"
          >
            <ArrowUp size={13} />
          </button>
          <button
            type="button"
            className="vd-layer-batch-btn"
            onClick={() => onSendBackward(selectedIds)}
            onDoubleClick={() => onSendToBack(selectedIds)}
            title="Send Backward (double-click: To Back)"
          >
            <ArrowDown size={13} />
          </button>
          <button
            type="button"
            className="vd-layer-batch-btn"
            onClick={() => onToggleVisibility(selectedIds, !anySelectedHidden)}
            title={anySelectedHidden ? "Show selected" : "Hide selected"}
          >
            {anySelectedHidden ? <Eye size={13} /> : <EyeOff size={13} />}
          </button>
          <button
            type="button"
            className="vd-layer-batch-btn"
            onClick={() => onToggleLock(selectedIds, !anySelectedLocked)}
            title={anySelectedLocked ? "Unlock selected" : "Lock selected"}
          >
            {anySelectedLocked ? <Unlock size={13} /> : <Lock size={13} />}
          </button>
          <button
            type="button"
            className="vd-layer-batch-btn"
            onClick={() => onDuplicateElements(selectedIds)}
            title="Duplicate selected"
          >
            <Copy size={13} />
          </button>
          <button
            type="button"
            className="vd-layer-batch-btn vd-layer-batch-btn--danger"
            onClick={() => onDeleteElements(selectedIds)}
            title="Delete selected"
          >
            <Trash2 size={13} />
          </button>
        </div>
      )}

      {/* Layer Hierarchy Tree */}
      <div className="vd-layers-list">
        {visibleNodes.length === 0 ? (
          <div className="pd-properties-panel__empty">
            <Layers size={26} strokeWidth={1.5} />
            <p>
              {displayElements.length === 0
                ? "No objects on canvas yet. Pick a tool on the left to draw."
                : "No layers match this filter."}
            </p>
          </div>
        ) : (
          visibleNodes.map((node) => renderNode(node))
        )}
      </div>

      {countStats.groups > 0 && (
        <div className="vd-layers-footer vd-tabular">
          <span>
            {countStats.groups} {countStats.groups === 1 ? "group" : "groups"}
          </span>
          <span>Double-click to rename · Drag to reorder</span>
        </div>
      )}
    </div>
  );
};
