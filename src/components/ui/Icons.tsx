import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const GlobeIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3c2.6 2.6 3.9 5.6 3.9 9S14.6 18.4 12 21c-2.6-2.6-3.9-5.6-3.9-9S9.4 5.6 12 3Z" />
  </Icon>
);

export const ClarityIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7h16" />
    <path d="M4 12h10" />
    <path d="M4 17h6" />
    <circle cx="18" cy="16.5" r="2.5" />
    <path d="m20 18.5 1.5 1.5" />
  </Icon>
);

export const ContextIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="6" cy="6" r="2" />
    <circle cx="18" cy="9" r="2" />
    <circle cx="9" cy="18" r="2" />
    <path d="m7.7 7.1 8.6 1.2" />
    <path d="m7.1 7.8 1.2 8.4" />
    <path d="m16.9 10.6-6.4 5.8" />
  </Icon>
);

export const TrustIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3 5 6v5.5c0 4.2 2.9 7.9 7 9.5 4.1-1.6 7-5.3 7-9.5V6l-7-3Z" />
    <path d="m9 12 2.2 2.2L15.5 10" />
  </Icon>
);

export const SpeedIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M13 3 5 13.5h6L10 21l8-10.5h-6L13 3Z" />
  </Icon>
);

export const ArrowRightIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12h14" />
    <path d="m13 6 6 6-6 6" />
  </Icon>
);

export const MenuIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7h16" />
    <path d="M4 12h16" />
    <path d="M4 17h16" />
  </Icon>
);

export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="m6 6 12 12" />
    <path d="m18 6-12 12" />
  </Icon>
);

export const SearchIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4.5 4.5" />
  </Icon>
);

const Fill = ({ children, ...p }: IconProps) => (
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true" focusable="false" {...p}>{children}</svg>
);
export const XIcon = (p: IconProps) => (<Fill {...p}><path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.9L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z" /></Fill>);
export const FacebookIcon = (p: IconProps) => (<Fill {...p}><path d="M13.5 21v-8h2.7l.4-3.2h-3.1V7.8c0-.9.3-1.5 1.6-1.5h1.700V3.400c-.3 0-1.300-.1-2.4-.1-2.4 0-4 1.5-4 4.100v2.4H7.700V13h2.700v8h3.100Z" /></Fill>);
export const TikTokIcon = (p: IconProps) => (<Fill {...p}><path d="M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" /></Fill>);
export const WhatsAppIcon = (p: IconProps) => (<Fill {...p}><path d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2Zm0 18.200c-1.500 0-2.900-.4-4.100-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200Zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.100l-.8 1c-.1.200-.3.200-.5.100-1.400-.7-2.300-1.200-3.200-2.700-.2-.4.200-.4.700-1.300.1-.2 0-.3 0-.5l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.5.100-.7.300-.8.800-1 1.600-.9 2.500.2 1.100.8 2 1.600 2.900 1.700 1.800 3.100 2.400 4.800 3 .5.100 1 .1 1.400.1.5-.1 1.400-.6 1.600-1.200.2-.6.200-1 .1-1.200-.1-.1-.3-.2-.5-.3Z" /></Fill>);
export const LinkedInIcon = (p: IconProps) => (<Fill {...p}><path d="M4.500 8.500h3.700V20H4.500V8.500ZM6.300 3a2.100 2.100 0 1 1 0 4.200 2.100 2.100 0 0 1 0-4.200ZM10.500 8.500H14v1.600c.5-.9 1.700-1.900 3.600-1.900 3.800 0 4.500 2.500 4.500 5.700V20h-3.700v-5.300c0-1.300 0-2.900-1.800-2.900s-2 1.400-2 2.800V20h-3.700V8.500Z" /></Fill>);
export const TelegramIcon = (p: IconProps) => (<Fill {...p}><path d="M21.500 4.300 2.900 11.500c-1.200.5-1.200 1.200-.2 1.500l4.700 1.500 1.800 5.500c.2.600.1.800.7.800.5 0 .7-.2 1-.5l2.300-2.300 4.800 3.500c.9.500 1.500.2 1.700-.8l3.200-15.200c.3-1.300-.5-1.900-1.400-1.500ZM9 14l9.100-5.700c.4-.3.8-.1.500.2l-7.600 6.900-.3 3.300L9 14Z" /></Fill>);
export const LinkIcon = (p: IconProps) => (<Icon {...p}><path d="M10 14a4 4 0 0 0 5.700 0l3-3a4 4 0 0 0-5.700-5.700l-1 1" /><path d="M14 10a4 4 0 0 0-5.700 0l-3 3a4 4 0 0 0 5.700 5.700l1-1" /></Icon>);
export const ShareIcon = (p: IconProps) => (<Icon {...p}><circle cx="18" cy="5" r="2.500" /><circle cx="6" cy="12" r="2.500" /><circle cx="18" cy="19" r="2.500" /><path d="m8.200 10.800 7.600-4.400M8.200 13.200l7.600 4.400" /></Icon>);
export const ChevronDownIcon = (p: IconProps) => (<Icon {...p}><path d="m6 9 6 6 6-6" /></Icon>);
export const SunIcon = (p: IconProps) => (<Icon {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400" /></Icon>);
export const MoonIcon = (p: IconProps) => (<Icon {...p}><path d="M20 14.500A8 8 0 0 1 9.500 4 8 8 0 1 0 20 14.500Z" /></Icon>);
export const DownloadIcon = (p: IconProps) => (<Icon {...p}><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></Icon>);
export const BookmarkIcon = (p: IconProps) => (<Icon {...p}><path d="M6 4h12v17l-6-4-6 4V4Z" /></Icon>);
export const UserIcon = (p: IconProps) => (<Icon {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></Icon>);
export const GridIcon = (p: IconProps) => (<Icon {...p}><rect x="4" y="4" width="7" height="7" rx="1" /><rect x="13" y="4" width="7" height="7" rx="1" /><rect x="4" y="13" width="7" height="7" rx="1" /><rect x="13" y="13" width="7" height="7" rx="1" /></Icon>);
export const BellIcon = (p: IconProps) => (<Icon {...p}><path d="M6 17V11a6 6 0 1 1 12 0v6l2 2H4l2-2Z" /><path d="M10 21h4" /></Icon>);
