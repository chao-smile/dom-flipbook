import type { DefineComponent } from 'vue'

export interface DomFlipbookProps {
  pageWidth?: number
  pageHeight?: number
  flipDuration?: number
  zoomDuration?: number
  zooms?: number[]
  perspective?: number
  nPolygons?: number
  ambient?: number
  gloss?: number
  swipeMin?: number
  singlePage?: boolean
  forwardDirection?: 'right' | 'left'
  centering?: boolean
  startPage?: number | null
  clickToZoom?: boolean
  dragToFlip?: boolean
  wheel?: string
}

declare const DomFlipbook: DefineComponent<DomFlipbookProps>

export default DomFlipbook
export { DomFlipbook }
