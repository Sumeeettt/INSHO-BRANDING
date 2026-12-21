const source = { width: 1670, height: 941 };

const portalEllipse = { cx: 826.8, cy: 407.7, rx: 310.5, ry: 319.6, rotation: 49.57 };

const portalContact = { cx: 832, cy: 750, width: 230, height: 30 };

export const portalImage = {
  src: '/images/about/close-portal.webp',
  width: 1600,
  height: 902,
  alt: 'A white stone ring with a thin gold inner edge and white lilies and roses, standing on a slate-blue grass island in white clouds.',
};

const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

export const portalBox = {
  left: pct(portalEllipse.cx, source.width),
  top: pct(portalEllipse.cy, source.height),
  width: pct(portalEllipse.rx * 2, source.width),
  height: pct(portalEllipse.ry * 2, source.height),
  rotation: `${portalEllipse.rotation}deg`,
};

export const contactBox = {
  left: pct(portalContact.cx, source.width),
  top: pct(portalContact.cy, source.height),
  width: pct(portalContact.width, source.width),
  height: pct(portalContact.height, source.height),
};

export const ringTop = pct(60, source.height);
