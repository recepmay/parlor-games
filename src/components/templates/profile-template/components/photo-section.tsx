'use client';

import { type ChangeEvent, useRef, useState } from 'react';

import type { Account } from '@/libraries/utilities/account/account-state';

import Icon from '@/components/atoms/icon/icon';
import Text from '@/components/atoms/text/text';
import Button from '@/components/molecules/button/button';
import PageSection from '@/components/molecules/page-section/page-section';
import RequestNotice from '@/components/molecules/request-notice/request-notice';
import PhotoCropper from '@/components/organisms/photo-cropper/photo-cropper';
import { useT } from '@/libraries/contexts/i18n-context';
import { useAccountRequest } from '@/libraries/hooks/account/use-account-request';
import { deletePhoto, savePhoto } from '@/libraries/utilities/account/account-actions';
import { LARGEST_FILE_BYTES, openPhoto } from '@/libraries/utilities/account/photo-image';

import styles from '../profile-template.module.scss';

export interface PhotoSectionProps {
  account: Account;
}

const BYTES_PER_MEGABYTE = 1024 * 1024;

/** The photo of somebody: choosing one, cutting it out, and taking it away again. */
function PhotoSection({ account }: PhotoSectionProps) {
  const { t } = useT();
  const { isBusy, problem, send, setProblem } = useAccountRequest();
  const [opened, setOpened] = useState<HTMLCanvasElement | null>(null);
  const [notice, setNotice] = useState<null | string>(null);
  const field = useRef<HTMLInputElement>(null);
  const chooseButton = useRef<HTMLButtonElement>(null);

  const choose = async (event: ChangeEvent<HTMLInputElement>) => {
    const [file] = event.target.files ?? [];
    setNotice(null);
    setProblem(null);
    if (!file) return;

    if (file.size > LARGEST_FILE_BYTES) {
      const size = LARGEST_FILE_BYTES / BYTES_PER_MEGABYTE;
      setNotice(t('account.profile.photoTooLarge', { size }));
    } else {
      try {
        setOpened(await openPhoto(file));
      } catch {
        setNotice(t('account.profile.photoUnreadable'));
      }
    }

    // The same file can be chosen again.
    if (field.current) field.current.value = '';
  };

  const close = (message: null | string) => {
    setOpened(null);
    setNotice(message);
    // What had the focus is gone.
    requestAnimationFrame(() => chooseButton.current?.focus());
  };

  const save = async (photo: Blob) => {
    if (await send(() => savePhoto(photo))) close(t('account.profile.photoSaved'));
  };

  const remove = async () => {
    setNotice(null);
    if (await send(deletePhoto)) close(t('account.profile.photoRemoved'));
  };

  return (
    <PageSection text={t('account.profile.photoText')} title={t('account.profile.photoTitle')}>
      {opened ? (
        <PhotoCropper
          isBusy={isBusy}
          onCancel={() => close(null)}
          onSave={(photo) => void save(photo)}
          photo={opened}
        />
      ) : (
        <div className={styles.photoRow}>
          {account.photo ? (
            // eslint-disable-next-line @next/next/no-img-element -- it is kept on the device, so there is nothing to load
            <img alt={t('account.profile.photoAlt')} className={styles.photo} src={account.photo} />
          ) : (
            <span className={styles.photo}>
              <Icon name="camera" size={36} />
            </span>
          )}

          <div className={styles.actions}>
            <Button
              icon="upload"
              isBusy={isBusy}
              onClick={() => field.current?.click()}
              ref={chooseButton}
              variant="secondary"
            >
              {t(account.photoVersion ? 'account.profile.changePhoto' : 'account.profile.addPhoto')}
            </Button>

            {account.photoVersion && (
              <Button icon="delete" isBusy={isBusy} onClick={() => void remove()} variant="ghost">
                {t('account.profile.removePhoto')}
              </Button>
            )}
          </div>
        </div>
      )}

      <input
        accept="image/*"
        aria-label={t('account.profile.addPhoto')}
        hidden
        onChange={(event) => void choose(event)}
        ref={field}
        type="file"
      />

      {!opened && (
        <Text size="sm" tone="muted">
          {t('account.profile.photoTypes')}
        </Text>
      )}

      <RequestNotice done={notice} problem={problem} />
    </PageSection>
  );
}

PhotoSection.displayName = 'PhotoSection';

export default PhotoSection;
