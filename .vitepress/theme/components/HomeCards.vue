<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { home } from '../home'

const { localeIndex } = useData()
const copy = computed(() => (localeIndex.value === 'en' ? home.en : home.ru))
</script>

<template>
  <section class="umni-cards">
    <div class="umni-cards__grid">
      <article v-for="card in copy.cards" :key="card.title" class="umni-card">
        <img
          v-if="card.image"
          class="umni-card__image"
          :src="withBase(card.image)"
          :alt="card.title"
          loading="lazy"
        />
        <h2 class="umni-card__title">{{ card.title }}</h2>
        <p class="umni-card__text">{{ card.description }}</p>
        <a class="umni-button umni-button--small" :href="withBase(card.link)">
          {{ card.linkLabel }}
        </a>
      </article>
    </div>
    <p class="umni-cards__note">{{ copy.note }}</p>
  </section>
</template>

<style scoped>
.umni-cards {
  padding: 3rem 1.5rem 4rem;
}

.umni-cards__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 1.5rem;
  max-width: 1152px;
  margin: 0 auto;
}

.umni-card {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 1.5rem;
  border: 1px solid var(--vp-c-divider);
  border-radius: 12px;
  background: var(--vp-c-bg-soft);
}

.umni-card__title {
  margin: 0;
  border: 0;
  padding: 0;
  font-size: 1.25rem;
  line-height: 1.3;
}

.umni-card__image {
  display: block;
  width: 100%;
  height: auto;
  margin: 0 0 0.5rem;
  border-radius: 8px;
}

.umni-card__text {
  flex: 1;
  margin: 0;
  color: var(--vp-c-text-2);
}

.umni-cards__note {
  max-width: 1152px;
  margin: 2rem auto 0;
  text-align: center;
  font-size: 0.95rem;
  color: var(--vp-c-text-2);
}

@media (max-width: 960px) {
  .umni-cards__grid {
    grid-template-columns: 1fr;
  }
}
</style>
