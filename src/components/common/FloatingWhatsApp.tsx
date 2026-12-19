import React, { useEffect, useState } from 'react';
import { CONTACT_CONFIG } from '../../constants/brand';
import { NavWhatsappDuotoneIcon } from '../ui/NashkaDuotoneIcons';
import { trackWhatsAppClick } from '../../tracking/trackingManager';

export function FloatingWhatsApp() {
  const whatsappUrl = CONTACT_CONFIG.getWhatsappHref();
  const [yieldForDialog, setYieldForDialog] = useState(false);
  const [consentOffset, setConsentOffset] = useState(0);

  // Yield cleanly when modal dialogs open and slide above the consent banner
  useEffect(() => {
    let resizeObserver: ResizeObserver | null = null;
    let observedBanner: Element | null = null;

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
      dir="rtl"
      aria-hidden={yieldForDialog || undefined}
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
        yieldForDialog ? 'opacity-0' : 'opacity-100',
      ].join(' ')}
    >
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={yieldForDialog ? -1 : 0}
        onClick={handleWhatsAppClick}
        aria-label="تواصل معنا عبر واتساب"
        title="تواصل معنا عبر واتساب"
        className={[
          'nk-btn nk-btn--floating nk-wa-fab w-12 h-12 min-w-[48px] min-h-[48px] !rounded-full p-0',
          yieldForDialog ? 'pointer-events-none' : 'pointer-events-auto',
          'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-[var(--color-primary)]',
        ].join(' ')}
      >
        <NavWhatsappDuotoneIcon
          aria-hidden="true"
          className="w-[24px] h-[24px] text-[var(--color-gold)] [--nk-duotone-stroke:currentColor] [--nk-duotone-accent:currentColor] [--nk-duotone-fill:rgba(201,161,59,0.2)]"
        />
      </a>
    </div>
  );
}

export const FloatingContactMenu = FloatingWhatsApp;
