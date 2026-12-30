import { useMemo, useState } from 'react';
import Masonry from '../react-bits/masonry/Masonry';

export default function ShowcaseMasonryGallery({ items, media, title }) {
  const [filter, setFilter] = useState('All');
  const categories = ['All', ...new Set(items.map(([category]) => category))];
  const photos = useMemo(() => items.map(([category, name], index) => ({
    id: `${media}/portfolio-${index + 1}`,
    img: `${media}/portfolio-${index + 1}.jpg`,
    title: name,
    description: category,
    alt: `${name} — ${category}`,
    category,
  })), [items, media]);
  const visible = useMemo(() => filter === 'All' ? photos : photos.filter(photo => photo.category === filter), [photos, filter]);

  return (
    <div className="detail-masonry-portfolio">
      <div className="detail-portfolio-heading">
        <h2 id="portfolio-title">{title}</h2>
        <div className="detail-filters" role="group" aria-label="Filter portfolio">
          {categories.map(category => (
            <button type="button" key={category} aria-pressed={filter === category} onClick={() => setFilter(category)}>
              {category}
            </button>
          ))}
        </div>
      </div>
      <p className="visually-hidden" role="status">{visible.length} portfolio {visible.length === 1 ? 'image' : 'images'}</p>
      <div className="detail-masonry-gallery" data-filtered={filter !== 'All' || undefined}>
        <Masonry
          items={visible}
          columns={filter === 'All' ? 'auto' : 1}
          columnWidth={280}
          gap={16}
          radius={10}
          animateFrom="bottom"
          hoverEffect="zoom"
          captions="hover"
          stagger={0.02}
          bounce={0.35}
          focusOnHover
          lightbox
          draggable
        />
      </div>
    </div>
  );
}
