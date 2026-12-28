import { Friend, FriendRequestItem, FriendshipState } from '../types';
import { normalizeUserKey } from './chatRooms';

export function getFriendshipStateForUser(
  currentUserName: string,
  targetUserName: string,
  friends?: Friend[],
  friendRequests?: FriendRequestItem[]
): FriendshipState {
  const me = normalizeUserKey(currentUserName);
  const target = normalizeUserKey(targetUserName);
  if (!target || me === target) return 'self';

  if (friends?.some((f) => normalizeUserKey(f.name) === target && f.added)) {
    return 'friends';
  }

  if (friendRequests && friendRequests.length > 0) {
    const outgoing = friendRequests.find(
      (r) =>
        r.status === 'pending' &&
        normalizeUserKey(r.fromUserName) === me &&
        normalizeUserKey(r.toUserName) === target
    );
    if (outgoing) return 'pending_outgoing';

    const incoming = friendRequests.find(
      (r) =>
        r.status === 'pending' &&
        normalizeUserKey(r.fromUserName) === target &&
        normalizeUserKey(r.toUserName) === me
    );
    if (incoming) return 'pending_incoming';
  }

  return 'none';
}
