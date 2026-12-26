/**
 * Takes somebody to the first field that needs another look. Fields are found by their `name`, in the
 * order of the form.
 */
export function focusFirstProblem(
  form: HTMLFormElement,
  problems: Readonly<Record<string, null | string | undefined>>
): boolean {
  const field = [...form.elements].find(
    (element): element is HTMLInputElement =>
      element instanceof HTMLInputElement && Boolean(problems[element.name])
  );

  field?.focus();

  return field !== undefined;
}
