import type {ReactNode} from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import useBaseUrl from '@docusaurus/useBaseUrl';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';

import {brand} from '@site/src/config/brand';
import styles from './index.module.css';

type Card = {
  title: string;
  description: string;
  to: string;
  linkLabel: string;
};

const ruCards: Card[] = [
  {
    title: 'Прошивка UMNI Uni',
    description:
      'Сборка из исходников, профили устройств, прошивка по USB, OTA и настройка контроллера.',
    to: '/docs/umni-uni',
    linkLabel: 'Открыть документацию',
  },
  {
    title: 'UMNI UNI TOOL',
    description:
      'Настольное и мобильное приложение для поиска контроллеров, настройки и обновления прошивки.',
    to: '/docs/umni-uni-tool',
    linkLabel: 'Открыть документацию',
  },
  {
    title: 'Экосистема «Умный Сервер»',
    description:
      'Серверная часть UMNI: подключение контроллеров, автоматизации, доверенное управление и веб-интерфейс.',
    to: '/docs/ecosystem',
    linkLabel: 'Открыть документацию',
  },
];

const enCards: Card[] = [
  {
    title: 'UMNI Uni firmware',
    description:
      'Build from source, device profiles, USB flashing, OTA updates, and controller configuration.',
    to: '/docs/umni-uni',
    linkLabel: 'Read the docs',
  },
  {
    title: 'UMNI UNI TOOL',
    description:
      'Desktop and mobile app for discovering controllers, configuring devices, and updating firmware.',
    to: '/docs/umni-uni-tool',
    linkLabel: 'Read the docs',
  },
  {
    title: 'UMNI Smart Server ecosystem',
    description:
      'UMNI server side: controller pairing, automations, trusted control, and the web interface.',
    to: '/docs/ecosystem',
    linkLabel: 'Read the docs',
  },
];

function HomepageHeader({isEnglish}: {isEnglish: boolean}) {
  return (
    <header className={clsx('hero', styles.heroBanner)}>
      <div className="container">
        <img
          className={styles.heroImage}
          src={useBaseUrl(brand.header)}
          alt="UMNI: контроллеры автоматизации, умные устройства, видеонаблюдение, биометрия и контроль доступа"
          width={1920}
          height={768}
          loading="eager"
        />
        <Heading as="h1" className="hero__title">
          {isEnglish ? 'UMNI documentation' : 'Документация UMNI'}
        </Heading>
        <p className="hero__subtitle">
          {isEnglish
            ? 'Firmware, tools, and the Smart Server ecosystem in one place.'
            : 'Прошивка, приложение и экосистема «Умный Сервер» — в одном месте.'}
        </p>
        <div className={styles.buttons}>
          <Link
            className="button button--secondary button--lg"
            to="/docs/intro">
            {isEnglish ? 'Start here' : 'Начать здесь'}
          </Link>
          <Link
            className="button button--outline button--secondary button--lg"
            to="/docs/umni-uni">
            {isEnglish ? 'UMNI Uni firmware' : 'Прошивка UMNI Uni'}
          </Link>
        </div>
      </div>
    </header>
  );
}

function ProductCards({isEnglish}: {isEnglish: boolean}) {
  const cards = isEnglish ? enCards : ruCards;

  return (
    <section className={styles.cards}>
      <div className="container">
        <div className="row">
          {cards.map((card) => (
            <div className="col col--4" key={card.title}>
              <div className={styles.card}>
                <Heading as="h2" className={styles.cardTitle}>
                  {card.title}
                </Heading>
                <p>{card.description}</p>
                <Link className="button button--primary" to={card.to}>
                  {card.linkLabel}
                </Link>
              </div>
            </div>
          ))}
        </div>
        <p className={styles.note}>
          {isEnglish
            ? 'Documentation is under active development. Corrections and pull requests are welcome.'
            : 'Документация активно развивается. Исправления и pull request приветствуются.'}
        </p>
      </div>
    </section>
  );
}

export default function Home(): ReactNode {
  const {i18n} = useDocusaurusContext();
  const isEnglish = i18n.currentLocale === 'en';

  return (
    <Layout
      title={isEnglish ? 'UMNI documentation' : 'Документация UMNI'}
      description={
        isEnglish
          ? 'Documentation for UMNI firmware, tools, and the Smart Server ecosystem.'
          : 'Документация по прошивке UMNI Uni, приложению UMNI UNI TOOL и экосистеме «Умный Сервер».'
      }>
      <HomepageHeader isEnglish={isEnglish} />
      <main>
        <ProductCards isEnglish={isEnglish} />
      </main>
    </Layout>
  );
}
