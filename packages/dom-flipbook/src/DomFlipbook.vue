<script>
import {
  Comment,
  Fragment,
  Text,
  cloneVNode,
  defineComponent,
  nextTick
} from 'vue'
import { identity, multiply, perspective, rotateY, toString, translate, translate3d } from 'rematrix'

class Matrix {
  constructor(arg) {
    if (arg) {
      if (arg.m) {
        this.m = [...arg.m]
      } else {
        this.m = [...arg]
      }
    } else {
      this.m = identity()
    }
  }

  clone() {
    return new Matrix(this)
  }

  multiply(m) {
    this.m = multiply(this.m, m)
    return this.m
  }

  perspective(d) {
    return this.multiply(perspective(d))
  }

  transformX(x) {
    return (x * this.m[0] + this.m[12]) / (x * this.m[3] + this.m[15])
  }

  translate(x, y) {
    return this.multiply(translate(x, y))
  }

  translate3d(x, y, z) {
    return this.multiply(translate3d(x, y, z))
  }

  rotateY(deg) {
    return this.multiply(rotateY(deg))
  }

  toString() {
    return toString(this.m)
  }
}

const easeIn = (x) => x ** 2
const easeOut = (x) => 1 - easeIn(1 - x)
const easeInOut = (x) => (x < 0.5 ? easeIn(x * 2) / 2 : 0.5 + easeOut((x - 0.5) * 2) / 2)

const RenderPageNode = defineComponent({
  name: 'RenderPageNode',
  props: {
    node: {
      type: Object,
      default: null
    }
  },
  render() {
    return this.node ? cloneVNode(this.node) : null
  }
})

const flattenPages = (nodes, output = []) => {
  for (const node of nodes || []) {
    if (!node) {
      continue
    }
    if (node.type === Comment) {
      continue
    }
    if (node.type === Text) {
      if (typeof node.children === 'string' && node.children.trim()) {
        output.push(node)
      }
      continue
    }
    if (node.type === Fragment) {
      flattenPages(node.children || [], output)
      continue
    }
    output.push(node)
  }
  return output
}

