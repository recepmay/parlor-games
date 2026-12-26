/**
 * Ref callback that moves focus to an element when it mounts. Use it instead of `autoFocus`, which
 * jsx-a11y flags. The page stays where it is: opening a game must not scroll past its title.
 */
export function focusOnMount(element: HTMLElement | null) {
  element?.focus({ preventScroll: true });
}
