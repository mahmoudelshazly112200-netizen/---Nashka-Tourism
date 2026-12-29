import React, { useEffect, useRef, useState } from 'react';
import { CONTACT_CONFIG } from '../../constants/brand';
import { trackWhatsAppClick } from '../../tracking/trackingManager';

const INTERACTIVE_SELECTOR =
  'button, a[href], input:not([type="hidden"]), select, textarea, summary, [role="tab"], [role="button"]';
const COLLISION_MARGIN_PX = 6;

function isElementInFixedContainer(el: Element): boolean {
  let curr: Element | null = el;
  while (curr && curr !== document.body && curr !== document.documentElement) {
    const pos = window.getComputedStyle(curr).position;
    if (pos === 'fixed') return true;
    curr = curr.parentElement;
  }
  return false;
}

function isVisiblyInteractive(el: Element): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.hasAttribute('disabled') || el.getAttribute('aria-hidden') === 'true') {
    return false;
  }
  const style = window.getComputedStyle(el);
  if (
    style.display === 'none' ||
    style.visibility === 'hidden' ||
    style.pointerEvents === 'none' ||
    Number.parseFloat(style.opacity || '1') === 0
  ) {
    return false;
  }
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

function rectsOverlap(
  a: { left: number; top: number; right: number; bottom: number },
  b: DOMRect,
  margin: number
): boolean {
  return !(
    a.right + margin <= b.left ||
    a.left - margin >= b.right ||
    a.bottom + margin <= b.top ||
    a.top - margin >= b.bottom
  );
}

export function FloatingWhatsApp() {
  const whatsappUrl = CONTACT_CONFIG.getWhatsappHref();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [yieldForDialog, setYieldForDialog] = useState(false);
  const [yieldForCollision, setYieldForCollision] = useState(false);
  const [consentOffset, setConsentOffset] = useState(0);

  // Yield cleanly when modal dialogs open, slide above the consent banner,
  // and temporarily hide only while colliding with a visible interactive control.
  useEffect(() => {
    let resizeObserver: ResizeObserver | null = null;
    let observedBanner: Element | null = null;
    let rafId: number | null = null;

    const evaluateCollision = () => {
      const wrapper = wrapperRef.current;
      if (!wrapper) return;

      const fabRect = wrapper.getBoundingClientRect();
      if (fabRect.width <= 0 || fabRect.height <= 0) {
        setYieldForCollision(false);
        return;
      }

      const candidates = document.querySelectorAll(INTERACTIVE_SELECTOR);
      let collided = false;

      for (const node of candidates) {
        if (wrapper.contains(node)) continue;
        if (node.closest('[data-testid="consent-banner"], header')) continue;
        if (!isVisiblyInteractive(node)) continue;
        if (isElementInFixedContainer(node)) continue;

        const rect = node.getBoundingClientRect();
        // Skip anything completely off-screen horizontally or vertically
        if (
          rect.bottom < 0 ||
          rect.top > window.innerHeight ||
          rect.right < 0 ||
          rect.left > window.innerWidth
        ) {
          continue;
        }

        if (rectsOverlap(fabRect, rect, COLLISION_MARGIN_PX)) {
          collided = true;
          break;
        }
      }

      setYieldForCollision(collided);
    };

    const updateStates = () => {
      const hasOpenDialog = Boolean(document.querySelector('[role="dialog"]'));
      setYieldForDialog(hasOpenDialog);

      const banner = document.querySelector<HTMLElement>('[data-testid="consent-banner"]');
      if (banner) {
        const rect = banner.getBoundingClientRect();
        const bottomGap = Math.max(window.innerHeight - rect.bottom, 0);
        setConsentOffset(Math.ceil(rect.height + bottomGap));
        if (observedBanner !== banner) {
          resizeObserver?.disconnect();
          observedBanner = banner;
          if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(scheduleUpdate);
            resizeObserver.observe(banner);
          }
        }
      } else {
        observedBanner = null;
        resizeObserver?.disconnect();
        setConsentOffset(0);
      }

      if (!hasOpenDialog) {
        evaluateCollision();
      } else {
        setYieldForCollision(false);
      }
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        updateStates();
      });
    };

    updateStates();

    const mutationObserver = new MutationObserver((mutations) => {
      const wrapper = wrapperRef.current;
      const hasExternalChange = mutations.some(
        (m) => !wrapper || !wrapper.contains(m.target)
      );
      if (hasExternalChange) {
        scheduleUpdate();
      }
    });
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style', 'aria-expanded', 'open'],
    });

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });
    window.addEventListener('scrollend', scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      mutationObserver.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      window.removeEventListener('scrollend', scheduleUpdate);
    };
  }, [consentOffset]);

  const isYielding = yieldForDialog || yieldForCollision;

  const handleWhatsAppClick = () => {
    trackWhatsAppClick({
      button_name: 'floating_whatsapp_direct',
      button_location: 'floating_whatsapp_button',
      section_name: 'global_floating',
      event_source: 'floating_whatsapp',
    });
  };

  return (
    <div
      ref={wrapperRef}
      dir="rtl"
      data-fab-state={isYielding ? 'hidden' : 'visible'}
      data-fab-yield={
        yieldForDialog ? 'dialog' : yieldForCollision ? 'collision' : 'none'
      }
      aria-hidden={isYielding || undefined}
      style={{
        left: '16px',
        bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
        transform:
          consentOffset > 0
            ? `translate3d(0, -${consentOffset}px, 0)`
            : 'translate3d(0, 0, 0)',
      }}
      className={[
        'fixed z-[var(--comp-floating-wa-z)] pointer-events-none transition-[opacity,transform] duration-[var(--motion-duration-base)] ease-[var(--motion-ease-out)] motion-reduce:transition-none',
        isYielding ? 'opacity-0' : 'opacity-100',
      ].join(' ')}
    >
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={isYielding ? -1 : 0}
        onClick={handleWhatsAppClick}
        aria-label="تواصل معنا عبر واتساب (2 محادثة)"
        title="تواصل معنا عبر واتساب"
        className={[
          'nk-btn nk-btn--floating nk-wa-fab w-12 h-12 min-w-[48px] min-h-[48px] !rounded-full p-0',
          isYielding ? 'pointer-events-none' : 'pointer-events-auto',
          'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[#25D366]',
        ].join(' ')}
      >
        <img
          src="/assets/whatsapp-icon.png"
          alt=""
          width={48}
          height={48}
          draggable={false}
          decoding="async"
          aria-hidden="true"
          className="nk-wa-icon"
        />
        <span
          data-testid="whatsapp-unread-badge"
          aria-hidden="true"
          className="nk-wa-badge"
        >
          2
        </span>
      </a>
    </div>
  );
}

export const FloatingContactMenu = FloatingWhatsApp;
