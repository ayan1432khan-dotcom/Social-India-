import { createContext, useContext } from 'react';
import { MarketItem, Post } from '../types';

export type ShareTarget =
  | { kind: 'post'; post: Post }
  | { kind: 'market'; item: MarketItem };

interface ShareContextValue {
  openShareSheet: (post: Post) => void;
  openMarketShareSheet: (item: MarketItem) => void;
}

export const ShareContext = createContext<ShareContextValue | null>(null);

export function useShareSheet(): ShareContextValue | null {
  return useContext(ShareContext);
}
