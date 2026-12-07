import React from 'react';

const version = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '0.0.0';
const buildTime = typeof __BUILD_TIME__ !== 'undefined' ? __BUILD_TIME__ : new Date().toISOString();

const formatBuildTime = (iso: string): string => {
  try {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
};

/** Muted footer showing the release version and build time. */
export const AboutSection: React.FC = () => {
  const isDev = import.meta.env.DEV;
  return (
    <footer className="text-center text-[11px] text-muted-foreground py-2 space-y-0.5">
      <p className="font-semibold text-foreground">Kukito! v{version}</p>
      <p>
        {isDev ? 'Development build' : 'Build'}{' '}
        <time dateTime={buildTime}>{formatBuildTime(buildTime)}</time>
      </p>
    </footer>
  );
};
