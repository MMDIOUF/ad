import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

export function useDeviceDetection() {
  const [deviceInfo, setDeviceInfo] = useState({
    isMobile: false,
    isTablet: false,
    isDesktop: false,
    screenWidth: 0,
    orientation: 'portrait' as 'portrait' | 'landscape'
  });

  useEffect(() => {
    const updateDevice = () => {
      const width = window.innerWidth;
      const isMobile = width < 768;
      const isTablet = width >= 768 && width < 1024;
      const isDesktop = width >= 1024;
      const orientation = width > window.innerHeight ? 'landscape' : 'portrait';

      setDeviceInfo({
        isMobile,
        isTablet,
        isDesktop,
        screenWidth: width,
        orientation
      });
    };

    updateDevice();
    window.addEventListener('resize', updateDevice);
    window.addEventListener('orientationchange', updateDevice);
    
    return () => {
      window.removeEventListener('resize', updateDevice);
      window.removeEventListener('orientationchange', updateDevice);
    };
  }, []);

  return deviceInfo;
}

export function useResponsiveLayout() {
  const deviceInfo = useDeviceDetection();
  const location = useLocation();

  // Auto-scroll en haut sur mobile/tablette lors du changement de route
  useEffect(() => {
    if (deviceInfo.isMobile || deviceInfo.isTablet) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [location.pathname, deviceInfo.isMobile, deviceInfo.isTablet]);

  return {
    ...deviceInfo,
    isMobileOrTablet: deviceInfo.isMobile || deviceInfo.isTablet,
    shouldUseMobileLayout: deviceInfo.isMobile || deviceInfo.isTablet
  };
}
