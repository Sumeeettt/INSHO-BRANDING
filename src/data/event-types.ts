export interface EventType {
  slug: string;
  name: string;
  title: [string, string];
  body: string;
  line: string;
  modelUrl?: string;
  image: {
    base: string;
    width: number;
    height: number;
    alt: string;
    brief: string;
    stand: { width: number; centre: number };
  };
}

export const eventTypesLabel = 'One vision, every event';
export const eventTypesNote = {
  title: 'From the studio',
  text: 'Every event we design begins with a conversation, not a package. Your vision leads; we give it shape.',
};

export const eventTypes: EventType[] = [
  {
    slug: 'wedding',
    name: 'Wedding',
    title: ['Weddings,', 'held with grace.'],
    body: 'The vows, the first dance, the long table of family, each one a moment you’ll hold onto. We design the room you hold it in.',
    line: 'Every moment, cherished',
    image: { base: '/images/home/events/wedding', width: 399, height: 580, alt: 'Frosted pale blue arch panels in thin silver frames, with cascades of white and sky-blue roses and hydrangeas on a round platform.', brief: 'Pale blue panel backdrop with blue and white flowers', stand: { width: 1, centre: 0.5 } },
  },
  {
    slug: 'corporate',
    name: 'Corporate',
    title: ['Corporate,', 'worth the toast.'],
    body: 'Launches, offsites, award nights and galas, each one a moment a team will raise a glass to. We design the room they raise it in.',
    line: 'Every milestone, marked',
    image: { base: '/images/home/events/corporate', width: 456, height: 580, alt: 'A sky-blue folded-petal award on a twisting silver stem, engraved insho, on a glowing plinth beside white fluted columns and blue spheres.', brief: 'Blue and silver award on a glowing plinth', stand: { width: 0.998, centre: 0.5 } },
  },
  {
    slug: 'conference',
    name: 'Conference',
    title: ['Conferences,', 'where ideas meet.'],
    body: 'Summits, panels and breakout circles, each one a moment a room leans in to listen. We design the room they lean in.',
    line: 'Every voice, carried',
    image: { base: '/images/home/events/conference', width: 390, height: 580, alt: 'A fluted sky-blue lectern engraved insho before three tall staggered blue fins, with two white lounge chairs and a side table.', brief: 'Blue keynote stage with lectern and lounge chairs', stand: { width: 0.997, centre: 0.5 } },
  },
  {
    slug: 'hospitality',
    name: 'Hospitality',
    title: ['Hospitality,', 'warmth by design.'],
    body: 'Grand lobbies, quiet suites and tables set just so, each one a moment a guest decides to return. We design the room they return to.',
    line: 'Every arrival, an occasion',
    image: { base: '/images/home/events/hospitality', width: 372, height: 580, alt: 'A tall white ribbon spiralling up from a silver platform, ice blue on its inner face and edged with a soft line of light, holding four small shelves with succulents, a white donut vase, a reed diffuser and a pilea plant.', brief: 'White spiral shelf with plants and a vase', stand: { width: 0.998, centre: 0.5 } },
  },
  {
    slug: 'venue',
    name: 'Venue',
    title: ['Venues,', 'set for anything.'],
    body: 'Every space holds a hundred possible nights. We design the one it was waiting for, and show it before the doors open.',
    line: 'Every space, reimagined',
    image: { base: '/images/home/events/venue', width: 390, height: 580, alt: 'Sheer sky-blue drapes on a tall spiralling silver ribbon strung with lights and bulbs, over a blue velvet sofa, stone table and white pouf.', brief: 'Draped ribbon canopy over a lounge', stand: { width: 0.999, centre: 0.5 } },
  },
];

export const eventCarouselOrder = ['wedding', 'corporate', 'conference', 'hospitality', 'venue'];
