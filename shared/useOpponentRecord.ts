import { useCallback, useEffect, useState } from 'react';
import type { CharacterId } from './characters';

type Tally = { wins: number; losses: number };
type Record3 = Record<CharacterId, Tally>;

const empty = (): Record3 => ({
  bella: { wins: 0, losses: 0 },
  coop: { wins: 0, losses: 0 },
  bentley: { wins: 0, losses: 0 },
});

function load(key: string): Record3 {
  const record = empty();
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? '{}');
    for (const id of Object.keys(record) as CharacterId[]) {
      const { wins, losses } = stored?.[id] ?? {};
      if (Number.isInteger(wins) && wins >= 0) record[id].wins = wins;
      if (Number.isInteger(losses) && losses >= 0) record[id].losses = losses;
    }
  } catch {
    // Unreadable storage: start from zero
  }
  return record;
}

/**
 * Wins and losses against each opponent, kept in this browser. The score strip
 * puts these beside the opponent's name, so they must be that opponent's alone.
 */
export function useOpponentRecord(game: string, opponent: CharacterId) {
  const key = `${game}-opponent-record`;
  const [record, setRecord] = useState(() => load(key));

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(record));
    } catch {
      // Storage full or disabled: the record lasts for this visit
    }
  }, [key, record]);

  const addResult = useCallback(
    (result: 'win' | 'loss') =>
      setRecord(prev => {
        const tally = prev[opponent];
        return {
          ...prev,
          [opponent]: {
            wins: tally.wins + (result === 'win' ? 1 : 0),
            losses: tally.losses + (result === 'loss' ? 1 : 0),
          },
        };
      }),
    [opponent]
  );
  const resetRecord = useCallback(() => setRecord(empty()), []);

  return { ...record[opponent], addResult, resetRecord };
}
