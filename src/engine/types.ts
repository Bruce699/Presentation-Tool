import type { ComponentType } from 'react'
import type { TargetAndTransition, Transition } from 'motion/react'

export interface SceneProps {
  /** Id of the scene being shown; lets one component serve every scene in a group. */
  sceneId: string
  /** Current build step inside this scene, 0-based. The arrow keys advance it. */
  step: number
  /** True when rendered as a small preview in the scene navigator. */
  thumbnail?: boolean
}

export interface SceneTransition {
  initial?: TargetAndTransition
  animate?: TargetAndTransition
  exit?: TargetAndTransition
  transition?: Transition
}

export interface SceneDef {
  id: string
  title: string
  /** Number of clicks this scene consumes before moving on. Defaults to 1. */
  steps?: number
  component: ComponentType<SceneProps>
  /**
   * Consecutive scenes with the same group share one mounted component, so moving
   * between them animates inside it instead of cross-fading whole scenes.
   */
  group?: string
  /** Override how this scene enters / leaves. */
  transition?: SceneTransition
}

export interface Presentation {
  slug: string
  title: string
  showNextButton?: boolean
  fullBleed?: boolean
  scenes: SceneDef[]
}
