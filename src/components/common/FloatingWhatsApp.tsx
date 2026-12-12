import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { HelpCircle, MessageCircle, X } from 'lucide-react';
import { CONTACT_CONFIG } from '../../constants/brand';
import { trackWhatsAppClick } from '../../tracking/trackingManager';

/**
 * Official WhatsApp brand vector mark (single-path handset inside speech bubble).
 */
function OfficialWhatsAppIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M12.031 2C6.508 2 2.028 6.48 2.028 12.003c0 1.771.464 3.501 1.345 5.026L2 22l5.095-1.336a9.96 9.96 0 0 0 4.936 1.304h.004c5.522 0 10.002-4.48 10.002-10.002C22.037 6.48 17.554 2 12.031 2Zm5.826 14.128c-.249.701-1.44 1.34-1.999 1.423-.507.075-1.15.107-1.855-.118-.428-.136-.977-.317-1.676-.618-2.948-1.273-4.872-4.244-5.019-4.44-.147-.196-1.198-1.595-1.198-3.042 0-1.448.758-2.16 1.028-2.454.269-.294.588-.368.784-.368.196 0 .392.002.563.01.181.009.423-.069.661.504.249.596.842 2.054.916 2.201.074.147.123.318.025.514-.098.196-.147.319-.294.49-.147.171-.31.383-.441.514-.147.147-.301.307-.129.601.171.294.763 1.258 1.637 2.038 1.125 1.003 2.073 1.314 2.367 1.461.294.147.465.123.637-.074.172-.196.735-.858.931-1.152.196-.294.392-.245.661-.147.27.098 1.716.809 2.01.956.294.147.49.221.563.343.074.123.074.711-.175 1.412Z" />
    </svg>
  );
}

/**
 * Matches the site's current Wittify live-chat launcher icon shape for visual continuity.
 */
function ExistingChatIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z" />
    </svg>
  );
}

function triggerExistingWittifyChat(): boolean {
  const chatWindow = document.getElementById('chat-window');
  const minimizedBar = document.getElementById('chat-minimized-bar');
  const chatButton = document.getElementById('chat-button');

  if (chatWindow && !chatWindow.classList.contains('hidden')) {
    const input = chatWindow.querySelector<HTMLElement>('textarea, input');
    input?.focus();
    return true;
  }

  if (minimizedBar && !minimizedBar.classList.contains('hidden')) {
    minimizedBar.click();
    return true;
  }

  if (chatButton) {
    chatButton.click();
    return true;
  }

  return false;
}

