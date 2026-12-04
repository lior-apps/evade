export const SOUNDTRACKS = [
  { id: 'level-1', name: 'Level 1', source: require('../../assets/audio/soundtracks/level-1.mp3') },
  { id: 'level-2', name: 'Level 2', source: require('../../assets/audio/soundtracks/level-2.mp3') },
  { id: 'level-3', name: 'Level 3', source: require('../../assets/audio/soundtracks/level-3.mp3') },
] as const;

export type SoundtrackId = (typeof SOUNDTRACKS)[number]['id'];
export const DEFAULT_SOUNDTRACK: SoundtrackId = 'level-1';
export function getSoundtrack(id: SoundtrackId) {
  return SOUNDTRACKS.find((track) => track.id === id) ?? SOUNDTRACKS[0];
}
