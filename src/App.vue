<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { toPng } from 'html-to-image'
import Flipbook from 'flipbook-vue'
import BookPage from './components/BookPage.vue'

const bookPages = [
  {
    chapter: '序章',
    title: '旧书店的雨天',
    lead: '她在雨停前钻进巷子尽头的旧书店，木门上挂着一把生锈铜铃。',
    points: ['地板轻响，像有人先一步翻过书页。', '窗边台灯忽明忽暗，照亮尘埃里的字迹。', '她发现一本没有作者名的蓝色硬壳书。'],
    quote: '“翻到哪一页，哪一页就会醒来。”',
    footer: 'H5 Flipbook Demo'
  },
  {
    chapter: '第一章',
    title: '会呼吸的书脊',
    lead: '她把书放在掌心，书脊像微弱呼吸一样起伏，封面温度渐渐升高。',
    points: ['目录只有 7 页，却写着 8 个章节。', '每一页边角都被手工裁成不同形状。', '翻页时传来海浪声，像站在码头边。'],
    quote: '“你看到的，不一定是纸上的内容。”',
    footer: 'Swipe Left / Right'
  },
  {
    chapter: '第二章',
    title: '凌晨两点的地图',
    lead: '第三页是一张城市地图，地铁线像会发光的脉络，终点站从未见过。',
    points: ['站名被手写体覆盖，像刚改过。', '她沿着线路看见自己住处被圈了红点。', '红点每过一分钟就向东移动一格。'],
    quote: '“地图不是记录过去，而是提示下一步。”',
    footer: 'Custom DOM Page'
  },
  {
    chapter: '第三章',
    title: '倒着走的钟',
    lead: '第四页画着一只没有表盘的钟，秒针逆时针飞转，房间开始失重。',
    points: ['书页边缘出现轻微波纹。', '墙上的影子先动，人才跟着动。', '她听见有人在背后轻声倒数。'],
    quote: '“当时间反向，选择会先于结果出现。”',
    footer: 'Content Zoom Ready'
  },
  {
    chapter: '第四章',
    title: '藏在注释里的名字',
    lead: '第五页只有一段批注，字很小，却写满了她从未告诉过别人的细节。',
    points: ['每一次眨眼，注释都多一行。', '新出现的行末带有日期。', '日期全都指向明天。'],
    quote: '“把秘密写进注释，最不容易被发现。”',
    footer: 'Button Controls'
  },
  {
    chapter: '终章',
    title: '第八页',
    lead: '最后一页并非结尾，而是一面镜子。镜中她正翻到第一页，循环再次开始。',
    points: ['镜面上浮现“继续”按钮。', '铜铃在门口又响了一次。', '雨声停了，街道像刚被重置。'],
    quote: '“故事不会结束，只会换一个读者。”',
    footer: 'Vite + Vue3 + flipbook-vue'
  }
]

const renderNodes = ref([])
const pages = ref([])
const flipbookRef = ref(null)
const rendering = ref(false)
const renderMessage = ref('')
const currentPage = ref(1)
const contentScale = ref(1)
const polygonCount = 4
const pagePixelRatio = 0.82
let renderToken = 0
let contentScaleTimer = null

const hasPages = computed(() => pages.value.length > 0)
const canPrev = computed(() => currentPage.value > 1 && hasPages.value)
const canNext = computed(() => currentPage.value < bookPages.length && hasPages.value)
const canContentZoomIn = computed(() => contentScale.value < 1.5)
const canContentZoomOut = computed(() => contentScale.value > 0.8)

const setRenderNode = (el, index) => {
  renderNodes.value[index] = el || undefined
}

const sleepFrame = () => new Promise((resolve) => requestAnimationFrame(resolve))

const renderDomPagesToImages = async () => {
  const token = ++renderToken
  rendering.value = true
  renderMessage.value = '正在生成书页，请稍候...'
  await nextTick()

  const nodes = renderNodes.value.slice(0, bookPages.length)
  if (nodes.length !== bookPages.length || nodes.some((node) => !node)) {
    renderMessage.value = '书页渲染节点初始化失败'
    rendering.value = false
    return
  }

  try {
    const normal = []
    for (const node of nodes) {
      normal.push(
        await toPng(node, {
          cacheBust: true,
          pixelRatio: pagePixelRatio,
          backgroundColor: '#f5ecdc'
        })
      )
      await sleepFrame()
    }
    if (token !== renderToken) {
      return
    }
    pages.value = normal
    renderMessage.value = ''
  } catch (error) {
    renderMessage.value = `书页生成失败: ${error instanceof Error ? error.message : 'unknown error'}`
  } finally {
    if (token === renderToken) {
      rendering.value = false
    }
  }
}

const prevPage = () => {
  flipbookRef.value?.flipLeft?.()
}

const nextPage = () => {
  flipbookRef.value?.flipRight?.()
}

const zoomViewIn = () => {
  flipbookRef.value?.zoomIn?.()
}

const zoomViewOut = () => {
  flipbookRef.value?.zoomOut?.()
}

const zoomContent = (step) => {
  const next = Math.max(0.8, Math.min(1.5, Number((contentScale.value + step).toFixed(2))))
  if (next !== contentScale.value) {
    contentScale.value = next
  }
}

const handleFlipEnd = (page) => {
  currentPage.value = page
}