export default defineComponent({
  name: 'DomFlipbook',
  components: {
    RenderPageNode
  },
  props: {
    pageWidth: {
      type: Number,
      default: 960
    },
    pageHeight: {
      type: Number,
      default: 600
    },
    flipDuration: {
      type: Number,
      default: 1000
    },
    zoomDuration: {
      type: Number,
      default: 500
    },
    zooms: {
      type: Array,
      default: () => [1, 2, 4]
    },
    perspective: {
      type: Number,
      default: 2400
    },
    nPolygons: {
      type: Number,
      default: 10
    },
    ambient: {
      type: Number,
      default: 0.4
    },
    gloss: {
      type: Number,
      default: 0.6
    },
    swipeMin: {
      type: Number,
      default: 3
    },
    singlePage: {
      type: Boolean,
      default: false
    },
    forwardDirection: {
      type: String,
      default: 'right',
      validator: (val) => val === 'right' || val === 'left'
    },
    centering: {
      type: Boolean,
      default: true
    },
    startPage: {
      type: Number,
      default: null
    },
    clickToZoom: {
      type: Boolean,
      default: true
    },
    dragToFlip: {
      type: Boolean,
      default: true
    },
    wheel: {
      type: String,
      default: 'scroll'
    }
  },
  emits: [
    'flip-left-start',
    'flip-left-end',
    'flip-right-start',
    'flip-right-end',
    'zoom-start',
    'zoom-end'
  ],
  data() {
    return {
      viewWidth: 0,
      viewHeight: 0,
      displayedPages: 1,
      currentPage: 0,
      firstPage: 0,
      secondPage: 1,
      zoomIndex: 0,
      zoom: 1,
      zooming: false,
      touchStartX: null,
      touchStartY: null,
      maxMove: 0,
      activeCursor: null,
      hasTouchEvents: false,
      hasPointerEvents: false,
      minX: 2e308,
      maxX: -2e308,
      flip: {
        progress: 0,
        direction: null,
        frontPage: null,
        backPage: null,
        auto: false,
        opacity: 1
      },
      currentCenterOffset: null,
      animatingCenter: false,
      startScrollLeft: 0,
      startScrollTop: 0,
      scrollLeft: 0,
      scrollTop: 0
    }
  },
  computed: {
    pageNodes() {
      return flattenPages(this.$slots.pages ? this.$slots.pages() : [])
    },
    hasPages() {
      return this.pageNodes.length > 0
    },
    numPages() {
      return this.pageNodes.length
    },
    page() {
      return this.numPages ? this.currentPage + 1 : 0
    },
    zooms_() {
      return this.zooms?.length ? this.zooms : [1]
    },
    canGoForward() {
      return this.hasPages && !this.flip.direction && this.currentPage < this.numPages - this.displayedPages
    },
    canGoBack() {
      return this.hasPages && !this.flip.direction && this.currentPage >= this.displayedPages
    },
    canFlipLeft() {
      return this.forwardDirection === 'left' ? this.canGoForward : this.canGoBack
    },
    canFlipRight() {
      return this.forwardDirection === 'right' ? this.canGoForward : this.canGoBack
    },
    canZoomIn() {
      return !this.zooming && this.zoomIndex < this.zooms_.length - 1
    },
    canZoomOut() {
      return !this.zooming && this.zoomIndex > 0
    },
    leftPage() {
      if (this.forwardDirection === 'right' || this.displayedPages === 1) {
        return this.firstPage
      }
      return this.secondPage
    },
    rightPage() {
      if (this.forwardDirection === 'left') {
        return this.firstPage
      }
      return this.secondPage
    },
    showLeftPage() {
      return this.pageExists(this.leftPage)
    },
    showRightPage() {
      return this.displayedPages === 2 && this.pageExists(this.rightPage)
    },
    cursor() {
      if (this.activeCursor) {
        return this.activeCursor
      }
      if (this.clickToZoom && this.canZoomIn) {
        return 'zoom-in'
      }
      if (this.clickToZoom && this.canZoomOut) {
        return 'zoom-out'
      }
      if (this.dragToFlip) {
        return 'grab'
      }
      return 'auto'
    },
    pageScale() {
      if (!this.pageWidth || !this.pageHeight || !this.viewWidth || !this.viewHeight) {
        return 1
      }
      const vw = this.viewWidth / this.displayedPages
      const xScale = vw / this.pageWidth
      const yScale = this.viewHeight / this.pageHeight
      const scale = xScale < yScale ? xScale : yScale
      return scale < 1 ? scale : 1
    },
    displayWidth() {
      return Math.round(this.pageWidth * this.pageScale)
    },
    displayHeight() {
      return Math.round(this.pageHeight * this.pageScale)
    },
    xMargin() {
      return (this.viewWidth - this.displayWidth * this.displayedPages) / 2
    },
    yMargin() {
      return (this.viewHeight - this.displayHeight) / 2
    },
    polygonWidth() {
      const width = Math.ceil(this.displayWidth / this.nPolygons + 1 / this.zoom)
      return `${width}px`
    },
    polygonHeight() {
      return `${this.displayHeight}px`
    },
    polygonExactWidth() {
      return this.displayWidth / this.nPolygons
    },
    polygonArray() {
      return this.makePolygonArray('front').concat(this.makePolygonArray('back'))
    },
    boundingLeft() {
      if (this.displayedPages === 1) {
        return this.xMargin
      }
      return this.minX < this.xMargin ? this.minX : this.xMargin
    },
    boundingRight() {
      if (this.displayedPages === 1) {
        return this.viewWidth - this.xMargin
      }
      const right = this.viewWidth - this.xMargin
      return this.maxX > right ? this.maxX : right
    },
    centerOffset() {
      const offset = this.centering
        ? Math.round(this.viewWidth / 2 - (this.boundingLeft + this.boundingRight) / 2)
        : 0
      if (this.currentCenterOffset === null && this.hasPages) {
        this.currentCenterOffset = offset
      }
      return offset
    },
    centerOffsetSmoothed() {
      return Math.round(this.currentCenterOffset || 0)
    },
    dragToScroll() {
      return !this.hasTouchEvents
    },
    scrollLeftMin() {
      const width = (this.boundingRight - this.boundingLeft) * this.zoom
      if (width < this.viewWidth) {
        return (this.boundingLeft + this.centerOffsetSmoothed) * this.zoom - (this.viewWidth - width) / 2
      }
      return (this.boundingLeft + this.centerOffsetSmoothed) * this.zoom
    },
    scrollLeftMax() {
      const width = (this.boundingRight - this.boundingLeft) * this.zoom
      if (width < this.viewWidth) {
        return (this.boundingLeft + this.centerOffsetSmoothed) * this.zoom - (this.viewWidth - width) / 2
      }
      return (this.boundingRight + this.centerOffsetSmoothed) * this.zoom - this.viewWidth
    },
    scrollTopMin() {
      const height = this.displayHeight * this.zoom
      if (height < this.viewHeight) {
        return this.yMargin * this.zoom - (this.viewHeight - height) / 2
      }
      return this.yMargin * this.zoom
    },
    scrollTopMax() {
      const height = this.displayHeight * this.zoom
      if (height < this.viewHeight) {
        return this.yMargin * this.zoom - (this.viewHeight - height) / 2
      }
      return (this.yMargin + this.displayHeight) * this.zoom - this.viewHeight
    },
    scrollLeftLimited() {
      return Math.min(this.scrollLeftMax, Math.max(this.scrollLeftMin, this.scrollLeft))
    },
    scrollTopLimited() {
      return Math.min(this.scrollTopMax, Math.max(this.scrollTopMin, this.scrollTop))
    }
  },
  mounted() {
    window.addEventListener('resize', this.onResize, { passive: true })
    this.zoom = this.zooms_[0]
    nextTick(() => {
      this.onResize()
      this.goToPage(this.startPage)
    })
  },
  beforeUnmount() {
    window.removeEventListener('resize', this.onResize, { passive: true })
  },
  methods: {
    pageExists(index) {
      return Number.isInteger(index) && index >= 0 && index < this.numPages
    },
    getPageNode(index) {
      return this.pageExists(index) ? this.pageNodes[index] : null
    },
    onResize() {
      const viewport = this.$refs.viewport
      if (!viewport) {
        return
      }
      this.viewWidth = viewport.clientWidth
      this.viewHeight = viewport.clientHeight
      this.displayedPages = this.viewWidth > this.viewHeight && !this.singlePage ? 2 : 1
      this.clampCurrentPage()
      this.minX = 2e308
      this.maxX = -2e308
    },
    clampCurrentPage() {
      if (!this.hasPages) {
        this.currentPage = 0
        this.firstPage = 0
        this.secondPage = 1
        return
      }
      const maxStart = Math.max(0, this.numPages - this.displayedPages)
      let nextPage = Math.min(maxStart, Math.max(0, this.currentPage))
      if (this.displayedPages === 2) {
        nextPage &= ~1
      }
      this.currentPage = nextPage
      this.firstPage = nextPage
      this.secondPage = nextPage + 1
    },
    wholePageStyle(left) {
      return {
        width: `${this.displayWidth}px`,
        height: `${this.displayHeight}px`,
        left: `${left}px`,
        top: `${this.yMargin}px`
      }
    },
    polygonShellStyle(polygon) {
      return {
        width: this.polygonWidth,
        height: this.polygonHeight,
        transform: polygon.transform,
        zIndex: polygon.zIndex
      }
    },
    polygonPageStyle(polygon) {
      return {
        width: `${this.displayWidth}px`,
        height: `${this.displayHeight}px`,
        transform: `translateX(-${polygon.offsetX}px)`
      }
    },
    flipLeft() {
      if (this.canFlipLeft) {
        this.flipStart('left', true)
      }
    },
    flipRight() {
      if (this.canFlipRight) {
        this.flipStart('right', true)
      }
    },
    makePolygonArray(face) {
      if (!this.flip.direction || !this.displayWidth) {
        return []
      }

      let progress = this.flip.progress
      let direction = this.flip.direction
      if (this.displayedPages === 1 && direction !== this.forwardDirection) {
        progress = 1 - progress
        direction = this.forwardDirection
      }

      this.flip.opacity = this.displayedPages === 1 && progress > 0.7 ? 1 - (progress - 0.7) / 0.3 : 1

      const pageIndex = face === 'front' ? this.flip.frontPage : this.flip.backPage
      const polygonWidth = this.displayWidth / this.nPolygons
      let pageX = this.xMargin
      let originRight = false

      if (this.displayedPages === 1) {
        if (this.forwardDirection === 'right') {
          if (face === 'back') {
            originRight = true
            pageX = this.xMargin - this.displayWidth
          }
        } else if (direction === 'left') {
          if (face === 'back') {
            pageX = this.displayWidth - this.xMargin
          } else {
            originRight = true
          }
        } else if (face === 'front') {
          pageX = this.displayWidth - this.xMargin
        } else {
          originRight = true
        }
      } else if (direction === 'left') {
        if (face === 'back') {
          pageX = this.viewWidth / 2
        } else {
          originRight = true
        }
      } else if (face === 'front') {
        pageX = this.viewWidth / 2
      } else {
        originRight = true
      }

      const pageMatrix = new Matrix()
      pageMatrix.translate(this.viewWidth / 2)
      pageMatrix.perspective(this.perspective)
      pageMatrix.translate(-this.viewWidth / 2)
      pageMatrix.translate(pageX, this.yMargin)

      let pageRotation = progress > 0.5 ? -(progress - 0.5) * 360 : 0
      if (direction === 'left') {
        pageRotation = -pageRotation
      }
      if (face === 'back') {
        pageRotation += 180
      }
      if (pageRotation) {
        if (originRight) {
          pageMatrix.translate(this.displayWidth)
        }
        pageMatrix.rotateY(pageRotation)
        if (originRight) {
          pageMatrix.translate(-this.displayWidth)
        }
      }

      let theta = progress < 0.5 ? progress * 2 * Math.PI : (1 - (progress - 0.5) * 2) * Math.PI
      if (theta === 0) {
        theta = 1e-9
      }

      const radius = this.displayWidth / theta
      let radian = 0
      const dRadian = theta / this.nPolygons
      let rotate = (dRadian / 2 / Math.PI) * 180
      let dRotate = (dRadian / Math.PI) * 180
      if (originRight) {
        rotate = -(theta / Math.PI) * 180 + dRotate / 2
      }
      if (face === 'back') {
        rotate = -rotate
        dRotate = -dRotate
      }

      this.minX = 2e308
      this.maxX = -2e308

      const polygons = []
      for (let index = 0; index < this.nPolygons; index += 1) {
        const m = pageMatrix.clone()
        const rad = originRight ? theta - radian : radian
        let x = Math.sin(rad) * radius
        if (originRight) {
          x = this.displayWidth - x
        }
        let z = (1 - Math.cos(rad)) * radius
        if (face === 'back') {
          z = -z
        }
        m.translate3d(x, 0, z)
        m.rotateY(-rotate)
        const x0 = m.transformX(0)
        const x1 = m.transformX(polygonWidth)
        this.maxX = Math.max(this.maxX, x0, x1)
        this.minX = Math.min(this.minX, x0, x1)
        const lighting = this.computeLighting(pageRotation - rotate, dRotate)
        polygons.push({
          key: `${face}-${pageIndex ?? 'blank'}-${index}`,
          pageIndex,
          lighting,
          transform: m.toString(),
          zIndex: Math.abs(Math.round(z)),
          offsetX: index * this.polygonExactWidth
        })
        radian += dRadian
        rotate += dRotate
      }
      return polygons
    },
    computeLighting(rot, dRotate) {
      const gradients = []
      const lightingPoints = [-0.5, -0.25, 0, 0.25, 0.5]

      if (this.ambient < 1) {
        const blackness = 1 - this.ambient
        const diffuse = lightingPoints.map((delta) => (1 - Math.cos((rot - dRotate * delta) / 180 * Math.PI)) * blackness)
        gradients.push(`linear-gradient(to right,
          rgba(0, 0, 0, ${diffuse[0]}),
          rgba(0, 0, 0, ${diffuse[1]}) 25%,
          rgba(0, 0, 0, ${diffuse[2]}) 50%,
          rgba(0, 0, 0, ${diffuse[3]}) 75%,
          rgba(0, 0, 0, ${diffuse[4]}))`)
      }

      if (this.gloss > 0) {
        const deg = 30
        const pow = 200
        const specular = lightingPoints.map((delta) => {
          const left = Math.cos((rot + deg - dRotate * delta) / 180 * Math.PI)
          const right = Math.cos((rot - deg - dRotate * delta) / 180 * Math.PI)
          return Math.max(left ** pow, right ** pow)
        })
        gradients.push(`linear-gradient(to right,
          rgba(255, 255, 255, ${specular[0] * this.gloss}),
          rgba(255, 255, 255, ${specular[1] * this.gloss}) 25%,
          rgba(255, 255, 255, ${specular[2] * this.gloss}) 50%,
          rgba(255, 255, 255, ${specular[3] * this.gloss}) 75%,
          rgba(255, 255, 255, ${specular[4] * this.gloss}))`)
      }

      return gradients.join(',')
    },
    flipStart(direction, auto) {
      if (direction !== this.forwardDirection) {
        if (this.displayedPages === 1) {
          this.flip.frontPage = this.currentPage - 1
          this.flip.backPage = null
        } else {
          this.flip.frontPage = this.firstPage
          this.flip.backPage = this.currentPage - this.displayedPages + 1
        }
      } else if (this.displayedPages === 1) {
        this.flip.frontPage = this.currentPage
        this.flip.backPage = null
      } else {
        this.flip.frontPage = this.secondPage
        this.flip.backPage = this.currentPage + this.displayedPages
      }

      this.flip.direction = direction
      this.flip.progress = 0

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (this.flip.direction !== this.forwardDirection) {
            if (this.displayedPages === 2) {
              this.firstPage = this.currentPage - this.displayedPages
            }
          } else if (this.displayedPages === 1) {
            this.firstPage = this.currentPage + this.displayedPages
          } else {
            this.secondPage = this.currentPage + 1 + this.displayedPages
          }
          if (auto) {
            this.flipAuto(true)
          }
        })
      })
    },
    flipAuto(ease) {
      const t0 = Date.now()
      const duration = this.flipDuration * (1 - this.flip.progress)
      const startRatio = this.flip.progress
      this.flip.auto = true
      this.$emit(`flip-${this.flip.direction}-start`, this.page)

      const animate = () => {
        requestAnimationFrame(() => {
          const elapsed = Date.now() - t0
          let ratio = startRatio + elapsed / duration
          if (ratio > 1) {
            ratio = 1
          }
          this.flip.progress = ease ? easeInOut(ratio) : ratio
          if (ratio < 1) {
            animate()
            return
          }

          if (this.flip.direction !== this.forwardDirection) {
            this.currentPage -= this.displayedPages
          } else {
            this.currentPage += this.displayedPages
          }
          this.$emit(`flip-${this.flip.direction}-end`, this.page)
          this.flip.direction = null
          this.flip.auto = false
          this.minX = 2e308
          this.maxX = -2e308
        })
      }

      animate()
    },
    flipRevert() {
      const t0 = Date.now()
      const duration = this.flipDuration * this.flip.progress
      const startRatio = this.flip.progress
      this.flip.auto = true

      const animate = () => {
        requestAnimationFrame(() => {
          const elapsed = Date.now() - t0
          let ratio = startRatio - (startRatio * elapsed) / duration
          if (ratio < 0 || !Number.isFinite(ratio)) {
            ratio = 0
          }
          this.flip.progress = ratio
          if (ratio > 0) {
            animate()
            return
          }

          this.firstPage = this.currentPage
          this.secondPage = this.currentPage + 1
          this.flip.direction = null
          this.flip.auto = false
          this.minX = 2e308
          this.maxX = -2e308
        })
      }

      animate()
    },
    zoomIn(zoomAt = null) {
      if (!this.canZoomIn) {
        return
      }
      this.zoomIndex += 1
      this.zoomTo(this.zooms_[this.zoomIndex], zoomAt)
    },
    zoomOut(zoomAt = null) {
      if (!this.canZoomOut) {
        return
      }
      this.zoomIndex -= 1
      this.zoomTo(this.zooms_[this.zoomIndex], zoomAt)
    },
    zoomTo(zoom, zoomAt = null) {
      const viewport = this.$refs.viewport
      if (!viewport) {
        return
      }

      let fixedX
      let fixedY
      if (zoomAt) {
        const rect = viewport.getBoundingClientRect()
        fixedX = zoomAt.pageX - rect.left
        fixedY = zoomAt.pageY - rect.top
      } else {
        fixedX = viewport.clientWidth / 2
        fixedY = viewport.clientHeight / 2
      }

      const start = this.zoom
      const end = zoom
      const startX = viewport.scrollLeft
      const startY = viewport.scrollTop
      const containerFixedX = fixedX + startX
      const containerFixedY = fixedY + startY
      const endX = (containerFixedX / start) * end - fixedX
      const endY = (containerFixedY / start) * end - fixedY
      const t0 = Date.now()

      this.zooming = true
      this.$emit('zoom-start', zoom)

      const animate = () => {
        requestAnimationFrame(() => {
          const elapsed = Date.now() - t0
          let ratio = elapsed / this.zoomDuration
          if (ratio > 1) {
            ratio = 1
          }
          ratio = easeInOut(ratio)
          this.zoom = start + (end - start) * ratio
          this.scrollLeft = startX + (endX - startX) * ratio
          this.scrollTop = startY + (endY - startY) * ratio
          if (elapsed < this.zoomDuration) {
            animate()
            return
          }
          this.$emit('zoom-end', zoom)
          this.zooming = false
          this.zoom = zoom
          this.scrollLeft = endX
          this.scrollTop = endY
        })
      }

      animate()
    },
    zoomAt(zoomAt) {
      this.zoomIndex = (this.zoomIndex + 1) % this.zooms_.length
      this.zoomTo(this.zooms_[this.zoomIndex], zoomAt)
    },
    swipeStart(touch) {
      this.touchStartX = touch.pageX
      this.touchStartY = touch.pageY
      this.maxMove = 0
      if (this.zoom <= 1) {
        if (this.dragToFlip) {
          this.activeCursor = 'grab'
        }
        return
      }
      this.startScrollLeft = this.$refs.viewport.scrollLeft
      this.startScrollTop = this.$refs.viewport.scrollTop
      this.activeCursor = 'all-scroll'
    },
    swipeMove(touch) {
      if (this.touchStartX == null) {
        return false
      }

      const x = touch.pageX - this.touchStartX
      const y = touch.pageY - this.touchStartY
      this.maxMove = Math.max(this.maxMove, Math.abs(x), Math.abs(y))

      if (this.zoom > 1) {
        if (this.dragToScroll) {
          this.dragScroll(x, y)
        }
        return false
      }
      if (!this.dragToFlip || Math.abs(y) > Math.abs(x)) {
        return false
      }

      this.activeCursor = 'grabbing'
      if (x > 0) {
        if (this.flip.direction === null && this.canFlipLeft && x >= this.swipeMin) {
          this.flipStart('left', false)
        }
        if (this.flip.direction === 'left') {
          this.flip.progress = Math.min(1, x / this.displayWidth)
        }
      } else {
        if (this.flip.direction === null && this.canFlipRight && x <= -this.swipeMin) {
          this.flipStart('right', false)
        }
        if (this.flip.direction === 'right') {
          this.flip.progress = Math.min(1, -x / this.displayWidth)
        }
      }
      return true
    },
    swipeEnd(touch) {
      if (this.touchStartX == null) {
        return
      }
      if (this.clickToZoom && this.maxMove < this.swipeMin) {
        this.zoomAt(touch)
      }
      if (this.flip.direction !== null && !this.flip.auto) {
        if (this.flip.progress > 0.25) {
          this.flipAuto(false)
        } else {
          this.flipRevert()
        }
      }
      this.touchStartX = null
      this.activeCursor = null
    },
    onTouchStart(ev) {
      this.hasTouchEvents = true
      this.swipeStart(ev.changedTouches[0])
    },
    onTouchMove(ev) {
      if (this.swipeMove(ev.changedTouches[0]) && ev.cancelable) {
        ev.preventDefault()
      }
    },
    onTouchEnd(ev) {
      this.swipeEnd(ev.changedTouches[0])
    },
    onPointerDown(ev) {
      this.hasPointerEvents = true
      if (this.hasTouchEvents) {
        return
      }
      if (ev.which && ev.which !== 1) {
        return
      }
      this.swipeStart(ev)
      ev.target?.setPointerCapture?.(ev.pointerId)
    },
    onPointerMove(ev) {
      if (!this.hasTouchEvents) {
        this.swipeMove(ev)
      }
    },
    onPointerUp(ev) {
      if (this.hasTouchEvents) {
        return
      }
      this.swipeEnd(ev)
      ev.target?.releasePointerCapture?.(ev.pointerId)
    },
    onMouseDown(ev) {
      if (this.hasTouchEvents || this.hasPointerEvents) {
        return
      }
      if (ev.which && ev.which !== 1) {
        return
      }
      this.swipeStart(ev)
    },
    onMouseMove(ev) {
      if (!(this.hasTouchEvents || this.hasPointerEvents)) {
        this.swipeMove(ev)
      }
    },
    onMouseUp(ev) {
      if (!(this.hasTouchEvents || this.hasPointerEvents)) {
        this.swipeEnd(ev)
      }
    },
    dragScroll(x, y) {
      this.scrollLeft = this.startScrollLeft - x
      this.scrollTop = this.startScrollTop - y
    },
    onWheel(ev) {
      if (this.wheel === 'scroll' && this.zoom > 1 && this.dragToScroll) {
        this.scrollLeft = this.$refs.viewport.scrollLeft + ev.deltaX
        this.scrollTop = this.$refs.viewport.scrollTop + ev.deltaY
        if (ev.cancelable) {
          ev.preventDefault()
        }
      }
      if (this.wheel === 'zoom') {
        if (ev.deltaY >= 100) {
          this.zoomOut(ev)
          ev.preventDefault()
        } else if (ev.deltaY <= -100) {
          this.zoomIn(ev)
          ev.preventDefault()
        }
      }
    },
    goToPage(p) {
      if (!this.hasPages || p === null || p === this.page) {
        return
      }
      let next = Math.max(1, Math.min(this.numPages, p)) - 1
      if (this.displayedPages === 2) {
        next &= ~1
      }
      this.currentPage = next
      this.minX = 2e308
      this.maxX = -2e308
      this.currentCenterOffset = this.centerOffset
    }
  },
  watch: {
    currentPage() {
      this.firstPage = this.currentPage
      this.secondPage = this.currentPage + 1
    },
    centerOffset() {
      if (this.animatingCenter) {
        return
      }
      this.animatingCenter = true
      const animate = () => {
        requestAnimationFrame(() => {
          const diff = this.centerOffset - this.currentCenterOffset
          if (Math.abs(diff) < 0.5) {
            this.currentCenterOffset = this.centerOffset
            this.animatingCenter = false
            return
          }
          this.currentCenterOffset += diff * 0.1
          animate()
        })
      }
      animate()
    },
    scrollLeftLimited(val) {
      if (this.$refs.viewport) {
        this.$refs.viewport.scrollLeft = val
      }
    },
    scrollTopLimited(val) {
      if (this.$refs.viewport) {
        this.$refs.viewport.scrollTop = val
      }
    },
    numPages() {
      this.clampCurrentPage()
      nextTick(() => {
        this.onResize()
      })
    },
    startPage(p) {
      this.goToPage(p)
    }
  }
})
</script>

