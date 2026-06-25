
/** @jsx React.createElement */
/** @jsxFrag React.Fragment */
import React, { useState } from 'react';
import { DesignElement, BlendMode } from '../types';
import { 
  SparklesIcon,
  AlignTopIcon,
  AlignMiddleIcon,
  AlignBottomIcon
} from './Icons';

interface PropertiesPanelProps {
  element: DesignElement | null;
  onChange: (updates: Partial<DesignElement>) => void;
  onGenerateText: (currentText: string) => void;
  selectionCount: number;
}

// --- Reusable UI Components ---

const Section: React.FC<{ title: string; children?: React.ReactNode; defaultOpen?: boolean }> = ({ title, children, defaultOpen = true }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    return (
        <div className="border-b border-gray-100">
            <button 
                className="w-full px-4 py-2 flex items-center justify-between hover:bg-gray-50 text-xs font-bold text-gray-500 uppercase"
                onClick={() => setIsOpen(!isOpen)}
            >
                <span>{title}</span>
                <span>{isOpen ? '−' : '+'}</span>
            </button>
            {isOpen && <div className="p-4 pt-0 space-y-3">{children}</div>}
        </div>
    );
};

const Row: React.FC<{ children?: React.ReactNode; className?: string }> = ({ children, className = "" }) => (
    <div className={`flex items-center space-x-2 ${className}`}>{children}</div>
);

const Label: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
    <label className="text-[10px] text-gray-400 font-medium block mb-1">{children}</label>
);

const Input: React.FC<any> = ({ value, onChange, label, type="text", className="" }) => (
    <div className={`flex-1 ${className}`}>
        {label && <Label>{label}</Label>}
        <div className="relative">
             <input 
                type={type}
                value={value}
                onChange={onChange}
                className="w-full border border-gray-200 rounded px-2 py-1 text-xs text-gray-700 focus:border-blue-500 focus:outline-none bg-white"
             />
        </div>
    </div>
);

const NumberInput: React.FC<any> = ({ value, onChange, label, step=1, className="" }) => (
    <Input 
        type="number"
        label={label}
        value={Math.round(value * 100) / 100}
        onChange={(e: any) => onChange(Number(e.target.value))}
        className={className}
    />
);

const ColorPicker: React.FC<{ color: string, onChange: (c: string) => void }> = ({ color, onChange }) => (
    <div className="flex items-center space-x-2 border border-gray-200 rounded p-1 bg-white w-full">
        <div className="w-4 h-4 rounded border border-gray-200 overflow-hidden relative shrink-0">
             <input 
                type="color" 
                value={color || '#000000'}
                onChange={(e) => onChange(e.target.value)}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
             />
             <div className="w-full h-full" style={{ backgroundColor: color }} />
        </div>
        <input 
            type="text" 
            value={color}
            onChange={(e) => onChange(e.target.value)}
            className="flex-1 text-xs text-gray-600 outline-none uppercase"
        />
    </div>
);

// --- Main Panel ---

