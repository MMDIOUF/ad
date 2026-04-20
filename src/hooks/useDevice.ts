/**
 * useDevice — Hook unifié qui remplace :
 *   - use-mobile.tsx      (useIsMobile)
 *   - use-responsive-layout.tsx (useDeviceDetection, useResponsiveLayout)
 *   - use-mobile-optimization.tsx (useMobileOptimization)
 *
 * Un seul listener matchMedia partagé via un module-level singleton
 * pour éviter N listeners identiques par composant.
 */

import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { useLocation } from 'react-router-dom';

// ---------------------------------------------------------------------------
// Breakpoints centralisés
// ---------------------------------------------------------------------------
const BP_MOBILE  = 768;   // < 768 → mobile
const BP_TABLET  = 1024;  // 768–1023 → tablette
// >= 1024 → desktop

// ---------------------------------------------------------------------------
// Singleton store partagé — un seul MediaQueryList et un seul ResizeObserver
// pour toute l'application.
// ---------------------------------------------------------------------------
type DeviceSnapshot = {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  orientation: 'portrait' | 'landscape';
  screenWidth: number;
};

function buildSnapshot(): DeviceSnapshot {
  if (typeof window === 'undefined') {
    // SSR fallback
    return { isMobile: false, isTablet: false, isDesktop: true, orientation: 'landscape', screenWidth: 1280 };
  }
  const w = window.innerWidth;
  const h = window.innerHeight;
  return {
    isMobile:    w < BP_MOBILE,
    isTablet:    w >= BP_MOBILE && w < BP_TABLET,
    isDesktop:   w >= BP_TABLET,
    orientation: w > h ? 'landscape' : 'portrait',
    screenWidth: w,
  };
}

// Listeners enregistrés par useSyncExternalStore
const listeners = new Set<() => void>();
let currentSnapshot: DeviceSnapshot = buildSnapshot();

function notify() {
  const next = buildSnapshot();
  // Évite les re-renders inutiles si rien n'a changé
  if (
    next.isMobile    === currentSnapshot.isMobile    &&
    next.isTablet    === currentSnapshot.isTablet    &&
    next.isDesktop   === currentSnapshot.isDesktop   &&
    next.orientation === currentSnapshot.orientation
  ) return;
  currentSnapshot = next;
  listeners.forEach(fn => fn());
}

// Attache les listeners natifs une seule fois au niveau module
if (typeof window !== 'undefined') {
  const mqlMobile  = window.matchMedia(`(max-width: ${BP_MOBILE - 1}px)`);
  const mqlTablet  = window.matchMedia(`(min-width: ${BP_MOBILE}px) and (max-width: ${BP_TABLET - 1}px)`);
  const mqlOrient  = window.matchMedia('(orientation: landscape)');

  mqlMobile.addEventListener('change', notify);
  mqlTablet.addEventListener('change', notify);
  mqlOrient.addEventListener('change', notify);
}

// Interface du store compatible useSyncExternalStore
function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

function getSnapshot(): DeviceSnapshot {
  return currentSnapshot;
}

// Pour SSR (Next.js / hydratation)
function getServerSnapshot(): DeviceSnapshot {
  return { isMobile: false, isTablet: false, isDesktop: true, orientation: 'landscape', screenWidth: 1280 };
}

// ---------------------------------------------------------------------------
// Hook principal exporté
// ---------------------------------------------------------------------------
export type DeviceInfo = DeviceSnapshot & {
  isMobileOrTablet: boolean;
  shouldUseMobileLayout: boolean;
};

/**
 * useDevice()
 *
 * Retourne l'état courant du device en s'appuyant sur un singleton partagé.
 * Aucun useEffect, aucun addEventListener dupliqué par instance.
 *
 * @example
 * const { isMobile, isTablet, isDesktop, orientation } = useDevice();
 */
export function useDevice(): DeviceInfo {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return useMemo<DeviceInfo>(() => ({
    ...snapshot,
    isMobileOrTablet:     snapshot.isMobile || snapshot.isTablet,
    shouldUseMobileLayout: snapshot.isMobile || snapshot.isTablet,
  }), [snapshot]);
}

// ---------------------------------------------------------------------------
// Variante avec auto-scroll en haut sur changement de route (équiv. useResponsiveLayout)
// ---------------------------------------------------------------------------
export function useResponsiveLayout(): DeviceInfo {
  const device  = useDevice();
  const location = useLocation();

  useEffect(() => {
    if (device.isMobile || device.isTablet) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [location.pathname, device.isMobile, device.isTablet]);

  return device;
}

// ---------------------------------------------------------------------------
// Alias de compatibilité — drop-in pour les anciens hooks
// ---------------------------------------------------------------------------

/** @deprecated Utiliser useDevice().isMobile à la place */
export function useIsMobile(): boolean {
  return useDevice().isMobile;
}

/** @deprecated Utiliser useDevice() à la place */
export function useDeviceDetection() {
  return useDevice();
}

/** @deprecated Utiliser useResponsiveLayout() à la place */
export function useMobileOptimization() {
  const { isMobile, isTablet } = useResponsiveLayout();
  return { isMobile, isTablet };
}