watch(contentScale, () => {
  if (contentScaleTimer) {
    window.clearTimeout(contentScaleTimer)
  }
  contentScaleTimer = window.setTimeout(() => {
    renderDomPagesToImages()
  }, 120)
})

onMounted(() => {
  renderDomPagesToImages()
})

onBeforeUnmount(() => {
  if (contentScaleTimer) {
    window.clearTimeout(contentScaleTimer)
  }
})
</script>

<template>
  <div class="app-shell">
    <header class="top-bar">
      <h1>单书单页翻书 H5 Demo</h1>
      <p>支持左右滑动翻页、按钮翻页、自定义 DOM 书页与内容缩放。</p>
    </header>

    <main class="stage">
      <section class="book-frame">
        <Flipbook
          v-if="hasPages"
          ref="flipbookRef"
          class="book-viewer"
          :pages="pages"
          :singlePage="true"
          :dragToFlip="true"
          :clickToZoom="false"
          :flipDuration="560"
          :zoomDuration="320"
          :zooms="[1, 1.35, 1.7]"
          :ambient="0.82"
          :gloss="0.16"
          :nPolygons="polygonCount"
          wheel="zoom"
          @flip-left-end="handleFlipEnd"
          @flip-right-end="handleFlipEnd"
        />
        <div v-else class="placeholder">{{ renderMessage || '初始化中...' }}</div>
        <div v-if="rendering" class="loading-mask">{{ renderMessage }}</div>
      </section>

      <section class="controls">
        <div class="control-row">
          <button :disabled="!canPrev || rendering" @click="prevPage">上一页</button>
          <button :disabled="!canNext || rendering" @click="nextPage">下一页</button>
        </div>
        <div class="control-row">
          <button :disabled="!canContentZoomOut || rendering" @click="zoomContent(-0.1)">内容 -</button>
          <button :disabled="!canContentZoomIn || rendering" @click="zoomContent(0.1)">内容 +</button>
        </div>
        <div class="control-row">
          <button :disabled="rendering" @click="zoomViewOut">画面 -</button>
          <button :disabled="rendering" @click="zoomViewIn">画面 +</button>
        </div>
        <p class="status">页码 {{ currentPage }} / {{ bookPages.length }} | 内容比例 {{ Math.round(contentScale * 100) }}%</p>
        <p class="tip">手势提示：在书页上左右拖拽即可翻页</p>
      </section>
    </main>

    <div class="render-source" aria-hidden="true">
      <div
        v-for="(page, index) in bookPages"
        :key="`${index}-${contentScale}`"
        :ref="(el) => setRenderNode(el, index)"
        class="render-node"
      >
        <BookPage :page="page" :index="index" :content-scale="contentScale" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-shell {
  min-height: 100vh;
  min-height: 100dvh;
  padding:
    calc(16px + env(safe-area-inset-top))
    16px
    calc(20px + env(safe-area-inset-bottom));
  background: radial-gradient(circle at top, #f9f2e5, #ede0ca 48%, #ddc7a4 100%);
  color: #2e2319;
}

.top-bar {
  margin: 0 auto 16px;
  width: clamp(300px, 90vw, 920px);
  text-align: left;
}

.top-bar h1 {
  margin: 0;
  font-size: clamp(1.1rem, 4vw, 1.6rem);
  letter-spacing: 0.03em;
}

.top-bar p {
  margin: 8px 0 0;
  font-size: 0.9rem;
  color: #5b4734;
}

.stage {
  margin: 0 auto;
  width: 100%;
}

.book-frame {
  position: relative;
  width: clamp(300px, 90vw, 920px);
  margin: 0 auto;
  aspect-ratio: 16 / 10;
  border-radius: 16px;
  overflow: hidden;
  background: linear-gradient(160deg, #fefaf2, #ead7b7);
  box-shadow: 0 14px 40px rgba(48, 30, 10, 0.25);
}

.book-viewer {
  width: 100%;
  height: 100%;
}

.placeholder,
.loading-mask {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  text-align: center;
  padding: 16px;
}

.placeholder {
  color: #60452f;
}

.loading-mask {
  background: rgba(49, 34, 20, 0.35);
  color: #fff8ed;
  backdrop-filter: blur(1px);
}

.controls {
  width: clamp(300px, 90vw, 920px);
  margin: 14px auto 0;
  padding: 12px;
  border-radius: 14px;
  background: rgba(255, 249, 239, 0.88);
  box-shadow: 0 8px 24px rgba(59, 43, 27, 0.15);
}

.control-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
  margin-bottom: 10px;
}

.control-row:last-of-type {
  margin-bottom: 12px;
}

button {
  border: none;
  border-radius: 10px;
  height: 38px;
  font-size: 0.92rem;
  color: #fff8ef;
  background: linear-gradient(160deg, #705234, #4c3724);
}

button:disabled {
  opacity: 0.45;
}

.status,
.tip {
  margin: 0;
  font-size: 0.8rem;
}

.status {
  color: #6c573f;
}

.tip {
  margin-top: 4px;
  color: #84694d;
}

.render-source {
  position: fixed;
  left: -99999px;
  top: 0;
  opacity: 0;
  pointer-events: none;
}

.render-node {
  width: 960px;
  height: 600px;
}

:deep(.polygon.blank) {
  background: rgba(246, 236, 217, 0.92) !important;
}

:deep(.polygon .lighting) {
  opacity: 0.5;
}

:deep(.polygon.blank .lighting) {
  display: none;
}
</style>
