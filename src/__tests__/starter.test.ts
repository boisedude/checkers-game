import { createInitialGameState } from '@/lib/checkersRules'

it('either side can start, with its own moves ready', () => {
  expect(createInitialGameState('pvc', 'hard').currentPlayer).toBe(1)
  const black = createInitialGameState('pvc', 'hard', 2)
  expect(black.currentPlayer).toBe(2)
  expect(black.validMoves).toHaveLength(7)
  expect(black.validMoves.every(m => black.board[m.from.row][m.from.col]?.player === 2)).toBe(true)
})
