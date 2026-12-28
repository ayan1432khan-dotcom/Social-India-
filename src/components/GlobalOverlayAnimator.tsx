import { useEffect } from 'react';

type DismissMode = 'split-door' | 'fly-up';

interface OverlayTarget {
  rootEl: HTMLElement;
  panelEl: HTMLElement;
  backdropEl: HTMLElement | null;
}

interface OverlaySnapshot {
  rootEl: HTMLElement;
  panelEl: HTMLElement;
  rect: DOMRect;
  clone: HTMLElement;
  scrollTops: number[];
  backdropBg: string | null;
  backdropFilter: string | null;
}

interface PendingDismiss {
  mode: DismissMode;
  swipeStartY: number;
  snapshot: OverlaySnapshot;
  expiresAt: number;
}

interface TouchSwipeSession {
  startX: number;
  startY: number;
  deltaY: number;
  locked: 'none' | 'up' | 'other';
  overlay: OverlayTarget;
  hadPreviousTranslate: string;
}

const OVERLAY_QUERY =
  '[role="dialog"], [role="alertdialog"], [role="menu"], [data-overlay-popup="true"]';
const ANIM_HOST_ATTR = 'data-overlay-anim-host';
const SWIPE_UP_THRESHOLD_PX = 40;

function isElementVisible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  const cs = window.getComputedStyle(el);
  if (cs.display === 'none' || cs.visibility === 'hidden') return false;
  if (Number.parseFloat(cs.opacity || '1') <= 0.01) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 12 && rect.height > 12;
}

function getEffectiveZIndex(el: HTMLElement): number {
  let maxZ = 0;
  let curr: HTMLElement | null = el;
  while (curr && curr !== document.body) {
    const cs = window.getComputedStyle(curr);
    if (cs.position !== 'static' && cs.zIndex !== 'auto') {
      const parsed = Number.parseInt(cs.zIndex, 10);
      if (Number.isFinite(parsed) && parsed > maxZ) {
        maxZ = parsed;
      }
    }
    curr = curr.parentElement;
  }
  return maxZ;
}

function coversAlmostViewport(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  return (
    rect.width >= window.innerWidth * 0.9 &&
    rect.height >= window.innerHeight * 0.9
  );
}

function hasVisibleBackground(el: HTMLElement): boolean {
  const cs = window.getComputedStyle(el);
  const bg = cs.backgroundColor;
  const hasBgColor =
    Boolean(bg) &&
    bg !== 'transparent' &&
    bg !== 'rgba(0, 0, 0, 0)' &&
    !bg.endsWith(', 0)');
  const hasBlur = Boolean(cs.backdropFilter && cs.backdropFilter !== 'none');
  return hasBgColor || hasBlur;
}

function resolveOverlayParts(rootEl: HTMLElement): OverlayTarget {
  const isFullViewportWrapper = coversAlmostViewport(rootEl);

  if (!isFullViewportWrapper) {
    // Floating dropdown / popover / attach menu / reaction tray
    let backdropEl: HTMLElement | null = null;
    const explicitBackdrops = Array.from(
      document.querySelectorAll<HTMLElement>('[data-overlay-backdrop="true"]')
    ).filter((el) => !el.closest(`[${ANIM_HOST_ATTR}="true"]`) && isElementVisible(el));
    if (explicitBackdrops.length > 0) {
      backdropEl = explicitBackdrops[explicitBackdrops.length - 1];
    } else if (
      rootEl.previousElementSibling instanceof HTMLElement &&
      coversAlmostViewport(rootEl.previousElementSibling)
    ) {
      backdropEl = rootEl.previousElementSibling;
    }
    return { rootEl, panelEl: rootEl, backdropEl };
  }

  // Full-viewport dialog wrapper: distinguish backdrop vs inner card/sheet
  const visibleChildren = Array.from(rootEl.children).filter(
    (c): c is HTMLElement => c instanceof HTMLElement && isElementVisible(c)
  );

  let backdropChild: HTMLElement | null = null;
  let panelChild: HTMLElement | null = null;

  for (const child of visibleChildren) {
    const childCovers = coversAlmostViewport(child);
    if (
      !backdropChild &&
      childCovers &&
      (child.getAttribute('aria-hidden') === 'true' || child.children.length === 0)
    ) {
      backdropChild = child;
      continue;
    }

    const isTinyCornerCloseBtn =
      child.tagName === 'BUTTON' &&
      child.getBoundingClientRect().width <= 64 &&
      child.getBoundingClientRect().height <= 64;

    if (!panelChild && !childCovers && !isTinyCornerCloseBtn) {
      panelChild = child;
    }
  }

  if (backdropChild && panelChild) {
    return { rootEl, panelEl: panelChild, backdropEl: backdropChild };
  }

  if (panelChild && hasVisibleBackground(rootEl)) {
    return { rootEl, panelEl: panelChild, backdropEl: rootEl };
  }

  return { rootEl, panelEl: rootEl, backdropEl: null };
}