export const PropertiesPanel: React.FC<PropertiesPanelProps> = ({ 
  element, 
  onChange,
  onGenerateText,
  selectionCount
}) => {
  if (selectionCount > 1) {
    return <div className="w-64 bg-white border-l border-gray-200 h-full p-4 text-gray-500 text-sm">{selectionCount} items selected</div>;
  }

  if (!element || element.type === 'FOLDER') {
    return <div className="w-64 bg-white border-l border-gray-200 h-full p-4 text-gray-400 text-sm">Select an object</div>;
  }

  return (
    <div className="w-72 bg-white border-l border-gray-200 h-full flex flex-col overflow-y-auto custom-scrollbar">
      
      {/* Header */}
      <div className="p-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded capitalize">{element.type.toLowerCase()}</span>
            <span className="text-[10px] text-gray-300">{element.id}</span>
        </div>
        <input 
            type="text" 
            value={element.text || ''} 
            onChange={(e) => onChange({ text: e.target.value })}
            className="w-full font-medium text-sm border-b border-transparent hover:border-gray-200 focus:border-blue-500 outline-none pb-1"
            placeholder="Element Name"
        />
      </div>

      {/* --- TRANSFORM & LAYOUT --- */}
      <Section title="Layout & Transform">
        <Row>
            <NumberInput label="X" value={element.x} onChange={(v: number) => onChange({ x: v })} />
            <NumberInput label="Y" value={element.y} onChange={(v: number) => onChange({ y: v })} />
        </Row>
        <Row>
            <NumberInput label="W" value={element.width} onChange={(v: number) => onChange({ width: v })} />
            <NumberInput label="H" value={element.height} onChange={(v: number) => onChange({ height: v })} />
        </Row>
        <Row>
            <NumberInput label="Rotation (°)" value={element.rotation} onChange={(v: number) => onChange({ rotation: v })} />
            <NumberInput label="Corner Radius" value={element.borderRadius} onChange={(v: number) => onChange({ borderRadius: v })} />
        </Row>
        
        {/* Advanced Transform Toggle? Just show them */}
        <div className="pt-2 border-t border-gray-50 mt-2">
            <Label>Scale & Skew</Label>
            <Row>
                <NumberInput label="Scale X" value={element.scaleX} onChange={(v: number) => onChange({ scaleX: v })} />
                <NumberInput label="Scale Y" value={element.scaleY} onChange={(v: number) => onChange({ scaleY: v })} />
            </Row>
            <Row className="mt-2">
                <NumberInput label="Skew X" value={element.skewX} onChange={(v: number) => onChange({ skewX: v })} />
                <NumberInput label="Skew Y" value={element.skewY} onChange={(v: number) => onChange({ skewY: v })} />
            </Row>
        </div>
      </Section>

      {/* --- APPEARANCE (Fill, Stroke, Opacity, Blend) --- */}
      <Section title="Appearance">
        
        {/* Opacity & Blend */}
        <Row className="mb-3">
            <div className="flex-1">
                <Label>Opacity</Label>
                <input 
                    type="range" 
                    min="0" max="1" step="0.01" 
                    value={element.opacity} 
                    onChange={(e) => onChange({ opacity: parseFloat(e.target.value) })}
                    className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
                />
            </div>
            <NumberInput value={Math.round(element.opacity * 100)} onChange={(v: number) => onChange({ opacity: v / 100 })} className="w-12 ml-2" />
            <div className="ml-2 w-24">
                 <Label>Blend</Label>
                 <select 
                    value={element.blendMode} 
                    onChange={(e) => onChange({ blendMode: e.target.value as BlendMode })}
                    className="w-full text-xs border border-gray-200 rounded py-1"
                 >
                    {['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'difference', 'hue', 'color'].map(m => (
                        <option key={m} value={m}>{m}</option>
                    ))}
                 </select>
            </div>
        </Row>

        {/* Fill */}
        <div className="mb-3">
            <Label>Fill</Label>
            <div className="flex items-center space-x-2 mb-2">
                 <select 
                    value={element.fillType} 
                    onChange={(e) => onChange({ fillType: e.target.value as any })}
                    className="text-xs border border-gray-200 rounded p-1 flex-1"
                 >
                     <option value="solid">Solid</option>
                     <option value="gradient-linear">Linear Gradient</option>
                     <option value="gradient-radial">Radial Gradient</option>
                     <option value="image">Image</option>
                 </select>
            </div>
            
            {element.fillType === 'solid' && (
                <ColorPicker color={element.backgroundColor} onChange={(c) => onChange({ backgroundColor: c })} />
            )}
            
            {(element.fillType === 'gradient-linear' || element.fillType === 'gradient-radial') && (
                <div className="space-y-2">
                    <Row>
                        <Label>Angle</Label>
                        <input type="range" min="0" max="360" value={element.fillGradientAngle} onChange={(e) => onChange({ fillGradientAngle: parseInt(e.target.value) })} className="flex-1 ml-2" />
                    </Row>
                    {element.fillGradientStops.map((stop, i) => (
                        <Row key={i}>
                            <ColorPicker color={stop.color} onChange={(c) => {
                                const newStops = [...element.fillGradientStops];
                                newStops[i].color = c;
                                onChange({ fillGradientStops: newStops });
                            }} />
                            <input 
                                type="number" 
                                value={Math.round(stop.position * 100)} 
                                onChange={(e) => {
                                    const newStops = [...element.fillGradientStops];
                                    newStops[i].position = Number(e.target.value) / 100;
                                    onChange({ fillGradientStops: newStops });
                                }}
                                className="w-12 border border-gray-200 rounded text-xs px-1"
                            />
                            <span className="text-xs">%</span>
                        </Row>
                    ))}
                </div>
            )}
            
            {element.fillType === 'image' && (
                 <div className="space-y-2">
                     <input 
                        type="text" 
                        placeholder="Image URL"
                        value={element.fillImage || ''}
                        onChange={(e) => onChange({ fillImage: e.target.value })}
                        className="w-full border border-gray-200 rounded p-1 text-xs"
                     />
                     <select 
                        value={element.fillImageScale || 'cover'}
                        onChange={(e) => onChange({ fillImageScale: e.target.value as any })}
                        className="w-full border border-gray-200 rounded p-1 text-xs"
                     >
                         <option value="cover">Cover</option>
                         <option value="contain">Contain</option>
                         <option value="repeat">Tile</option>
                     </select>
                 </div>
            )}
        </div>

        {/* Stroke */}
        <div>
            <div className="flex justify-between items-center mb-1">
                <Label>Stroke</Label>
                <div className="flex bg-gray-100 rounded p-0.5">
                     {['inside', 'center', 'outside'].map((align: any) => (
                         <button 
                            key={align}
                            onClick={() => onChange({ strokeAlign: align })}
                            className={`p-1 rounded ${element.strokeAlign === align ? 'bg-white shadow-sm' : 'text-gray-400'}`}
                            title={align}
                         >
                            <div className={`w-3 h-3 border border-current ${align === 'inside' ? 'box-border' : ''}`} /> 
                         </button>
                     ))}
                </div>
            </div>
            <Row className="mb-2">
                 <ColorPicker color={element.borderColor || '#000'} onChange={(c) => onChange({ borderColor: c })} />
                 <NumberInput value={element.borderWidth} onChange={(v: number) => onChange({ borderWidth: v })} className="w-16" />
            </Row>
            <select 
                value={element.strokeStyle} 
                onChange={(e) => onChange({ strokeStyle: e.target.value as any })}
                className="w-full text-xs border border-gray-200 rounded p-1"
            >
                <option value="solid">Solid</option>
                <option value="dashed">Dashed</option>
                <option value="dotted">Dotted</option>
            </select>
        </div>
      </Section>

      {/* --- EFFECTS --- */}
      <Section title="Effects" defaultOpen={false}>
          {/* Drop Shadow */}
          <div className="mb-4">
              <Row className="justify-between mb-2">
                  <Label>Drop Shadow</Label>
                  <input type="checkbox" checked={element.dropShadowEnabled} onChange={(e) => onChange({ dropShadowEnabled: e.target.checked })} />
              </Row>
              {element.dropShadowEnabled && (
                  <div className="pl-2 space-y-2 border-l-2 border-gray-100">
                      <Row>
                          <NumberInput label="X" value={element.dropShadowX} onChange={(v: number) => onChange({ dropShadowX: v })} />
                          <NumberInput label="Y" value={element.dropShadowY} onChange={(v: number) => onChange({ dropShadowY: v })} />
                      </Row>
                      <Row>
                          <NumberInput label="Blur" value={element.dropShadowBlur} onChange={(v: number) => onChange({ dropShadowBlur: v })} />
                          {(element.type === 'FRAME' || element.type === 'RECTANGLE') && (
                             <NumberInput label="Spread" value={element.dropShadowSpread} onChange={(v: number) => onChange({ dropShadowSpread: v })} />
                          )}
                      </Row>
                      <ColorPicker color={element.dropShadowColor} onChange={(c) => onChange({ dropShadowColor: c })} />
                  </div>
              )}
          </div>

          {/* Inner Shadow */}
          <div className="mb-4">
              <Row className="justify-between mb-2">
                  <Label>Inner Shadow</Label>
                  <input type="checkbox" checked={element.innerShadowEnabled} onChange={(e) => onChange({ innerShadowEnabled: e.target.checked })} />
              </Row>
              {element.innerShadowEnabled && (
                  <div className="pl-2 space-y-2 border-l-2 border-gray-100">
                      <Row>
                          <NumberInput label="X" value={element.innerShadowX} onChange={(v: number) => onChange({ innerShadowX: v })} />
                          <NumberInput label="Y" value={element.innerShadowY} onChange={(v: number) => onChange({ innerShadowY: v })} />
                      </Row>
                      <Row>
                          <NumberInput label="Blur" value={element.innerShadowBlur} onChange={(v: number) => onChange({ innerShadowBlur: v })} />
                          <ColorPicker color={element.innerShadowColor} onChange={(c) => onChange({ innerShadowColor: c })} />
                      </Row>
                  </div>
              )}
          </div>
      </Section>

      {/* --- FILTERS --- */}
      <Section title="Filters / FX" defaultOpen={false}>
          <div className="space-y-3">
              <div>
                  <Row className="justify-between"><Label>Blur</Label><span className="text-[10px] text-gray-400">{element.filterBlur}px</span></Row>
                  <input type="range" min="0" max="50" value={element.filterBlur} onChange={(e) => onChange({ filterBlur: parseInt(e.target.value) })} className="w-full h-1 bg-gray-200 rounded" />
              </div>
              <div>
                  <Row className="justify-between"><Label>Brightness</Label><span className="text-[10px] text-gray-400">{element.filterBrightness}%</span></Row>
                  <input type="range" min="0" max="200" value={element.filterBrightness} onChange={(e) => onChange({ filterBrightness: parseInt(e.target.value) })} className="w-full h-1 bg-gray-200 rounded" />
              </div>
              <div>
                  <Row className="justify-between"><Label>Contrast</Label><span className="text-[10px] text-gray-400">{element.filterContrast}%</span></Row>
                  <input type="range" min="0" max="200" value={element.filterContrast} onChange={(e) => onChange({ filterContrast: parseInt(e.target.value) })} className="w-full h-1 bg-gray-200 rounded" />
              </div>
              <div>
                  <Row className="justify-between"><Label>Saturation</Label><span className="text-[10px] text-gray-400">{element.filterSaturation}%</span></Row>
                  <input type="range" min="0" max="200" value={element.filterSaturation} onChange={(e) => onChange({ filterSaturation: parseInt(e.target.value) })} className="w-full h-1 bg-gray-200 rounded" />
              </div>
              <div>
                  <Row className="justify-between"><Label>Hue Rotate</Label><span className="text-[10px] text-gray-400">{element.filterHueRotate}°</span></Row>
                  <input type="range" min="0" max="360" value={element.filterHueRotate} onChange={(e) => onChange({ filterHueRotate: parseInt(e.target.value) })} className="w-full h-1 bg-gray-200 rounded" />
              </div>
          </div>
      </Section>

      {/* --- TEXT SPECIFIC --- */}
      {element.type === 'TEXT' && (
        <Section title="Typography">
          <div className="flex justify-between items-center mb-2">
            <Label>Content</Label>
            <button 
              onClick={() => onGenerateText(element.text || '')}
              className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded hover:bg-purple-200 flex items-center"
            >
              <SparklesIcon className="w-3 h-3 mr-1" /> AI
            </button>
          </div>
          <textarea
             value={element.text || ''}
             onChange={(e) => onChange({ text: e.target.value })}
             className="w-full border border-gray-200 rounded px-2 py-2 text-xs text-gray-700 min-h-[60px] mb-3"
          />

          <Row className="mb-2">
             <NumberInput label="Size" value={element.fontSize} onChange={(v: number) => onChange({ fontSize: v })} />
             <div className="flex-1 ml-2">
                <Label>Weight</Label>
                <select 
                    value={element.fontWeight || 'normal'}
                    onChange={(e) => onChange({ fontWeight: e.target.value })}
                    className="w-full border border-gray-200 rounded py-1 text-xs"
                >
                    <option value="300">Light</option>
                    <option value="400">Regular</option>
                    <option value="500">Medium</option>
                    <option value="600">Bold</option>
                    <option value="700">Extra Bold</option>
                </select>
             </div>
          </Row>
          <div className="mb-3">
             <Label>Color</Label>
             <ColorPicker color={element.textColor || '#000'} onChange={(c) => onChange({ textColor: c })} />
          </div>
          
           <div className="mb-3">
              <Label>Alignment</Label>
              <div className="flex border border-gray-200 rounded overflow-hidden">
                {['left', 'center', 'right', 'justify'].map((align) => (
                  <button
                    key={align}
                    onClick={() => onChange({ textAlign: align as any })}
                    className={`flex-1 py-1 text-[10px] capitalize hover:bg-gray-50 ${element.textAlign === align ? 'bg-gray-100 font-bold' : ''}`}
                  >
                    {align[0].toUpperCase()}
                  </button>
                ))}
              </div>
           </div>

           <div>
              <Label>Vertical</Label>
              <div className="flex border border-gray-200 rounded overflow-hidden">
                  {['top', 'middle', 'bottom'].map(val => (
                       <button
                       key={val}
                       onClick={() => onChange({ verticalAlign: val as any })}
                       className={`flex-1 py-1 flex justify-center items-center hover:bg-gray-50 ${element.verticalAlign === val ? 'bg-gray-100' : ''}`}
                     >
                        {val === 'top' && <AlignTopIcon className="w-3 h-3" />}
                        {val === 'middle' && <AlignMiddleIcon className="w-3 h-3" />}
                        {val === 'bottom' && <AlignBottomIcon className="w-3 h-3" />}
                     </button>
                  ))}
              </div>
           </div>
        </Section>
      )}

      {/* --- PROTOTYPE --- */}
      <Section title="Interaction">
         <Label>On Click Navigate To</Label>
         <input 
            type="text" 
            placeholder="https://..."
            value={element.link || ''} 
            onChange={(e) => onChange({ link: e.target.value })}
            className="w-full border border-gray-200 rounded px-2 py-1 text-xs text-gray-700"
         />
      </Section>

      <div className="h-20" /> {/* Spacer */}
    </div>
  );
};
