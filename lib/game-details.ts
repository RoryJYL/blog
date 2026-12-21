import type { TrophyDetail } from './playstation-types'
import type { SteamAchievementDetail } from './steam-types'

export type Details = {
  trophies: TrophyDetail
  achievements: SteamAchievementDetail
}

export type GameDetail = Details[keyof Details]

// 预览和完整列表共用筛选规则，保证补齐时首屏顺序不变。
export function visibleDetails<T extends GameDetail>(
  items: T[],
  showSpoilers: boolean,
) {
  return items.filter((item) => {
    if ('trophyId' in item) {
      return (
        item.earned &&
        item.earnedDateTime &&
        (showSpoilers || !item.trophyHidden)
      )
    }
    return item.achieved && item.unlockTime && (showSpoilers || !item.hidden)
  })
}
