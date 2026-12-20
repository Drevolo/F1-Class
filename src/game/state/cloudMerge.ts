// Lógica pura de reconciliação entre saves locais e remotos.
// Sem rede e sem aleatoriedade: fácil de testar e segura para usar no browser.

export interface SyncMark {
  hash: string;
  remoteAt: number;
}

export interface RemoteStory {
  storyId: string;
  raw: string;
  updatedAt: string;
}

export interface SyncPlan {
  stories: Record<string, string>;
  push: string[];
  marks: Record<string, SyncMark>;
}

export function hashRaw(raw: string): string {
  let hash = 2166136261;
  for (let i = 0; i < raw.length; i++) {
    hash ^= raw.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

function remoteTime(iso: string): number {
  const time = Date.parse(iso);
  return Number.isFinite(time) ? time : 0;
}

/**
 * Mantém o save local como fonte de verdade quando ele mudou desde a última
 * sincronização. Só aceita a versão remota quando o local está intacto e o
 * remoto é mais novo (comparando apenas timestamps do servidor).
 */
export function planSync(
  local: Record<string, string>,
  remote: RemoteStory[],
  marks: Record<string, SyncMark>,
): SyncPlan {
  const stories: Record<string, string> = { ...local };
  const nextMarks: Record<string, SyncMark> = { ...marks };
  const push = new Set<string>();
  const byId = new Map(remote.map((story) => [story.storyId, story]));

  for (const [id, raw] of Object.entries(stories)) {
    const incoming = byId.get(id);
    if (!incoming) {
      push.add(id);
      continue;
    }
    const localHash = hashRaw(raw);
    const incomingHash = hashRaw(incoming.raw);
    const mark = marks[id];
    if (mark && mark.hash === incomingHash) {
      nextMarks[id] = mark;
      continue;
    }
    const changedLocally = !mark || mark.hash !== localHash;
    const newerRemotely = remoteTime(incoming.updatedAt) > (mark?.remoteAt ?? 0);
    if (!changedLocally && newerRemotely) {
      stories[id] = incoming.raw;
      nextMarks[id] = { hash: incomingHash, remoteAt: remoteTime(incoming.updatedAt) };
    } else {
      push.add(id);
    }
  }

  for (const incoming of remote) {
    if (incoming.storyId in stories) continue;
    stories[incoming.storyId] = incoming.raw;
    nextMarks[incoming.storyId] = {
      hash: hashRaw(incoming.raw),
      remoteAt: remoteTime(incoming.updatedAt),
    };
  }

  for (const [id, raw] of Object.entries(stories)) {
    const mark = nextMarks[id];
    if (!mark || mark.hash !== hashRaw(raw)) push.add(id);
  }

  return { stories, push: [...push], marks: nextMarks };
}
