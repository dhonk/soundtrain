export type Category = 'interval' | 'harmony' | 'chord' | 'melody'

export interface User {
  id: number
  username: string
}

export interface Me extends User {
  has_password: boolean
}

export interface Question {
  id: number
  category: Category
  play: number[][]
  shown: number[]
  choices: string[]
  answer_length: number
  level: number
}

export interface Score {
  category: Category
  attempts: number
  correct: number
  streak: number
  best_streak: number
}

export interface AnswerResult {
  correct: boolean
  solution: number[] | string
  score: Score
}

export interface LeaderboardEntry {
  username: string
  correct: number
}

export interface RoundInput {
  category: Category
  correct: number
  total: number
}

export interface Round extends RoundInput {
  id: number
  finished_at: string
}

export interface Friends {
  friends: User[]
  incoming: User[]
  outgoing: User[]
}
