'use client';

import Link from 'next/link';
import { type ChangeEvent, useRef, useState, useSyncExternalStore } from 'react';

import Heading from '@/components/atoms/heading/heading';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import Button from '@/components/molecules/button/button';
import { GAMES } from '@/libraries/constants/games';
import { useT } from '@/libraries/contexts/i18n-context';
import { useDailyScores } from '@/libraries/hooks/use-daily-scores';
import { dayKeyOf } from '@/libraries/utilities/daily-challenge';
import { canWorkOffline, saveAllGames, type SaveProgress } from '@/libraries/utilities/offline';
import {
  deletePlayData,
  exportPlayData,
  importPlayData,
  type PlayedGame,
  readPlayedGames,
} from '@/libraries/utilities/play-data';

import styles from './results-template.module.scss';

const COPY_FILE_NAME = 'parlor-results.json';

type Notice = 'deleted' | 'loaded' | 'loadFailed';

// What was played is only known in the browser. Changes on this page are read again by hand.
const subscribeToNothing = () => () => undefined;
const isInBrowser = () => true;
const isBeingBuilt = () => false;

function downloadCopy() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([exportPlayData()], { type: 'application/json' }));
  link.download = COPY_FILE_NAME;
  link.click();
  URL.revokeObjectURL(link.href);
}

function OfflineSection() {
  const { t } = useT();
  const [progress, setProgress] = useState<null | SaveProgress>(null);
  const isSaving = progress?.status === 'saving';

  const save = () => {
    setProgress({ savedCount: 0, status: 'saving', totalCount: 1 });
    void saveAllGames(setProgress);
  };

  return (
    <section aria-labelledby="offline-heading" className={styles.section}>
      <Heading as="h2" id="offline-heading" size="lg">
        {t('results.offlineTitle')}
      </Heading>
      <Text tone="muted">{t('results.offlineText')}</Text>
      {progress?.status !== 'done' && (
        <div className={styles.actions}>
          <Button disabled={isSaving} icon="download" onClick={save} variant="secondary">
            {t('results.offlineSave')}
          </Button>
        </div>
      )}
      <p className={styles.notice} role="status">
        {progress?.status === 'done' && t('results.offlineDone')}
        {progress?.status === 'failed' && t('results.offlineFailed')}
        {isSaving &&
          t('results.offlineSaving', {
            percent: Math.floor((progress.savedCount / progress.totalCount) * 100),
          })}
      </p>
    </section>
  );
}

function Results() {
  const { t } = useT();
  const [entries, setEntries] = useState(readPlayedGames);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [isAskingToDelete, setIsAskingToDelete] = useState(false);
  const [today] = useState(() => dayKeyOf(new Date()));
  const { streak } = useDailyScores(today);
  const fileInput = useRef<HTMLInputElement>(null);

  const loadCopy = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    const outcome = importPlayData(await file.text());
    // The same file can be chosen again only after the field is emptied.
    input.value = '';
    setNotice(outcome.ok ? 'loaded' : 'loadFailed');
    setEntries(readPlayedGames());
  };

  const deleteAll = () => {
    deletePlayData();
    setIsAskingToDelete(false);
    setNotice('deleted');
    setEntries([]);
  };

  const numbers = [
    { label: t('results.played'), value: entries.reduce((sum, entry) => sum + entry.played, 0) },
    { label: t('results.won'), value: entries.reduce((sum, entry) => sum + entry.record.win, 0) },
    {
      label: t('results.tried'),
      value: t('results.triedValue', { count: entries.length, total: GAMES.length }),
    },
    { label: t('results.streak'), value: streak },
  ];

  return (
    <>
      {entries.length === 0 ? (
        <div className={styles.section}>
          <Text tone="muted">{t('results.empty')}</Text>
          <div className={styles.actions}>
            <ButtonLink href="/#games">{t('results.emptyAction')}</ButtonLink>
          </div>
        </div>
      ) : (
        <>
          <dl className={styles.numbers}>
            {numbers.map(({ label, value }) => (
              <div className={styles.number} key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <ResultsTable entries={entries} />
        </>
      )}

      <section aria-labelledby="copy-heading" className={styles.section}>
        <Heading as="h2" id="copy-heading" size="lg">
          {t('results.copyTitle')}
        </Heading>
        <Text tone="muted">{t('results.copyText')}</Text>
        <div className={styles.actions}>
          <Button
            disabled={entries.length === 0}
            icon="download"
            onClick={downloadCopy}
            variant="secondary"
          >
            {t('results.save')}
          </Button>
          <Button icon="upload" onClick={() => fileInput.current?.click()} variant="secondary">
            {t('results.load')}
          </Button>
          <input
            accept="application/json,.json"
            aria-label={t('results.load')}
            hidden
            onChange={(event) => void loadCopy(event)}
            ref={fileInput}
            type="file"
          />
        </div>
        <p className={styles.notice} role="status">
          {notice && t(`results.${notice}`)}
        </p>
      </section>

      {canWorkOffline() && <OfflineSection />}

      {entries.length > 0 && (
        <section aria-labelledby="delete-heading" className={styles.section}>
          <Heading as="h2" id="delete-heading" size="lg">
            {t('results.deleteTitle')}
          </Heading>
          <Text tone="muted">{t('results.deleteText')}</Text>
          <div className={styles.actions}>
            {isAskingToDelete ? (
              <>
                <Button icon="delete" onClick={deleteAll} variant="accent">
                  {t('results.deleteConfirm')}
                </Button>
                <Button onClick={() => setIsAskingToDelete(false)} variant="secondary">
                  {t('results.deleteCancel')}
                </Button>
              </>
            ) : (
              <Button icon="delete" onClick={() => setIsAskingToDelete(true)} variant="secondary">
                {t('results.delete')}
              </Button>
            )}
          </div>
        </section>
      )}
    </>
  );
}

function ResultsTable({ entries }: { entries: readonly PlayedGame[] }) {
  const { t } = useT();
  return (
    <table className={styles.table}>
      <caption className="visuallyHidden">{t('results.tableCaption')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('results.columnGame')}</th>
          <th scope="col">{t('results.columnPlayed')}</th>
          <th scope="col">{t('results.columnWon')}</th>
          <th scope="col">{t('results.columnLost')}</th>
          <th scope="col">{t('results.columnDrawn')}</th>
        </tr>
      </thead>
      <tbody>
        {entries.map(({ game, played, record }) => (
          <tr key={game.slug}>
            <th scope="row">
              <Link href={`/games/${game.slug}`}>{t(`games.${game.slug}.title`)}</Link>
            </th>
            <td>{played}</td>
            <td>{record.win}</td>
            <td>{record.lose}</td>
            <td>{record.draw}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Everything that was played on this device, and ways to keep it, take it along or delete it. */
function ResultsTemplate() {
  const { t } = useT();
  const canReadResults = useSyncExternalStore(subscribeToNothing, isInBrowser, isBeingBuilt);

  return (
    <div className={styles.root}>
      <Heading as="h1" size="xl">
        {t('results.title')}
      </Heading>
      {canReadResults && <Results />}
    </div>
  );
}

ResultsTemplate.displayName = 'ResultsTemplate';

export default ResultsTemplate;
