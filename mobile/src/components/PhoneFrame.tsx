import type { PropsWithChildren } from 'react';

/** A phone needs no frame. The browser version draws one on large screens. */
export function PhoneFrame({ children }: PropsWithChildren) {
  return children;
}
