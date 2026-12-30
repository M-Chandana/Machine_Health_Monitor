import type { MachineStatus } from '@/api/types';

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = 10;
export const touchTarget = 48;

type StatusColor = { color: string; tint: string };

export type Colors = {
  background: string;
  surface: string;
  ink: string;
  muted: string;
  border: string;
  primary: string;
  onPrimary: string;
  danger: string;
  bannerBackground: string;
  bannerText: string;
  warningBar: string;
  status: Record<MachineStatus, StatusColor>;
};

export const palettes: Record<'light' | 'dark', Colors> = {
  light: {
    background: '#F3F5F4',
    surface: '#FFFFFF',
    ink: '#16211F',
    muted: '#55625F',
    border: '#D5DCDA',
    primary: '#0B5A5E',
    onPrimary: '#FFFFFF',
    danger: '#A8201A',
    bannerBackground: '#16211F',
    bannerText: '#FFFFFF',
    warningBar: '#D08A1D',
    status: {
      critical: { color: '#A8201A', tint: '#FBE9E7' },
      warning: { color: '#855000', tint: '#FCF0D9' },
      normal: { color: '#25663A', tint: '#E5F2E8' },
      no_data: { color: '#4C5663', tint: '#E8EBEF' },
    },
  },
  dark: {
    background: '#0F1615',
    surface: '#1A2422',
    ink: '#EAF0EE',
    muted: '#A3B1AD',
    border: '#33413E',
    primary: '#6CC5C5',
    onPrimary: '#06201F',
    danger: '#FF9A90',
    bannerBackground: '#EAF0EE',
    bannerText: '#16211F',
    warningBar: '#E3A33B',
    status: {
      critical: { color: '#FF9A90', tint: '#43201D' },
      warning: { color: '#F3BE62', tint: '#3B2C10' },
      normal: { color: '#86D29B', tint: '#17351F' },
      no_data: { color: '#BAC4CF', tint: '#2B333C' },
    },
  },
};

type StatusIcon = 'alert-octagon' | 'alert' | 'check-circle' | 'help-circle';

/** Every status has its own icon and label, so it never depends on colour alone. */
export const statusLabels: Record<MachineStatus, { label: string; icon: StatusIcon }> = {
  critical: { label: 'Critical', icon: 'alert-octagon' },
  warning: { label: 'Warning', icon: 'alert' },
  normal: { label: 'Normal', icon: 'check-circle' },
  no_data: { label: 'No data', icon: 'help-circle' },
};
