// A right-docked drawer (GDD 08 4.1): header with the title and a close button, a scrolling body. Same classes as the
// shell's `Drawer` (so it looks alike), but the initial focus goes to the first usable control of the body instead of the
// close button, and the close button's tooltip opens below it (it would be clipped at the top of the screen). Esc closes
// it through the shell's back stack; focus returns to where it was when the drawer closes.
import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
import { Icon } from '../icons';
import { uiPrefs } from '../styles/prefs';
import { moreBelow } from './drawerScroll';
import { DRAWER_MORE_BELOW } from '@/content/text';
import { IconButton } from '../components/Button';
import { useBackLayer, useFocusScope } from '../components/focus';
import { BACK_LEVEL } from '../components/logic/escapeStack';
import { cx } from '../components/cx';

/** The first control of the body that can be used: a disabled button (kept focusable for its reason) is not a landing place. */
const INITIAL_FOCUS = '.ui-drawer-body button:not([aria-disabled="true"]):not(:disabled), .ui-drawer-body [role="slider"], .ui-drawer-body input';

export interface DrawerShellProps {
  title: string;
  onClose: () => void;
  children: ComponentChildren;
  class?: string;
  /** Selector of the element to focus on open (default: the first control inside the body). */
  initial?: string;
}

export function DrawerShell(p: DrawerShellProps) {
  const ref = useRef<HTMLElement>(null);
  const id = useId();
  useFocusScope(ref as never, { initial: p.initial ?? INITIAL_FOCUS });
  useBackLayer(p.onClose, BACK_LEVEL.screen);
  // a body taller than the window scrolls, and says so (app-qa item 4: Colony orders at 1280 x 720 hid its Defend row with no sign)
  const body = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    const b = body.current;
    if (!b) return undefined;
    const check = () => setMore(moreBelow(b.scrollHeight, b.scrollTop, b.clientHeight));
    check();
    b.addEventListener('scroll', check, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(check) : null;
    ro?.observe(b);
    const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(check) : null;
    mo?.observe(b, { childList: true, subtree: true, characterData: true });
    return () => { b.removeEventListener('scroll', check); ro?.disconnect(); mo?.disconnect(); };
  }, []);
  const scrollOn = () => {
    const b = body.current;
    if (!b) return;
    const rm = uiPrefs.prefs.value.accessibility.reducedMotion;
    const reduced = rm === 'on' || (rm === 'system' && typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
    b.scrollBy({ top: b.clientHeight * 0.8, behavior: reduced ? 'auto' : 'smooth' });
  };
  return (
    <aside ref={ref} class={cx('ui-drawer', 'ui-surface', p.class)} aria-labelledby={id}>
      <header class="ui-drawer-head">
        <h2 id={id} class="ui-panel-title">{p.title}</h2>
        <IconButton icon="close" label="Close" tooltipPlacement="bottom" onClick={p.onClose} />
      </header>
      <div class="ui-drawer-body" ref={body}>{p.children}</div>
      {more && (
        <button type="button" class="fd-more" tabIndex={-1} onClick={scrollOn} data-testid="drawer-more">
          <Icon name="chevron-down" size={16} decorative /> {DRAWER_MORE_BELOW}
        </button>
      )}
    </aside>
  );
}
