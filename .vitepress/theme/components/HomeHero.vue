<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { brand } from '../../brand'
import { home } from '../home'

const { localeIndex } = useData()
const copy = computed(() => (localeIndex.value === 'en' ? home.en : home.ru))
const banner = computed(() => withBase(copy.value.heroImage ?? brand.header))
</script>

<template>
  <header class="umni-hero">
    <img
      class="umni-hero__banner"
      :src="banner"
      :alt="copy.heroAlt"
      width="1920"
      height="768"
      loading="eager"
    />
    <div class="umni-hero__inner">
      <h1 class="umni-hero__title">{{ copy.heroTitle }}</h1>
      <p class="umni-hero__subtitle">{{ copy.heroSubtitle }}</p>
      <div class="umni-hero__actions">
        <a class="umni-button" :href="withBase(copy.startLink)">
          {{ copy.startLabel }}
        </a>
        <a class="umni-button umni-button--ghost" :href="withBase(copy.firmwareLink)">
          {{ copy.firmwareLabel }}
        </a>
      </div>
    </div>
  </header>
</template>

<style scoped>
.umni-hero {
  padding: 0 0 4rem;
  color: #fff;
  text-align: center;
  background: linear-gradient(135deg, #006aa1 0%, #008dd2 55%, #109ee3 100%);
}

.umni-hero__banner {
  display: block;
  width: 100%;
  max-width: 1920px;
  height: auto;
  margin: 0 auto 2.5rem;
}

.umni-hero__inner {
  max-width: 720px;
  margin: 0 auto;
  padding: 0 1.5rem;
}

.umni-hero__title {
  margin: 0;
  border: 0;
  font-size: clamp(2rem, 4vw, 3rem);
  line-height: 1.15;
  color: #fff;
}

.umni-hero__subtitle {
  margin: 1rem 0 0;
  font-size: 1.1rem;
  color: rgba(255, 255, 255, 0.9);
}

.umni-hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  justify-content: center;
  margin-top: 1.75rem;
}

@media (max-width: 640px) {
  .umni-hero {
    padding-bottom: 2.5rem;
  }

  .umni-hero__banner {
    margin-bottom: 1.5rem;
  }
}
</style>
