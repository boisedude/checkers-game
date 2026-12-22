import { renderHook, act } from '@testing-library/react'
import { useCheckersGame } from '@/hooks/useCheckersGame'
import {
  applyMove,
  computeNextGameState,
  createInitialGameState,
  getAllValidMoves,
  getValidMovesForPiece,
  resolveTap,
} from '@/lib/checkersRules'
import { saveGame } from '@/lib/gameSerialization'
import type { Board, Piece } from '@/types/checkers.types'

const emptyBoard = (): Board => Array.from({ length: 8 }, () => Array(8).fill(null))
const man = (player: 1 | 2): Piece => ({ player, type: 'regular' })
const king = (player: 1 | 2): Piece => ({ player, type: 'king' })

/** A red king at (5,2) with four black men around the square in front of it: two circular routes */
function circle(): Board {
  const board = emptyBoard()
  board[5][2] = king(1)
  for (const [r, c] of [[4, 3], [2, 3], [2, 1], [4, 1]]) board[r][c] = man(2)
  return board
}

/** A red man at (7,2) that can jump twice, ending at (3,2), by the left or the right */
function twoRoutes(): Board {
  const board = emptyBoard()
  board[7][2] = man(1)
  for (const [r, c] of [[6, 1], [4, 1], [6, 3], [4, 3]]) board[r][c] = man(2)
  board[0][7] = man(2)
  return board
}

function stateWith(board: Board) {
  const validMoves = getAllValidMoves(board, 1)
  return { ...createInitialGameState('pvc', 'easy'), board, validMoves, mustJump: true }
}

describe('jumping in a circle', () => {
  it('keeps the king when it lands where it started', () => {
    const board = circle()
    const move = getValidMovesForPiece(board, { row: 5, col: 2 }).find(m => m.jumps.length === 4)!
    expect(move.to).toEqual({ row: 5, col: 2 })
    const after = applyMove(board, move)
    expect(after[5][2]).toEqual(king(1))
    expect(after.flat().filter(Boolean)).toHaveLength(1)
  })
})

describe('resolveTap', () => {
  const moves = getValidMovesForPiece(twoRoutes(), { row: 7, col: 2 })

  it('asks for the route when two captures end on the same square', () => {
    expect(resolveTap(moves, [], { row: 3, col: 2 })).toEqual({ kind: 'ambiguous' })
  })

  it('takes the route whose landing square is tapped', () => {
    const tap = resolveTap(moves, [], { row: 5, col: 4 })
    expect(tap).toMatchObject({
      kind: 'move',
      move: { to: { row: 3, col: 2 }, jumps: [{ captured: { row: 6, col: 3 } }, {}] },
    })
  })

  it('ignores a square no move touches', () => {
    expect(resolveTap(moves, [], { row: 0, col: 1 })).toBeNull()
  })
})

describe('useCheckersGame', () => {
  beforeEach(() => localStorage.clear())

  it('plays a multi-jump by its first landing square', () => {
    saveGame(stateWith(twoRoutes()))
    const { result } = renderHook(() => useCheckersGame('easy'))
    act(() => result.current.resumeGame())
    act(() => result.current.handleSquareClick(7, 2))
    expect(result.current.isHighlighted(5, 0)).toBe(true)
    act(() => result.current.handleSquareClick(3, 2))
    expect(result.current.selectedPiece).not.toBeNull()
    act(() => result.current.handleSquareClick(5, 0))
    expect(result.current.gameState.board[3][2]?.player).toBe(1)
    expect(result.current.gameState.lastMove?.jumps).toHaveLength(2)
  })
})

describe('king captures', () => {
  it('does not credit the player when the opponent takes a king', () => {
    const board = emptyBoard()
    board[4][3] = king(1)
    board[3][2] = man(2)
    board[7][0] = man(1)
    const state = { ...stateWith(board), currentPlayer: 2 as const }
    const jump = getAllValidMoves(board, 2).find(m => m.jumps.length > 0)!
    expect(computeNextGameState(state, jump).hadKingCaptured).toBe(false)
  })
})
