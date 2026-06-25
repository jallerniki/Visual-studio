
import { DesignElement, ElementType } from './types';

export const COLORS = {
  canvas: '#F9FAFB', // gray-50
  selection: '#0EA5E9', // sky-500
  grid: '#E5E7EB', // gray-200
};

const COMMON_DEFAULTS = {
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    skewX: 0,
    skewY: 0,
    visible: true,
    opacity: 1,
    blendMode: 'normal' as const,
    
    fillType: 'solid' as const,
    fillGradientStops: [{ color: '#ffffff', position: 0 }, { color: '#000000', position: 1 }],
    fillGradientAngle: 90,
    fillImageScale: 'cover' as const,
    
    strokeStyle: 'solid' as const,
    strokeAlign: 'inside' as const,
    
    isborderRadiusIndividual: false,
    borderRadiusTopLeft: 0,
    borderRadiusTopRight: 0,
    borderRadiusBottomRight: 0,
    borderRadiusBottomLeft: 0,
    
    dropShadowEnabled: false,
    dropShadowX: 0,
    dropShadowY: 4,
    dropShadowBlur: 4,
    dropShadowSpread: 0,
    dropShadowColor: '#000000',
    dropShadowOpacity: 0.25,
    
    innerShadowEnabled: false,
    innerShadowX: 0,
    innerShadowY: 2,
    innerShadowBlur: 4,
    innerShadowColor: '#000000',
    innerShadowOpacity: 0.25,
    
    filterBlur: 0,
    filterBrightness: 100,
    filterContrast: 100,
    filterSaturation: 100,
    filterHueRotate: 0,
    filterSepia: 0,
    filterInvert: 0,
};

export const DEFAULT_ELEMENT_PROPS: Record<ElementType, Partial<DesignElement>> = {
  FRAME: {
    ...COMMON_DEFAULTS,
    width: 375,
    height: 400,
    backgroundColor: '#FFFFFF',
    borderColor: '#E5E7EB',
    borderWidth: 1,
    borderRadius: 0,
    text: 'Frame',
    zIndex: 1,
  },
  RECTANGLE: {
    ...COMMON_DEFAULTS,
    width: 100,
    height: 100,
    backgroundColor: '#D1D5DB',
    borderColor: '#000000',
    borderWidth: 0,
    borderRadius: 0,
    zIndex: 2,
  },
  TEXT: {
    ...COMMON_DEFAULTS,
    width: 200,
    height: 40,
    text: 'Type something...',
    fontSize: 16,
    textColor: '#1F2937',
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    borderWidth: 0,
    borderRadius: 0,
    textAlign: 'left',
    verticalAlign: 'top',
    zIndex: 3,
    fontWeight: 'normal',
  },
  IMAGE: {
    ...COMMON_DEFAULTS,
    width: 200,
    height: 200,
    backgroundColor: '#E5E7EB',
    borderColor: '#000000',
    borderWidth: 0,
    borderRadius: 0,
    zIndex: 2,
  },
  FOLDER: {
    ...COMMON_DEFAULTS,
    width: 0,
    height: 0,
    text: 'New Folder',
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    borderWidth: 0,
    zIndex: 0,
  }
};

export const generateId = () => Math.random().toString(36).substr(2, 9);
