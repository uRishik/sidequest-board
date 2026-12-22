/** True when someone asked their system for less motion. */
export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches
