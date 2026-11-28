export interface ApiEnvelope<T> {
  statusCode: number;
  message: string;
  content: T;
  dateTime: string;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  pageIndex: number;
  pageSize: number;
}

export interface UserSummary {
  id: number;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
}

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  full_name: string | null;
  role: 'user' | 'admin';
  avatar_url?: string | null;
  bio?: string | null;
}

export interface AuthMeResponse {
  id: number;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  account: {
    id: number;
    email: string;
    role: 'user' | 'admin';
    status: 'active' | 'banned';
    created_at: string;
  };
}

export interface AuthTokenResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export interface UserProfile {
  id: number;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  postsCount: number;
  followersCount: number;
  followingCount: number;
  isFollowing: boolean;
}

export interface SuggestionUser {
  userId: number;
  username: string;
  full_name: string | null;
  avatar_url: string | null;
  mutualFollowersCount: number;
}

export interface PostItem {
  id: number;
  caption: string | null;
  image_url: string | null;
  status?: 'active' | 'banned';
  created_at: string;
  user: UserSummary;
  hashtags?: string[];
  likes_count: number;
  comments_count: number;
  is_liked?: boolean;
}

export interface CommentItem {
  id: number;
  content: string;
  created_at: string;
  user: UserSummary;
}

export interface TrendingHashtag {
  id: number;
  tag_name: string;
  post_count: number;
}

export interface AdminAccountItem {
  id: number;
  email: string;
  role: 'user' | 'admin';
  status: 'active' | 'banned';
  created_at: string;
  user_id: number;
  user: {
    id: number;
    username: string;
    full_name: string | null;
    avatar_url: string | null;
    bio: string | null;
  };
}

export interface AdminPostItem {
  id: number;
  caption: string | null;
  image_url: string | null;
  status: 'active' | 'banned';
  created_at: string;
  user: UserSummary;
  hashtags: string[];
  likesCount: number;
  commentsCount: number;
}

export interface AnalyticsOverview {
  totalUsers: number;
  totalActiveUsers: number;
  totalBannedUsers: number;
  totalPosts: number;
  totalComments: number;
  totalLikes: number;
}

export interface PaginationParams {
  pageIndex?: number;
  pageSize?: number;
  keyword?: string;
}

export interface AdminUsersQueryParams extends PaginationParams {
  status?: 'active' | 'banned';
  role?: 'user' | 'admin';
}