function findTopOverlay(): OverlayTarget | null {
  const candidates = Array.from(
    document.querySelectorAll<HTMLElement>(OVERLAY_QUERY)
  ).filter((el) => !el.closest(`[${ANIM_HOST_ATTR}="true"]`) && isElementVisible(el));

  if (candidates.length === 0) return null;

  // Pick highest effective z-index, breaking ties by latest DOM position
  let best: HTMLElement = candidates[0];
  let bestZ = getEffectiveZIndex(best);

  for (let i = 1; i < candidates.length; i += 1) {
    const el = candidates[i];
    const z = getEffectiveZIndex(el);
    if (z >= bestZ) {
      best = el;
      bestZ = z;
    }
  }

  return resolveOverlayParts(best);
}

function collectScrollTops(root: HTMLElement): number[] {
  const nodes = [root, ...Array.from(root.querySelectorAll('*'))];
  return nodes.map((node) => (node instanceof HTMLElement ? node.scrollTop : 0));
}

function applyScrollTops(root: HTMLElement, scrollTops: number[]): void {
  const nodes = [root, ...Array.from(root.querySelectorAll('*'))];
  for (let i = 0; i < nodes.length && i < scrollTops.length; i += 1) {
    const top = scrollTops[i];
    const node = nodes[i];
    if (top > 0 && node instanceof HTMLElement) {
      node.scrollTop = top;
    }
  }
}

function syncFormStates(origRoot: HTMLElement, cloneRoot: HTMLElement): void {
  const origFields = origRoot.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >('input, textarea, select');
  const cloneFields = cloneRoot.querySelectorAll<
    HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
  >('input, textarea, select');

  for (let i = 0; i < origFields.length && i < cloneFields.length; i += 1) {
    const orig = origFields[i];
    const clone = cloneFields[i];
    if (orig instanceof HTMLInputElement && clone instanceof HTMLInputElement) {
      clone.checked = orig.checked;
      clone.value = orig.value;
    } else if (
      orig instanceof HTMLTextAreaElement &&
      clone instanceof HTMLTextAreaElement
    ) {
      clone.value = orig.value;
      clone.textContent = orig.value;
    } else if (orig instanceof HTMLSelectElement && clone instanceof HTMLSelectElement) {
      clone.selectedIndex = orig.selectedIndex;
    }
  }
}

function sanitizeCloneIdsAndAttrs(clone: HTMLElement): void {
  clone.removeAttribute('id');
  clone.removeAttribute('role');
  clone.removeAttribute('aria-modal');
  clone.querySelectorAll('[id]').forEach((el) => el.removeAttribute('id'));
  clone
    .querySelectorAll('[role="dialog"], [role="alertdialog"], [role="menu"]')
    .forEach((el) => {
      el.removeAttribute('role');
      el.removeAttribute('aria-modal');
    });
}

