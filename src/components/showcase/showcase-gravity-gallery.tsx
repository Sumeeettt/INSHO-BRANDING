import { useMemo, useState } from 'react';
import { GravityWall } from '../podie/uicapsule--gravity-wall/author/1/gravity-wall';
import type { Photo } from '../podie/uicapsule--gravity-wall/author/3/photos';
import '../../styles/gravity-wall-utilities.css';

const tileSizes = [
  { aspect: 1.7, heightScale: 1 },
  { aspect: 1.3, heightScale: 0.82 },
  { aspect: 1.48, heightScale: 0.92 },
  { aspect: 0.78, heightScale: 0.96 },
];

export default function ShowcaseGravityGallery({ items, media }: { items: readonly (readonly [string, string])[]; media: string }) {
  const [filter, setFilter] = useState('All');
  const categories = ['All', ...new Set(items.map(([category]) => category))];

  const photos = useMemo(() => items.map(([category, title], index): Photo => {
    const imageUrl = `${media}/portfolio-${index + 1}.jpg`;
    return {
      slug: `${media}/portfolio-${index + 1}`,
      title,
      category,
      imageUrl,
      thumbUrl: imageUrl,
      ...tileSizes[index % tileSizes.length],
    };
  }), [items, media]);

  const wallPhotos = useMemo(() => {
    const [first, ...rest] = filter === 'All' ? photos : photos.filter(photo => photo.category === filter);
    return first ? [first, ...rest] as const : null;
  }, [filter, photos]);

  return (
    <>
      <div className="detail-filters" role="group" aria-label="Filter portfolio">
        {categories.map(category => (
          <button type="button" key={category} aria-pressed={filter === category} onClick={() => setFilter(category)}>
            {category}
          </button>
        ))}
      </div>
      {wallPhotos && (
        <div className="detail-gravity-wall">
          <GravityWall photos={wallPhotos} />
        </div>
      )}
    </>
  );
}
