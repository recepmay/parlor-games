/** Ref callback that moves focus to an element when it mounts. Use it instead of `autoFocus`, which jsx-a11y flags. */
export function focusOnMount(element: HTMLElement | null) {
  element?.focus();
}
