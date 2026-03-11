<script setup>
defineProps({
  page: {
    type: Object,
    required: true
  },
  index: {
    type: Number,
    required: true
  },
  contentScale: {
    type: Number,
    default: 1
  }
})
</script>

<template>
  <article class="book-page">
    <div class="paper-noise"></div>
    <header class="page-header">
      <span class="chapter">{{ page.chapter }}</span>
      <span class="index">{{ String(index + 1).padStart(2, '0') }}</span>
    </header>
    <div class="content-window">
      <section class="page-content" :style="{ transform: `scale(${contentScale})` }">
        <h2>{{ page.title }}</h2>
        <p class="lead">{{ page.lead }}</p>
        <ul>
          <li v-for="(item, itemIndex) in page.points" :key="itemIndex">{{ item }}</li>
        </ul>
        <blockquote>{{ page.quote }}</blockquote>
      </section>
    </div>
    <footer class="page-footer">
      <span>{{ page.footer }}</span>
    </footer>
  </article>
</template>

<style scoped>
.book-page {
  position: relative;
  width: 100%;
  height: 100%;
  padding: 22px 28px 18px;
  background:
    linear-gradient(120deg, rgba(165, 129, 83, 0.08), transparent 30%),
    linear-gradient(180deg, #fdf4e4 0%, #f8ebd4 62%, #efddbe 100%);
  border: 2px solid #d8bf94;
  overflow: hidden;
  color: #2e1d10;
  font-family: 'Noto Serif SC', 'Songti SC', 'STSong', serif;
}

.paper-noise {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 15% 15%, rgba(111, 84, 47, 0.08), transparent 28%),
    radial-gradient(circle at 82% 80%, rgba(133, 92, 49, 0.12), transparent 34%);
  pointer-events: none;
}

.page-header,
.page-footer {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.page-header {
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(107, 79, 44, 0.35);
}

.chapter {
  font-size: 16px;
  letter-spacing: 0.08em;
}

.index {
  font-size: 13px;
  color: #7c5b32;
}

.content-window {
  position: relative;
  height: calc(100% - 72px);
  overflow: hidden;
}

.page-content {
  transform-origin: top left;
  width: 100%;
  height: 100%;
}

h2 {
  margin: 0;
  font-size: 26px;
  line-height: 1.2;
}

.lead {
  margin: 8px 0 8px;
  font-size: 16px;
  line-height: 1.45;
}

ul {
  margin: 0;
  padding-left: 22px;
}

li {
  margin-bottom: 5px;
  font-size: 15px;
  line-height: 1.35;
}

blockquote {
  margin: 10px 0 0;
  padding: 8px 10px;
  border-left: 3px solid #8b6738;
  background: rgba(126, 83, 34, 0.08);
  font-size: 16px;
}

.page-footer {
  margin-top: 4px;
  padding-top: 6px;
  border-top: 1px solid rgba(107, 79, 44, 0.3);
  font-size: 12px;
  color: #6f5437;
}
</style>
