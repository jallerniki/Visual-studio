
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */
import React from 'react';
import { DesignElement } from '../types';

interface CanvasElementProps {
  element: DesignElement;
  isSelected: boolean;
  isPreviewMode: boolean;
  onUpdate: (id: string, updates: Partial<DesignElement>) => void;
  onContextMenu: (e: React.MouseEvent, id: string) => void;
  children?: React.ReactNode;
}

export const CanvasElement = React.memo(({ 
  element, 
  isSelected,
  isPreviewMode,
  onUpdate,
  onContextMenu,
  children
}: CanvasElementProps) => {
  if (element.type === 'FOLDER' || !element.visible) return null;

  // --- Helper: Radius ---
  const getBorderRadius = () => {
      if (element.isborderRadiusIndividual) {
          return `${element.borderRadiusTopLeft}px ${element.borderRadiusTopRight}px ${element.borderRadiusBottomRight}px ${element.borderRadiusBottomLeft}px`;
      }
      return `${element.borderRadius}px`;
  };

  // --- Helper: Fill ---
  const getBackground = () => {
      if (element.type === 'IMAGE' && element.src) return undefined; // Image tag handles this
      
      switch(element.fillType) {
          case 'gradient-linear':
              const stops = element.fillGradientStops.map(s => `${s.color} ${s.position * 100}%`).join(', ');
              return `linear-gradient(${element.fillGradientAngle}deg, ${stops})`;
          case 'gradient-radial':
               const stopsRadial = element.fillGradientStops.map(s => `${s.color} ${s.position * 100}%`).join(', ');
              return `radial-gradient(circle, ${stopsRadial})`;
          case 'image':
              return element.fillImage ? `url(${element.fillImage})` : element.backgroundColor;
          default:
              return element.backgroundColor;
      }
  };

  // --- Helper: Stroke & Shadow (Box Model) ---
  const getBoxShadow = () => {
      const shadows = [];

      // 1. Stroke via Shadow (if not standard border)
      // Standard border is good for simple inner, but box-shadow is better for flexible stroke alignment
      if (element.borderWidth > 0) {
          const col = element.borderColor || '#000';
          const w = element.borderWidth;
          if (element.strokeAlign === 'outside') {
              shadows.push(`0 0 0 ${w}px ${col}`);
          } else if (element.strokeAlign === 'inside') {
              shadows.push(`inset 0 0 0 ${w}px ${col}`);
          } else if (element.strokeAlign === 'center') {
              // Approximation: half in, half out
               shadows.push(`0 0 0 ${w/2}px ${col}`);
               shadows.push(`inset 0 0 0 ${w/2}px ${col}`);
          }
      }

      // 2. Drop Shadow (Box Model)
      // We ONLY use box-shadow for shapes (FRAME/RECTANGLE).
      // For IMAGE and TEXT, we use filter: drop-shadow in getFilter() to respect alpha/contours.
      if (element.dropShadowEnabled && element.type !== 'IMAGE' && element.type !== 'TEXT') {
          shadows.push(`${element.dropShadowX}px ${element.dropShadowY}px ${element.dropShadowBlur}px ${element.dropShadowSpread}px ${element.dropShadowColor}`); 
      }

      // 3. Inner Shadow
      if (element.innerShadowEnabled) {
          shadows.push(`inset ${element.innerShadowX}px ${element.innerShadowY}px ${element.innerShadowBlur}px ${element.innerShadowColor}`);
      }

      // 4. Frame default shadow if defined
      if (element.type === 'FRAME' && !element.dropShadowEnabled) {
          shadows.push('0 4px 6px -1px rgba(0, 0, 0, 0.1)');
      }

      return shadows.join(', ');
  };

  // --- Helper: Filters (CSS Filters) ---
  const getFilter = () => {
      const filters = [];

      // Drop Shadow for Alpha-based objects (Image/Text)
      // CSS drop-shadow uses the alpha channel, creating a shadow "from the object".
      // Note: CSS drop-shadow does NOT support 'spread' radius.
      if (element.dropShadowEnabled && (element.type === 'IMAGE' || element.type === 'TEXT')) {
          filters.push(`drop-shadow(${element.dropShadowX}px ${element.dropShadowY}px ${element.dropShadowBlur}px ${element.dropShadowColor})`);
      }

      if (element.filterBlur > 0) filters.push(`blur(${element.filterBlur}px)`);
      if (element.filterBrightness !== 100) filters.push(`brightness(${element.filterBrightness}%)`);
      if (element.filterContrast !== 100) filters.push(`contrast(${element.filterContrast}%)`);
      if (element.filterSaturation !== 100) filters.push(`saturate(${element.filterSaturation}%)`);
      if (element.filterHueRotate !== 0) filters.push(`hue-rotate(${element.filterHueRotate}deg)`);
      if (element.filterSepia > 0) filters.push(`sepia(${element.filterSepia}%)`);
      if (element.filterInvert > 0) filters.push(`invert(${element.filterInvert}%)`);
      return filters.join(' ');
  };

  const style: React.CSSProperties = {
    position: 'absolute',
    left: 0, 
    top: 0,
    width: element.width,
    height: element.height,
    
    // Transform
    transform: `
        translate(${element.x}px, ${element.y}px) 
        rotate(${element.rotation}deg) 
        scale(${element.scaleX}, ${element.scaleY}) 
        skew(${element.skewX}deg, ${element.skewY}deg)
    `,
    transformOrigin: '50% 50%', 

    // Appearance
    background: getBackground(),
    backgroundSize: element.fillImageScale === 'cover' ? 'cover' : element.fillImageScale === 'contain' ? 'contain' : 'auto',
    backgroundRepeat: element.fillImageScale === 'repeat' ? 'repeat' : 'no-repeat',
    
    opacity: element.opacity,
    mixBlendMode: element.blendMode,
    
    borderRadius: getBorderRadius(),
    borderStyle: element.borderWidth > 0 && element.strokeAlign === 'center' ? 'none' : element.strokeStyle, // If using shadow for stroke, hide real border
    borderWidth: element.strokeAlign === 'center' ? 0 : 0, // We use boxShadow for strokes to handle alignment properly
    borderColor: 'transparent',

    boxShadow: getBoxShadow(),
    filter: getFilter(),

    // Text specific
    fontSize: element.fontSize,
    color: element.textColor,
    fontFamily: element.fontFamily || 'Inter, sans-serif',
    fontWeight: element.fontWeight || 'normal',
    
    display: 'flex',
    flexDirection: element.type === 'TEXT' ? 'column' : 'row',
    alignItems: element.type === 'TEXT' ? 'stretch' : 'center',
    justifyContent: element.type === 'TEXT' 
        ? (element.verticalAlign === 'middle' ? 'center' : element.verticalAlign === 'bottom' ? 'flex-end' : 'flex-start')
        : (element.textAlign === 'center' ? 'center' : element.textAlign === 'right' ? 'flex-end' : 'flex-start'),
    textAlign: element.textAlign,
    
    whiteSpace: 'pre-wrap',
    overflow: element.type === 'FRAME' ? 'visible' : 'visible',
    cursor: isPreviewMode && element.link ? 'pointer' : 'default',
    // Removed zIndex: element.zIndex to strictly respect DOM order
  };

  const SelectionOverlay = () => (
    <>
      <div className="absolute inset-0 border-2 border-blue-500 pointer-events-none" style={{ borderRadius: getBorderRadius() }} />
      {/* 8 Resize handles */}
      <div data-resize-handle="nw" className="absolute -top-1.5 -left-1.5 w-3 h-3 bg-white border border-blue-500 cursor-nw-resize z-50" />
      <div data-resize-handle="ne" className="absolute -top-1.5 -right-1.5 w-3 h-3 bg-white border border-blue-500 cursor-ne-resize z-50" />
      <div data-resize-handle="sw" className="absolute -bottom-1.5 -left-1.5 w-3 h-3 bg-white border border-blue-500 cursor-sw-resize z-50" />
      <div data-resize-handle="se" className="absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-white border border-blue-500 cursor-se-resize z-50" />
      <div data-resize-handle="n" className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border border-blue-500 cursor-n-resize z-50" />
      <div data-resize-handle="s" className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border border-blue-500 cursor-s-resize z-50" />
      <div data-resize-handle="w" className="absolute top-1/2 -translate-y-1/2 -left-1.5 w-3 h-3 bg-white border border-blue-500 cursor-w-resize z-50" />
      <div data-resize-handle="e" className="absolute top-1/2 -translate-y-1/2 -right-1.5 w-3 h-3 bg-white border border-blue-500 cursor-e-resize z-50" />
    </>
  );

  return (
    <div 
        style={style} 
        className="select-none group"
        onClick={() => isPreviewMode && element.link && window.open(element.link, '_blank')}
        onContextMenu={(e) => { e.preventDefault(); e.stopPropagation(); onContextMenu(e, element.id); }}
        data-id={element.id}
    >
      {/* Frame Title */}
      {element.type === 'FRAME' && !isPreviewMode && (
         <div 
            className="absolute -top-7 left-0 text-xs font-medium text-gray-500 hover:text-blue-600 flex items-center bg-transparent"
            style={{ transform: `scale(${1/element.scaleX}, ${1/element.scaleY})` }} // Counter-scale text
            onClick={(e) => e.stopPropagation()}
         >
             {element.text}
         </div>
      )}

      {/* Image Content */}
      {element.type === 'IMAGE' && element.src && (
             <img 
                src={element.src} 
                alt={element.text || 'Image'}
                className="w-full h-full object-cover pointer-events-none" 
                style={{ borderRadius: getBorderRadius(), opacity: element.opacity }}
             />
      )}
      
      {/* Text Content */}
      {element.type === 'TEXT' && element.text && (
            <div style={{ width: '100%' }}>{element.text}</div>
      )}

      {children}
      
      {!isPreviewMode && isSelected && <SelectionOverlay />}
    </div>
  );
});
