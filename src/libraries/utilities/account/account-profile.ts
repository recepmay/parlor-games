import type { SupabaseClient } from '@supabase/supabase-js';

import { isObject, isText } from '@/libraries/utilities/data/type-guards';
import { findPicture, type ProfilePicture } from '@/libraries/utilities/progress/profile';

import type { Entries } from './merge-play-data';
import type { SaveStore } from './play-data-sync';

/** The tables and the folder in `supabase/migrations`. Nothing else in the site knows their names. */
const PROFILES = 'profiles';
const SAVES = 'saves';
const PHOTOS = 'photos';
const COLUMNS = 'name, picture, photo_updated_at';
const DUPLICATE_ROW = '23505';

export interface Profile extends ProfileDetails {
  /** Changes with every new photo. Null without one. */
  photoVersion: null | string;
}

export interface ProfileDetails {
  name: string;
  /** What others see in a room. Without one it is the first letter of the name. */
  picture?: ProfilePicture;
}

const photoPathOf = (userId: string): string => `${userId}/photo.jpg`;

function toProfile(row: unknown): Profile {
  const { name, photo_updated_at: photoVersion, picture } = isObject(row) ? row : {};

  return {
    name: isText(name) ? name : '',
    photoVersion: isText(photoVersion) ? photoVersion : null,
    picture: findPicture(picture),
  };
}

const toRow = ({ name, picture }: ProfileDetails) => ({ name, picture: picture ?? null });

/** Only after somebody has said to be old enough and to accept the privacy text. */
export async function createProfile(
  client: SupabaseClient,
  userId: string,
  details: ProfileDetails
): Promise<Profile> {
  const { data } = await client
    .from(PROFILES)
    .insert({ id: userId, ...toRow(details) })
    .select(COLUMNS)
    .single()
    .throwOnError();

  return toProfile(data);
}

export async function downloadPhoto(
  client: SupabaseClient,
  userId: string,
  photoVersion: string
): Promise<Blob> {
  const { data, error } = await client.storage
    .from(PHOTOS)
    .download(photoPathOf(userId), { cacheNonce: photoVersion });

  if (error) throw error;

  return data;
}

/** Null for somebody who has signed in but did not finish making the account. */
export async function readProfile(client: SupabaseClient): Promise<null | Profile> {
  const { data } = await client.from(PROFILES).select(COLUMNS).maybeSingle().throwOnError();

  return data ? toProfile(data) : null;
}

export async function removePhoto(client: SupabaseClient, userId: string): Promise<void> {
  const { error } = await client.storage.from(PHOTOS).remove([photoPathOf(userId)]);
  if (error) throw error;
  await client.from(PROFILES).update({ photo_updated_at: null }).eq('id', userId).throwOnError();
}

export async function updateProfile(
  client: SupabaseClient,
  userId: string,
  details: ProfileDetails
): Promise<void> {
  await client.from(PROFILES).update(toRow(details)).eq('id', userId).throwOnError();
}

/** Takes the place of the photo from before. Returns the new version. */
export async function uploadPhoto(
  client: SupabaseClient,
  userId: string,
  photo: Blob
): Promise<string> {
  const { error } = await client.storage.from(PHOTOS).upload(photoPathOf(userId), photo, {
    cacheControl: '0',
    contentType: 'image/jpeg',
    upsert: true,
  });

  if (error) throw error;
  const photoVersion = new Date().toISOString();

  // Read back, because the service writes the same moment in another way.
  const { data } = await client
    .from(PROFILES)
    .update({ photo_updated_at: photoVersion })
    .eq('id', userId)
    .select(COLUMNS)
    .single()
    .throwOnError();

  return toProfile(data).photoVersion ?? photoVersion;
}

/** Where the results of somebody are kept, for `play-data-sync.ts`. */
export const saveStoreOf = (client: SupabaseClient, userId: string): SaveStore => ({
  read: async () => {
    const { data } = await client
      .from(SAVES)
      .select('entries, revision')
      .maybeSingle()
      .throwOnError();

    return data ? { entries: data.entries as Entries, revision: Number(data.revision) } : null;
  },
  write: async (entries, revision) => {
    if (revision === null) {
      const { error } = await client.from(SAVES).insert({ entries, revision: 1, user_id: userId });
      if (error && error.code !== DUPLICATE_ROW) throw error;

      return !error;
    }

    const { data } = await client
      .from(SAVES)
      .update({ entries, revision: revision + 1 })
      .eq('user_id', userId)
      .eq('revision', revision)
      .select('revision')
      .throwOnError();

    return data.length > 0;
  },
});
