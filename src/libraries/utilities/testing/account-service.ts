/**
 * A stand-in for the account service, for tests. It answers the same web requests as Supabase does
 * and keeps everything in memory, so the tests use the real library. It knows the rules of
 * `supabase/migrations` as far as the site relies on them, not more.
 */
export const SERVICE_ADDRESS = 'https://accounts.example';

export interface ServiceAnswer {
  body: Buffer | null | string;
  headers: Record<string, string>;
  status: number;
}

export interface ServiceMail {
  /** What somebody types who does not open the link. */
  code: string;
  kind: 'email' | 'email_change' | 'recovery';
  to: string;
  tokenHash: string;
}

export interface ServiceRequest {
  body: Buffer | null;
  headers: Record<string, string>;
  method: string;
  url: string;
}

interface Person {
  email: string;
  id: string;
  isConfirmed: boolean;
  metadata: Record<string, unknown>;
  nextEmail?: string;
  password?: string;
}

type Row = Record<string, unknown>;

const CORS = { 'access-control-allow-headers': '*', 'access-control-allow-origin': '*' };

const answer = (status: number, content: unknown, headers = {}): ServiceAnswer => ({
  body: content === null ? null : JSON.stringify(content),
  headers: { ...CORS, 'content-type': 'application/json', ...headers },
  status,
});

const refuse = (status: number, code: string) =>
  answer(status, { code: status, error_code: code, msg: code });

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

export type AccountServiceStub = ReturnType<typeof createAccountService>;

