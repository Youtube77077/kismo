const dog = require('@assets/avatars/dog.jpg');
const night = require('@assets/avatars/night.jpg');
const shades = require('@assets/avatars/shades.jpg');
const blonde = require('@assets/avatars/blonde.jpg');
const hoodieGuy = require('@assets/avatars/hoodie-guy.jpg');

const byName: Record<string, number> = {
  'Marco Ruiz': shades,
  solecitymarco: shades,
  'Sofia Marin': blonde,
  sofiaarchive: blonde,
  'Jordan Okafor': hoodieGuy,
  jordanvault: hoodieGuy,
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
