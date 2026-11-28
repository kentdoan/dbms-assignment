import { apiClient } from '../lib/api';
import type {
  AdminAccountItem,
  AdminPostItem,
  AdminUsersQueryParams,
  AnalyticsOverview,
  ApiEnvelope,
  AuthMeResponse,
  AuthTokenResponse,
  CommentItem,
  PaginatedResult,
  PaginationParams,
  PostItem,
  SuggestionUser,
  TrendingHashtag,
  UserProfile,
  UserSummary,
} from '../types/api';

function buildPaginationQuery(params?: PaginationParams) {
  const query: Record<string, string | number> = {};
  if (params?.pageIndex !== undefined) query.pageIndex = params.pageIndex;
  if (params?.pageSize !== undefined) query.pageSize = params.pageSize;
  if (params?.keyword !== undefined && params.keyword.trim() !== '') {
    query.keyword = params.keyword.trim();
  }
  return query;
}

// ==========================================
// I. AUTH MODULE (APIs 1 - 5)
// ==========================================
export const authService = {
  // API 1: POST /api/auth/register
  async register(payload: {
    email: string;
    username: string;
    password: string;
    full_name?: string;
  }): Promise<AuthTokenResponse> {
    const res = await apiClient.post<ApiEnvelope<AuthTokenResponse>>('/auth/register', payload);
    return res.data.content;
  },

  // API 2: POST /api/auth/login
  async login(payload: { email: string; password: string }): Promise<AuthTokenResponse> {
    const res = await apiClient.post<ApiEnvelope<AuthTokenResponse>>('/auth/login', payload);
    return res.data.content;
  },

  // API 3: POST /api/auth/refresh (also invoked automatically in Axios response interceptor)
  async refresh(refreshToken: string): Promise<{ accessToken: string }> {
    const res = await apiClient.post<ApiEnvelope<{ accessToken: string }>>('/auth/refresh', {
      refreshToken,
    });
    return res.data.content;
  },

  // API 4: POST /api/auth/logout
  async logout(refreshToken?: string): Promise<{ success: boolean }> {
    const res = await apiClient.post<ApiEnvelope<{ success: boolean }>>(
      '/auth/logout',
      refreshToken ? { refreshToken } : {},
    );
    return res.data.content;
  },

  // API 5: GET /api/auth/me
  async getMe(): Promise<AuthMeResponse> {
    const res = await apiClient.get<ApiEnvelope<AuthMeResponse>>('/auth/me');
    return res.data.content;
  },
};

// ==========================================
// II & III. USER & SOCIAL GRAPH MODULE (APIs 6 - 12)
// ==========================================
export const userService = {
  // API 6: GET /api/users/:id
  async getProfile(userId: number): Promise<UserProfile> {
    const res = await apiClient.get<ApiEnvelope<UserProfile>>(`/users/${userId}`);
    return res.data.content;
  },

  // API 7: PATCH /api/users/me
  async updateProfile(payload: {
    full_name?: string;
    avatar_url?: string;
    bio?: string;
  }): Promise<UserSummary & { bio: string | null }> {
    const res = await apiClient.patch<ApiEnvelope<UserSummary & { bio: string | null }>>(
      '/users/me',
      payload,
    );
    return res.data.content;
  },

  // API 8: GET /api/users/:id/followers
  async getFollowers(userId: number, params?: PaginationParams): Promise<PaginatedResult<UserSummary>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<UserSummary>>>(
      `/users/${userId}/followers`,
      { params: buildPaginationQuery(params) },
    );
    return res.data.content;
  },

  // API 9: GET /api/users/:id/following
  async getFollowing(userId: number, params?: PaginationParams): Promise<PaginatedResult<UserSummary>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<UserSummary>>>(
      `/users/${userId}/following`,
      { params: buildPaginationQuery(params) },
    );
    return res.data.content;
  },

  // API 10: POST /api/users/:id/follow
  async follow(userId: number): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.post<ApiEnvelope<{ success: boolean; message: string }>>(
      `/users/${userId}/follow`,
    );
    return res.data.content;
  },

  // API 11: DELETE /api/users/:id/follow
  async unfollow(userId: number): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<ApiEnvelope<{ success: boolean; message: string }>>(
      `/users/${userId}/follow`,
    );
    return res.data.content;
  },

  // API 12: GET /api/users/suggestions
  async getSuggestions(limit = 5): Promise<SuggestionUser[]> {
    const res = await apiClient.get<ApiEnvelope<SuggestionUser[]>>('/users/suggestions', {
      params: { limit },
    });
    return res.data.content;
  },
};

// ==========================================
// IV. POST & COMMENT MODULE (APIs 13 - 20)
// ==========================================
export const postService = {
  // API 13: POST /api/posts
  async createPost(payload: {
    caption: string;
    image_url?: string;
    hashtags?: string[];
  }): Promise<PostItem> {
    const res = await apiClient.post<ApiEnvelope<PostItem>>('/posts', payload);
    return res.data.content;
  },

  // API 14: GET /api/posts
  async getPosts(params?: PaginationParams): Promise<PaginatedResult<PostItem>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<PostItem>>>('/posts', {
      params: buildPaginationQuery(params),
    });
    return res.data.content;
  },

  // API 15: GET /api/posts/:id
  async getPostById(postId: number): Promise<PostItem> {
    const res = await apiClient.get<ApiEnvelope<PostItem>>(`/posts/${postId}`);
    return res.data.content;
  },

  // API 16: PATCH /api/posts/:id
  async updatePost(postId: number, payload: { caption: string }): Promise<PostItem> {
    const res = await apiClient.patch<ApiEnvelope<PostItem>>(`/posts/${postId}`, payload);
    return res.data.content;
  },

  // API 17: DELETE /api/posts/:id
  async deletePost(postId: number): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<ApiEnvelope<{ success: boolean; message: string }>>(
      `/posts/${postId}`,
    );
    return res.data.content;
  },

  // API 18: GET /api/posts/:id/comments
  async getComments(postId: number, params?: PaginationParams): Promise<PaginatedResult<CommentItem>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<CommentItem>>>(
      `/posts/${postId}/comments`,
      { params: buildPaginationQuery(params) },
    );
    return res.data.content;
  },

  // API 19: POST /api/posts/:id/comments
  async addComment(postId: number, payload: { content: string }): Promise<CommentItem> {
    const res = await apiClient.post<ApiEnvelope<CommentItem>>(
      `/posts/${postId}/comments`,
      payload,
    );
    return res.data.content;
  },

  // API 20: DELETE /api/comments/:id
  async deleteComment(commentId: number): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete<ApiEnvelope<{ success: boolean; message: string }>>(
      `/comments/${commentId}`,
    );
    return res.data.content;
  },
};

// ==========================================
// V. INTERACTION MODULE (APIs 21 - 23)
// ==========================================
export const interactionService = {
  // API 21: POST /api/posts/:id/like
  async likePost(postId: number): Promise<{ success: boolean }> {
    const res = await apiClient.post<ApiEnvelope<{ success: boolean }>>(`/posts/${postId}/like`);
    return res.data.content;
  },

  // API 22: DELETE /api/posts/:id/like
  async unlikePost(postId: number): Promise<{ success: boolean }> {
    const res = await apiClient.delete<ApiEnvelope<{ success: boolean }>>(`/posts/${postId}/like`);
    return res.data.content;
  },

  // API 23: GET /api/posts/:id/likes
  async getLikes(postId: number, params?: PaginationParams): Promise<PaginatedResult<UserSummary>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<UserSummary>>>(
      `/posts/${postId}/likes`,
      { params: buildPaginationQuery(params) },
    );
    return res.data.content;
  },
};

// ==========================================
// VI. FEED MODULE (APIs 24 - 27)
// ==========================================
export const feedService = {
  // API 24: GET /api/feed
  async getHomeFeed(params?: PaginationParams): Promise<PaginatedResult<PostItem>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<PostItem>>>('/feed', {
      params: buildPaginationQuery(params),
    });
    return res.data.content;
  },

  // API 25: GET /api/feed/explore
  async getExploreFeed(params?: PaginationParams): Promise<PaginatedResult<PostItem>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<PostItem>>>('/feed/explore', {
      params: buildPaginationQuery(params),
    });
    return res.data.content;
  },

  // API 26: GET /api/hashtags/trending
  async getTrendingHashtags(limit = 10): Promise<TrendingHashtag[]> {
    const res = await apiClient.get<ApiEnvelope<TrendingHashtag[]>>('/hashtags/trending', {
      params: { limit },
    });
    return res.data.content;
  },

  // API 27: GET /api/feed/suggestions
  async getFeedSuggestions(limit = 5): Promise<SuggestionUser[]> {
    const res = await apiClient.get<ApiEnvelope<SuggestionUser[]>>('/feed/suggestions', {
      params: { limit },
    });
    return res.data.content;
  },
};

// ==========================================
// VII. ADMIN MODULE (APIs 28 - 31)
// ==========================================
export const adminService = {
  // API 28: GET /api/admin/users
  async getUsers(params?: AdminUsersQueryParams): Promise<PaginatedResult<AdminAccountItem>> {
    const query: Record<string, string | number> = buildPaginationQuery(params);
    if (params?.status) query.status = params.status;
    if (params?.role) query.role = params.role;

    const res = await apiClient.get<ApiEnvelope<PaginatedResult<AdminAccountItem>>>('/admin/users', {
      params: query,
    });
    return res.data.content;
  },

  // API 29: PATCH /api/admin/users/:id/status
  async updateUserStatus(
    accountId: number,
    status: 'active' | 'banned',
  ): Promise<{ id: number; email: string; status: 'active' | 'banned'; message: string }> {
    const res = await apiClient.patch<
      ApiEnvelope<{ id: number; email: string; status: 'active' | 'banned'; message: string }>
    >(`/admin/users/${accountId}/status`, { status });
    return res.data.content;
  },

  // API 30: GET /api/admin/posts
  async getPosts(params?: PaginationParams): Promise<PaginatedResult<AdminPostItem>> {
    const res = await apiClient.get<ApiEnvelope<PaginatedResult<AdminPostItem>>>('/admin/posts', {
      params: buildPaginationQuery(params),
    });
    return res.data.content;
  },

  // API 31: GET /api/admin/analytics/overview
  async getAnalyticsOverview(): Promise<AnalyticsOverview> {
    const res = await apiClient.get<ApiEnvelope<AnalyticsOverview>>('/admin/analytics/overview');
    return res.data.content;
  },
};
