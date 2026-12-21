export interface Enable {
  name: string;
  line: string;
}

export const enablesLabel = 'What Insho enables';

export const enables: Enable[] = [
  { name: 'Moodboards', line: 'Mood, palette and material, gathered into one clear story.' },
  { name: 'Design Direction', line: 'A defined point of view that guides every decision after it.' },
  { name: 'Event Styling', line: 'Tablescapes, florals and detailing, composed for the moment.' },
  { name: 'Space Design', line: 'Layouts planned around how people arrive, move and gather.' },
  { name: 'Production Docs', line: 'Drawings and run-sheets your vendors can build straight from.' },
  { name: 'BOQ & Materials', line: 'Quantities, finishes and costs, itemised line by line.' },
  { name: 'Specification Boards', line: 'Every finish, fixture and dimension, called out exactly.' },
  { name: 'Print Suites', line: 'Stationery and signage, resolved to the last detail.' },
];
