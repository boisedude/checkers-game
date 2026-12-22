/**
 * Turn order and unfinished games, shared by every game.
 *
 * An unfinished game is kept as its list of moves, one per opponent, and replayed
 * through the rules when the page loads again. A list the rules refuse is dropped.
 */

type Side = 1 | 2

interface Playable {
  mode: string
  status: string
  difficulty: string
  currentPlayer: Side
  moveHistory: { player: Side }[]
}

export interface SavedMoves<M> {
  starter: Side
  moves: M[]
}

/** Who made, or is about to make, the first move of this game */
export function starterOf(state: Pick<Playable, 'currentPlayer' | 'moveHistory'>): Side {
  return state.moveHistory[0]?.player ?? state.currentPlayer
}

/**
 * Who starts the next game. The player starts the first game against each opponent;
 * after a finished game the other side starts. Giving up a game changes nothing.
 */
export function nextStarter(state: Playable, difficulty: string = state.difficulty): Side {
  if (state.mode !== 'pvc' || difficulty !== state.difficulty) return 1
  const starter = starterOf(state)
  if (state.status === 'playing') return starter
  return starter === 1 ? 2 : 1
}

const keyFor = (game: string, difficulty: string) => `${game}-unfinished-${difficulty}`

export function clearSavedMoves(game: string, difficulty: string): void {
  try {
    localStorage.removeItem(keyFor(game, difficulty))
  } catch {
    // storage unavailable
  }
}

/** Call whenever the game changes: keeps an unfinished game, forgets a finished one */
export function syncSavedMoves(game: string, state: Playable): void {
  if (state.mode !== 'pvc') return
  const starter = starterOf(state)
  if (state.status !== 'playing' || (state.moveHistory.length === 0 && starter === 1)) {
    clearSavedMoves(game, state.difficulty)
    return
  }
  try {
    localStorage.setItem(keyFor(game, state.difficulty), JSON.stringify({ starter, moves: state.moveHistory }))
  } catch {
    // storage unavailable
  }
}

/** The unfinished game against this opponent, rebuilt by `replay`, or null */
export function resumeSavedMoves<M, S extends { status: string }>(
  game: string,
  difficulty: string,
  replay: (saved: SavedMoves<M>) => S
): S | null {
  try {
    const saved = JSON.parse(localStorage.getItem(keyFor(game, difficulty)) ?? 'null') as SavedMoves<M> | null
    if (!saved || !Array.isArray(saved.moves) || (saved.starter !== 1 && saved.starter !== 2)) return null
    const state = replay(saved)
    return state.status === 'playing' ? state : null
  } catch {
    return null
  }
}