<template>
  <div class="dom-flipbook-root">
    <slot
      :canFlipLeft="canFlipLeft"
      :canFlipRight="canFlipRight"
      :canZoomIn="canZoomIn"
      :canZoomOut="canZoomOut"
      :page="page"
      :numPages="numPages"
      :flipLeft="flipLeft"
      :flipRight="flipRight"
      :zoomIn="zoomIn"
      :zoomOut="zoomOut"
    />

    <div
      ref="viewport"
      class="viewport"
      :class="{ zoom: zooming || zoom > 1, 'drag-to-scroll': dragToScroll }"
      :style="{ cursor: cursor === 'grabbing' ? 'grabbing' : 'auto' }"
      @touchmove="onTouchMove"
      @pointermove="onPointerMove"
      @mousemove="onMouseMove"
      @touchend="onTouchEnd"
      @touchcancel="onTouchEnd"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @mouseup="onMouseUp"
      @wheel="onWheel"
    >
      <div class="flipbook-container" :style="{ transform: `scale(${zoom})` }">
        <div class="click-to-flip left" :style="{ cursor: canFlipLeft ? 'pointer' : 'auto' }" @click="flipLeft" />
        <div class="click-to-flip right" :style="{ cursor: canFlipRight ? 'pointer' : 'auto' }" @click="flipRight" />

        <div :style="{ transform: `translateX(${centerOffsetSmoothed}px)` }">
          <div v-if="showLeftPage" class="page fixed" :style="wholePageStyle(xMargin)">
            <RenderPageNode :node="getPageNode(leftPage)" />
          </div>

          <div
            v-if="showRightPage"
            class="page fixed"
            :style="wholePageStyle(viewWidth / 2)"
          >
            <RenderPageNode :node="getPageNode(rightPage)" />
          </div>

          <div :style="{ opacity: flip.opacity }">
            <div
              v-for="polygon in polygonArray"
              :key="polygon.key"
              class="polygon"
              :class="{ blank: !pageExists(polygon.pageIndex) }"
              :style="polygonShellStyle(polygon)"
            >
              <div v-if="pageExists(polygon.pageIndex)" class="polygon-clip">
                <div class="polygon-page" :style="polygonPageStyle(polygon)">
                  <RenderPageNode :node="getPageNode(polygon.pageIndex)" />
                </div>
              </div>
              <div v-show="polygon.lighting.length" class="lighting" :style="{ backgroundImage: polygon.lighting }" />
            </div>
          </div>

          <div
            class="bounding-box"
            :style="{
              left: `${boundingLeft}px`,
              top: `${yMargin}px`,
              width: `${boundingRight - boundingLeft}px`,
              height: `${displayHeight}px`,
              cursor
            }"
            @touchstart="onTouchStart"
            @pointerdown="onPointerDown"
            @mousedown="onMouseDown"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.viewport {
  width: 100%;
  height: 100%;
  -webkit-overflow-scrolling: touch;
}

.viewport.zoom {
  overflow: scroll;
}

.viewport.zoom.drag-to-scroll {
  overflow: hidden;
}

.flipbook-container {
  position: relative;
  width: 100%;
  height: 100%;
  transform-origin: top left;
  user-select: none;
}

.click-to-flip {
  position: absolute;
  top: 0;
  width: 50%;
  height: 100%;
  user-select: none;
}

.click-to-flip.left {
  left: 0;
}

.click-to-flip.right {
  right: 0;
}

.bounding-box {
  position: absolute;
  user-select: none;
}

.page,
.polygon {
  position: absolute;
  backface-visibility: hidden;
}

.page {
  overflow: hidden;
}

.polygon {
  top: 0;
  left: 0;
  overflow: hidden;
  transform-origin: center left;
  background: #f4e8d1;
}

.polygon.blank {
  background: #ddd;
}

.polygon-clip {
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.polygon-page {
  position: absolute;
  top: 0;
  left: 0;
}

.lighting {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
</style>
