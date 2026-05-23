export function buildCurrentUserNamePatch(value: string) {
  const name = value.trim();
  const parts = name.split(/\s+/).filter((part) => part.length > 0);

  if (parts.length <= 1) {
    return {
      name,
      firstName: name,
      lastName: undefined
    };
  }

  return {
    name,
    firstName: parts.slice(0, -1).join(' '),
    lastName: parts.at(-1)
  };
}
