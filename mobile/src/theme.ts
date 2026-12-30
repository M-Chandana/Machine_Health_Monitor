import type { MachineStatus } from '@/api/types';

export const colors = {
  background: '#F3F5F4',
  surface: '#FFFFFF',
  ink: '#16211F',
  muted: '#55625F',
  border: '#D5DCDA',
  primary: '#0B5A5E',
  onPrimary: '#FFFFFF',
  danger: '#A8201A',
};

export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 };
export const radius = 10;
export const touchTarget = 48;

type StatusStyle = { label: string; color: string; tint: string; icon: StatusIcon };
type StatusIcon = 'alert-octagon' | 'alert' | 'check-circle' | 'help-circle';

/** Every status has its own icon and label, so it never depends on colour alone. */
export const statusStyles: Record<MachineStatus, StatusStyle> = {
  critical: { label: 'Critical', color: '#A8201A', tint: '#FBE9E7', icon: 'alert-octagon' },
  warning: { label: 'Warning', color: '#855000', tint: '#FCF0D9', icon: 'alert' },
  normal: { label: 'Normal', color: '#25663A', tint: '#E5F2E8', icon: 'check-circle' },
  no_data: { label: 'No data', color: '#4C5663', tint: '#E8EBEF', icon: 'help-circle' },
};
