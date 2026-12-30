export interface CraftsmanBox { x: number; y: number; width: number; height: number }

export function routeCraftsmanConnector(center: CraftsmanBox, card: CraftsmanBox, side: 'left' | 'right' | 'bottom') {
  if (side === 'bottom') {
    const start = { x: center.x + center.width / 2, y: center.y + center.height };
    const end = { x: card.x + card.width / 2, y: card.y };
    return { start, end, path: `M${start.x},${start.y} L${end.x},${end.y}` };
  }
  const inset = Math.min(18, center.height / 4);
  const start = {
    x: side === 'left' ? center.x : center.x + center.width,
    y: Math.max(center.y + inset, Math.min(center.y + center.height - inset, card.y + card.height / 2)),
  };
  const end = { x: side === 'left' ? card.x + card.width : card.x, y: card.y + card.height / 2 };
  const middle = (start.x + end.x) / 2;
  return { start, end, path: `M${start.x},${start.y} C${middle},${start.y} ${middle},${end.y} ${end.x},${end.y}` };
}
