const ADJECTIVES = [
  'Swift',
  'Clever',
  'Brave',
  'Sunny',
  'Quiet',
  'Lucky',
  'Bold',
  'Merry',
] as const;

const ANIMALS = ['Llama', 'Otter', 'Falcon', 'Panda', 'Fox', 'Heron', 'Newt', 'Lynx'] as const;

/** A friendly name for somebody who did not type one, for example "Swift Llama". */
export function createNickname(random: () => number = Math.random): string {
  const adjective = ADJECTIVES[Math.floor(random() * ADJECTIVES.length)];
  const animal = ANIMALS[Math.floor(random() * ANIMALS.length)];

  return `${adjective} ${animal}`;
}
