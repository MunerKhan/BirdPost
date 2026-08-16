export const BIRDS = [
  { id: 'pigeon', name: 'Winston', species: 'Pigeon', emoji: '🕊️', speed: 80, note: 'Reliable & classic' },
  { id: 'falcon', name: 'Ember', species: 'Falcon', emoji: '🦅', speed: 160, note: 'Fastest delivery' },
  { id: 'owl', name: 'Luna', species: 'Owl', emoji: '🦉', speed: 70, note: 'Calm & steady' },
  { id: 'duck', name: 'Gerald', species: 'Duck', emoji: '🦆', speed: 45, note: 'Slow, but committed' },
] as const;

export type BirdId = (typeof BIRDS)[number]['id'];
export const birdById = (id: string) => BIRDS.find((bird) => bird.id === id) ?? BIRDS[0];
