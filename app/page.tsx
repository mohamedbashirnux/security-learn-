'use client';

import { useState, useEffect } from 'react';
import { Shield, Eye, Globe, Monitor, Smartphone, MapPin } from 'lucide-react';

interface BrowserInfo {
  browser: string;
  os: string;
  device: string;
  language: string;
  timezone: string;
  screen: string;
  userAgent: string;
}

interface LocationInfo {
  ip: string;
  city: string;
  country: string;
  region: string;
}

export default function Home() {
  const [browserInfo, setBrowserInfo] = useState<BrowserInfo | null>(null);
  const [locationInfo, setLocationInfo] = useState<LocationInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    // Get browser information
    const getBrowserInfo = (): BrowserInfo => {
      const ua = navigator.userAgent;
      
      // Detect browser
      let browser = 'Unknown';
      if (ua.includes('Chrome') && !ua.includes('Edg')) browser = 'Chrome';
      else if (ua.includes('Firefox')) browser = 'Firefox';
      else if (ua.includes('Safari') && !ua.includes('Chrome')) browser = 'Safari';
      else if (ua.includes('Edg')) browser = 'Edge';
      else if (ua.includes('Opera')) browser = 'Opera';

      // Detect OS
      let os = 'Unknown';
      if (ua.includes('Windows')) os = 'Windows';
      else if (ua.includes('Mac')) os = 'macOS';
      else if (ua.includes('Linux')) os = 'Linux';
      else if (ua.includes('Android')) os = 'Android';
      else if (ua.includes('iPhone') || ua.includes('iPad')) os = 'iOS';

      // Detect device type
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
      const device = isMobile ? 'Mobile' : 'Desktop';

      return {
        browser,
        os,
        device,
        language: navigator.language,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        screen: `${screen.width}x${screen.height}`,
        userAgent: ua
      };
    };

    // Get location information
    const getLocationInfo = async () => {
      try {
        const response = await fetch('/api/info');
        const data = await response.json();
        setLocationInfo(data);
      } catch (error) {
        console.error('Failed to fetch location info:', error);
        setLocationInfo({
          ip: 'Unable to detect',
          city: 'Unable to detect',
          country: 'Unable to detect',
          region: 'Unable to detect'
        });
      }
    };

    setBrowserInfo(getBrowserInfo());
    getLocationInfo();
    setLoading(false);
  }, [mounted]);

  const InfoCard = ({ icon: Icon, title, value, description }: {
    icon: any;
    title: string;
    value: string;
    description: string;
  }) => (
    <div className="bg-white dark:bg-zinc-900 rounded-lg p-6 border border-zinc-200 dark:border-zinc-800 shadow-sm">
      <div className="flex items-center gap-3 mb-3">
        <Icon className="w-5 h-5 text-blue-600 dark:text-blue-400" />
        <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{title}</h3>
      </div>
      <p className="text-lg font-mono text-zinc-800 dark:text-zinc-200 mb-2">{value}</p>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
    </div>
  );

  if (!mounted || loading) {
    return (
      <div className="min-h-screen bg-zinc-50 dark:bg-black flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Eye className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            <h1 className="text-4xl font-bold text-zinc-900 dark:text-zinc-100">
              What Websites Can See About You
            </h1>
          </div>
          <p className="text-lg text-zinc-600 dark:text-zinc-400 max-w-2xl mx-auto">
            When you visit a website, your browser automatically shares this information. 
            This is completely normal and used for analytics, security, and user experience.
          </p>
        </div>

        {/* Warning Banner */}
        <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-8">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="font-semibold text-blue-900 dark:text-blue-100">Educational Purpose</h3>
              <p className="text-sm text-blue-800 dark:text-blue-200">
                This information is publicly available to any website you visit. We're not storing or tracking anything.
              </p>
            </div>
          </div>
        </div>

        {/* Info Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {browserInfo && (
            <>
              <InfoCard
                icon={Globe}
                title="Browser"
                value={browserInfo.browser}
                description="Your web browser type and version"
              />
              
              <InfoCard
                icon={Monitor}
                title="Operating System"
                value={browserInfo.os}
                description="Your device's operating system"
              />
              
              <InfoCard
                icon={browserInfo.device === 'Mobile' ? Smartphone : Monitor}
                title="Device Type"
                value={browserInfo.device}
                description="Whether you're on mobile or desktop"
              />
              
              <InfoCard
                icon={Globe}
                title="Language"
                value={browserInfo.language}
                description="Your browser's language setting"
              />
              
              <InfoCard
                icon={MapPin}
                title="Timezone"
                value={browserInfo.timezone}
                description="Your local timezone"
              />
              
              <InfoCard
                icon={Monitor}
                title="Screen Resolution"
                value={browserInfo.screen}
                description="Your screen dimensions"
              />
            </>
          )}

          {locationInfo && (
            <>
              <InfoCard
                icon={Globe}
                title="IP Address"
                value={locationInfo.ip}
                description="Your public IP address (partially masked)"
              />
              
              <InfoCard
                icon={MapPin}
                title="Location"
                value={`${locationInfo.city}, ${locationInfo.country}`}
                description="Approximate location based on IP"
              />
            </>
          )}
        </div>

        {/* Technical Details */}
        {browserInfo && (
          <div className="mt-8 bg-zinc-100 dark:bg-zinc-900 rounded-lg p-6">
            <h3 className="font-semibold text-zinc-900 dark:text-zinc-100 mb-3">User Agent String</h3>
            <p className="text-sm font-mono text-zinc-700 dark:text-zinc-300 break-all">
              {browserInfo.userAgent}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-2">
              This string contains detailed information about your browser and system
            </p>
          </div>
        )}

        {/* Footer */}
        <div className="mt-12 text-center">
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            This demo shows standard web browser information. No data is collected or stored.
          </p>
        </div>
      </div>
    </div>
  );
}
