import { baseApi } from '../../../shared/api/baseApi';
import type { SystemRole } from '../../../shared/types/domain';
import type { FeedbackCategory } from '../../profile/api/profileApi';

export type FeedbackStatus = 'NEW' | 'IN_PROGRESS' | 'RESOLVED' | 'DISMISSED';
export type AccountStatus = 'ACTIVE' | 'LOCKED' | 'DELETED';

export interface DailyActivityPoint {
  date: string;
  signups: number;
  feedback: number;
  events: number;
}

export interface AdminOverview {
  totalUsers: number;
  activeUsers: number;
  lockedUsers: number;
  totalFamilies: number;
  totalEvents: number;
  newFeedbackCount: number;
  inProgressFeedbackCount: number;
  resolvedFeedbackCount?: number;
  dismissedFeedbackCount?: number;
  totalFeedbackCount: number;
  dailyActivity?: DailyActivityPoint[];
  feedbackByCategory?: Partial<Record<FeedbackCategory, number>>;
}

export interface AdminFeedbackItem {
  id: number;
  userId: number;
  userFullName: string;
  userEmail: string;
  category: FeedbackCategory;
  message: string;
  appVersion?: string;
  platform?: string;
  status: FeedbackStatus;
  adminNote?: string;
  handledAt?: string;
  createdAt: string;
}

export interface AdminUserItem {
  id: number;
  fullName: string;
  email: string;
  phone?: string;
  status: AccountStatus;
  systemRole: SystemRole;
  createdAt: string;
  familyCount: number;
}

export const adminApi = baseApi.injectEndpoints({
  endpoints: build => ({
    getAdminOverview: build.query<AdminOverview, void>({
      query: () => '/api/admin/overview',
      providesTags: ['Admin'],
    }),
    listAdminFeedback: build.query<AdminFeedbackItem[], FeedbackStatus | undefined>({
      query: status => ({
        url: '/api/admin/feedback',
        ...(status ? { params: { status } } : {}),
      }),
      providesTags: ['Admin'],
    }),
    updateAdminFeedback: build.mutation<
      AdminFeedbackItem,
      { id: number; status: FeedbackStatus; adminNote?: string }
    >({
      query: ({ id, ...body }) => ({
        url: `/api/admin/feedback/${id}`,
        method: 'PATCH',
        body,
      }),
      invalidatesTags: ['Admin'],
    }),
    listAdminUsers: build.query<AdminUserItem[], string | undefined>({
      query: q => ({
        url: '/api/admin/users',
        ...(q?.trim() ? { params: { q: q.trim() } } : {}),
      }),
      providesTags: ['Admin'],
    }),
    updateAdminUserStatus: build.mutation<AdminUserItem, { id: number; status: 'ACTIVE' | 'LOCKED' }>({
      query: ({ id, status }) => ({
        url: `/api/admin/users/${id}/status`,
        method: 'PATCH',
        body: { status },
      }),
      invalidatesTags: ['Admin'],
    }),
  }),
});

export const {
  useGetAdminOverviewQuery,
  useListAdminFeedbackQuery,
  useUpdateAdminFeedbackMutation,
  useListAdminUsersQuery,
  useUpdateAdminUserStatusMutation,
} = adminApi;
