import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axiosInstance from "@/utils/axiosInstance";

const updatePostInList = (list, postId, updater) =>
  list.map((p) => (p._id === postId ? updater(p) : p));

const updateAuthorFollowInList = (list, authorUserId, isFollowing) =>
  list.map((p) => {
    const pAuthorId = p.author?._id || p.author;
    if (String(pAuthorId) !== String(authorUserId)) return p;
    return {
      ...p,
      viewerState: {
        ...(p.viewerState || {}),
        isFollowing,
      },
    };
  });

export const fetchSocialFeed = createAsyncThunk(
  "social/fetchSocialFeed",
  async ({ tab = "for_you", hashtag = "", cursor = null, limit = 15, append = false }, { rejectWithValue }) => {
    try {
      const params = new URLSearchParams();
      params.set("tab", hashtag ? "hashtag" : tab);
      if (hashtag) params.set("hashtag", hashtag.replace(/^#/, "").toLowerCase());
      if (cursor) params.set("cursor", cursor);
      params.set("limit", String(limit));

      const { data } = await axiosInstance.get(`/api/social/feed?${params.toString()}`);
      return {
        tab: hashtag ? "hashtag" : tab,
        hashtag: hashtag ? hashtag.replace(/^#/, "").toLowerCase() : null,
        posts: data.posts || [],
        nextCursor: data.nextCursor || null,
        hasMore: Boolean(data.hasMore),
        append,
      };
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || "Failed to load social feed");
    }
  }
);

export const fetchDiscoveryWidgets = createAsyncThunk(
  "social/fetchDiscoveryWidgets",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/social/discovery");
      return {
        trendingHashtags: data.trendingHashtags || [],
        recommendedCreators: data.recommendedCreators || [],
      };
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || "Failed to load discovery widgets");
    }
  }
);

export const fetchMySocialProfile = createAsyncThunk(
  "social/fetchMySocialProfile",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/social/profiles/me");
      return data.profile || null;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || "Failed to load social profile");
    }
  }
);

export const updateMySocialProfile = createAsyncThunk(
  "social/updateMySocialProfile",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.put("/api/social/profiles/me", payload);
      return data.profile;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || "Failed to update social profile");
    }
  }
);

export const fetchUnreadNotificationsCount = createAsyncThunk(
  "social/fetchUnreadNotificationsCount",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.get("/api/notifications/count");
      return Number(data?.unreadCount ?? data?.count ?? 0);
    } catch (error) {
      return rejectWithValue(0);
    }
  }
);

export const createSocialPost = createAsyncThunk(
  "social/createSocialPost",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post("/api/social/posts", payload);
      return data.post;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || "Failed to publish post");
    }
  }
);

export const deleteSocialPost = createAsyncThunk(
  "social/deleteSocialPost",
  async (postId, { rejectWithValue }) => {
    try {
      await axiosInstance.delete(`/api/social/posts/${postId}`);
      return postId;
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || "Failed to delete post");
    }
  }
);

export const toggleLikeSocialPost = createAsyncThunk(
  "social/toggleLikeSocialPost",
  async (postId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(`/api/social/posts/${postId}/like`);
      return { postId, liked: Boolean(data.liked), likesCount: Number(data.likesCount ?? 0) };
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || "Failed to toggle like");
    }
  }
);

export const toggleSaveSocialPost = createAsyncThunk(
  "social/toggleSaveSocialPost",
  async (postId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(`/api/social/posts/${postId}/save`);
      return { postId, saved: Boolean(data.saved), savesCount: Number(data.savesCount ?? 0) };
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || "Failed to save post");
    }
  }
);

export const shareSocialPost = createAsyncThunk(
  "social/shareSocialPost",
  async (postId, { rejectWithValue }) => {
    try {
      const { data } = await axiosInstance.post(`/api/social/posts/${postId}/share`);
      return { postId, sharesCount: Number(data.sharesCount ?? 0) };
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || "Failed to share post");
    }
  }
);