function captureOverlaySnapshot(
  overlay: OverlayTarget,
  preserveTranslateOffsetY = 0
): OverlaySnapshot | null {
  const prevTranslate = overlay.panelEl.style.translate;
  if (preserveTranslateOffsetY !== 0) {
    overlay.panelEl.style.translate = 'none';
  }
  const rect = overlay.panelEl.getBoundingClientRect();
  if (preserveTranslateOffsetY !== 0) {
    overlay.panelEl.style.translate = prevTranslate;
  }

  if (rect.width <= 4 || rect.height <= 4) {
    return null;
  }

  const scrollTops = collectScrollTops(overlay.panelEl);
  const clone = overlay.panelEl.cloneNode(true) as HTMLElement;
  sanitizeCloneIdsAndAttrs(clone);
  syncFormStates(overlay.panelEl, clone);

  clone.style.position = 'relative';
  clone.style.top = 'auto';
  clone.style.right = 'auto';
  clone.style.bottom = 'auto';
  clone.style.left = 'auto';
  clone.style.margin = '0';
  clone.style.transform = 'none';
  clone.style.translate = 'none';
  clone.style.width = '100%';
  clone.style.height = '100%';
  clone.style.maxWidth = 'none';
  clone.style.maxHeight = 'none';
  clone.style.pointerEvents = 'none';

  let backdropBg: string | null = null;
  let backdropFilter: string | null = null;
  if (overlay.backdropEl && hasVisibleBackground(overlay.backdropEl)) {
    const cs = window.getComputedStyle(overlay.backdropEl);
    backdropBg = cs.backgroundColor;
    const bf =
      cs.backdropFilter ||
      (cs as unknown as { webkitBackdropFilter?: string }).webkitBackdropFilter ||
      '';
    backdropFilter = bf && bf !== 'none' ? bf : null;
  }

  return {
    rootEl: overlay.rootEl,
    panelEl: overlay.panelEl,
    rect,
    clone,
    scrollTops,
    backdropBg,
    backdropFilter,
  };
}

