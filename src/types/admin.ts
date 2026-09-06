export type ReleaseChannel = 'stable' | 'beta';
export type AnnouncementType = 'info' | 'warning' | 'critical';
export type UserRole = 'super_admin' | 'admin' | 'coach' | 'trainer' | 'user';

export interface AppRelease {
  id: string;
  version: string;
  min_version?: string;
  channel: ReleaseChannel;
  title?: string;
  changelog: string[];
  mandatory: boolean;
  download_url?: string | null;
  published?: boolean;
  active?: boolean;
  created_at: string;
  updated_at?: string;
}

export interface FeatureFlag {
  key: string;
  is_enabled: boolean;
  description: string;
  allowed_roles: string[];
  updated_at?: string;
}

export interface FeatureSwitch {
  feature_id: string;
  name: string;
  is_enabled: boolean;
  min_app_version?: string;
  allowed_tiers?: string[];
  description?: string;
  updated_at?: string;
}

export interface SiteContentItem {
  key: string;
  section: string;
  content: Record<string, any>;
  last_updated_by?: string | null;
  updated_at?: string;
}

export interface MaintenanceSettings {
  is_enabled: boolean;
  headline: string;
  message: string;
  eta: string;
  updated_at?: string;
}

export interface GlobalAnnouncement {
  id: string;
  title: string;
  message: string;
  type: AnnouncementType;
  active: boolean;
  dismissible?: boolean;
  action_label?: string | null;
  action_url?: string | null;
  created_at: string;
  expires_at?: string | null;
  updated_at?: string;
}

export interface AdminUser {
  id: number | string;
  user_id: string;
  email?: string | null;
  name?: string | null;
  username?: string | null;
  avatar_url?: string | null;
  role: UserRole;
  beta_tester: boolean;
  is_suspended?: boolean;
  subscription_tier?: 'free' | 'pro' | 'elite' | 'lifetime' | 'vip' | string;
  fitness_level?: string | null;
  created_at: string;
  updated_at: string;
}

export interface SystemDiagnostics {
  appVersion: string;
  environment: string;
  supabaseStatus: 'connected' | 'degraded' | 'disconnected';
  realtimeStatus: 'connected' | 'connecting' | 'disconnected';
  cacheStorageMB: number;
  browserAgent: string;
  activeReleasesCount: number;
  featureFlagsCount: number;
  activeAnnouncementsCount: number;
  totalUsersEstimate: number;
  latencyMs: number;
  lastChecked: string;
}

