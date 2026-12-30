export const studio = [
  {
    title: 'Creative Direction',
    description: 'A compelling design vision, shaped for your story, context and experience.',
    services: ['Moodboard Development', 'Event Styling', 'Wedding Concept Boards', 'Corporate Concept Boards'],
  },
  {
    title: 'Spatial Design & Visualization',
    description: 'Immersive visual environments that bring the concept to life.',
    services: ['Space Design', 'Visualization', '3D Concept Development'],
  },
  {
    title: 'Design Documentation',
    description: 'Detailed plans, elevations and specifications for clearer execution.',
    services: ['Presentation Boards', 'Element / Specification Boards', 'Technical Sheets', 'Design Intelligence Deliverables'],
  },
  {
    title: 'Production Intelligence',
    description: 'Designs refined around practical materials, quantities and production requirements.',
    services: ['Quantity Analysis', 'Material Analysis', 'Production Information', 'Vendor Information'],
  },
];

interface PrintService {
  name: string;
  image: string;
  alt: string;
  crop?: 'menu';
}

const printImage = (name: string) => `/images/services/print/${name}.jpg`;

export const printServices: readonly PrintService[] = [
  {
    name: 'Still Invitations',
    image: printImage('still-invitations'),
    alt: 'Embossed ivory wedding invitation with blue floral details, a matching envelope and monogrammed tag',
  },
  {
    name: 'Event Identity / Monogram',
    image: printImage('event-identity-monogram'),
    alt: 'A navy A and R monogram on an embossed ivory round card with blue florals',
  },
  {
    name: 'Itinerary Design',
    image: printImage('itinerary-design'),
    alt: 'A floral wedding itinerary listing the Sangeet, Mehendi, Bhaat, Haldi and wedding celebrations',
  },
  {
    name: 'Welcome & Thank-You Cards',
    image: printImage('welcome-thank-you-cards'),
    alt: 'Matching ivory welcome and thank-you cards with blue floral borders and a navy monogram',
  },
  {
    name: 'Menu Cards',
    image: printImage('premium-invitation-collateral-systems'),
    alt: 'A monogrammed ivory menu card with blue floral details from the matching wedding stationery suite',
    crop: 'menu',
  },
  {
    name: 'Coasters',
    image: printImage('coasters'),
    alt: 'Two embossed ivory coasters with a navy monogram and blue floral decoration',
  },
  {
    name: 'Luggage Tags',
    image: printImage('luggage-tags'),
    alt: 'Personalized powder-blue and ivory luggage tags with matching floral monograms',
  },
  {
    name: 'Room Key Cards',
    image: printImage('room-key-cards'),
    alt: 'Matching floral room key cards with a monogram, key illustration and tap-to-unlock instructions',
  },
  {
    name: 'Room Itinerary',
    image: printImage('room-itinerary'),
    alt: 'A folded room itinerary with wedding timings, check-in information, front desk and dining details',
  },
  {
    name: 'Signage',
    image: printImage('signage'),
    alt: 'A monogrammed floral welcome sign on an easel directing guests into the celebration',
  },
  {
    name: 'Personalized Water Bottles',
    image: printImage('personalized-water-bottles'),
    alt: 'Two clear water bottles with personalized ivory labels, blue florals and navy monograms',
  },
  {
    name: 'Premium Invitation & Collateral Systems',
    image: printImage('premium-invitation-collateral-systems'),
    alt: 'The complete coordinated invitation and collateral suite including menu, cards, coaster, luggage tag and personalized bottles',
  },
];

export const stages = [
  ['Reference & Moodboard', 'Inspiration, palette and material direction.', 'Hydrangea, satin and textured ivory swatches'],
  ['Detailed 3D Render', 'A fully realised design for planning and alignment.', 'Rendered silver arches with cascading flowers'],
  ['Technical Drawing', 'Detailed drawings with dimensions and specifications.', 'Dimensioned front elevation of the stage'],
  ['Event Installation', 'The design, brought to life on ground.', 'Concept rendering of the installation in a ballroom'],
];

export const capabilities = [
  'Reference-image analysis', 'Decor element extraction', 'Styling sheets', 'Material specifications',
  'Technical drawings', 'Production BOQ', 'Venue layouts', 'Seating plans', '3D concepts', 'Vendor execution sheets',
];