export const toggleFollowCreator = createAsyncThunk(
  "social/toggleFollowCreator",
  async ({ userId, currentlyFollowing }, { rejectWithValue }) => {
    try {
      const res = currentlyFollowing
        ? await axiosInstance.delete(`/api/social/follows/${userId}`)
        : await axiosInstance.post(`/api/social/follows/${userId}`);
      return {
        userId,
        following: Boolean(res.data?.following ?? !currentlyFollowing),
        followersCount: res.data?.followersCount,
      };
    } catch (error) {
      return rejectWithValue(error?.response?.data?.message || "Failed to update follow status");
    }
  }
);

const initialFeedBucket = () => ({
  items: [],
  nextCursor: null,
  hasMore: false,
  loading: false,
  loadingMore: false,
  error: null,
});

const socialSlice = createSlice({
  name: "social",
  initialState: {
    forYou: initialFeedBucket(),
    following: initialFeedBucket(),
    hashtagFeed: { ...initialFeedBucket(), tag: null },
    discovery: {
      trendingHashtags: [],
      recommendedCreators: [],
      loading: false,
    },
    myProfile: null,
    myProfileLoading: false,
    unreadNotifications: 0,
    creatingPost: false,
  },
  reducers: {
    adjustPostCommentCount: (state, action) => {
      const { postId, delta = 1 } = action.payload;
      const bump = (p) => ({
        ...p,
        commentsCount: Math.max(0, Number(p.commentsCount || 0) + delta),
      });
      state.forYou.items = updatePostInList(state.forYou.items, postId, bump);
      state.following.items = updatePostInList(state.following.items, postId, bump);
      state.hashtagFeed.items = updatePostInList(state.hashtagFeed.items, postId, bump);
    },
    clearSocialSession: (state) => {
      state.myProfile = null;
      state.unreadNotifications = 0;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchSocialFeed.pending, (state, action) => {
        const { tab = "for_you", hashtag = "", append = false } = action.meta.arg || {};
        const key = hashtag ? "hashtagFeed" : tab === "following" ? "following" : "forYou";
        if (append) {
          state[key].loadingMore = true;
        } else {
          state[key].loading = true;
          state[key].error = null;
          if (key === "hashtagFeed") {
            state.hashtagFeed.tag = hashtag.replace(/^#/, "").toLowerCase();
          }
        }
      })
      .addCase(fetchSocialFeed.fulfilled, (state, action) => {
        const { tab, hashtag, posts, nextCursor, hasMore, append } = action.payload;
        const key = tab === "hashtag" ? "hashtagFeed" : tab === "following" ? "following" : "forYou";
        state[key].loading = false;
        state[key].loadingMore = false;
        state[key].nextCursor = nextCursor;
        state[key].hasMore = hasMore;
        if (key === "hashtagFeed") state.hashtagFeed.tag = hashtag;
        if (append) {
          const existingIds = new Set(state[key].items.map((p) => p._id));
          const uniqueNew = posts.filter((p) => !existingIds.has(p._id));
          state[key].items = [...state[key].items, ...uniqueNew];
        } else {
          state[key].items = posts;
        }
      })
      .addCase(fetchSocialFeed.rejected, (state, action) => {
        const { tab = "for_you", hashtag = "" } = action.meta.arg || {};
        const key = hashtag ? "hashtagFeed" : tab === "following" ? "following" : "forYou";
        state[key].loading = false;
        state[key].loadingMore = false;
        state[key].error = action.payload || "Could not load feed";
      })
      .addCase(fetchDiscoveryWidgets.pending, (state) => {
        state.discovery.loading = true;
      })
      .addCase(fetchDiscoveryWidgets.fulfilled, (state, action) => {
        state.discovery.loading = false;
        state.discovery.trendingHashtags = action.payload.trendingHashtags;
        state.discovery.recommendedCreators = action.payload.recommendedCreators;
      })
      .addCase(fetchDiscoveryWidgets.rejected, (state) => {
        state.discovery.loading = false;
      })
      .addCase(fetchMySocialProfile.pending, (state) => {
        state.myProfileLoading = true;
      })
      .addCase(fetchMySocialProfile.fulfilled, (state, action) => {
        state.myProfileLoading = false;
        state.myProfile = action.payload;
      })
      .addCase(fetchMySocialProfile.rejected, (state) => {
        state.myProfileLoading = false;
      })
      .addCase(updateMySocialProfile.fulfilled, (state, action) => {
        if (action.payload) state.myProfile = action.payload;
      })
      .addCase(fetchUnreadNotificationsCount.fulfilled, (state, action) => {
        state.unreadNotifications = action.payload;
      })
      .addCase(createSocialPost.pending, (state) => {
        state.creatingPost = true;
      })
      .addCase(createSocialPost.fulfilled, (state, action) => {
        state.creatingPost = false;
        const post = action.payload;
        if (post?._id) {
          state.forYou.items = [post, ...state.forYou.items.filter((p) => p._id !== post._id)];
          state.following.items = [post, ...state.following.items.filter((p) => p._id !== post._id)];
        }
        if (state.myProfile) {
          state.myProfile.postsCount = Number(state.myProfile.postsCount || 0) + 1;
        }
      })
      .addCase(createSocialPost.rejected, (state) => {
        state.creatingPost = false;
      })
      .addCase(deleteSocialPost.fulfilled, (state, action) => {
        const postId = action.payload;
        state.forYou.items = state.forYou.items.filter((p) => p._id !== postId);
        state.following.items = state.following.items.filter((p) => p._id !== postId);
        state.hashtagFeed.items = state.hashtagFeed.items.filter((p) => p._id !== postId);
      })
      .addCase(toggleLikeSocialPost.pending, (state, action) => {
        const postId = action.meta.arg;
        const flipLike = (p) => {
          const liked = Boolean(p.viewerState?.liked);
          return {
            ...p,
            likesCount: Math.max(0, Number(p.likesCount || 0) + (liked ? -1 : 1)),
            viewerState: { ...(p.viewerState || {}), liked: !liked },
          };
        };
        state.forYou.items = updatePostInList(state.forYou.items, postId, flipLike);
        state.following.items = updatePostInList(state.following.items, postId, flipLike);
        state.hashtagFeed.items = updatePostInList(state.hashtagFeed.items, postId, flipLike);
      })
      .addCase(toggleLikeSocialPost.fulfilled, (state, action) => {
        const { postId, liked, likesCount } = action.payload;
        const syncLike = (p) => ({
          ...p,
          likesCount,
          viewerState: { ...(p.viewerState || {}), liked },
        });
        state.forYou.items = updatePostInList(state.forYou.items, postId, syncLike);
        state.following.items = updatePostInList(state.following.items, postId, syncLike);
        state.hashtagFeed.items = updatePostInList(state.hashtagFeed.items, postId, syncLike);
      })
      .addCase(toggleSaveSocialPost.fulfilled, (state, action) => {
        const { postId, saved, savesCount } = action.payload;
        const syncSave = (p) => ({
          ...p,
          savesCount,
          viewerState: { ...(p.viewerState || {}), saved },
        });
        state.forYou.items = updatePostInList(state.forYou.items, postId, syncSave);
        state.following.items = updatePostInList(state.following.items, postId, syncSave);
        state.hashtagFeed.items = updatePostInList(state.hashtagFeed.items, postId, syncSave);
      })
      .addCase(shareSocialPost.fulfilled, (state, action) => {
        const { postId, sharesCount } = action.payload;
        const syncShare = (p) => ({ ...p, sharesCount });
        state.forYou.items = updatePostInList(state.forYou.items, postId, syncShare);
        state.following.items = updatePostInList(state.following.items, postId, syncShare);
        state.hashtagFeed.items = updatePostInList(state.hashtagFeed.items, postId, syncShare);
      })
      .addCase(toggleFollowCreator.fulfilled, (state, action) => {
        const { userId, following } = action.payload;
        state.forYou.items = updateAuthorFollowInList(state.forYou.items, userId, following);
        state.following.items = updateAuthorFollowInList(state.following.items, userId, following);
        state.hashtagFeed.items = updateAuthorFollowInList(state.hashtagFeed.items, userId, following);
        state.discovery.recommendedCreators = state.discovery.recommendedCreators.map((c) => {
          const cUserId = c.user?._id || c.user;
          if (String(cUserId) !== String(userId)) return c;
          return {
            ...c,
            isFollowing: following,
            followersCount:
              action.payload.followersCount !== undefined
                ? action.payload.followersCount
                : Math.max(0, Number(c.followersCount || 0) + (following ? 1 : -1)),
          };
        });
      });
  },
});

export const { adjustPostCommentCount, clearSocialSession } = socialSlice.actions;
export default socialSlice.reducer;
