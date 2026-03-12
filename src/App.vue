<script setup>
import { computed, ref } from 'vue'
import DomFlipbook from '../packages/dom-flipbook/src'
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
    footer: 'DOM Slot Pages'
  },
  {
    chapter: '第三章',
    title: '倒着走的钟',
    lead: '第四页画着一只没有表盘的钟，秒针逆时针飞转，房间开始失重。',
    points: ['书页边缘出现轻微波纹。', '墙上的影子先动，人才跟着动。', '她听见有人在背后轻声倒数。'],
    quote: '“当时间反向，选择会先于结果出现。”',
    footer: 'Live DOM Rendering'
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
    footer: 'Slot Only Flipbook'
  }
]

const flipbookRef = ref(null)
const currentPage = ref(1)
const contentScale = ref(1)
const polygonCount = 4

const canPrev = computed(() => currentPage.value > 1)
const canNext = computed(() => currentPage.value < bookPages.length)
const canContentZoomIn = computed(() => contentScale.value < 1.5)
const canContentZoomOut = computed(() => contentScale.value > 0.8)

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
</script>

<template>
  <div class="app-shell">
    <header class="top-bar">
      <h1>单书单页翻书 H5 Demo</h1>
      <p>改为只支持 DOM slot pages，移除图片 pages 截图链路。</p>
    </header>

    <main class="stage">
      <section class="book-frame">
        <DomFlipbook
          ref="flipbookRef"
          class="book-viewer"
          :page-width="960"
          :page-height="600"
          :single-page="true"
          :drag-to-flip="true"
          :click-to-zoom="false"
          :flip-duration="560"
          :zoom-duration="320"
          :zooms="[1, 1.35, 1.7]"
          :ambient="0.82"
          :gloss="0.16"
          :n-polygons="polygonCount"
          wheel="zoom"
          @flip-left-end="handleFlipEnd"
          @flip-right-end="handleFlipEnd"
        >
          <template #pages>
            <BookPage
              v-for="(page, index) in bookPages"
              :key="index"
              :page="page"
              :index="index"
              :content-scale="contentScale"
            />
          </template>
        </DomFlipbook>
      </section>

      <section class="controls">
        <div class="control-row">
          <button :disabled="!canPrev" @click="prevPage">上一页</button>
          <button :disabled="!canNext" @click="nextPage">下一页</button>
        </div>
        <div class="control-row">
          <button :disabled="!canContentZoomOut" @click="zoomContent(-0.1)">内容 -</button>
          <button :disabled="!canContentZoomIn" @click="zoomContent(0.1)">内容 +</button>
        </div>
        <div class="control-row">
          <button @click="zoomViewOut">画面 -</button>
          <button @click="zoomViewIn">画面 +</button>
        </div>
        <p class="status">页码 {{ currentPage }} / {{ bookPages.length }} | 内容比例 {{ Math.round(contentScale * 100) }}%</p>
        <p class="tip">手势提示：在书页上左右拖拽即可翻页</p>
      </section>
    </main>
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
</style>
