import { ResultSeries, TCatchupLeader } from '../../../types/types.interface.js';

/**
 * Победитель сезона Catchup по числу побед: максимум побед по всем группам вместе.
 * При равенстве награда достаётся всем райдерам с максимальным числом побед.
 *
 * @param {ResultSeries[]} results - Победители заездов серии (rankEvent = 1).
 * @returns {TCatchupLeader[]} Райдеры с максимальным числом побед.
 */
export function getSeasonLeaderCatchup(results: ResultSeries[]): TCatchupLeader[] {
  const leaders = new Map<number, { profileData: ResultSeries['profileData']; wins: number }>();

  for (const result of results) {
    const leader = leaders.get(result.profileId);

    if (leader) {
      leader.wins++;
    } else {
      leaders.set(result.profileId, { profileData: result.profileData, wins: 1 });
    }
  }

  if (!leaders.size) {
    return [];
  }

  const maxWins = Math.max(...[...leaders.values()].map((leader) => leader.wins));

  return [...leaders.entries()]
    .filter(([, leader]) => leader.wins === maxWins)
    .map(([zwiftId, leader]) => ({
      zwiftId,
      profileData: leader.profileData,
      wins: leader.wins,
    }))
    .sort((a, b) => a.zwiftId - b.zwiftId);
}
