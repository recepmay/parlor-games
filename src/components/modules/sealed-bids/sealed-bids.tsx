'use client';

import { type FormEvent, useId, useMemo, useState } from 'react';

import type { GameProps } from '@/types/game';

import RangeField from '@/components/atoms/range-field/range-field';
import ScoreBoard from '@/components/atoms/score-board/score-board';
import StatusLine from '@/components/atoms/status-line/status-line';
import TextField from '@/components/atoms/text-field/text-field';
import Button from '@/components/molecules/button/button';
import { useT } from '@/libraries/contexts/i18n-context';
import { focusOnMount } from '@/libraries/utilities/focus';
import layout from '@/styles/layout.module.scss';

import ItemArt from './components/item-art';
import {
  buildLots,
  cpuBid,
  initialStanding,
  isValidBid,
  judgeMatch,
  LOT_COUNT,
  maxBid,
  resolveRound,
  type RoundResult,
  type Standing,
  worth,
} from './sealed-bids.logic';
import styles from './sealed-bids.module.scss';

/** A small coin shown beside the coin counts. */
const COIN_EMOJI = '🪙';

function SealedBids({ difficulty, onFinish }: GameProps) {
  const { t } = useT();
  const errorId = useId();
  const [index, setIndex] = useState(0);
  const [standing, setStanding] = useState<Standing>(initialStanding);
  const [bid, setBid] = useState('');
  const [error, setError] = useState(false);
  const [result, setResult] = useState<null | RoundResult>(null);
  const [history, setHistory] = useState<RoundResult[]>([]);

  const lots = useMemo(() => buildLots(), []);
  const lot = lots[index] as (typeof lots)[number];
  const bidLimit = maxBid(standing.youChips, lot.tier);
  const itemName = t(`play.sealedBids.items.${lot.id}.name`);
  const last = index + 1 >= LOT_COUNT;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (result) return;
    const amount = Number(bid);
    if (bid.trim() === '' || !isValidBid(amount, standing.youChips, lot.tier)) {
      setError(true);
      return;
    }
    setError(false);
    const cpu = cpuBid(standing.cpuChips, lot, difficulty);
    const resolved = resolveRound(standing, lot, amount, cpu);
    setStanding(resolved.standing);
    setResult(resolved.result);
    setHistory((previousHistory) => [...previousHistory, resolved.result]);
  };

  const next = () => {
    if (last) {
      onFinish({
        outcome: judgeMatch(standing),
        summary: t('play.sealedBids.summary', {
          cpu: worth(standing.cpuChips, standing.cpuHaul),
          you: worth(standing.youChips, standing.youHaul),
        }),
      });
      return;
    }
    setIndex(index + 1);
    setResult(null);
    setBid('');
  };

  const status = (() => {
    if (!result) return { text: t('play.sealedBids.prompt'), tone: 'neutral' as const };
    if (result.winner === 'none')
      return {
        text: t('play.sealedBids.tied', { bid: result.youBid, item: itemName, value: lot.value }),
        tone: 'neutral' as const,
      };
    if (result.winner === 'cpu')
      return {
        text: t('play.sealedBids.cpuWon', { cpu: result.cpuBid, item: itemName, value: lot.value }),
        tone: 'cpu' as const,
      };
    const delta = lot.value - result.youBid;
    const text =
      delta > 0
        ? t('play.sealedBids.youWonProfit', {
            delta,
            item: itemName,
            value: lot.value,
            you: result.youBid,
          })
        : delta < 0
          ? t('play.sealedBids.youWonLoss', {
              delta: -delta,
              item: itemName,
              value: lot.value,
              you: result.youBid,
            })
          : t('play.sealedBids.youWonEven', {
              item: itemName,
              value: lot.value,
              you: result.youBid,
            });
    return { text, tone: delta >= 0 ? ('you' as const) : ('cpu' as const) };
  })();

  return (
    <div className={layout.stack}>
      <ScoreBoard
        cpu={{
          label: t('play.sealedBids.worth', { name: t('common.cpu') }),
          score: worth(standing.cpuChips, standing.cpuHaul),
        }}
        middle={t('race.round', { current: index + 1, total: LOT_COUNT })}
        you={{
          label: t('play.sealedBids.worth', { name: t('common.you') }),
          score: worth(standing.youChips, standing.youHaul),
        }}
      />

      <div className={styles.table}>
        <div className={styles.purse}>
          <span className={styles.purseLabel}>{t('play.sealedBids.yourChips')}</span>
          <strong className={styles.purseValue}>
            <span aria-hidden className={styles.coin}>
              {COIN_EMOJI}
            </span>
            {standing.youChips}
          </strong>
        </div>
        <div className={styles.item} key={index}>
          <ItemArt art={lot.art} className={styles.art} />
          <span className={styles.itemName}>{itemName}</span>
          <span className={styles.itemHint}>{t(`play.sealedBids.items.${lot.id}.hint`)}</span>
          <span className={styles.itemCondition}>
            {t('play.sealedBids.condition', {
              condition: t(`play.sealedBids.conditions.${lot.condition}`),
            })}
          </span>
          <span className={styles.itemValue}>
            {result
              ? t('play.sealedBids.worthReveal', { value: lot.value })
              : t('play.sealedBids.worthHidden')}
          </span>
        </div>
        <div className={styles.purse}>
          <span className={styles.purseLabel}>{t('play.sealedBids.cpuChips')}</span>
          <strong className={styles.purseValue}>
            <span aria-hidden className={styles.coin}>
              {COIN_EMOJI}
            </span>
            {standing.cpuChips}
          </strong>
        </div>
      </div>

      <form className={styles.form} noValidate onSubmit={submit}>
        <TextField
          aria-describedby={error ? errorId : undefined}
          disabled={result !== null}
          inputMode="numeric"
          invalid={error}
          label={t('play.sealedBids.bidLabel', { max: bidLimit })}
          max={bidLimit}
          min={0}
          onChange={(value) => {
            setBid(value);
            setError(false);
          }}
          size="large"
          step={1}
          type="number"
          value={bid}
          width="compact"
        />
        <RangeField
          disabled={result !== null}
          hideLabel
          label={t('play.sealedBids.sliderLabel')}
          max={bidLimit}
          min={0}
          onChange={(value) => {
            setBid(String(value));
            setError(false);
          }}
          value={Math.min(bidLimit, Number(bid) || 0)}
        />
        {error && (
          <p className={styles.error} id={errorId} role="alert">
            {t('play.sealedBids.invalid', { max: bidLimit })}
          </p>
        )}
        {!result && (
          <Button type="submit" variant="accent">
            {t('play.sealedBids.lockIn')}
          </Button>
        )}
      </form>

      <StatusLine tone={status.tone}>{status.text}</StatusLine>

      <div className={layout.actionSlot}>
        {result && (
          <Button icon="next" iconAfter onClick={next} ref={focusOnMount} variant="accent">
            {last ? t('race.seeResult') : t('race.next')}
          </Button>
        )}
      </div>

      {history.length > 0 && (
        <table className={styles.history}>
          <caption>{t('play.sealedBids.historyCaption')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('play.sealedBids.colItem')}</th>
              <th scope="col">{t('play.sealedBids.colWorth')}</th>
              <th scope="col">{t('common.you')}</th>
              <th scope="col">{t('common.cpu')}</th>
              <th scope="col">{t('play.sealedBids.colWinner')}</th>
            </tr>
          </thead>
          <tbody>
            {history.map((row, roundIndex) => (
              <tr key={roundIndex}>
                <td>{t(`play.sealedBids.items.${row.lot.id}.name`)}</td>
                <td>{row.lot.value}</td>
                <td>{row.youBid}</td>
                <td>{row.cpuBid}</td>
                <td>
                  {row.winner === 'you'
                    ? t('common.you')
                    : row.winner === 'cpu'
                      ? t('common.cpu')
                      : t('play.sealedBids.noSale')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

SealedBids.displayName = 'SealedBids';

export default SealedBids;
