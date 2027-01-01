// One source for the menu, project details and scene.
export const links: { github: string; linkedin: string; email: string; resume?: string } = {
  email: 'thadd095@uottawa.ca',
  github: 'https://github.com/Wriskyzeus',
  linkedin: 'https://www.linkedin.com/in/toufic-haddad-201681428/',
}

export const projects = [
  {
    id: 'rover', name: 'SEEKR', status: 'In development · Robotics',
    summary: 'A two-wheel robot designed to find a selected object inside a taped boundary.',
    detail: 'I’m working on the ESP32 side of the design. It handles wheel speed, encoder feedback and boundary detection. The Raspberry Pi handles the camera and search decisions. The hardware still needs bench testing.',
    repo: 'SEEKR',
  },
  {
    id: 'cards', name: 'Poker Bot', status: 'November 2026 · 4th of 24 teams',
    summary: 'UO-Monte is a Python poker agent built for the IEEE uOttawa × LARUS hackathon.',
    detail: 'Our bot had two seconds to choose each move. I built and iterated on the decision logic while my teammate tested it against other strategies. We used Monte Carlo simulation to estimate how often a hand would win.',
    repo: 'poker-bot-hackathon',
  },
  {
    id: 'atom', name: 'IBM Quantum', status: 'Qiskit Fall Fest 2026 · uOttawa',
    summary: 'Our team investigated how to reduce measurement errors on an IBM quantum processor.',
    detail: 'We simulated a 12-spin system. Across three hardware runs, exponential zero-noise extrapolation reduced the mean absolute error by a factor of 3.8 to 5.0 in this experiment.',
    repo: 'Qiskit-Fall-Fest-2026-uOttawa-UO-Qubit',
  },
] as const

export type ProjectId = typeof projects[number]['id']
export type ItemId = ProjectId | 'laptop' | 'book'
export const carousel: ProjectId[] = ['cards', 'rover', 'atom']
export function neighbour(id: ProjectId, step: number) {
  return carousel[(carousel.indexOf(id) + step + carousel.length) % carousel.length]
}

export type Controls = {
  current: ProjectId | null
  blocked: boolean
  ready: (mounted: boolean) => void
  choose: (id: ProjectId | null) => void
  details: (page: ProjectId | 'time' | 'about') => void
}
