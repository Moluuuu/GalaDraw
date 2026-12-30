// 三个入口在此选择同一个场景。场景实现不依赖入口或控制台。
import type { SceneDefinition } from '../engine/scene'
import { silkGift } from './silk-gift/index'

export const activeScene: SceneDefinition = silkGift
