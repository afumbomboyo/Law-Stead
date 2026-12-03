import React from 'react';

interface IconProps {
  className?: string;
}

export const BrandCrest: React.FC<IconProps> = ({ className = 'w-11 h-11' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="lawsteadGold" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FCE18D" />
        <stop offset="50%" stopColor="#ECC268" />
        <stop offset="100%" stopColor="#C88F2D" />
      </linearGradient>
    </defs>
    {/* Top Pillar & Balance Beam */}
    <path
      d="M32 8V40M14 16H50M29 10H35"
      stroke="url(#lawsteadGold)"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <circle cx="32" cy="8" r="2.6" fill="url(#lawsteadGold)" />
    {/* Left Scale */}
    <path
      d="M16 16L9.5 31.5H22.5L16 16Z"
      stroke="url(#lawsteadGold)"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path
      d="M8.5 31.5C8.5 35.2 11.8 37.8 16 37.8C20.2 37.8 23.5 35.2 23.5 31.5H8.5Z"
      fill="url(#lawsteadGold)"
    />
    {/* Right Scale */}
    <path
      d="M48 16L41.5 31.5H54.5L48 16Z"
      stroke="url(#lawsteadGold)"
      strokeWidth="2.1"
      strokeLinejoin="round"
    />
    <path
      d="M40.5 31.5C40.5 35.2 43.8 37.8 48 37.8C52.2 37.8 55.5 35.2 55.5 31.5H40.5Z"
      fill="url(#lawsteadGold)"
    />
    {/* Open Legal Book Pages */}
    <path
      d="M8 44C15 40.5 24 41.5 32 46.8C40 41.5 49 40.5 56 44V53.8C48.5 50.4 39.8 51.2 32 55.8C24.2 51.2 15.5 50.4 8 53.8V44Z"
      stroke="url(#lawsteadGold)"
      strokeWidth="2.4"
      strokeLinejoin="round"
    />
    <path
      d="M12.5 48.2C18 45.8 24.6 46.5 30.2 49.8M51.5 48.2C46 45.8 39.4 46.5 33.8 49.8"
      stroke="url(#lawsteadGold)"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M6.5 56C15.5 53.2 24 54.2 32 58.2C40 54.2 48.5 53.2 57.5 56"
      stroke="url(#lawsteadGold)"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
  </svg>
);

export const SolidUsersIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <circle cx="9.5" cy="7.5" r="3.2" />
    <path d="M3.5 18.5C3.5 15.2 6.2 13 9.5 13C12.8 13 15.5 15.2 15.5 18.5V19.5H3.5V18.5Z" />
    <circle cx="16.8" cy="8.8" r="2.5" />
    <path d="M16.5 13.5C19.2 13.7 21.2 15.6 21.2 18.4V19.5H17V18.4C17 16.5 16.2 14.8 15 13.7C15.5 13.6 16 13.5 16.5 13.5Z" />
  </svg>
);

export const SolidBookIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M2.5 5.2C2.5 4.4 3.2 3.8 4 4C6.8 4.6 9.5 5.6 11.4 7V19.6C9.3 18.2 6.6 17.4 3.7 17C3 16.9 2.5 16.3 2.5 15.6V5.2Z" />
    <path d="M21.5 5.2C21.5 4.4 20.8 3.8 20 4C17.2 4.6 14.5 5.6 12.6 7V19.6C14.7 18.2 17.4 17.4 20.3 17C21 16.9 21.5 16.3 21.5 15.6V5.2Z" />
  </svg>
);

export const FilledInfoIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="currentColor" />
    <rect x="11" y="10.5" width="2" height="6" rx="1" fill="#031330" className="dark-cutout" />
    <circle cx="12" cy="7.7" r="1.2" fill="#031330" className="dark-cutout" />
  </svg>
);

export const FilledInfoIconLightCutout: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <circle cx="12" cy="12" r="9.5" fill="currentColor" />
    <rect x="11" y="10.5" width="2" height="6" rx="1" fill="#FFFFFF" />
    <circle cx="12" cy="7.7" r="1.2" fill="#FFFFFF" />
  </svg>
);

export const FilledMailIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M3 6.2C3 5.2 3.8 4.5 4.8 4.5H19.2C20.2 4.5 21 5.2 21 6.2V6.6L12 12.4L3 6.6V6.2Z" />
    <path d="M3 8.4V17.8C3 18.7 3.8 19.5 4.8 19.5H19.2C20.2 19.5 21 18.7 21 17.8V8.4L12.6 13.8C12.2 14.1 11.8 14.1 11.4 13.8L3 8.4Z" />
  </svg>
);

const HERO_JUSTICE_IMAGE = '/src/assets/images/hero_lady_justice_1796299757395.jpg';

export const HeroJusticeVisual: React.FC = () => {
  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden select-none bg-[#041437]">
      <img
        src={HERO_JUSTICE_IMAGE}
        alt="Bronze Lady Justice statue holding scales before classical courthouse columns"
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover object-[74%_15%] lg:object-right-top"
      />

      {/* Seamless #041437 text-legibility fade on mobile (top) & desktop (left) */}
      <div
        className="absolute inset-0 pointer-events-none lg:hidden"
        style={{
          background:
            'linear-gradient(180deg, rgba(4,20,55,0.92) 0%, rgba(4,20,55,0.72) 44%, rgba(4,20,55,0.28) 78%, rgba(4,20,55,0.45) 100%)',
        }}
      />
      <div
        className="hidden lg:block absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, #041437 0%, rgba(4,20,55,0.96) 28%, rgba(4,20,55,0.55) 45%, rgba(4,20,55,0) 60%)',
        }}
      />

      {/* Handwritten "Steady for the Bar!" Accent matching mockup */}
      <div className="hidden md:flex flex-col items-center absolute right-5 lg:right-8 xl:right-12 bottom-[112px] lg:bottom-[126px] z-10 -rotate-6 pointer-events-none">
        <p className="font-script text-4xl lg:text-[44px] xl:text-[50px] font-bold text-white leading-[0.92] text-center drop-shadow-[0_3px_10px_rgba(4,20,55,0.75)]">
          Steady
          <br />
          for the
          <br />
          Bar!
        </p>
        <svg viewBox="0 0 120 16" className="w-28 lg:w-32 h-3.5 mt-1" fill="none" aria-hidden="true">
          <path
            d="M4 12C38 2 84 2 116 9"
            stroke="#ECC268"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>
      </div>
    </div>
  );
};
