import { Easing, FadeIn, FadeInUp, FadeOut } from 'react-native-reanimated'

/**
 * Motion presets, modelled on Framer's defaults: things rise a short way from below and settle on an
 * expo ease-out (cubic-bezier(0.16, 1, 0.3, 1)), with a small stagger. No bounce, no drops from above.
 */
export const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1)

/** Rise into place; pass the item's index for a 60 ms stagger. */
export const rise = (index = 0, base = 0) =>
  FadeInUp.duration(560)
    .delay(base + index * 60)
    .easing(EASE_OUT)

export const fadeIn = (delay = 0) => FadeIn.duration(320).delay(delay).easing(EASE_OUT)
export const fadeOut = FadeOut.duration(160)
