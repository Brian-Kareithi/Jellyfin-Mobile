export interface LoginRequest {
  Username: string;
  Password: string;
}

export interface AuthResponse {
  User: User;
  AccessToken: string;
  ServerId: string;
}

export interface User {
  Id: string;
  Name: string;
  PrimaryImageTag?: string;
  Policy?: {
    IsAdministrator?: boolean;
  };
}

export interface MediaItem {
  Id: string;
  Name: string;
  Overview?: string;
  Type: 'Movie' | 'Series' | 'Episode' | 'Audio' | 'Folder' | 'Season';
  ImageTags?: {
    Primary?: string;
    Backdrop?: string;
    Thumb?: string;
  };
  BackdropImageTags?: string[];
  UserData?: {
    Played: boolean;
    PlaybackPositionTicks: number;
    PlayedPercentage?: number;
  };
  ParentId?: string;
  SeriesId?: string;
  SeasonId?: string;
  RunTimeTicks?: number;
  CommunityRating?: number;
  OfficialRating?: string;
  SeriesName?: string;
  SeasonNumber?: number;
  EpisodeNumber?: number;
  IndexNumber?: number;
  NumberOfEpisodes?: number;
  ProductionYear?: number;
  Genres?: string[];
  Taglines?: string[];
  People?: {
    Id: string;
    Name: string;
    Type: string;
    Role?: string;
    PrimaryImageTag?: string;
  }[];
  MediaSources?: {
    Id: string;
    Container?: string;
  }[];
}

export interface Library {
  Id: string;
  Name: string;
  Type: string;
  CollectionType?: string;
  ImageTags?: {
    Primary?: string;
  };
}

export interface SessionInfo {
  Id: string;
  DeviceName: string;
  Client: string;
  UserName?: string;
  UserId?: string;
  SupportsRemoteControl?: boolean;
  NowPlayingItem?: {
    Id: string;
    Name: string;
  };
}

export interface QuickConnectResult {
  Secret: string;
  Code: string;
  Authenticated?: boolean;
}

export interface DownloadRecord {
  id: string;
  title: string;
  subtitle?: string;
  imageUri?: string;
  localUri: string;
  status: 'downloading' | 'paused' | 'completed' | 'error';
  progress: number;
  totalBytes?: number;
  createdAt: number;
}

export interface SystemInfo {
  Id: string;
  SystemName: string;
  ServerName: string;
  Version: string;
  OperatingSystem: string;
  ProductName?: string;
}

export interface UserDto {
  Id: string;
  Name: string;
  ServerId?: string;
  PrimaryImageTag?: string;
  HasPassword?: boolean;
  LastLoginDate?: string;
  LastActivityDate?: string;
  Configuration?: {
    AudioLanguagePreference?: string;
    SubtitleMode?: string;
    SubtitleLanguagePreference?: string;
  };
  Policy?: {
    IsAdministrator?: boolean;
    RemoteClientBitrateLimit?: number;
    EnableMediaPlayback?: boolean;
  };
}

export interface AppState {
  serverUrl: string | null;
  accessToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
}