export function createAccountService() {
  const people: Person[] = [];
  const mails: ServiceMail[] = [];
  const profiles = new Map<string, Row>();
  const saves = new Map<string, Row>();
  const photos = new Map<string, Buffer>();
  const sessions = new Map<string, string>();
  const codes = new Map<string, string>();
  let count = 0;
  const service = { isDown: false, mails, people, photos, profiles, saves };

  const createId = () => {
    count += 1;

    return `00000000-0000-4000-8000-${String(count).padStart(12, '0')}`;
  };

  const find = (email: unknown) => people.find((person) => person.email === email);

  const addPerson = (details: Partial<Person> & { email: string }): Person => {
    const person = { id: createId(), isConfirmed: false, metadata: {}, ...details };
    people.push(person);

    return person;
  };

  const sendMail = (kind: ServiceMail['kind'], to: string) =>
    mails.push({ code: String(100_000 + mails.length), kind, to, tokenHash: createId() });

  const describePerson = ({ email, id, metadata }: Person) => ({
    app_metadata: {},
    aud: 'authenticated',
    created_at: '2026-12-26T12:00:00Z',
    email,
    id,
    identities: [{ id, provider: 'email' }],
    user_metadata: metadata,
  });

  const openSession = (person: Person) => {
    const refreshToken = createId();
    sessions.set(refreshToken, person.id);
    const expiresAt = Math.round(Date.now() / 1000) + 3600;

    return answer(200, {
      access_token: `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ exp: expiresAt, session: refreshToken, sub: person.id })}.c2lnbmF0dXJl`,
      expires_at: expiresAt,
      expires_in: 3600,
      refresh_token: refreshToken,
      token_type: 'bearer',
      user: describePerson(person),
    });
  };

  /** The session that a request belongs to, as long as it was not ended. */
  const sessionOf = ({ authorization = '' }: Record<string, string>) => {
    try {
      const claims = JSON.parse(
        Buffer.from(authorization.split('.')[1] ?? '', 'base64url').toString()
      ) as { session: string; sub: string };

      return sessions.has(claims.session) ? claims : null;
    } catch {
      return null;
    }
  };

  const answerAuth = (path: string, query: URLSearchParams, request: ServiceRequest) => {
    const input = JSON.parse(request.body?.toString() || '{}') as Record<string, string> & {
      data?: Row;
    };

    const session = sessionOf(request.headers);
    const own = people.find((person) => person.id === session?.sub);

    switch (path) {
      case 'logout': {
        for (const [token, id] of sessions) {
          const isThisOne = token === session?.session;
          const scope = query.get('scope');
          const isMeant = scope === 'global' || isThisOne === (scope !== 'others');
          if (id === own?.id && isMeant) sessions.delete(token);
        }

        return answer(204, null);
      }

      case 'otp': {
        if (!find(input.email)) addPerson({ email: String(input.email) });
        sendMail('email', String(input.email));

        return answer(200, {});
      }

      case 'recover':

      case 'resend': {
        // It never tells whether somebody has an account.
        if (find(input.email))
          sendMail(path === 'recover' ? 'recovery' : 'email', String(input.email));

        return answer(200, {});
      }

      case 'signup': {
        const known = find(input.email);
        if (known) return answer(200, { ...describePerson(known), identities: [] });

        const person = addPerson({
          email: String(input.email),
          metadata: input.data ?? {},
          password: input.password,
        });

        sendMail('email', person.email);

        return answer(200, describePerson(person));
      }

      case 'token': {
        const kind = query.get('grant_type');

        if (kind === 'password') {
          const person = find(input.email);
          if (!person || person.password !== input.password)
            return refuse(400, 'invalid_credentials');

          return person.isConfirmed ? openSession(person) : refuse(400, 'email_not_confirmed');
        }

        const tokens = kind === 'pkce' ? codes : sessions;
        const token = String(kind === 'pkce' ? input.auth_code : input.refresh_token);
        const person = people.find(({ id }) => id === tokens.get(token));
        tokens.delete(token);

        return person ? openSession(person) : refuse(400, 'session_not_found');
      }

      case 'user': {
        if (!own) return refuse(403, 'session_not_found');

        if (request.method === 'PUT') {
          if (input.password && input.password === own.password)
            return refuse(422, 'same_password');
          if (input.password) own.password = input.password;

          if (input.email) {
            own.nextEmail = input.email;
            sendMail('email_change', input.email);
          }
        }

        return answer(200, describePerson(own));
      }

      case 'verify': {
        const place = mails.findIndex(({ code, kind, to, tokenHash }) =>
          input.token_hash
            ? tokenHash === input.token_hash
            : code === input.token && to === input.email && kind === input.type
        );

        const [mail] = place === -1 ? [] : mails.splice(place, 1);
        const person = people.find(({ email, nextEmail }) => [email, nextEmail].includes(mail?.to));
        if (!mail || !person) return refuse(403, 'otp_expired');
        person.isConfirmed = true;
        if (mail.kind === 'email_change') person.email = mail.to;

        return openSession(person);
      }

      default:
        return refuse(404, 'not_found');
    }
  };

  const answerRows = (table: string, query: URLSearchParams, request: ServiceRequest) => {
    const userId = sessionOf(request.headers)?.sub;
    if (!userId) return answer(401, { code: '42501', message: 'permission denied' });

    if (table === 'rpc/delete_own_account') {
      people.splice(
        people.findIndex(({ id }) => id === userId),
        1
      );

      profiles.delete(userId);
      saves.delete(userId);

      return answer(204, null);
    }

    const rows = table === 'profiles' ? profiles : saves;
    const input = JSON.parse(request.body?.toString() || '{}') as Row;
    let found = rows.get(userId);

    if (request.method === 'POST') {
      if (found) return answer(409, { code: '23505', message: 'duplicate key' });
      if (table === 'saves' && !profiles.has(userId))
        return answer(409, { code: '23503', message: 'no profile' });
      found = input;
      rows.set(userId, found);
    } else if (request.method === 'PATCH') {
      const revision = query.get('revision');
      if (revision && revision !== `eq.${String(found?.revision)}`) found = undefined;

      if (found) {
        found = { ...found, ...input };
        rows.set(userId, found);
      }
    }

    if (request.headers.accept?.includes('pgrst.object'))
      return found
        ? answer(200, found)
        : answer(406, {
            code: 'PGRST116',
            details: 'The result contains 0 rows',
            message: '0 rows',
          });

    return answer(200, found ? [found] : []);
  };

  const answerFiles = (path: string, request: ServiceRequest) => {
    const userId = sessionOf(request.headers)?.sub;
    if (!userId) return answer(400, { error: 'Unauthorized', message: 'no', statusCode: '403' });

    if (request.method === 'DELETE') {
      photos.delete(userId);

      return answer(200, []);
    }

    if (!path.endsWith(`photos/${userId}/photo.jpg`))
      return answer(400, { error: 'Unauthorized', message: 'no', statusCode: '403' });

    if (request.method !== 'GET') {
      photos.set(userId, pictureIn(request.body));

      return answer(200, { Id: '1', Key: path });
    }

    const photo = photos.get(userId);
    if (!photo) return answer(400, { error: 'not_found', message: 'no', statusCode: '404' });

    return { body: photo, headers: { ...CORS, 'content-type': 'image/jpeg' }, status: 200 };
  };

  return Object.assign(service, {
    addPerson,
    /** Answers a request of the library, or of a browser that is sent to Google. */
    handle(request: ServiceRequest): ServiceAnswer {
      const { pathname, searchParams } = new URL(request.url);
      if (request.method === 'OPTIONS')
        return answer(204, null, { 'access-control-allow-methods': '*' });
      if (service.isDown) return answer(503, { message: 'down' });
      const [, part = '', , ...rest] = pathname.split('/');
      const path = rest.join('/');

      if (path === 'authorize') {
        // Somebody at Google whose name is known there.
        const person =
          find('grace@example.com') ??
          addPerson({
            email: 'grace@example.com',
            isConfirmed: true,
            metadata: { full_name: 'Grace Hopper' },
          });

        const code = createId();
        codes.set(code, person.id);
        const target = new URL(searchParams.get('redirect_to') ?? '');
        target.searchParams.set('code', code);

        return answer(302, null, { location: target.href });
      }

      if (part === 'auth') return answerAuth(path, searchParams, request);
      if (part === 'rest') return answerRows(path, searchParams, request);

      return answerFiles(path, request);
    },
    openSessions: () => sessions.size,
  });
}

/** What a browser sends for a photo has other parts around the picture itself. */
function pictureIn(body: Buffer | null): Buffer {
  const start = body?.indexOf(Buffer.from([0xff, 0xd8])) ?? -1;
  const end = body?.lastIndexOf(Buffer.from([0xff, 0xd9])) ?? -1;

  return body && start >= 0 && end > start ? body.subarray(start, end + 2) : Buffer.from('picture');
}

/** Lets the code under test talk to the stand-in instead of the internet. */
export const fetchFrom =
  (service: AccountServiceStub): typeof fetch =>
  async (input, options) => {
    if (service.isDown) throw new TypeError('Failed to fetch');
    // The form of jsdom is unknown to the request of Node.
    const isForm = options?.body instanceof FormData;
    const request = new Request(input, isForm ? { ...options, body: 'picture' } : options);

    const { body, headers, status } = service.handle({
      body: Buffer.from(await request.arrayBuffer()),
      headers: Object.fromEntries(request.headers),
      method: request.method,
      url: request.url,
    });

    return new Response(status === 204 ? null : (body as BodyInit | null), { headers, status });
  };