function playExitAnimation(
  snapshot: OverlaySnapshot,
  mode: DismissMode,
  swipeStartY = 0
): void {
  if (typeof document === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const { rect, clone, scrollTops, backdropBg, backdropFilter } = snapshot;

  const host = document.createElement('div');
  host.setAttribute(ANIM_HOST_ATTR, 'true');
  host.setAttribute('aria-hidden', 'true');
  host.style.position = 'fixed';
  host.style.inset = '0';
  host.style.zIndex = '2147483630';
  host.style.pointerEvents = 'auto';
  host.style.overflow = 'hidden';

  const blockEvent = (e: Event) => {
    e.stopPropagation();
    if (e.cancelable) e.preventDefault();
  };
  host.addEventListener('click', blockEvent, true);
  host.addEventListener('pointerdown', blockEvent, true);
  host.addEventListener('mousedown', blockEvent, true);
  host.addEventListener('touchstart', blockEvent, { capture: true, passive: false });

  const durationMs = mode === 'split-door' ? 550 : 650;

  if (backdropBg) {
    const backdropFade = document.createElement('div');
    backdropFade.className = 'overlay-exit-backdrop';
    backdropFade.style.setProperty('--overlay-exit-duration', `${durationMs}ms`);
    backdropFade.style.position = 'fixed';
    backdropFade.style.inset = '0';
    backdropFade.style.backgroundColor = backdropBg;
    if (backdropFilter) {
      backdropFade.style.backdropFilter = backdropFilter;
      (
        backdropFade.style as unknown as { webkitBackdropFilter?: string }
      ).webkitBackdropFilter = backdropFilter;
    }
    backdropFade.style.pointerEvents = 'none';
    host.appendChild(backdropFade);
  }

  if (mode === 'split-door') {
    const leftClone = clone;
    const rightClone = clone.cloneNode(true) as HTMLElement;

    const createDoorLeaf = (leafClone: HTMLElement, className: string) => {
      const leaf = document.createElement('div');
      leaf.className = className;
      leaf.style.position = 'fixed';
      leaf.style.left = `${rect.left}px`;
      leaf.style.top = `${rect.top}px`;
      leaf.style.width = `${rect.width}px`;
      leaf.style.height = `${rect.height}px`;
      leaf.style.pointerEvents = 'none';
      leaf.appendChild(leafClone);
      return leaf;
    };

    const leftLeaf = createDoorLeaf(leftClone, 'overlay-exit-door-left');
    const rightLeaf = createDoorLeaf(rightClone, 'overlay-exit-door-right');

    const seam = document.createElement('div');
    seam.className = 'overlay-exit-door-seam';
    seam.style.position = 'fixed';
    seam.style.left = `${rect.left + rect.width / 2 - 1}px`;
    seam.style.top = `${rect.top}px`;
    seam.style.width = '2px';
    seam.style.height = `${rect.height}px`;
    seam.style.background =
      'linear-gradient(180deg, transparent 0%, rgba(255,255,255,0.65) 50%, transparent 100%)';
    seam.style.pointerEvents = 'none';

    host.appendChild(leftLeaf);
    host.appendChild(rightLeaf);
    host.appendChild(seam);
    document.body.appendChild(host);

    applyScrollTops(leftClone, scrollTops);
    applyScrollTops(rightClone, scrollTops);
  } else {
    const flyWrapper = document.createElement('div');
    flyWrapper.className = 'overlay-exit-fly-up';
    flyWrapper.style.setProperty('--overlay-swipe-start-y', `${swipeStartY}px`);
    flyWrapper.style.position = 'fixed';
    flyWrapper.style.left = `${rect.left}px`;
    flyWrapper.style.top = `${rect.top}px`;
    flyWrapper.style.width = `${rect.width}px`;
    flyWrapper.style.height = `${rect.height}px`;
    flyWrapper.style.pointerEvents = 'none';
    flyWrapper.appendChild(clone);

    host.appendChild(flyWrapper);
    document.body.appendChild(host);

    applyScrollTops(clone, scrollTops);
  }

  window.setTimeout(() => {
    host.remove();
  }, durationMs + 30);
}

function canSwipeUpDismissFromTarget(
  target: HTMLElement | null,
  panelEl: HTMLElement
): boolean {
  if (!target) return false;
  if (
    target.closest(
      'input, textarea, select, [contenteditable="true"], canvas, .leaflet-container, [data-no-close-swipe="true"]'
    )
  ) {
    return false;
  }

  let curr: HTMLElement | null = target;
  while (curr && curr !== panelEl.parentElement) {
    const cs = window.getComputedStyle(curr);
    const isScrollableY =
      (cs.overflowY === 'auto' || cs.overflowY === 'scroll') &&
      curr.scrollHeight > curr.clientHeight + 4;
    if (isScrollableY) {
      // Allow swipe-up close when scrolled to the bottom of the list
      const atBottom =
        curr.scrollTop + curr.clientHeight >= curr.scrollHeight - 4;
      return atBottom;
    }
    if (curr === panelEl) break;
    curr = curr.parentElement;
  }

  return true;
}

function triggerOverlayDismiss(overlay: OverlayTarget): void {
  // 1. Try backdrop click if backdrop is distinct from panel
  if (overlay.backdropEl && overlay.backdropEl !== overlay.panelEl) {
    overlay.backdropEl.click();
    if (!overlay.rootEl.isConnected || !overlay.panelEl.isConnected) {
      return;
    }
  }

  // 2. Try explicit close button inside rootEl
  const closeBtn = overlay.rootEl.querySelector<HTMLButtonElement>(
    'button[aria-label*="close" i], button[aria-label*="बंद" i], button[aria-label*="cancel" i]'
  );
  if (closeBtn && !closeBtn.disabled) {
    closeBtn.click();
    if (!overlay.rootEl.isConnected || !overlay.panelEl.isConnected) {
      return;
    }
  }

  // 3. Fallback to Escape key dispatch
  const escInit: KeyboardEventInit = {
    key: 'Escape',
    code: 'Escape',
    bubbles: true,
    cancelable: true,
  };
  document.dispatchEvent(new KeyboardEvent('keydown', escInit));
  window.dispatchEvent(new KeyboardEvent('keydown', escInit));
}

export function GlobalOverlayAnimator() {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    let pendingDismiss: PendingDismiss | null = null;
    let swipeSession: TouchSwipeSession | null = null;

    const observer = new MutationObserver(() => {
      if (!pendingDismiss) return;
      if (performance.now() > pendingDismiss.expiresAt) {
        pendingDismiss = null;
        return;
      }

      const { mode, swipeStartY, snapshot } = pendingDismiss;
      const wasRemoved =
        !snapshot.rootEl.isConnected || !snapshot.panelEl.isConnected;
      if (!wasRemoved) return;

      pendingDismiss = null;
      playExitAnimation(snapshot, mode, swipeStartY);
    });

    observer.observe(document.body, { childList: true, subtree: true });

    const handleCaptureClick = (e: MouseEvent) => {
      if (!e.isTrusted) return;
      const target = e.target as HTMLElement | null;
      if (!target || target.closest(`[${ANIM_HOST_ATTR}="true"]`)) return;

      const overlay = findTopOverlay();
      if (!overlay) return;

      const clickedOutsidePanel =
        !overlay.panelEl.contains(target) ||
        (overlay.panelEl === overlay.rootEl && target === overlay.rootEl);

      if (!clickedOutsidePanel) return;

      const snapshot = captureOverlaySnapshot(overlay);
      if (!snapshot) return;

      pendingDismiss = {
        mode: 'split-door',
        swipeStartY: 0,
        snapshot,
        expiresAt: performance.now() + 260,
      };
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (!e.isTrusted || e.touches.length !== 1) {
        swipeSession = null;
        return;
      }

      const target = e.target as HTMLElement | null;
      if (!target || target.closest(`[${ANIM_HOST_ATTR}="true"]`)) return;

      const overlay = findTopOverlay();
      if (!overlay) return;

      if (
        overlay.rootEl.closest('[data-no-close-swipe="true"]') ||
        overlay.panelEl.closest('[data-no-close-swipe="true"]')
      ) {
        return;
      }

      if (!overlay.panelEl.contains(target)) return;
      if (!canSwipeUpDismissFromTarget(target, overlay.panelEl)) return;

      const touch = e.touches[0];
      swipeSession = {
        startX: touch.clientX,
        startY: touch.clientY,
        deltaY: 0,
        locked: 'none',
        overlay,
        hadPreviousTranslate: overlay.panelEl.style.translate,
      };
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!swipeSession || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const dx = touch.clientX - swipeSession.startX;
      const dy = touch.clientY - swipeSession.startY;

      if (swipeSession.locked === 'none') {
        if (Math.abs(dy) < 8 && Math.abs(dx) < 8) return;
        if (dy < -8 && Math.abs(dy) > Math.abs(dx) * 1.15) {
          swipeSession.locked = 'up';
        } else {
          swipeSession.locked = 'other';
          return;
        }
      }

      if (swipeSession.locked === 'up') {
        swipeSession.deltaY = dy;
        const previewOffset = Math.max(-44, Math.min(0, dy * 0.45));
        swipeSession.overlay.panelEl.style.translate = `0px ${previewOffset}px`;
        if (e.cancelable) {
          e.preventDefault();
        }
      }
    };

    const resetSwipePreview = (session: TouchSwipeSession) => {
      if (session.overlay.panelEl.isConnected) {
        session.overlay.panelEl.style.translate = session.hadPreviousTranslate;
      }
    };

    const handleTouchEnd = () => {
      const session = swipeSession;
      swipeSession = null;
      if (!session) return;

      if (session.locked !== 'up' || session.deltaY > -SWIPE_UP_THRESHOLD_PX) {
        resetSwipePreview(session);
        return;
      }

      const swipeStartY = Math.max(-44, Math.min(0, session.deltaY * 0.45));
      const snapshot = captureOverlaySnapshot(session.overlay, swipeStartY);
      resetSwipePreview(session);

      if (!snapshot) return;

      pendingDismiss = {
        mode: 'fly-up',
        swipeStartY,
        snapshot,
        expiresAt: performance.now() + 260,
      };

      triggerOverlayDismiss(session.overlay);
    };

    const handleTouchCancel = () => {
      if (swipeSession) {
        resetSwipePreview(swipeSession);
        swipeSession = null;
      }
    };

    document.addEventListener('click', handleCaptureClick, true);
    document.addEventListener('touchstart', handleTouchStart, {
      capture: true,
      passive: true,
    });
    document.addEventListener('touchmove', handleTouchMove, {
      capture: true,
      passive: false,
    });
    document.addEventListener('touchend', handleTouchEnd, true);
    document.addEventListener('touchcancel', handleTouchCancel, true);

    return () => {
      observer.disconnect();
      document.removeEventListener('click', handleCaptureClick, true);
      document.removeEventListener('touchstart', handleTouchStart, true);
      document.removeEventListener('touchmove', handleTouchMove, true);
      document.removeEventListener('touchend', handleTouchEnd, true);
      document.removeEventListener('touchcancel', handleTouchCancel, true);
    };
  }, []);

  return null;
}
