// Twilight definitions used by the Moonsighting Committee Isha calculation

// Shafaq selects the twilight appearance that determines Isha - Ref: docs/knowledge/isha.md:17
export const Shafaq = {
  // General combines Ahmer and Abyad
  General: 'general',

  // Ahmer is the red glow used by Shafi, Maliki, and Hanbali madhabs
  Ahmer: 'ahmer',

  // Abyad is the white glow used by the Hanafi madhab
  Abyad: 'abyad',
} as const;
