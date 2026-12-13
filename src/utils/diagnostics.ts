// Keep provider failures visible to developers without shipping SDK error details to logs.
export function warn(...details: unknown[]) {
  // biome-ignore lint/suspicious/noConsole: React Native displays development warnings in LogBox.
  if (__DEV__) console.warn(...details);
}
