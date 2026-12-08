import React, { useState, useEffect } from "react";
import { X, Trash2, FileText } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { RecentFiles } from "../data/RecentFiles";
import type { RecentFile } from "../data/RecentFiles";

interface RecentFilesPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenFile: (file: RecentFile) => void;
}

export const RecentFilesPanel: React.FC<RecentFilesPanelProps> = ({
  isOpen,
  onClose,
  onOpenFile,
}) => {
  const [files, setFiles] = useState<RecentFile[]>([]);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setFiles(RecentFiles.getRecentFiles());
      setConfirmClearAll(false);
    }
  }, [isOpen]);

  const handleDelete = (id: string) => {
    RecentFiles.removeRecentFile(id);
    setFiles(RecentFiles.getRecentFiles());
  };

  const handleClearAll = () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    RecentFiles.clearRecentFiles();
    setFiles([]);
    setConfirmClearAll(false);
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
            className="vd-dialog"
            style={{ maxWidth: 420 }}
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Recent Files"
          >
            <div className="vd-dialog-header">
              <span className="vd-dialog-title">Recent Files</span>
              <button
                type="button"
                className="vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm"
                onClick={onClose}
                aria-label="Close recent files"
              >
                <X size={16} />
              </button>
            </div>

            <div className="vd-dialog-body" style={{ padding: "12px 16px" }}>
              {files.length === 0 ? (
                <div className="pd-properties-panel__empty" style={{ padding: "36px 16px" }}>
                  <FileText size={28} strokeWidth={1.5} />
                  <p>No recent files saved yet</p>
                </div>
              ) : (
                <div className="vd-recent-list">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className="vd-recent-item"
                      onClick={() => onOpenFile(file)}
                    >
                      <div className="vd-recent-item__info">
                        <div className="vd-recent-item__name">
                          {file.name || "Untitled"}
                        </div>
                        <div className="vd-recent-item__meta">
                          {RecentFiles.formatLastModified(file.lastModified)}
                        </div>
                      </div>
                      <button
                        type="button"
                        className="vd-btn vd-btn--icon vd-btn--ghost vd-btn--sm"
                        title="Remove from recent"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(file.id);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {files.length > 0 && (
              <div className="vd-dialog-footer">
                <button
                  type="button"
                  className="vd-btn vd-btn--danger vd-btn--sm"
                  onClick={handleClearAll}
                >
                  {confirmClearAll ? "Click again to confirm clear" : "Clear All"}
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
