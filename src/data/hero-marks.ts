export interface HeroMark {
  title: string;
  line: string;
  details: string[];
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export const planSize = { width: 1920, height: 719 };

export const heroMarks: HeroMark[] = [
  {
    title: 'The Brief',
    line: 'Every great event begins as something felt, not written. Bring the feeling. Insho gives it a shape.',
    details: ['Event type', 'Mood', 'Space'],
    x: 317, y: 551, rx: 121, ry: 111,
  },
  {
    title: 'Design',
    line: 'Inspiration arrives in pieces. We gather them into one direction you can stand behind.',
    details: ['Moodboards', 'Concept', 'Styling'],
    x: 599, y: 429, rx: 302, ry: 233,
  },
  {
    title: 'Visualization',
    line: "Stand in the space before anyone else does. Find what works and fix what doesn't, all before the setup begins.",
    details: ['3D views', 'Lighting'],
    x: 1052, y: 318, rx: 262, ry: 213,
  },
  {
    title: 'Approval',
    line: 'Feedback drifts through calls, chats and last-moment decisions. We gathers every word into one quiet place, where changes can settle.',
    details: ['Review', 'Sign-off', 'Change log'],
    x: 1168, y: 453, rx: 282, ry: 142,
  },
  {
    title: 'Documentation',
    line: 'Beauty is built from details. Every measure, material and quantity, set down with precision.',
    details: ['Measures', 'Materials', 'BOQ'],
    x: 1329, y: 386, rx: 222, ry: 172,
  },
  {
    title: 'Production',
    line: 'The vision is handed over, piece by piece. Each team builds its part and the event comes together.',
    details: ['Vendor briefs', 'Build packs', 'Setup'],
    x: 1636, y: 207, rx: 403, ry: 263,
  },
];

export const heroOutro = {
  title: 'Event Design Intelligence',
};
