/** @jsx React.createElement */
/** @jsxFrag React.Fragment */
import React from 'react';
import { Tool } from '../types';
import { 
  CursorIcon, 
  FrameIcon, 
  SquareIcon, 
  TypeIcon, 
  HandIcon, 
  PlayIcon 
} from './Icons';

interface ToolbarProps {
  currentTool: Tool;
  setTool: (t: Tool) => void;
  onPreview: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({ 
  currentTool, 
  setTool, 
  onPreview 
}) => {
  const tools: { id: Tool; icon: React.FC<any>; label: string }[] = [
    { id: 'CURSOR', icon: CursorIcon, label: 'Move (V)' },
    { id: 'FRAME', icon: FrameIcon, label: 'Frame (F)' },
    { id: 'RECTANGLE', icon: SquareIcon, label: 'Rectangle (R)' },
    { id: 'TEXT', icon: TypeIcon, label: 'Text (T)' },
    { id: 'HAND', icon: HandIcon, label: 'Hand (H)' },
  ];

  return (
    <div className="h-12 bg-white border-b border-gray-200 flex items-center justify-between px-4 fixed top-0 left-0 right-0 z-50 shadow-sm">
      <div className="flex items-center space-x-2">
        <div className="w-8 h-8 bg-black text-white rounded flex items-center justify-center font-bold mr-4">
          L
        </div>
        {tools.map((t) => (
          <button
            key={t.id}
            onClick={() => setTool(t.id)}
            className={`p-2 rounded hover:bg-gray-100 transition-colors ${
              currentTool === t.id ? 'bg-blue-100 text-blue-600' : 'text-gray-600'
            }`}
            title={t.label}
          >
            <t.icon className="w-5 h-5" />
          </button>
        ))}
      </div>
      
      <div className="flex items-center space-x-4">
        <span className="text-xs text-gray-400">LightDesign Studio</span>
        <button 
          onClick={onPreview}
          className="bg-gray-900 text-white px-3 py-1.5 rounded flex items-center space-x-2 text-sm hover:bg-gray-700"
        >
          <PlayIcon className="w-3 h-3" />
          <span>Preview</span>
        </button>
      </div>
    </div>
  );
};
