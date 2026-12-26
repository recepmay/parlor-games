export const readFlag = (key: string): boolean => {
  try {
    return window.localStorage.getItem(key) === 'yes';
  } catch {
    return false;
  }
};

export const writeFlag = (key: string, value: boolean) => {
  try {
    window.localStorage.setItem(key, value ? 'yes' : 'no');
  } catch {
    // Private mode: the choice only lasts for this visit.
  }
};
