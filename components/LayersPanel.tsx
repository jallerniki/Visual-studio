/** @jsx React.createElement */
/** @jsxFrag React.Fragment */
import React, { useState, useRef } from 'react';
import { DesignElement, DropPosition } from '../types';
import { 
  FrameIcon, 
  SquareIcon, 
  TypeIcon, 
  ImageIcon,
  FolderIcon
} from './Icons';

// --- Layer Item Component ---
const LayerItem = ({ 
  element, 
  isSelected, 
  onSelect,
  onContextMenu,
  depth = 0,
  onDrop,
  onDragStart,
  onRename
}: { 
  element: DesignElement, 
  isSelected: boolean, 
  onSelect: (multi: boolean) => void,
  onContextMenu: (e: React.MouseEvent) => void,
  depth?: number,
  onDrop?: (draggedId: string, targetId: string, position: DropPosition) => void,
  onDragStart?: (id: string) => void,
  onRename?: (id: string, newName: string) => void
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(element.text || element.type.toLowerCase());
  const [dropState, setDropState] = useState<DropPosition | null>(null);
  const ref = useRef<HTMLDivElement>(null);

  let Icon = SquareIcon;
  if (element.type === 'FRAME') Icon = FrameIcon;
  else if (element.type === 'TEXT') Icon = TypeIcon;
  else if (element.type === 'IMAGE') Icon = ImageIcon;
  else if (element.type === 'FOLDER') Icon = FolderIcon;

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(true);
    setEditValue(element.text || '');
  };

  const handleFinishEdit = () => {
    setIsEditing(false);
    if (onRename && editValue.trim() !== '') {
        onRename(element.id, editValue);
    } else {
        setEditValue(element.text || element.type.toLowerCase());
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (!ref.current || isEditing) return;

      const rect = ref.current.getBoundingClientRect();
      const y = e.clientY - rect.top;
      const h = rect.height;
      const isContainer = element.type === 'FRAME' || element.type === 'FOLDER';

      if (isContainer) {
          // Top 25% = before, Bottom 25% = after, Middle = inside
          if (y < h * 0.25) setDropState('top');
          else if (y > h * 0.75) setDropState('bottom');
          else setDropState('inside');
      } else {
          // Top 50% = before, Bottom 50% = after
          if (y < h * 0.5) setDropState('top');
          else setDropState('bottom');
      }
  };

  const handleDragLeave = () => setDropState(null);

  const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const draggedId = e.dataTransfer.getData('text/plain');
      if (draggedId && draggedId !== element.id && onDrop && dropState) {
          onDrop(draggedId, element.id, dropState);
      }
      setDropState(null);
  };

  return (
    <div 
      ref={ref}
      onClick={(e) => { e.stopPropagation(); onSelect(e.shiftKey); }}
      onDoubleClick={handleDoubleClick}
      onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onContextMenu(e); }}
      draggable={!isEditing}
      onDragStart={(e) => {
        if (isEditing) {
            e.preventDefault();
            return;
        }
        e.stopPropagation();
        e.dataTransfer.setData('text/plain', element.id);
        if (onDragStart) onDragStart(element.id);
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative flex items-center px-4 py-2 text-sm cursor-pointer border-b border-gray-50 select-none ${
        isSelected ? 'bg-blue-50 text-blue-600' : 'hover:bg-gray-50 text-gray-700'
      }`}
      style={{ paddingLeft: `${depth * 16 + 16}px` }}
    >
      {/* Drop Indicators */}
      {dropState === 'top' && (
        <div className="absolute top-0 left-0 w-full h-0.5 bg-blue-500 z-50 pointer-events-none" />
      )}
      {dropState === 'bottom' && (
        <div className="absolute bottom-0 left-0 w-full h-0.5 bg-blue-500 z-50 pointer-events-none" />
      )}
      {dropState === 'inside' && (
         <div className="absolute inset-0 border-2 border-blue-500 rounded pointer-events-none z-50 bg-blue-50/20" />
      )}

      <Icon className="w-3.5 h-3.5 mr-2 opacity-70 shrink-0" />
      <div className="flex-1 truncate">
        {isEditing ? (
            <input 
                autoFocus
                type="text"
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                onBlur={handleFinishEdit}
                onKeyDown={(e) => {
                    if (e.key === 'Enter') handleFinishEdit();
                    e.stopPropagation(); 
                }}
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-white border border-blue-400 rounded px-1 py-0 text-xs focus:outline-none text-black"
            />
        ) : (
            <span className="truncate">{element.text || element.type.toLowerCase()}</span>
        )}
      </div>
    </div>
  );
};

// --- Layers Panel Component ---
interface LayersPanelProps { 
    elements: DesignElement[];
    selectedIds: string[];
    onSelect: (id: string, multi: boolean) => void;
    onContextMenu: (e: React.MouseEvent, id: string) => void;
    onReorder: (draggedId: string, targetId: string, position: DropPosition) => void;
    onRename: (id: string, newName: string) => void;
}

export const LayersPanel: React.FC<LayersPanelProps> = ({ 
    elements, 
    selectedIds, 
    onSelect, 
    onContextMenu,
    onReorder,
    onRename
}) => {
    
    // Recursive render helper
    const renderTree = (parentId: string | null, depth = 0) => {
        // Find children
        const children = elements.filter(el => el.parentId === parentId);
        // Sort by array order (reversed for UI, since last in array = top z-index)
        const sorted = [...children].reverse(); 

        return sorted.map(el => (
            <React.Fragment key={el.id}>
                <LayerItem 
                    element={el} 
                    isSelected={selectedIds.includes(el.id)} 
                    onSelect={(multi) => onSelect(el.id, multi)}
                    onContextMenu={(e) => onContextMenu(e, el.id)}
                    depth={depth}
                    onDrop={onReorder}
                    onDragStart={() => {}} // ID handled in dataTransfer
                    onRename={onRename}
                />
                {(el.type === 'FRAME' || el.type === 'FOLDER') && !el.isCollapsed && renderTree(el.id, depth + 1)}
            </React.Fragment>
        ));
    };

    return (
        <div className="w-56 bg-white border-r border-gray-200 h-full flex flex-col select-none">
            <div className="p-4 border-b border-gray-100 flex justify-between items-center">
                <h3 className="font-semibold text-gray-800 text-sm">Layers</h3>
            </div>
            <div className="flex-1 overflow-y-auto">
                {renderTree(null)}
                {elements.length === 0 && <div className="p-4 text-xs text-gray-400">No layers yet.</div>}
            </div>
        </div>
    )
}
