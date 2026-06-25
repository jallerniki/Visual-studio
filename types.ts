
export type ElementType = 'FRAME' | 'RECTANGLE' | 'TEXT' | 'IMAGE' | 'FOLDER';

export interface Position {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export type BlendMode = 'normal' | 'multiply' | 'screen' | 'overlay' | 'darken' | 'lighten' | 'color-dodge' | 'color-burn' | 'hard-light' | 'soft-light' | 'difference' | 'exclusion' | 'hue' | 'saturation' | 'color' | 'luminosity';

export type StrokeStyle = 'solid' | 'dashed' | 'dotted';
export type StrokeAlign = 'inside' | 'center' | 'outside';

export interface GradientStop {
    color: string;
    position: number;
}

export interface DesignElement {
  id: string;
  type: ElementType;
  
  // --- Transform & Geometry ---
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
  scaleX: number;
  scaleY: number;
  skewX: number; // degrees
  skewY: number; // degrees
  
  // --- Hierarchy ---
  parentId: string | null;
  zIndex: number;
  isCollapsed?: boolean;
  link?: string;

  // --- Appearance: Visibility ---
  visible: boolean;
  opacity: number; // 0 to 1
  blendMode: BlendMode;

  // --- Appearance: Fill ---
  // We keep 'backgroundColor' for backward compatibility or simple solid fill
  backgroundColor: string; 
  fillType: 'solid' | 'gradient-linear' | 'gradient-radial' | 'image';
  fillGradientStops: GradientStop[];
  fillGradientAngle: number; // degrees
  fillImage?: string;
  fillImageScale: 'cover' | 'contain' | 'repeat';

  // --- Appearance: Stroke ---
  // We keep 'borderColor'/'borderWidth' for compat, but enhanced props below
  borderColor: string;
  borderWidth: number;
  strokeStyle: StrokeStyle;
  strokeAlign: StrokeAlign;

  // --- Appearance: Corners ---
  // We keep 'borderRadius' for uniform
  borderRadius: number;
  isborderRadiusIndividual: boolean;
  borderRadiusTopLeft: number;
  borderRadiusTopRight: number;
  borderRadiusBottomRight: number;
  borderRadiusBottomLeft: number;

  // --- Text Specific ---
  text?: string;
  fontSize?: number;
  textColor?: string;
  fontFamily?: string;
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  verticalAlign?: 'top' | 'middle' | 'bottom';
  fontWeight?: string;
  
  // --- Image Specific ---
  src?: string; // Main source for IMAGE type

  // --- Effects (FX) ---
  // Drop Shadow
  dropShadowEnabled: boolean;
  dropShadowX: number;
  dropShadowY: number;
  dropShadowBlur: number;
  dropShadowSpread: number;
  dropShadowColor: string;
  dropShadowOpacity: number;

  // Inner Shadow
  innerShadowEnabled: boolean;
  innerShadowX: number;
  innerShadowY: number;
  innerShadowBlur: number;
  innerShadowColor: string;
  innerShadowOpacity: number;
  
  // Filters
  filterBlur: number; // px
  filterBrightness: number; // %
  filterContrast: number; // %
  filterSaturation: number; // %
  filterHueRotate: number; // deg
  filterSepia: number; // %
  filterInvert: number; // %
}

export type Tool = 'CURSOR' | 'FRAME' | 'RECTANGLE' | 'TEXT' | 'HAND';

export type DropPosition = 'top' | 'bottom' | 'inside';

export type ContextMenuState = {
    visible: boolean;
    x: number;
    y: number;
    targetId: string | null;
    type: 'CANVAS' | 'LAYER';
};
