export type CraftsmanIcon = 'layers' | 'boxes' | 'calendar' | 'document' | 'cube';
export type CraftsmanCrop = readonly [number, number, number, number];

// Individual image regions from the existing concept board. The layout, labels,
// borders and connections are independent HTML/SVG elements, not part of the image.
export const craftsmanCards = [
  { id: 'design', label: 'Design Outputs', side: 'left', row: 1, icon: 'layers', crop: [56, 54, 455, 219], alt: 'Blue and ivory floral arch stage design render' },
  { id: 'technical', label: 'Technical Drawings', side: 'left', row: 2, icon: 'boxes', crop: [35, 351, 438, 217], alt: 'Dimensioned front elevation of the floral arch stage' },
  { id: 'materials', label: 'Material Sheets', side: 'left', row: 3, icon: 'layers', crop: [65, 649, 426, 231], alt: 'Blue hydrangea, satin, textured ivory, marble and silver material samples' },
  { id: 'plan', label: 'Event Plan', side: 'right', row: 1, icon: 'calendar', crop: [1158, 54, 458, 219], alt: 'The floral stage visualized inside its event venue' },
  { id: 'vendor', label: 'Vendor Documentation', side: 'right', row: 2, icon: 'document', crop: [1200, 351, 431, 220], alt: 'An overhead stage and seating layout for vendor coordination' },
  { id: 'decor', label: 'Decor Breakdown', side: 'right', row: 3, icon: 'cube', crop: [1188, 648, 420, 227], alt: 'An itemized decor and production schedule with element illustrations' },
] as const satisfies readonly {
  id: string; label: string; side: 'left' | 'right'; row: number;
  icon: CraftsmanIcon; crop: CraftsmanCrop; alt: string;
}[];
