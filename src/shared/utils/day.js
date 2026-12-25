// A day starts at 2 a.m.: late enough for the azkar before sleep, early enough for Fajr in a northern summer.
const DAY_START_HOUR = 2

const keyOf = (date) => date.toLocaleDateString('en-CA')

export function dayKey(date = new Date()) {
  const shifted = new Date(date)
  shifted.setHours(shifted.getHours() - DAY_START_HOUR)
  return keyOf(shifted)
}

// Noon, so a clock change never moves it to another day.
export const dateOfDay = (day) => new Date(`${day}T12:00:00`)

export function shiftDay(day, days) {
  const date = dateOfDay(day)
  date.setDate(date.getDate() + days)
  return keyOf(date)
}

// "HH:MM" on that day; the hours before it starts fall at its end.
export function timeOfDay(day, time) {
  const [hours, minutes] = time.split(':').map(Number)
  const date = dateOfDay(day)
  date.setHours(hours < DAY_START_HOUR ? hours + 24 : hours, minutes)
  return date
}
