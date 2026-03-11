export type AccessLevel = 'view' | 'download' | 'share' | 'manage';

export interface SecurityMeta {
  isSensitive: boolean;
  watermarkEnabled: boolean;
  geofenceEnabled: boolean;
  allowedRegions?: string[];
  expiresAt?: string;
}

export interface FileMetadata {
  id: string;
  name: string;
  type: string;
  size: number;
  owner: string;
  accessLevel: AccessLevel;
  security: SecurityMeta;
  createdAt: string;
  updatedAt: string;
}

export interface AccessEvent {
  id: string;
  timestamp: string;
  userId: string;
  userName: string;
  fileId: string;
  fileName: string;
  action: AccessLevel | 'revoke';
  location: {
    city: string;
    country: string;
  };
  riskScore: number;
  anomalyDetected: boolean;
}
