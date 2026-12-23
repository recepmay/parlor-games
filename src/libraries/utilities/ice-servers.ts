/**
 * The relay and discovery servers WebRTC may use to connect two browsers. Most home connections
 * work with the free STUN servers PeerJS already uses. A small share of connections (some phone
 * networks, offices, strict routers) can only be connected through a TURN relay, which has to be
 * provided by whoever deploys the site.
 *
 * Set `NEXT_PUBLIC_ICE_SERVERS` at build time to a JSON list, for example
 * `[{"urls":"stun:stun.l.google.com:19302"},{"urls":"turn:turn.example.com:443?transport=tcp","username":"name","credential":"secret"}]`.
 * TURN credentials end up in the page, so use a service that issues limited, rotatable credentials.
 */
export interface IceServer {
  credential?: string;
  urls: string | string[];
  username?: string;
}

const isText = (value: unknown): value is string => typeof value === 'string';

/** The configured servers, or undefined to keep the library's own defaults. Bad settings are ignored. */
export function parseIceServers(setting: string | undefined): IceServer[] | undefined {
  if (!setting) return undefined;
  try {
    const parsed: unknown = JSON.parse(setting);
    return Array.isArray(parsed) && parsed.length > 0 && parsed.every(isIceServer)
      ? parsed
      : undefined;
  } catch {
    return undefined;
  }
}

function isIceServer(value: unknown): value is IceServer {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  const hasUrls =
    isText(candidate.urls) || (Array.isArray(candidate.urls) && candidate.urls.every(isText));
  const hasOptionalText = [candidate.username, candidate.credential].every(
    (field) => field === undefined || isText(field)
  );
  return hasUrls && hasOptionalText;
}
