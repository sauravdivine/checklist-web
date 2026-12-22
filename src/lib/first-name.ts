// "Priya Nair" → "Priya", for short texts like "Done by Priya".
export const firstName = (name: string) => name.trim().split(/\s+/)[0]
