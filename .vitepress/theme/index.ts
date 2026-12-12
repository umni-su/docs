import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import { useData } from 'vitepress'
import './styles/umni.css'

/**
 * Плашка о неполном переводе. Показывается в начале каждой английской
 * страницы: часть разделов существует только на русском, и ссылки туда
 * ведут в русскую документацию.
 */
const TranslationNotice = {
  name: 'TranslationNotice',
  setup() {
    const { localeIndex } = useData()
    return () =>
      localeIndex.value === 'en'
        ? h('div', { class: 'umni-notice' }, [
            h('strong', 'This page is only partially translated.'),
            ' Sections that are not translated yet link to the Russian documentation.',
          ])
        : null
  },
}

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'doc-top': () => h(TranslationNotice),
    }),
} satisfies Theme
