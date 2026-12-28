import { ChatMessage } from '../types';

export function normalizeUserKey(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function getCanonicalPairRoomId(userA: string, userB: string): string {
  const a = normalizeUserKey(userA);
  const b = normalizeUserKey(userB);
  const sorted = [a, b].sort();
  return `pair:${sorted[0]}::${sorted[1]}`;
}

export function getDirectRoomIdForUsers(
  currentUserName: string,
  peerName: string
): string {
  const me = normalizeUserKey(currentUserName);
  const peer = normalizeUserKey(peerName);

  if (me === 'faiyazul ali') {
    if (peer === 'rahul sharma') return 'rahul';
    if (peer === 'anjali verma') return 'anjali';
  }
  if (me === 'rahul sharma' && peer === 'faiyazul ali') {
    return 'rahul';
  }
  if (me === 'anjali verma' && peer === 'faiyazul ali') {
    return 'anjali';
  }

  return getCanonicalPairRoomId(currentUserName, peerName);
}

export function doesMessageBelongToPeerRoom(
  msg: Pick<ChatMessage, 'roomId' | 'sender'>,
  currentUserName: string,
  peerName: string
): boolean {
  if (msg.roomId === 'community') return false;

  const me = normalizeUserKey(currentUserName);
  const peer = normalizeUserKey(peerName);
  const canonicalId = getCanonicalPairRoomId(currentUserName, peerName);

  if (msg.roomId === canonicalId) return true;

  // Legacy 'rahul' / 'anjali' starter rooms belong exclusively to (Faiyazul Ali <-> Rahul / Anjali)
  const isFaiyazulRahul =
    (me === 'faiyazul ali' && peer === 'rahul sharma') ||
    (me === 'rahul sharma' && peer === 'faiyazul ali');
  if (isFaiyazulRahul && msg.roomId === 'rahul') return true;

  const isFaiyazulAnjali =
    (me === 'faiyazul ali' && peer === 'anjali verma') ||
    (me === 'anjali verma' && peer === 'faiyazul ali');
  if (isFaiyazulAnjali && msg.roomId === 'anjali') return true;

  // Legacy 'dm:<Peer>' messages match bilaterally between sender and target
  if (msg.roomId.startsWith('dm:')) {
    const roomTarget = normalizeUserKey(msg.roomId.slice(3));
    const sender = normalizeUserKey(msg.sender);
    if (roomTarget === peer && (sender === me || sender === peer)) return true;
    if (roomTarget === me && sender === peer) return true;
  }

  return false;
}

export function doesMessageBelongToRoom(
  msg: Pick<ChatMessage, 'roomId' | 'sender'>,
  roomId: string,
  currentUserName: string
): boolean {
  if (roomId === 'community') {
    return msg.roomId === 'community';
  }
  const peerName = getPeerNameForRoom(roomId, currentUserName);
  if (!peerName) return msg.roomId === roomId;
  return doesMessageBelongToPeerRoom(msg, currentUserName, peerName);
}

export function getPeerNameForRoom(
  roomId: string,
  currentUserName: string,
  knownNames: string[] = []
): string {
  if (roomId === 'community') return 'community';

  const me = normalizeUserKey(currentUserName);

  if (roomId === 'rahul') {
    return me === 'rahul sharma' ? 'Faiyazul Ali' : 'Rahul Sharma';
  }
  if (roomId === 'anjali') {
    return me === 'anjali verma' ? 'Faiyazul Ali' : 'Anjali Verma';
  }
  if (roomId.startsWith('dm:')) {
    return roomId.slice(3);
  }
  if (roomId.startsWith('pair:')) {
    const rest = roomId.slice(5);
    const parts = rest.split('::');
    if (parts.length === 2) {
      const peerKey = parts[0] === me ? parts[1] : parts[0];
      const matched = knownNames.find(
        (candidate) => normalizeUserKey(candidate) === peerKey
      );
      if (matched) return matched;
      return peerKey
        .split(' ')
        .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
        .join(' ');
    }
  }
  return roomId;
}
