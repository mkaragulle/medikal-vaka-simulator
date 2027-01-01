import { useId } from 'react';
import { branchArt, brandMark } from './branchArt.js';
const iconPaths = {
  HeartPulse: <><path d="M19.5 12.5c1.5-2 1.3-5.1-.7-6.7-1.9-1.6-4.7-1.1-6.8 1.2-2.1-2.3-4.9-2.8-6.8-1.2-2.2 1.8-2.2 5.2-.2 7.5 1.7 2.1 4.2 4 7 6.2 1.8-1.4 3.5-2.7 4.9-4.1"/><path d="M3.8 12h4l1.1-2.4 2.6 5.8 2-4.3 1.4 2.9h5.3"/></>,
  Stethoscope: <><path d="M7 3.5H5.7A1.2 1.2 0 0 0 4.5 4.7v4a5 5 0 0 0 10 0v-4a1.2 1.2 0 0 0-1.2-1.2H12M9.5 13.7V16a4.5 4.5 0 0 0 9 0v-1.2"/><circle className="i2" cx="18.5" cy="12" r="2.7"/><circle cx="18.5" cy="12" r="2.7"/></>,
  FlaskConical: <><path className="i2" d="M7.7 14.2h8.6l2.3 4.2A1.7 1.7 0 0 1 17 21H7a1.7 1.7 0 0 1-1.5-2.6Z"/><path d="M8.8 3h6.4M10 3v6.2L5.4 17.9A2.1 2.1 0 0 0 7.3 21h9.4a2.1 2.1 0 0 0 1.9-3.1L14 9.2V3M7.7 14.2h8.6"/></>,
  Brain: <><path d="M9 4.5A3.4 3.4 0 0 0 5.6 8v1.3A3.2 3.2 0 0 0 4 12.1c0 1.8 1.2 3.2 2.8 3.6.2 2.2 1.8 3.8 4.2 3.8V4.5Z"/><path d="M15 4.5A3.4 3.4 0 0 1 18.4 8v1.3a3.2 3.2 0 0 1 1.6 2.8c0 1.8-1.2 3.2-2.8 3.6-.2 2.2-1.8 3.8-4.2 3.8V4.5Z"/><path d="M8 10h3M13 10h3M8.5 14H11M13 14h2.5"/></>,
  Baby: <><path d="M9 7a3 3 0 0 1 6 0"/><path d="M7.2 19h9.6a3.2 3.2 0 0 0 3.2-3.2v-4a3.2 3.2 0 0 0-3.2-3.2H7.2A3.2 3.2 0 0 0 4 11.8v4A3.2 3.2 0 0 0 7.2 19Z"/><path d="M9 13h.01M15 13h.01M9.5 16c.8.7 1.6 1 2.5 1s1.7-.3 2.5-1"/></>,
  Scalpel: <><path d="M14.4 4.4 20 10"/><path d="M3.6 20.4 18.2 5.8a2 2 0 0 1 2.8 2.8L6.4 23.2 3.6 20.4Z"/><path d="M9.2 14.8 6.4 12"/></>,
  Lungs: <><path d="M12 4v16"/><path d="M12 10c-2.4-2.8-6.4-2.8-7.6.2v3.2A4.2 4.2 0 0 0 8.6 17c1.9 0 3.4-1.9 3.4-5"/><path d="M12 10c2.4-2.8 6.4-2.8 7.6.2v3.2a4.2 4.2 0 0 1-4.2 3.6c-1.9 0-3.4-1.9-3.4-5"/></>,
  ShieldPlus: <><path className="i2" d="M12 2.8 19.2 5.5v5.7c0 4.7-3 8-7.2 10-4.2-2-7.2-5.3-7.2-10V5.5Z"/><path d="M12 2.8 19.2 5.5v5.7c0 4.7-3 8-7.2 10-4.2-2-7.2-5.3-7.2-10V5.5ZM12 8.3v6.4M8.8 11.5h6.4"/></>,
  Bone: <><path d="M7.3 8.7a2.8 2.8 0 1 1 4-4l1.4 1.4 1.4-1.4a2.8 2.8 0 1 1 4 4l-1.4 1.4 1.4 1.4a2.8 2.8 0 1 1-4 4l-1.4-1.4-1.4 1.4a2.8 2.8 0 1 1-4-4l1.4-1.4-1.4-1.4Z"/></>,
  Activity: <path d="M3.5 12h4.1l1.6-4 4 9 2-5h5.3"/>,
  ClipboardCheck: <><rect x="5" y="4.5" width="14" height="16" rx="2.2"/><path d="M9 4.5A3 3 0 0 1 12 2h0a3 3 0 0 1 3 2.5"/><path d="m8.8 13 2.1 2.1 4.4-4.7"/><path d="M8.5 8.7h7"/></>,
  TrendUp: <><path d="M4 19V5"/><path d="M4 19h16"/><path d="m7.2 14.6 3.6-3.7 3.1 3.1 5.1-6.5"/><path d="M15.8 7.5H19v3.2"/></>,
  LayeredCards: <><rect className="i2" x="3.5" y="7.7" width="12.8" height="12.8" rx="2.7"/><rect x="3.5" y="7.7" width="12.8" height="12.8" rx="2.7"/><path d="M7.7 4.3a2 2 0 0 1 1.6-.8h8.5a2.7 2.7 0 0 1 2.7 2.7v8.5a2 2 0 0 1-.8 1.6M7.2 12.2h5.4M7.2 15.9h3.2"/></>,
  InsightGauge: <><path d="M5 16a7 7 0 1 1 14 0"/><path d="M12 16l3.2-4.4"/><path d="M8.2 19h7.6"/><path d="M7.5 13.2h.01M16.5 13.2h.01"/></>,
  Stopwatch: <><circle className="i2" cx="12" cy="13.7" r="7.6"/><circle cx="12" cy="13.7" r="7.6"/><path d="M12 9.7v4l2.7 1.9M9.7 2.8h4.6M12 2.8v3.3M18.4 6.2l1.3 1.3"/></>,
  Mail: <><path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/></>,
  Lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
  Eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z"/><circle cx="12" cy="12" r="3"/></>,
  EyeOff: <><path d="M3 3l18 18"/><path d="M10.6 10.6A3 3 0 0 0 13.4 13.4"/><path d="M9.9 5.2A10.5 10.5 0 0 1 12 5c6 0 9.5 7 9.5 7a17.8 17.8 0 0 1-3.1 4.1"/><path d="M6.6 6.7C3.9 8.5 2.5 12 2.5 12s3.5 7 9.5 7c1.2 0 2.3-.3 3.3-.7"/></>,
  ShieldCheck: <><path d="M12 3.5 19 6v5.2c0 4.4-2.8 7.5-7 9.3-4.2-1.8-7-4.9-7-9.3V6l7-2.5Z"/><path d="m9.5 12.3 1.6 1.6 3.6-3.8"/></>,
  Shield: <path d="M12 3.5 19 6v5.2c0 4.4-2.8 7.5-7 9.3-4.2-1.8-7-4.9-7-9.3V6l7-2.5Z"/>,
  Lightbulb: <><path className="i2" d="M12 2.8a6.7 6.7 0 0 0-4.3 11.8c.9.8 1.4 1.7 1.5 2.9h5.6c.1-1.2.6-2.1 1.5-2.9A6.7 6.7 0 0 0 12 2.8Z"/><path d="M12 2.8a6.7 6.7 0 0 0-4.3 11.8c.9.8 1.4 1.7 1.5 2.9h5.6c.1-1.2.6-2.1 1.5-2.9A6.7 6.7 0 0 0 12 2.8Z"/><path d="M10 21h4M12 17.3v-4.6M9.8 10.8 12 12.7l2.2-1.9"/></>,
  ClipboardList: <><rect className="i2" x="4.7" y="4.5" width="14.6" height="16.5" rx="2.7"/><path d="M8.8 4.5H7.4a2.7 2.7 0 0 0-2.7 2.7v11.1A2.7 2.7 0 0 0 7.4 21h9.2a2.7 2.7 0 0 0 2.7-2.7V7.2a2.7 2.7 0 0 0-2.7-2.7h-1.4"/><rect x="8.8" y="2.8" width="6.4" height="3.7" rx="1.4"/><path d="m8.2 11 1 1 1.7-1.9M13.5 11.2H16M8.2 16l1 1 1.7-1.9M13.5 16.2H16"/></>,
  Timer: <><path className="i2" d="M12 5.5a8 8 0 1 1-8 8h8Z"/><circle cx="12" cy="13.5" r="7.7"/><path d="M12 9.3v4.2M9.7 2.5h4.6"/></>,
  Trophy: <><path d="M8 21h8M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z"/><path d="M17 6h3a3 3 0 0 1-3 3M7 6H4a3 3 0 0 0 3 3"/></>,
  Target: <><circle className="i2" cx="12" cy="12" r="5"/><circle cx="11.5" cy="12.5" r="8.2"/><circle cx="11.5" cy="12.5" r="4.2"/><path d="m11.5 12.5 6-6M17.2 3.3v3.5h3.5l-2.2 2.2h-3.5V5.5Z"/></>,
  CheckCircle: <><circle className="i2" cx="12" cy="12" r="8.7"/><circle cx="12" cy="12" r="8.7"/><path d="m8.2 12.3 2.6 2.6 5-5.4"/></>,
  XCircle: <><circle cx="12" cy="12" r="8"/><path d="m9 9 6 6M15 9l-6 6"/></>,
  AlertTriangle: <><path d="M12 3.5 21 19H3L12 3.5Z"/><path d="M12 9v4M12 16h.01"/></>,
  ChevronDown: <path d="m6 9 6 6 6-6"/>,
  ChevronUp: <path d="m6 15 6-6 6 6"/>,
  ArrowLeft: <><path d="M19 12H5"/><path d="m11 6-6 6 6 6"/></>,
  ArrowRight: <><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></>,
  Gauge: <><path className="i2" d="M3.5 16.5a8.5 8.5 0 0 1 17 0Z"/><path d="M5.2 19.5a8.5 8.5 0 1 1 13.6 0Z"/><path d="m12 14.7 3.3-4.4"/><circle cx="12" cy="14.7" r=".9"/></>,
  Wind: <><path d="M3.5 9h10.8a2.8 2.8 0 1 0-2.8-2.8M3.5 13h15a2.8 2.8 0 1 1-2.8 2.8M3.5 17h7.2a2.1 2.1 0 1 1-2.1 2.1"/></>,
  Droplets: <><path d="M8 13.5a3 3 0 1 0 6 0c0-2-3-5.2-3-5.2s-3 3.2-3 5.2Z"/><path d="M14.5 8.5a2.3 2.3 0 1 0 4.6 0c0-1.6-2.3-4.1-2.3-4.1s-2.3 2.5-2.3 4.1Z"/></>,
  Thermometer: <><path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0Z"/><path d="M12 7v8"/></>,
  BookOpen: <><path className="i2" d="M12 6.5c-2-1.5-4.7-2-8.7-1.8v13.6c4-.2 6.7.3 8.7 1.8Z"/><path d="M12 6.5c-2-1.5-4.7-2-8.7-1.8v13.6c4-.2 6.7.3 8.7 1.8 2-1.5 4.7-2 8.7-1.8V4.7C16.7 4.5 14 5 12 6.5Zm0 0v13.6"/><path d="M15.3 9.7c.8-.2 1.6-.3 2.5-.4M15.3 13.2c.8-.2 1.6-.3 2.5-.4"/></>,
  Home: <><path className="i2" d="M5 10.6 12 4.8l7 5.8V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19Z"/><path d="M3 11.8 10.7 5.2a2 2 0 0 1 2.6 0L21 11.8"/><path d="M5.2 10.2v8.6a1.8 1.8 0 0 0 1.8 1.8h10a1.8 1.8 0 0 0 1.8-1.8v-8.6"/><path d="M9.7 20.4v-4.6a2.3 2.3 0 0 1 4.6 0v4.6"/></>,
  Moon: <><path className="i2" d="M20.7 13.7A8.7 8.7 0 1 1 10.3 3.3a6.8 6.8 0 0 0 10.4 10.4Z"/><path d="M20.7 13.7A8.7 8.7 0 1 1 10.3 3.3a6.8 6.8 0 0 0 10.4 10.4Z"/></>,
  Sun: <><circle className="i2" cx="12" cy="12" r="4.3"/><circle cx="12" cy="12" r="4.3"/><path d="M12 2.5v2M12 19.5v2M4.5 12h-2M21.5 12h-2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4"/></>,
  Search: <><circle className="i2" cx="10.7" cy="10.7" r="7"/><circle cx="10.7" cy="10.7" r="7"/><path d="m20.5 20.5-4.8-4.8"/></>,
  Image: <><rect x="4" y="5" width="16" height="14" rx="2"/><path d="m4 15 4-4 4 4 2-2 6 6"/><circle cx="15" cy="9" r="1.5"/></>,
  Sparkles: <><path className="i2" d="M10 4.5 12 10l5.5 2-5.5 2-2 5.5L8 14l-5.5-2L8 10Z"/><path d="M10 4.5 12 10l5.5 2-5.5 2-2 5.5L8 14l-5.5-2L8 10ZM18.5 3v4M16.5 5h4M19.5 17.5v3M18 19h3"/></>,
  Notes: <><path className="i2" d="M5 5.7A2.7 2.7 0 0 1 7.7 3h6.6L19 7.7v10.6a2.7 2.7 0 0 1-2.7 2.7H7.7A2.7 2.7 0 0 1 5 18.3Z"/><path d="M14.2 3H7.7A2.7 2.7 0 0 0 5 5.7v12.6A2.7 2.7 0 0 0 7.7 21h8.6a2.7 2.7 0 0 0 2.7-2.7V7.8Z"/><path d="M14 3.2v3.3A1.5 1.5 0 0 0 15.5 8h3.3M8.7 12.3h6.6M8.7 16.3h4"/></>,
  PatientProfile: <><circle cx="12" cy="8.2" r="2.7"/><path d="M6.7 18.4c.9-3.1 2.7-4.7 5.3-4.7s4.4 1.6 5.3 4.7"/><path d="M17.6 6.2h2.1M18.7 5.1v2.1"/></>,
  ClinicalPresentation: <><rect x="6.3" y="4.8" width="11.4" height="15.2" rx="2"/><path d="M9.5 4.8A2.5 2.5 0 0 1 12 3h0a2.5 2.5 0 0 1 2.5 1.8"/><path d="M9.2 10.2h5.6M9.2 13.2h5.6M9.2 16.2h3.8"/></>,
  PatientHistory: <><path d="M7.2 4.7h7.1l2.5 2.6v12H7.2z"/><path d="M14.3 4.7v2.8h2.5"/><path d="M9.7 11.1h4.6M9.7 14h4.6M9.7 16.9h2.9"/></>,
  User: <><circle className="i2" cx="12" cy="7.8" r="4"/><circle cx="12" cy="7.8" r="4"/><path d="M4.5 20.5c.7-4 3.5-6 7.5-6s6.8 2 7.5 6"/></>,
  LogIn: <><path d="M15 3h3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-3"/><path d="M10 17l5-5-5-5"/><path d="M15 12H3"/></>,
  UserPlus: <><circle cx="10" cy="8" r="3.5"/><path d="M3.5 20a6.5 6.5 0 0 1 13 0"/><path d="M19 8v6M16 11h6"/></>,
  Trash2: <><path d="M4 7h16"/><path d="M10 11v6M14 11v6"/><path d="M6 7l1 14h10l1-14"/><path d="M9 7V4h6v3"/></>,
  RotateCcw: <><circle className="i2" cx="12" cy="12" r="8.5"/><path d="M4 8.3A8.7 8.7 0 1 1 3.4 13.5"/><path d="M3.6 3.8v4.7h4.7"/><path d="m8.9 12.3 2.2 2.2 4.1-4.5"/></>,
  Calculator: <><rect className="i2" x="4.5" y="3" width="15" height="6.7" rx="2.7"/><rect x="4.5" y="3" width="15" height="18" rx="2.8"/><path d="M8.3 6.7h7.4M4.5 10.3h15M8.3 13.8h.01M12 13.8h.01M15.7 13.8h.01M8.3 17.3h.01M12 17.3h3.7"/></>,
  Download: <><path d="M12 3.5v11.2M7.5 10.5l4.5 4.4 4.5-4.4M4 17.5v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/></>,
  ChevronRight: <><path d="m9 6 6 6-6 6"/></>,
  ChevronLeft: <><path d="m15 6-6 6 6 6"/></>,
  Swap: <><path d="M4 8.5h14.5M14.8 4.700l3.800 3.800-3.800 3.800M20 15.500H5.500M9.200 11.700l-3.800 3.800 3.800 3.800"/></>,
  Check: <path d="m5 12.5 4.5 4.5L19 7.5"/>,
  X: <path d="M6 6l12 12M18 6 6 18"/>,
  Bookmark: <><path d="M6 5.5A2.5 2.5 0 0 1 8.5 3h7A2.5 2.5 0 0 1 18 5.5v14.2a.8.8 0 0 1-1.2.7L12 17.3l-4.8 3.1a.8.8 0 0 1-1.2-.7Z"/></>,
  Settings: <><circle className="i2" cx="15.3" cy="7" r="2.7"/><circle className="i2" cx="8.7" cy="17" r="2.7"/><path d="M3.5 7h9M18 7h2.5M3.5 17H6M11.5 17h9"/><circle cx="15.3" cy="7" r="2.7"/><circle cx="8.7" cy="17" r="2.7"/></>,

  MinorGrid: <><rect className="i2" x="3.7" y="3.7" width="7" height="7" rx="2.2"/><rect x="3.7" y="3.7" width="7" height="7" rx="2.2"/><rect x="13.3" y="3.7" width="7" height="7" rx="2.2"/><rect x="3.7" y="13.3" width="7" height="7" rx="2.2"/><path d="M16.8 13.7v6.2M13.7 16.8h6.2"/></>,
  Zap: <><path className="i2" d="M13.2 2.5 5 13.3h6.2L10 21.5 19 10.2h-6.5Z"/><path d="M13.2 2.5 4.9 12.4a.8.8 0 0 0 .6 1.3h5.3L10 21.5l9.1-11a.8.8 0 0 0-.6-1.3h-5.8Z"/></>,
};

export function Icon({ name, className = '', size = 20, strokeWidth = 1.9 }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconPaths[name] ?? iconPaths.Activity}
    </svg>
  );
}

/** Branşın kendi çizimi; renkleri temadan alır. */
export function BranchIcon({ branchId, size = 44, className = '' }) {
  return <svg className={`art ${className}`.trim()} viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" dangerouslySetInnerHTML={{ __html: branchArt[branchId] ?? branchArt['tus-spot-olgular'] }} />;
}

export function BrandMark({ className = '', size = 24, title = 'KlinikIQ' }) {
  const id = `kiq-${useId().replace(/[^a-z0-9]/gi, '')}`;
  return (
    <svg
      className={`mark ${className}`.trim()}
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={title ? 'img' : undefined}
      aria-label={title || undefined}
      aria-hidden={title ? undefined : 'true'}
      dangerouslySetInnerHTML={{ __html: brandMark.replaceAll('kiq-gap', id) }}
    />
  );
}

export function IconBadge({ icon = 'Activity', tone = 'teal', size = 'md', className = '' }) {
  return <span className={`icon-badge icon-badge-${tone} icon-badge-${size} ${className}`.trim()} aria-hidden="true"><Icon name={icon} /></span>;
}
