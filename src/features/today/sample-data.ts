// Made-up data from the design, so the placeholders show how the app will look.
// Nothing here is real. Delete each part when the backend has it (BACKLOG.md B5, B14, B21).

export const SAMPLE_UNREAD = 2
export const SAMPLE_TICKED_TODAY = 6
export const SAMPLE_SHARED_LISTS = 3

// `colour` is the avatar colour, the same for one person everywhere.
const PRIYA = { name: "Priya", colour: 1 }
const RAHUL = { name: "Rahul", colour: 2 }
const MEERA = { name: "Meera", colour: 3 }
const ANITA = { name: "Anita", colour: 0 }

export const SAMPLE_PEOPLE = [PRIYA, RAHUL, MEERA, ANITA]

export const SAMPLE_ACTIVITY = [
  { person: PRIYA, text: 'ticked "Book beach-side hotel"', detail: "Goa trip packing · 2 min ago", tile: "bg-tile-lavender" },
  { person: RAHUL, text: 'shared "Home repairs" with you', detail: "1 hour ago", tile: "bg-tile-blue" },
  { person: MEERA, text: 'finished "Office desk setup"', detail: "3 hours ago", tile: "bg-tile-mint" },
  { person: PRIYA, text: 'added "Pick up cake"', detail: "Birthday party · Yesterday", tile: "bg-muted" },
  { person: RAHUL, text: 'added "Print train tickets"', detail: "Goa trip packing · Yesterday", tile: "bg-muted" },
]
