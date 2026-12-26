'use client';

import classNames from 'classnames';
import { useState } from 'react';

import Avatar from '@/components/atoms/avatar/avatar';
import Heading from '@/components/atoms/heading/heading';
import Icon from '@/components/atoms/icon/icon';
import SwitchRow from '@/components/atoms/switch-row/switch-row';
import TextField from '@/components/atoms/text-field/text-field';
import LookSettings from '@/components/molecules/look-settings/look-settings';
import { useT } from '@/libraries/contexts/i18n-context';
import { useIsInBrowser } from '@/libraries/hooks/browser/use-browser-value';
import { useStoredText } from '@/libraries/hooks/browser/use-stored-text';
import {
  PLAYER_NAME_MAX_LENGTH,
  usePlayerNames,
} from '@/libraries/hooks/progress/use-player-names';
import {
  ALERTS_KEY,
  areAlertsOn,
  canShowAlerts,
  switchAlerts,
} from '@/libraries/utilities/browser/alerts';
import {
  isMotionSwitchedOff,
  MOTION_KEY,
  switchMotion,
} from '@/libraries/utilities/browser/motion';
import { canWorkOffline } from '@/libraries/utilities/browser/offline';
import { SOUND_KEY, switchSound } from '@/libraries/utilities/browser/sounds';
import {
  areStatisticsOn,
  doesBrowserRefuse,
  hasStatistics,
  STATISTICS_KEY,
  switchStatistics,
} from '@/libraries/utilities/browser/statistics';
import { writeStoredText } from '@/libraries/utilities/browser/stored-text';
import { findPicture, PICTURE_KEY, PROFILE_PICTURES } from '@/libraries/utilities/progress/profile';

import CopySection from './components/copy-section';
import DeleteSection from './components/delete-section';
import MoveSection from './components/move-section';
import OfflineSection from './components/offline-section';
import SettingsSection from './components/settings-section';
import styles from './settings-template.module.scss';

function PlaySection() {
  const { t } = useT();
  const isSoundOn = useStoredText(SOUND_KEY) === 'on';
  // Read again whenever the choice changes.
  useStoredText(MOTION_KEY);
  useStoredText(ALERTS_KEY);
  const [areAlertsRefused, setAreAlertsRefused] = useState(false);

  return (
    <SettingsSection title={t('settings.playTitle')}>
      <div className={styles.switches}>
        <SwitchRow
          hint={t('settings.soundHint')}
          isOn={isSoundOn}
          label={t('settings.sound')}
          onChange={switchSound}
        />

        {canShowAlerts() && (
          <SwitchRow
            hint={t(areAlertsRefused ? 'settings.alertsRefused' : 'settings.alertsHint')}
            isOn={areAlertsOn()}
            label={t('settings.alerts')}
            onChange={(isOn) =>
              void switchAlerts(isOn).then((isDone) => setAreAlertsRefused(!isDone))
            }
          />
        )}

        <SwitchRow
          hint={t('settings.lessMotionHint')}
          isOn={isMotionSwitchedOff()}
          label={t('settings.lessMotion')}
          onChange={switchMotion}
        />
      </div>
    </SettingsSection>
  );
}

/** Only there when the site counts its visitors. A browser that says no for its owner is obeyed. */
function PrivacySection() {
  const { t } = useT();
  // Read again whenever the choice changes.
  useStoredText(STATISTICS_KEY);
  const isRefused = doesBrowserRefuse();

  return (
    <SettingsSection title={t('settings.privacyTitle')}>
      <div className={styles.switches}>
        <SwitchRow
          hint={t(isRefused ? 'settings.statisticsRefused' : 'settings.statisticsHint')}
          isDisabled={isRefused}
          isOn={areStatisticsOn()}
          label={t('settings.statistics')}
          onChange={switchStatistics}
        />
      </div>
    </SettingsSection>
  );
}

/** The name and the picture that others see. Every change is kept at once, so there is nothing to save. */
function ProfileSection() {
  const { t } = useT();
  const { names, setName } = usePlayerNames();
  const picture = findPicture(useStoredText(PICTURE_KEY));
  const name = names[0] ?? '';

  return (
    <SettingsSection
      picture={<Avatar name={name} picture={picture} size="lg" />}
      text={t('settings.profileText')}
      title={t('settings.profileTitle')}
    >
      <TextField
        autoComplete="nickname"
        label={t('room.nameLabel')}
        maxLength={PLAYER_NAME_MAX_LENGTH}
        onChange={(value) => setName(0, value)}
        placeholder={t('room.namePlaceholder')}
        value={name}
      />

      <div aria-label={t('settings.pictureLabel')} className={styles.pictures} role="group">
        <button
          aria-label={t('settings.noPicture')}
          aria-pressed={!picture}
          className={classNames(styles.picture, !picture && styles.chosen)}
          onClick={() => writeStoredText(PICTURE_KEY, '')}
          type="button"
        >
          <span aria-hidden="true">{name.trim().charAt(0).toUpperCase() || '?'}</span>
        </button>

        {PROFILE_PICTURES.map((option) => (
          <button
            aria-label={t(`settings.pictures.${option}`)}
            aria-pressed={picture === option}
            className={classNames(styles.picture, picture === option && styles.chosen)}
            key={option}
            onClick={() => writeStoredText(PICTURE_KEY, option)}
            type="button"
          >
            <Icon name={option} size={22} />
          </button>
        ))}
      </div>
    </SettingsSection>
  );
}

/** Everything a person can choose for the whole site, and what is kept about them on this device. */
function SettingsTemplate() {
  const { t } = useT();
  const canReadChoices = useIsInBrowser();

  return (
    <div className={styles.root}>
      <Heading as="h1" size="xl">
        {t('settings.title')}
      </Heading>

      {canReadChoices && (
        <>
          <ProfileSection />

          <SettingsSection text={t('look.text')} title={t('look.title')}>
            <LookSettings />
          </SettingsSection>

          <PlaySection />

          {hasStatistics && <PrivacySection />}

          {canWorkOffline() && <OfflineSection />}

          <MoveSection />

          <CopySection />

          <DeleteSection />
        </>
      )}
    </div>
  );
}

SettingsTemplate.displayName = 'SettingsTemplate';

export default SettingsTemplate;
