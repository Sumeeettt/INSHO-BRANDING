import FocusPullCarousel from '../podie/kedhareswer--focus-pull-carousel/components/ui/focus-pull-carousel';
import ReelPlayer from './reel-player';

const reelDirectory = '/images/showcase/reels';

export default function ShowcaseReels({ clips, title, media, items = [] }: {
  clips?: string[];
  title: string;
  media?: string;
  items?: readonly (readonly [string, string])[];
}) {
  const slides = clips ? clips.map((clip, index) => ({
    image: `${reelDirectory}/${clip}.jpg`,
    video: `${reelDirectory}/${clip}.mp4`,
    title: `Reel ${index + 1}`,
  })) : [
    { image: `${media}/cover.jpg`, video: `${media}/video.mp4`, title: `${title} reel` },
    ...items.map(([, name], index) => ({ image: `${media}/portfolio-${index + 1}.jpg`, title: name })),
  ];

  return (
    <div className="detail-reels">
      <FocusPullCarousel
        slides={slides}
        ariaLabel={`${title} reels`}
        className="detail-reel-carousel"
        aspect="9 / 16"
        height="auto"
        cardWidth="min(64cqw, 39svh, 22rem)"
        autoplay={0}
        background="transparent"
        ink="var(--color-deep)"
        loop
        autoplayVideo
        renderVideo={video => <ReelPlayer {...video} />}
        style={{ "--fp-radius": "0.85rem" } as React.CSSProperties}
      />
    </div>
  );
}