export function FloatingWhatsApp() {
  const whatsappUrl = CONTACT_CONFIG.getWhatsappHref();
  const { pathname } = useLocation();

  const [isOpen, setIsOpen] = useState(false);
  const [yieldForDialog, setYieldForDialog] = useState(false);
  const [yieldForMobileChat, setYieldForMobileChat] = useState(false);
  const [consentOffset, setConsentOffset] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const whatsappItemRef = useRef<HTMLAnchorElement>(null);
  const chatItemRef = useRef<HTMLButtonElement>(null);
  const faqItemRef = useRef<HTMLAnchorElement>(null);
  const pendingChatPollRef = useRef<number | null>(null);

  // Close menu cleanly on route navigation
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Cleanup any deferred Wittify wait timer on unmount
  useEffect(() => {
    return () => {
      if (pendingChatPollRef.current !== null) {
        window.clearInterval(pendingChatPollRef.current);
      }
    };
  }, []);

  // Track consent banner height, open modal dialogs, and mobile chat window state
  useEffect(() => {
    let resizeObserver: ResizeObserver | null = null;
    let observedBanner: Element | null = null;

    const updateStates = () => {
      const hasOpenDialog = Boolean(document.querySelector('[role="dialog"]'));
      setYieldForDialog(hasOpenDialog);

      const chatWindow = document.getElementById('chat-window');
      const isChatOpen = Boolean(
        chatWindow &&
          !chatWindow.classList.contains('hidden') &&
          window.getComputedStyle(chatWindow).display !== 'none'
      );
      const isCompactViewport = window.innerWidth < 768;
      setYieldForMobileChat(isChatOpen && isCompactViewport);

      const banner = document.querySelector<HTMLElement>('[data-testid="consent-banner"]');
      if (banner) {
        const rect = banner.getBoundingClientRect();
        const bottomGap = Math.max(window.innerHeight - rect.bottom, 0);
        setConsentOffset(Math.ceil(rect.height + bottomGap));
        if (observedBanner !== banner) {
          resizeObserver?.disconnect();
          observedBanner = banner;
          if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(updateStates);
            resizeObserver.observe(banner);
          }
        }
      } else {
        observedBanner = null;
        resizeObserver?.disconnect();
        setConsentOffset(0);
      }
    };

    updateStates();

    const mutationObserver = new MutationObserver(updateStates);
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style'],
    });

    window.addEventListener('resize', updateStates, { passive: true });

    return () => {
      mutationObserver.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', updateStates);
    };
  }, []);

  // Close when modal dialog or mobile chat opens
  useEffect(() => {
    if (yieldForDialog || yieldForMobileChat) {
      setIsOpen(false);
    }
  }, [yieldForDialog, yieldForMobileChat]);

  // Close on outside click/tap and Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
  };

  const handleTriggerKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!isOpen && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault();
      setIsOpen(true);
      window.requestAnimationFrame(() => {
        whatsappItemRef.current?.focus();
      });
    }
  };

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const items = [whatsappItemRef.current, chatItemRef.current, faqItemRef.current].filter(
      (el): el is HTMLAnchorElement | HTMLButtonElement => Boolean(el)
    );
    if (items.length === 0) return;

    const currentIdx = items.findIndex((item) => item === document.activeElement);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const next = items[(currentIdx + 1) % items.length];
      next.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prev = items[(currentIdx - 1 + items.length) % items.length];
      prev.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1].focus();
    }
  };

  const handleWhatsAppSelect = () => {
    setIsOpen(false);
    trackWhatsAppClick({
      button_name: 'floating_menu_whatsapp',
      button_location: 'floating_contact_menu',
      section_name: 'global_floating',
      event_source: 'floating_menu',
    });
  };

  const handleLiveChatSelect = useCallback(() => {
    setIsOpen(false);

    if (triggerExistingWittifyChat()) {
      return;
    }

    if (pendingChatPollRef.current !== null) {
      window.clearInterval(pendingChatPollRef.current);
    }

    let attempts = 0;
    pendingChatPollRef.current = window.setInterval(() => {
      attempts += 1;
      if (triggerExistingWittifyChat() || attempts >= 25) {
        if (pendingChatPollRef.current !== null) {
          window.clearInterval(pendingChatPollRef.current);
          pendingChatPollRef.current = null;
        }
      }
    }, 120);
  }, []);

  const handleFaqSelect = (event: React.MouseEvent<HTMLAnchorElement>) => {
    setIsOpen(false);
    if (pathname === '/') {
      event.preventDefault();
      const faqSection = document.getElementById('faq');
      faqSection?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', '/#faq');
    }
  };

  const hidden = yieldForDialog || yieldForMobileChat;

  return (
    <div
      ref={containerRef}
      dir="rtl"
      aria-hidden={hidden || undefined}
      style={{
        left: '16px',
        bottom: 'calc(16px + env(safe-area-inset-bottom, 0px))',
        transform: consentOffset > 0 ? `translate3d(0, -${consentOffset}px, 0)` : 'translate3d(0, 0, 0)',
      }}
      className={[
        'fixed z-[var(--comp-floating-wa-z)] pointer-events-none transition-[opacity,transform] duration-[var(--motion-duration-base)] ease-[var(--motion-ease-out)] motion-reduce:transition-none',
        hidden ? 'opacity-0' : 'opacity-100',
      ].join(' ')}
    >
      <div className="relative flex flex-col items-start">
        {/* Popup Contact & Quick Help Menu (3 Unified Channels) */}
        <div
          id="nashka-floating-contact-menu"
          role="menu"
          aria-label="خيارات التواصل السريع"
          aria-hidden={!isOpen || hidden}
          onKeyDown={handleMenuKeyDown}
          className={[
            'absolute bottom-[calc(100%+12px)] left-0 w-[min(calc(100vw-2rem),272px)] origin-bottom-left',
            'rounded-[var(--radius-panel)] bg-[var(--color-surface-canvas)] border border-[var(--color-border-hairline)] p-[var(--space-2)]',
            'shadow-[var(--shadow-floating-menu)]',
            'transition-[opacity,transform] duration-[var(--motion-duration-base)] ease-[var(--motion-ease-out)] motion-reduce:transition-none',
            isOpen && !hidden
              ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto visible'
              : 'opacity-0 translate-y-2 scale-95 pointer-events-none invisible',
          ].join(' ')}
        >
          {/* Option 1: Official WhatsApp */}
          <a
            ref={whatsappItemRef}
            role="menuitem"
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            tabIndex={isOpen && !hidden ? 0 : -1}
            onClick={handleWhatsAppSelect}
            className="group flex items-center gap-3 w-full min-h-[var(--btn-h-md)] px-3 py-2.5 rounded-[var(--radius-control)] text-right bg-transparent hover:bg-[var(--color-surface-subtle)] active:bg-[var(--color-sky-surface)] transition-[background-color,transform] duration-[var(--motion-duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[var(--color-success-bg)] border border-[var(--color-success)]/25 text-[var(--primitive-whatsapp-green)] shrink-0 transition-transform duration-[var(--motion-duration-fast)] group-hover:scale-105">
              <OfficialWhatsAppIcon className="w-[19px] h-[19px]" />
            </span>
            <span className="type-btn text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] whitespace-nowrap transition-colors duration-[var(--motion-duration-fast)]">
              تواصل معنا عبر واتساب
            </span>
          </a>

          <div className="my-1 border-t border-[var(--color-border-hairline)] mx-2" aria-hidden="true" />

          {/* Option 2: Existing Direct Chat (Wittify) */}
          <button
            ref={chatItemRef}
            type="button"
            role="menuitem"
            tabIndex={isOpen && !hidden ? 0 : -1}
            onClick={handleLiveChatSelect}
            className="group flex items-center gap-3 w-full min-h-[var(--btn-h-md)] px-3 py-2.5 rounded-[var(--radius-control)] text-right bg-transparent hover:bg-[var(--color-surface-subtle)] active:bg-[var(--color-sky-surface)] transition-[background-color,transform] duration-[var(--motion-duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[var(--royal-50)] border border-[var(--color-secondary)] text-[var(--color-primary)] shrink-0 transition-transform duration-[var(--motion-duration-fast)] group-hover:scale-105">
              <ExistingChatIcon className="w-[18px] h-[18px]" />
            </span>
            <span className="type-btn text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] whitespace-nowrap transition-colors duration-[var(--motion-duration-fast)]">
              ابدأ المحادثة
            </span>
          </button>

          <div className="my-1 border-t border-[var(--color-border-hairline)] mx-2" aria-hidden="true" />

          {/* Option 3: Direct Hash Navigation to Home FAQ Section */}
          <Link
            ref={faqItemRef}
            role="menuitem"
            to="/#faq"
            tabIndex={isOpen && !hidden ? 0 : -1}
            onClick={handleFaqSelect}
            className="group flex items-center gap-3 w-full min-h-[var(--btn-h-md)] px-3 py-2.5 rounded-[var(--radius-control)] text-right bg-transparent hover:bg-[var(--color-surface-subtle)] active:bg-[var(--color-sky-surface)] transition-[background-color,transform] duration-[var(--motion-duration-fast)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] cursor-pointer"
          >
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-[var(--color-gold-soft)] border-[1.5px] border-[var(--color-gold)] text-[var(--color-primary)] shadow-[var(--shadow-gold-emblem)] shrink-0 transition-transform duration-[var(--motion-duration-fast)] group-hover:scale-105">
              <HelpCircle className="w-[18px] h-[18px]" strokeWidth={1.9} aria-hidden="true" />
            </span>
            <span className="type-btn text-[var(--color-text-primary)] group-hover:text-[var(--color-primary)] whitespace-nowrap transition-colors duration-[var(--motion-duration-fast)]">
              الأسئلة الشائعة
            </span>
          </Link>
        </div>

        {/* Single Unified Floating Contact Trigger Button */}
        <button
          ref={triggerRef}
          type="button"
          onClick={handleToggle}
          onKeyDown={handleTriggerKeyDown}
          tabIndex={hidden ? -1 : 0}
          aria-expanded={isOpen}
          aria-haspopup="menu"
          aria-controls="nashka-floating-contact-menu"
          aria-label={isOpen ? 'إغلاق قائمة التواصل' : 'فتح قائمة التواصل السريع'}
          title={isOpen ? 'إغلاق قائمة التواصل' : 'تواصل معنا'}
          className={[
            'relative inline-flex items-center justify-center w-12 h-12 min-w-[48px] min-h-[48px] rounded-full cursor-pointer select-none',
            hidden ? 'pointer-events-none' : 'pointer-events-auto',
            'bg-[var(--comp-floating-wa-bg)] text-[var(--color-white)] border-[1.5px] border-[var(--comp-floating-wa-border)]',
            'shadow-[var(--shadow-floating-cta)]',
            'hover:bg-[var(--color-primary-hover)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-elevated)]',
            'active:translate-y-0 active:scale-95',
            'transition-[transform,background-color,border-color,box-shadow] duration-[var(--motion-duration-base)] ease-[var(--motion-ease-out)] motion-reduce:transition-none',
            'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--color-primary)]',
          ].join(' ')}
        >
          <MessageCircle
            aria-hidden="true"
            className={[
              'w-[22px] h-[22px] text-[var(--color-gold)] transition-[opacity,transform] duration-[var(--motion-duration-base)] motion-reduce:transition-none',
              isOpen ? 'opacity-0 scale-75 rotate-45 absolute' : 'opacity-100 scale-100 rotate-0',
            ].join(' ')}
            strokeWidth={2}
          />
          <X
            aria-hidden="true"
            className={[
              'w-[18px] h-[18px] sm:w-5 sm:h-5 text-[var(--color-white)] transition-[opacity,transform] duration-[var(--motion-duration-base)] motion-reduce:transition-none',
              isOpen ? 'opacity-100 scale-100 rotate-0' : 'opacity-0 scale-75 -rotate-45 absolute',
            ].join(' ')}
            strokeWidth={2.2}
          />
        </button>
      </div>
    </div>
  );
}

export const FloatingContactMenu = FloatingWhatsApp;
