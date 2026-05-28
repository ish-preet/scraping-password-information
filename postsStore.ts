import { create } from "zustand";
import { getPosts } from "@/lib/api";

interface Pagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

interface PostsState {
  posts: any[];
  loading: boolean;
  error: string | null;
  filters: Record<string, any>;
  pagination: Pagination;
  activeFilterCount: number;
  setFilters: (filters: Record<string, any>) => void;
  fetchPosts: (params?: Record<string, any>) => Promise<void>;
}

export const usePostsStore = create<PostsState>((set, get) => ({
  posts: [],
  loading: false,
  error: null,
  filters: {},
  pagination: { page: 1, limit: 20, total: 0, pages: 1 },
  activeFilterCount: 0,

  setFilters: (filters) => {
    const count = Object.values(filters).filter(
      (v) => v !== undefined && v !== null && v !== ""
    ).length;
    set({ filters, activeFilterCount: count });
  },

  fetchPosts: async (params) => {
    set({ loading: true, error: null });
    try {
      const queryParams = params ?? get().filters;
      const response = await getPosts(queryParams);
      set({
        posts: response.data,
        pagination: response.pagination,
        loading: false,
      });
    } catch (err: any) {
      set({ error: err.message, loading: false });
    }
  },
}));
