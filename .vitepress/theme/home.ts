export type HomeCard = {
  title: string;
  description: string;
  link: string;
  linkLabel: string;
  /** Необязательная картинка карточки, путь от `docs/public/img/`. */
  image?: string;
};

export type HomeCopy = {
  heroTitle: string;
  heroSubtitle: string;
  heroAlt: string;
  /** Свой баннер вместо `brand.header`. */
  heroImage?: string;
  startLabel: string;
  startLink: string;
  firmwareLabel: string;
  firmwareLink: string;
  cards: HomeCard[];
  note: string;
};

export const home: Record<'ru' | 'en', HomeCopy> = {
  ru: {
    heroTitle: 'Документация UMNI',
    heroSubtitle:
      'Прошивка, приложение и экосистема «Умный Сервер» — в одном месте.',
    heroAlt:
      'UMNI: контроллеры автоматизации, умные устройства, видеонаблюдение, биометрия и контроль доступа',
    startLabel: 'Начать здесь',
    startLink: '/docs/intro/',
    firmwareLabel: 'Прошивка UMNI Uni',
    firmwareLink: '/docs/umni-uni/',
    cards: [
      {
        title: 'Прошивка UMNI Uni',
        description:
          'Сборка из исходников, профили устройств, прошивка по USB, OTA и настройка контроллера.',
        link: '/docs/umni-uni/',
        linkLabel: 'Открыть документацию',
      },
      {
        title: 'UMNI UNI TOOL',
        description:
          'Настольное и мобильное приложение для поиска контроллеров, настройки и обновления прошивки.',
        link: '/docs/umni-uni-tool/',
        linkLabel: 'Открыть документацию',
      },
      {
        title: 'Экосистема «Умный Сервер»',
        description:
          'Серверная часть UMNI: подключение контроллеров, автоматизации, доверенное управление и веб-интерфейс.',
        link: '/docs/ecosystem/',
        linkLabel: 'Открыть документацию',
      },
    ],
    note: 'Документация активно развивается. Исправления и pull request приветствуются.',
  },
  en: {
    heroTitle: 'UMNI documentation',
    heroSubtitle:
      'Firmware, tools, and the Smart Server ecosystem in one place.',
    heroAlt:
      'UMNI: automation controllers, smart devices, video surveillance, biometrics, and access control',
    startLabel: 'Start here',
    startLink: '/en/docs/intro/',
    firmwareLabel: 'UMNI Uni firmware',
    firmwareLink: '/en/docs/umni-uni/',
    cards: [
      {
        title: 'UMNI Uni firmware',
        description:
          'Build from source, device profiles, USB flashing, OTA updates, and controller configuration.',
        link: '/en/docs/umni-uni/',
        linkLabel: 'Read the docs',
      },
      {
        title: 'UMNI UNI TOOL',
        description:
          'Desktop and mobile app for discovering controllers, configuring devices, and updating firmware.',
        link: '/en/docs/umni-uni-tool/',
        linkLabel: 'Read the docs',
      },
      {
        title: 'UMNI Smart Server ecosystem',
        description:
          'UMNI server side: controller pairing, automations, trusted control, and the web interface.',
        link: '/en/docs/ecosystem/',
        linkLabel: 'Read the docs',
      },
    ],
    note: 'The English translation is incomplete. Corrections and pull requests are welcome.',
  },
};
