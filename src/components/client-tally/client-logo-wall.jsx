import LogoLoop from '../react-bits/logo-loop/LogoLoop.jsx';
import './client-logo-wall.css';

const clients = [
  { src: '/images/clients/careers.png', alt: 'Click to Careers' },
  { src: '/images/clients/pint.png', alt: 'Pint' },
  { src: '/images/clients/violet.png', alt: 'Violet & Petals' },
  { src: '/images/clients/arvind.png', alt: 'Arvind SmartSpaces' },
  { src: '/images/clients/thera.png', alt: 'Theara' },
  { src: '/images/clients/profunda.png', alt: 'Profunda Consulting' },
];

const rows = [32, 39, 29, 36, 31].map((speed, index) => {
  const start = index % clients.length;
  const logos = [...clients.slice(start), ...clients.slice(0, start)];

  return {
    speed,
    direction: index % 2 === 0 ? 'left' : 'right',
    logos,
  };
});

export default function ClientLogoWall() {
  return (
    <div className="client-logo-wall">
      {rows.map(({ speed, direction, logos }, index) => (
        <div className="client-logo-wall__row" key={speed} aria-hidden={index > 0 ? true : undefined}>
          <LogoLoop
            logos={logos}
            speed={0}
            direction={direction}
            logoHeight={56}
            gap={24}
            fadeOutWidth={0.065}
            pauseOnHover={false}
            scaleOnHover
            draggable={false}
            intro={false}
            ariaLabel="Client logos"
          />
        </div>
      ))}
    </div>
  );
}
