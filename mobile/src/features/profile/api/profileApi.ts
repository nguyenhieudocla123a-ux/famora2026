import { baseApi } from '../../../shared/api/baseApi';
import type { IsoDate, UserProfile } from '../../../shared/types/domain';
import { toUser, userUpdated, UserDto } from '../../auth/authSlice';

/* ---------- settings ---------- */

export type CalendarView = 'SOLAR' | 'LUNAR';
export type FeedbackCategory = 'BUG' | 'FEATURE' | 'CONTENT' | 'OTHER';

export interface FeedbackRequest {
  category: FeedbackCategory;
  message: string;
  appVersion?: string;
  platform?: string;
}

export interface FeedbackResponse {
  id: number;
  category: FeedbackCategory;
  createdAt: string;
}

/** The person's own settings (PUT /api/users/me/settings always sends the whole set). */
export interface MySettings {
  /** "08:00", Vietnam time */
  remindTime: string;
  /** Death anniversaries also remind 7 and 3 days before. */
  deathAnniversaryExtra: boolean;
  /** Hear when someone adds an event to a family calendar. */
  notifyNewEvents: boolean;
  /** Which date the month grid shows large. */
  calendarView: CalendarView;
}

interface SettingsDto extends Omit<MySettings, 'remindTime'> {
  remindTime: string; // "08:00:00"
}

export const toSettings = (s: SettingsDto): MySettings => ({ ...s, remindTime: s.remindTime.slice(0, 5) });

export const DEFAULT_SETTINGS: MySettings = {
  remindTime: '08:00',
  deathAnniversaryExtra: false,
  notifyNewEvents: true,
  calendarView: 'SOLAR',
};

/**
 * The signed-in person's own account: profile, password, settings.
 */
export const profileApi = baseApi.injectEndpoints({
  endpoints: build => ({
    /**
     * The account on the server. The session uses this on start and whenever the realtime socket says
     * something about "Me" changed, so a role granted outside the app takes effect without signing out.
     */
    getMe: build.query<UserProfile, void>({
      query: () => '/api/users/me',
      transformResponse: (u: UserDto) => toUser(u),
      providesTags: ['Me'],
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(userUpdated(data));
        } catch {
          // Query error state is already surfaced via RTK Query / auth interceptor.
        }
      },
    }),
    /** A photo from the camera or the gallery (base64 of a shrunk JPEG); becomes the avatar for the family. */
    uploadPhoto: build.mutation<UserProfile, { data: string }>({
      query: body => ({ url: '/api/users/me/photo', method: 'PUT', body }),
      transformResponse: (u: UserDto) => toUser(u),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(userUpdated(data));
          dispatch(baseApi.util.invalidateTags(['Members', 'Families']));
        } catch {
          // Mutation error is handled by caller via unwrap/runAction.
        }
      },
    }),
    updateProfile: build.mutation<
      UserProfile,
      { fullName: string; dateOfBirth?: IsoDate; avatarUrl?: string; phone?: string }
    >({
      query: body => ({ url: '/api/users/me', method: 'PUT', body }),
      transformResponse: (u: UserDto) => toUser(u),
      async onQueryStarted(_arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          dispatch(userUpdated(data)); // the greeting, the profile card and member lists use the new name
          dispatch(baseApi.util.invalidateTags(['Members', 'Families']));
        } catch {
          // Mutation error is handled by caller via unwrap/runAction.
        }
      },
    }),
    /** Every session is signed out by the server afterwards, this one too: the caller signs in again. */
    changePassword: build.mutation<void, { currentPassword: string; newPassword: string }>({
      query: body => ({ url: '/api/users/me/password', method: 'PUT', body }),
    }),

    getMySettings: build.query<MySettings, void>({
      query: () => '/api/users/me/settings',
      transformResponse: toSettings,
      providesTags: ['Settings'],
    }),
    updateMySettings: build.mutation<MySettings, MySettings>({
      query: body => ({ url: '/api/users/me/settings', method: 'PUT', body }),
      transformResponse: toSettings,
      // the reminder time shown on each event follows the new usual time
      invalidatesTags: ['Settings', 'Reminders'],
    }),
    submitFeedback: build.mutation<FeedbackResponse, FeedbackRequest>({
      query: body => ({ url: '/api/feedback', method: 'POST', body }),
    }),
    deleteAccount: build.mutation<void, { password?: string } | void>({
      query: body => ({
        url: '/api/users/me',
        method: 'DELETE',
        ...(body ? { body } : {}),
      }),
    }),
  }),
});

export const {
  useGetMeQuery,
  useUpdateProfileMutation,
  useUploadPhotoMutation,
  useChangePasswordMutation,
  useGetMySettingsQuery,
  useUpdateMySettingsMutation,
  useSubmitFeedbackMutation,
  useDeleteAccountMutation,
} = profileApi;
