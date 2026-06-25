
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
  ElementType, 
  DesignElement, 
  Tool, 
  Position,
  DropPosition,
  ContextMenuState
} from './types';
import { 
  DEFAULT_ELEMENT_PROPS, 
  generateId
} from './constants';
import { generateText } from './geminiService.ts';

// Import extracted components
import { Toolbar } from './components/Toolbar';
import { PropertiesPanel } from './components/PropertiesPanel';
import { LayersPanel } from './components/LayersPanel';
import { CanvasElement } from './components/CanvasElement';
import { SnapGuides } from './components/SnapGuides';

// --- Main App ---

export default function App() {
  const [elements, setElements] = useState<DesignElement[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [tool, setTool] = useState<Tool>('CURSOR');
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  
  // Interaction State
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [creatingElementId, setCreatingElementId] = useState<string | null>(null);
  const [resizeDir, setResizeDir] = useState<string | null>(null);
  
  // Selection Box State
  const [selectionBox, setSelectionBox] = useState<{ start: Position, current: Position } | null>(null);

  // Persistent Start State
  const [dragStart, setDragStart] = useState<Position | null>(null);
  const [initialElementState, setInitialElementState] = useState<DesignElement | null>(null);
  const initialPositions = useRef<Map<string, Position>>(new Map());
  
  // Viewport State
  const [viewport, setViewport] = useState({ x: 0, y: 0, scale: 1 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState<Position>({ x: 0, y: 0 });
  const viewportRef = useRef<HTMLDivElement>(null);

  // Snapping State
  const [snapLines, setSnapLines] = useState<{ x?: number, y?: number, type: 'vertical' | 'horizontal' }[]>([]);

  // Context Menu State
  const [contextMenu, setContextMenu] = useState<ContextMenuState>({ visible: false, x: 0, y: 0, targetId: null, type: 'CANVAS' });

  // Clipboard State
  const clipboardRef = useRef<DesignElement[]>([]);
  const canvasRef = useRef<HTMLDivElement>(null);

  // --- Helpers ---

  const getClientPos = (e: { clientX: number, clientY: number }) => {
    if (viewportRef.current) {
        const rect = viewportRef.current.getBoundingClientRect();
        return {
            x: (e.clientX - rect.left - viewport.x) / viewport.scale,
            y: (e.clientY - rect.top - viewport.y) / viewport.scale
        };
    }
    return { x: 0, y: 0 };
  };

  // Helper to get absolute coordinates of an element (walking up the tree)
  const getAbsoluteBounds = (el: DesignElement, allElements: DesignElement[]) => {
      let x = el.x;
      let y = el.y;
      let parentId = el.parentId;

      // Safety counter to prevent infinite loops in malformed trees
      let safety = 0;
      while (parentId && safety < 100) {
          const parent = allElements.find(e => e.id === parentId);
          if (parent) {
              x += parent.x;
              y += parent.y;
              parentId = parent.parentId;
          } else {
              parentId = null;
          }
          safety++;
      }
      return { x, y, width: el.width, height: el.height, right: x + el.width, bottom: y + el.height };
  };

  // Check if an element has an ancestor that is also selected (to prevent double movement)
  const isAncestorSelected = (id: string, currentSelectedIds: string[]) => {
      let current = elements.find(e => e.id === id);
      while(current && current.parentId) {
          if (currentSelectedIds.includes(current.parentId)) return true;
          current = elements.find(e => e.id === current.parentId);
      }
      return false;
  };

  const createImageElement = (imgData: string, centerX: number, centerY: number, zIndex: number): Promise<DesignElement> => {
      return new Promise((resolve) => {
          const img = new Image();
          img.onload = () => {
              let width = img.naturalWidth;
              let height = img.naturalHeight;
              
              const MAX_SIZE = 500;
              if (width > MAX_SIZE || height > MAX_SIZE) {
                  const ratio = width / height;
                  if (width > height) {
                      width = MAX_SIZE;
                      height = MAX_SIZE / ratio;
                  } else {
                      height = MAX_SIZE;
                      width = MAX_SIZE * ratio;
                  }
              }

              const newEl: DesignElement = {
                  ...DEFAULT_ELEMENT_PROPS.IMAGE,
                  id: generateId(),
                  type: 'IMAGE',
                  x: centerX - (width / 2),
                  y: centerY - (height / 2),
                  src: imgData,
                  width: width,
                  height: height,
                  parentId: null,
                  zIndex: zIndex
              } as DesignElement;
              resolve(newEl);
          };
          img.src = imgData;
      });
  };

  const handlePaste = useCallback(async (e: ClipboardEvent) => {
    if (!e.clipboardData) return;
    const items = e.clipboardData.items;
    
    for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf("image") !== -1) {
            const blob = items[i].getAsFile();
            if (blob) {
                const reader = new FileReader();
                reader.onload = async (event) => {
                    const imgData = event.target?.result as string;
                    if (imgData) {
                        const centerX = (-viewport.x + window.innerWidth / 2) / viewport.scale;
                        const centerY = (-viewport.y + window.innerHeight / 2) / viewport.scale;
                        
                        const newEl = await createImageElement(imgData, centerX, centerY, elements.length + 1);
                        setElements(prev => [...prev, newEl]);
                        setSelectedIds([newEl.id]);
                    }
                };
                reader.readAsDataURL(blob);
                return;
            }
        }
    }
  }, [elements, viewport]);

  useEffect(() => {
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [handlePaste]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
        if (isPreviewMode) return;
        if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') return;

        if (e.ctrlKey || e.metaKey) {
            if (e.key === 'c') {
                if (selectedIds.length > 0) {
                    clipboardRef.current = elements.filter(el => selectedIds.includes(el.id));
                }
            } else if (e.key === 'v') {
                if (clipboardRef.current.length > 0) {
                    const newElements = clipboardRef.current.map(el => ({
                        ...el,
                        id: generateId(),
                        x: el.x + 20,
                        y: el.y + 20,
                        zIndex: elements.length + 1
                    }));
                    setElements(prev => [...prev, ...newElements]);
                    setSelectedIds(newElements.map(el => el.id));
                }
            }
            return;
        }

        switch(e.key.toLowerCase()) {
            case 'v': setTool('CURSOR'); break;
            case 'f': setTool('FRAME'); break;
            case 'r': setTool('RECTANGLE'); break;
            case 't': setTool('TEXT'); break;
            case 'h': setTool('HAND'); break;
            case 'delete':
            case 'backspace':
                if (selectedIds.length > 0) {
                    const idsToDelete = new Set(selectedIds);
                    // Also delete children of deleted parents
                    elements.forEach(el => {
                        let parent = el.parentId;
                        while(parent) {
                            if (idsToDelete.has(parent)) {
                                idsToDelete.add(el.id);
                                break;
                            }
                            const p = elements.find(e => e.id === parent);
                            parent = p ? p.parentId : null;
                        }
                    });
                    setElements(prev => prev.filter(el => !idsToDelete.has(el.id)));
                    setSelectedIds([]);
                }
                break;
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIds, elements, isPreviewMode]);


  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
        const file = files[0];
        if (file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = async (event) => {
                const imgData = event.target?.result as string;
                if (imgData) {
                    const pos = getClientPos(e);
                    const newEl = await createImageElement(imgData, pos.x, pos.y, elements.length + 1); 
                    setElements(prev => [...prev, newEl]);
                    setSelectedIds([newEl.id]);
                }
            };
            reader.readAsDataURL(file);
        }
    }
  };

  const handleWheel = useCallback((e: React.WheelEvent) => {
      const containerRect = viewportRef.current?.getBoundingClientRect();
      if (!containerRect) return;

      const mouseX = e.clientX - containerRect.left;
      const mouseY = e.clientY - containerRect.top;

      const worldX = (mouseX - viewport.x) / viewport.scale;
      const worldY = (mouseY - viewport.y) / viewport.scale;

      const zoomIntensity = 0.001;
      const scaleChange = -e.deltaY * zoomIntensity;
      const newScale = Math.min(Math.max(0.1, viewport.scale + scaleChange), 5);

      const newVx = mouseX - worldX * newScale;
      const newVy = mouseY - worldY * newScale;

      setViewport({ x: newVx, y: newVy, scale: newScale });
  }, [viewport]);

  const handleMouseDown = (e: React.MouseEvent) => {
    if (isPreviewMode) return;
    if (contextMenu.visible) setContextMenu({ ...contextMenu, visible: false });

    if (e.button === 1 || tool === 'HAND') {
        setIsPanning(true);
        setPanStart({ x: e.clientX, y: e.clientY });
        return;
    }

    if (e.button === 2) return;

    const pos = getClientPos(e);

    // Creating new elements
    if (['FRAME', 'RECTANGLE', 'TEXT'].includes(tool)) {
        const type = tool as ElementType;
        const newId = generateId();
        
        const newEl: DesignElement = {
            id: newId,
            type,
            x: pos.x,
            y: pos.y,
            ...DEFAULT_ELEMENT_PROPS[type],
            width: 0, 
            height: 0,
            parentId: null,
            zIndex: elements.length + 1
        } as DesignElement;

        // Auto-nesting on creation
        const parent = [...elements].reverse().find(frame => 
            frame.type === 'FRAME' &&
            pos.x >= frame.x && pos.x <= frame.x + frame.width &&
            pos.y >= frame.y && pos.y <= frame.y + frame.height
        );
        if (parent) {
            newEl.parentId = parent.id;
            newEl.x -= parent.x; // Make relative
            newEl.y -= parent.y;
        }

        setElements([...elements, newEl]);
        setSelectedIds([newId]);
        setCreatingElementId(newId);
        setDragStart(pos);
        return;
    }

    const target = (e.target as HTMLElement).closest('[data-id]');
    const resizeHandle = (e.target as HTMLElement).getAttribute('data-resize-handle');
    
    // Resize Interaction
    if (resizeHandle && selectedIds.length === 1) {
        setIsResizing(true);
        setResizeDir(resizeHandle);
        setDragStart(pos);
        const el = elements.find(el => el.id === selectedIds[0]);
        if (el) setInitialElementState(JSON.parse(JSON.stringify(el)));
        e.stopPropagation();
        return;
    }

    // Direct Element Click
    if (target) {
        const id = target.getAttribute('data-id')!;
        
        let newSelectedIds = selectedIds;
        if (e.shiftKey) {
            newSelectedIds = selectedIds.includes(id) ? selectedIds.filter(p => p !== id) : [...selectedIds, id];
        } else {
            if (!selectedIds.includes(id)) {
                newSelectedIds = [id];
            }
        }
        setSelectedIds(newSelectedIds);
        
        setIsDragging(true);
        setDragStart(pos);

        // Store initial positions for all selected items
        // NOTE: We don't implicitly add children to 'initialPositions' anymore because recursive rendering handles their movement.
        const map = new Map<string, Position>();
        elements.forEach(el => {
            if (newSelectedIds.includes(el.id)) {
                map.set(el.id, { x: el.x, y: el.y });
            }
        });
        initialPositions.current = map;
        e.stopPropagation(); 

    } else {
        // Empty Canvas Click - Start Marquee Selection
        if (!e.shiftKey) setSelectedIds([]);
        if (tool === 'CURSOR') {
            setSelectionBox({ start: pos, current: pos });
        }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isPreviewMode) return;

    if (isPanning) {
        const dx = e.clientX - panStart.x;
        const dy = e.clientY - panStart.y;
        setViewport(prev => ({ ...prev, x: prev.x + dx, y: prev.y + dy }));
        setPanStart({ x: e.clientX, y: e.clientY });
        return;
    }

    const pos = getClientPos(e);

    // Marquee Selection Update
    if (selectionBox) {
        setSelectionBox(prev => prev ? { ...prev, current: pos } : null);
        
        const x1 = Math.min(selectionBox.start.x, pos.x);
        const y1 = Math.min(selectionBox.start.y, pos.y);
        const x2 = Math.max(selectionBox.start.x, pos.x);
        const y2 = Math.max(selectionBox.start.y, pos.y);
        
        const selectionRect = { x: x1, y: y1, width: x2 - x1, height: y2 - y1 };
        
        // Find intersecting elements
        const intersectingIds = elements.filter(el => {
            const bounds = getAbsoluteBounds(el, elements);
            return !(bounds.right < selectionRect.x || 
                     bounds.x > selectionRect.x + selectionRect.width || 
                     bounds.bottom < selectionRect.y || 
                     bounds.y > selectionRect.y + selectionRect.height);
        }).map(el => el.id);
        
        setSelectedIds(intersectingIds);
        return;
    }

    if (creatingElementId && dragStart) {
        const currentX = pos.x;
        const currentY = pos.y;
        const startX = dragStart.x;
        const startY = dragStart.y;

        const width = Math.abs(currentX - startX);
        const height = Math.abs(currentY - startY);
        const newX = Math.min(currentX, startX);
        const newY = Math.min(currentY, startY);

        setElements(prev => prev.map(el => el.id === creatingElementId ? {
            ...el, x: newX, y: newY, width, height
        } : el));
        return;
    }

    if (isDragging && selectedIds.length > 0 && dragStart) {
        const totalDx = pos.x - dragStart.x;
        const totalDy = pos.y - dragStart.y;
        
        let snapDx = 0;
        let snapDy = 0;
        const newSnapLines: { x?: number, y?: number, type: 'vertical' | 'horizontal' }[] = [];
        
        // Only calculate snap if dragging a single root-level selection
        if (selectedIds.length === 1 && initialPositions.current.has(selectedIds[0])) {
             // ... [Snap logic would go here]
        }
        
        setSnapLines(newSnapLines);

        setElements(prev => prev.map(el => {
            // ONLY move the element if it is selected AND its parent is NOT selected.
            // This prevents "double movement" where a child moves once because it's selected 
            // and again because its parent moved.
            if (selectedIds.includes(el.id) && !isAncestorSelected(el.id, selectedIds)) {
                const initial = initialPositions.current.get(el.id);
                if (initial) {
                    return { ...el, x: initial.x + totalDx + snapDx, y: initial.y + totalDy + snapDy };
                }
            }
            return el;
        }));
        
    } else if (isResizing && selectedIds.length === 1 && dragStart && initialElementState) {
         const el = initialElementState;
         const startX = el.x;
         const startY = el.y;
         const startW = el.width;
         const startH = el.height;
         const startCenterX = startX + startW / 2;
         const startCenterY = startY + startH / 2;

         const mouseCurrent = pos;
         const mouseStart = dragStart;
         
         const dx = mouseCurrent.x - mouseStart.x;
         const dy = mouseCurrent.y - mouseStart.y;
         
         const isAlt = e.altKey;
         const isShift = e.shiftKey;
         const isAspect = isShift || el.type === 'IMAGE';
         const ratio = startW / startH;

         const dir = resizeDir || '';
         const hasN = dir.includes('n');
         const hasS = dir.includes('s');
         const hasW = dir.includes('w');
         const hasE = dir.includes('e');
         
         const dirX = hasE ? 1 : hasW ? -1 : 0;
         const dirY = hasS ? 1 : hasN ? -1 : 0;

         let newW = startW;
         let newH = startH;
         let newX = startX;
         let newY = startY;

         if (dirX !== 0) {
             const deltaW = dx * dirX; 
             if (isAlt) newW = startW + deltaW * 2;
             else newW = startW + deltaW;
         }

         if (dirY !== 0) {
             const deltaH = dy * dirY; 
             if (isAlt) newH = startH + deltaH * 2;
             else newH = startH + deltaH;
         }

         if (isAspect) {
             if (dirX !== 0 && dirY !== 0) {
                 const scaleW = Math.abs(newW / startW);
                 const scaleH = Math.abs(newH / startH);
                 if (scaleW > scaleH) newH = (newW / ratio) * (Math.sign(newH) || 1); 
                 else newW = (newH * ratio) * (Math.sign(newW) || 1);
             } else if (dirX !== 0) {
                 newH = Math.abs(newW) / ratio; 
             } else if (dirY !== 0) {
                 newW = Math.abs(newH) * ratio;
             }
         }

         if (isAlt) {
             newX = startCenterX - newW / 2;
         } else {
             if (dirX === 1) newX = startX; 
             else if (dirX === -1) newX = startX + (startW - newW); 
             else newX = startCenterX - newW / 2;
         }

         if (isAlt) {
             newY = startCenterY - newH / 2;
         } else {
             if (dirY === 1) newY = startY; 
             else if (dirY === -1) newY = startY + (startH - newH); 
             else newY = startCenterY - newH / 2;
         }

         let finalX = newX;
         let finalY = newY;
         let finalW = newW;
         let finalH = newH;

         if (finalW < 0) {
             finalW = Math.abs(finalW);
             finalX = newX + newW;
         }

         if (finalH < 0) {
             finalH = Math.abs(finalH);
             finalY = newY + newH;
         }
         
         setElements(prev => prev.map(item => 
             item.id === selectedIds[0] 
                 ? { ...item, x: finalX, y: finalY, width: finalW, height: finalH } 
                 : item
         ));
    }
  };

  const handleMouseUp = () => {
    if (selectionBox) {
        setSelectionBox(null);
    }

    if (creatingElementId) {
        const el = elements.find(e => e.id === creatingElementId);
        if (el && (el.width < 5 || el.height < 5)) {
            const defaults = DEFAULT_ELEMENT_PROPS[el.type];
            setElements(prev => prev.map(e => e.id === creatingElementId ? {
                ...e,
                width: defaults.width || 100,
                height: defaults.height || 100
            } : e));
        }
        setCreatingElementId(null);
        setTool('CURSOR');
    }
    
    // Reparenting Logic on Drop
    if (isDragging && selectedIds.length > 0) {
        setElements(prevElements => {
            const updates = new Map<string, DesignElement>();
            
            selectedIds.forEach(id => {
                const el = prevElements.find(e => e.id === id);
                if (!el) return;

                const elAbs = getAbsoluteBounds(el, prevElements);
                
                const childrenIds = new Set<string>();
                const getChildren = (pid: string) => {
                    prevElements.forEach(c => {
                        if (c.parentId === pid) {
                            childrenIds.add(c.id);
                            getChildren(c.id);
                        }
                    });
                };
                getChildren(el.id);

                const newParent = [...prevElements].reverse().find(frame => 
                    frame.type === 'FRAME' && 
                    frame.id !== el.id &&
                    !childrenIds.has(frame.id) &&
                    elAbs.x >= (getAbsoluteBounds(frame, prevElements).x) &&
                    elAbs.y >= (getAbsoluteBounds(frame, prevElements).y) &&
                    elAbs.right <= (getAbsoluteBounds(frame, prevElements).right) &&
                    elAbs.bottom <= (getAbsoluteBounds(frame, prevElements).bottom)
                );

                let updatedEl = { ...el };

                if (newParent) {
                    if (el.parentId !== newParent.id) {
                        const parentAbs = getAbsoluteBounds(newParent, prevElements);
                        updatedEl.parentId = newParent.id;
                        updatedEl.x = elAbs.x - parentAbs.x;
                        updatedEl.y = elAbs.y - parentAbs.y;
                    }
                } else {
                    if (el.parentId) {
                        updatedEl.parentId = null;
                        updatedEl.x = elAbs.x;
                        updatedEl.y = elAbs.y;
                    }
                }
                updates.set(id, updatedEl);
            });

            // Reconstruct array to ensure dropped items are at the end (Top Layer)
            // 1. All elements NOT selected
            const nonSelected = prevElements.filter(e => !selectedIds.includes(e.id));
            
            // 2. All selected elements (with updates applied)
            const selectedMoved = prevElements
                .filter(e => selectedIds.includes(e.id))
                .map(e => updates.get(e.id) || e);

            return [...nonSelected, ...selectedMoved];
        });
    }

    setIsDragging(false);
    setIsResizing(false);
    setIsPanning(false);
    setDragStart(null);
    setInitialElementState(null);
    setResizeDir(null);
    setSnapLines([]);
    initialPositions.current.clear();
  };

  const handleContextMenu = (e: React.MouseEvent, targetId?: string) => {
      e.preventDefault();
      const type = targetId ? 'LAYER' : 'CANVAS';
      if (targetId && !selectedIds.includes(targetId)) {
          setSelectedIds([targetId]);
      }
      setContextMenu({
          visible: true,
          x: e.clientX,
          y: e.clientY,
          targetId: targetId || null,
          type
      });
  };

  // --- Layer Logic ---
  const handleLayerReorder = (draggedId: string, targetId: string, position: DropPosition) => {
      if (draggedId === targetId) return;
      
      const draggedIndex = elements.findIndex(el => el.id === draggedId);
      if (draggedIndex === -1) return;

      const newElements = [...elements];
      const [moved] = newElements.splice(draggedIndex, 1);
      
      const targetIndex = newElements.findIndex(el => el.id === targetId);
      if (targetIndex === -1) return;
      
      const targetEl = newElements[targetIndex];

      if (position === 'inside') {
          moved.parentId = targetEl.id;
          newElements.push(moved);
      } else {
          moved.parentId = targetEl.parentId; 
          
          if (position === 'top') {
              newElements.splice(targetIndex + 1, 0, moved);
          } else {
              newElements.splice(targetIndex, 0, moved);
          }
      }
      
      setElements(newElements);
  };

  const handleLayerRename = (id: string, newName: string) => {
      setElements(prev => prev.map(el => el.id === id ? { ...el, text: newName } : el));
  };

  const createFolder = () => {
      const newId = generateId();
      const folder: DesignElement = {
          ...DEFAULT_ELEMENT_PROPS.FOLDER,
          id: newId,
          type: 'FOLDER',
          text: 'New Folder',
          parentId: null,
          zIndex: elements.length + 1
      } as DesignElement;
      
      if (selectedIds.length > 0) {
          const updatedElements = elements.map(el => {
              if (selectedIds.includes(el.id)) return { ...el, parentId: newId };
              return el;
          });
          setElements([...updatedElements, folder]);
      } else {
          setElements([...elements, folder]);
      }
      setSelectedIds([newId]);
  };

  // Recursive rendering function
  const renderCanvasTree = (parentId: string | null) => {
      // Filter direct children
      const children = elements.filter(el => el.parentId === parentId);
      // We render them in the order they appear in the array (assuming array is sorted by layer order)
      // This ensures last in array = top visually.
      return children.map(el => (
          <CanvasElement 
              key={el.id} 
              element={el} 
              isSelected={selectedIds.includes(el.id)} 
              isPreviewMode={isPreviewMode}
              onUpdate={(id, updates) => setElements(prev => prev.map(e => e.id === id ? { ...e, ...updates } : e))}
              onContextMenu={handleContextMenu}
          >
              {renderCanvasTree(el.id)}
          </CanvasElement>
      ));
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50 overflow-hidden font-sans text-gray-900">
      <Toolbar currentTool={tool} setTool={setTool} onPreview={() => setIsPreviewMode(!isPreviewMode)} />
      
      <div className="flex flex-1 mt-12 relative overflow-hidden">
        {/* Left Sidebar - Layers */}
        <div className={`z-40 transition-transform ${isPreviewMode ? '-translate-x-full absolute' : ''}`}>
             <LayersPanel 
                elements={elements} 
                selectedIds={selectedIds} 
                onSelect={(id, multi) => {
                    if (multi) setSelectedIds(prev => prev.includes(id) ? prev.filter(p => p !== id) : [...prev, id]);
                    else setSelectedIds([id]);
                }} 
                onContextMenu={handleContextMenu}
                onReorder={handleLayerReorder}
                onRename={handleLayerRename}
             />
        </div>

        {/* Main Canvas Area */}
        <div 
            ref={viewportRef}
            className="flex-1 relative bg-[#F3F4F6] overflow-hidden"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onContextMenu={(e) => handleContextMenu(e)}
            onWheel={handleWheel}
            style={{ 
                cursor: tool === 'HAND' || isPanning ? 'grab' : tool === 'CURSOR' ? 'default' : 'crosshair',
                backgroundImage: 'radial-gradient(#d1d5db 1px, transparent 1px)',
                backgroundSize: '20px 20px'
            }}
        >
            <div 
                ref={canvasRef}
                className="absolute origin-top-left"
                style={{
                    transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.scale})`,
                    width: '100%',
                    height: '100%'
                }}
            >
                 <SnapGuides lines={snapLines} />
                 
                 {/* Render Root Elements Recursively */}
                 {renderCanvasTree(null)}
                 
                 {/* Marquee Selection Box */}
                 {selectionBox && (
                    <div 
                        className="absolute border border-blue-500 bg-blue-500/10 pointer-events-none z-50"
                        style={{
                            left: Math.min(selectionBox.start.x, selectionBox.current.x),
                            top: Math.min(selectionBox.start.y, selectionBox.current.y),
                            width: Math.abs(selectionBox.current.x - selectionBox.start.x),
                            height: Math.abs(selectionBox.current.y - selectionBox.start.y),
                        }}
                    />
                 )}
            </div>

            {/* Context Menu */}
            {contextMenu.visible && (
                <div 
                    className="fixed bg-white shadow-lg rounded border border-gray-200 z-50 py-1 min-w-[150px]"
                    style={{ left: contextMenu.x, top: contextMenu.y }}
                    onMouseDown={(e) => e.stopPropagation()} 
                >
                    {contextMenu.type === 'LAYER' || contextMenu.type === 'CANVAS' ? (
                        <>
                           {contextMenu.targetId && (
                            <>
                                <button 
                                    className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
                                    onClick={() => {
                                        const idsToDelete = [contextMenu.targetId!, ...selectedIds].filter((v,i,a) => a.indexOf(v)===i);
                                        setElements(prev => prev.filter(el => !idsToDelete.includes(el.id) && !idsToDelete.includes(el.parentId!)));
                                        setContextMenu({ ...contextMenu, visible: false });
                                    }}
                                >
                                    Delete
                                </button>
                                <button 
                                    className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm"
                                    onClick={() => {
                                         const name = prompt("Rename layer:");
                                         if (name) {
                                             setElements(prev => prev.map(el => el.id === contextMenu.targetId ? { ...el, text: name } : el));
                                         }
                                         setContextMenu({ ...contextMenu, visible: false });
                                    }}
                                >
                                    Rename
                                </button>
                            </>
                           )}
                           <button 
                                className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm border-t border-gray-100"
                                onClick={() => {
                                    createFolder();
                                    setContextMenu({ ...contextMenu, visible: false });
                                }}
                            >
                                New Folder / Group
                           </button>
                        </>
                    ) : null}
                </div>
            )}
        </div>

        {/* Right Sidebar - Properties */}
        <div className={`z-40 transition-transform ${isPreviewMode ? 'translate-x-full absolute right-0' : ''}`}>
             <PropertiesPanel 
                element={selectedIds.length === 1 ? elements.find(el => el.id === selectedIds[0])! : null} 
                selectionCount={selectedIds.length}
                onChange={(updates) => setElements(prev => prev.map(el => selectedIds.includes(el.id) ? { ...el, ...updates } : el))} 
                onGenerateText={(current) => {
                   const promptStr = window.prompt("What should this text say?", current);
                   if (promptStr) {
                       generateText(promptStr).then(res => {
                           setElements(prev => prev.map(el => el.id === selectedIds[0] ? { ...el, text: res } : el));
                       });
                   }
                }}
             />
        </div>
      </div>
    </div>
  );
}
