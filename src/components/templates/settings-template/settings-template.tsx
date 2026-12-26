'use client';

import { useState } from 'react';

import Avatar from '@/components/atoms/avatar/avatar';
import Heading from '@/components/atoms/heading/heading';
import SwitchRow from '@/components/atoms/switch-row/switch-row';
import TextField from '@/components/atoms/text-field/text-field';
import Text from '@/components/atoms/text/text';
import ButtonLink from '@/components/molecules/button-link/button-link';
import LookSettings from '@/components/molecules/look-settings/look-settings';
import PageSection from '@/components/molecules/page-section/page-section';
import PicturePicker from '@/components/molecules/picture-picker/picture-picker';
import { hasAccounts } from '@/libraries/constants/account-service';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccount } from '@/libraries/hooks/account/use-account';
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
import { findPicture, PICTURE_KEY } from '@/libraries/utilities/progress/profile';

import CopySection from './components/copy-section';
import DeleteSection from './components/delete-section';
import MoveSection from './components/move-section';
import OfflineSection from './components/offline-section';
import styles from './settings-template.module.scss';

function PlaySection() {
  const { t } = useT();
  const isSoundOn = useStoredText(SOUND_KEY) === 'on';
  // Read again whenever the choice changes.
  useStoredText(MOTION_KEY);
  useStoredText(ALERTS_KEY);
  const [areAlertsRefused, setAreAlertsRefused] = useState(false);

  return (
    <PageSection title={t('settings.playTitle')}>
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
    </PageSection>
  );
}

/** Only there when the site counts its visitors. A browser that says no for its owner is obeyed. */
function PrivacySection() {
  const { t } = useT();
  // Read again whenever the choice changes.
  useStoredText(STATISTICS_KEY);
  const isRefused = doesBrowserRefuse();

  return (
    <PageSection title={t('settings.privacyTitle')}>
      <div className={styles.switches}>
        <SwitchRow
          hint={t(isRefused ? 'settings.statisticsRefused' : 'settings.statisticsHint')}
          isDisabled={isRefused}
          isOn={areStatisticsOn()}
          label={t('settings.statistics')}
          onChange={switchStatistics}
        />
      </div>
    </PageSection>
  );
}

/** The name and the picture that others see. Every change is kept at once, so there is nothing to save. */
function ProfileSection() {
  const { t } = useT();
  const state = useAccount();
  const { names, setName } = usePlayerNames();
  const picture = findPicture(useStoredText(PICTURE_KEY));
  const name = names[0] ?? '';

  // It belongs to the account, where a change goes to every device.
  if (state.status === 'signedIn') {
    return (
      <PageSection
        picture={<Avatar name={name} photo={state.account.photo} picture={picture} size="lg" />}
        text={t('account.settingsSignedIn', { email: state.account.email })}
        title={name}
      >
        <div className={styles.actions}>
          <ButtonLink href="/profile/" variant="secondary">
            {t('account.settingsEdit')}
          </ButtonLink>
        </div>
      </PageSection>
    );
  }

  return (
    <PageSection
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

      <PicturePicker
        name={name}
        onChange={(chosen) => writeStoredText(PICTURE_KEY, chosen ?? '')}
        value={picture}
      />

      {hasAccounts && (
        <>
          <Text tone="muted">{t('account.settingsText')}</Text>

          <div className={styles.actions}>
            <ButtonLink href="/sign-in/" variant="secondary">
              {t('account.signIn.title')}
            </ButtonLink>

            <ButtonLink href="/sign-up/" variant="secondary">
              {t('account.signUp.title')}
            </ButtonLink>
          </div>
        </>
      )}
    </PageSection>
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

          <PageSection text={t('look.text')} title={t('look.title')}>
            <LookSettings />
          </PageSection>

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
