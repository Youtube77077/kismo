const dog = require('@assets/avatars/dog.jpg');
const night = require('@assets/avatars/night.jpg');

const byName: Record<string, number> = {
  'Niko Berg': dog,
  nikokicks: dog,
  'Olu Adeyemi': night,
  oluspins: night,
  kai_r: dog,
  'noor.collects': night,
};

export function avatarFor(name: string): number | undefined {
  return byName[name.trim()];
}
