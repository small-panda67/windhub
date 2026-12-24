import { defineStore } from 'pinia';
import { authApi } from '@/api/index.js';
import { tokenStore } from '@/api/http.js';

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: tokenStore.get(),
    user: tokenStore.user.get(),
    loading: false,
  }),
  getters: {
    isAuthed: (state) => Boolean(state.token),
    isSuper: (state) => state.user?.role === 'super',
    displayName: (state) => state.user?.displayName || state.user?.username || '管理员',
  },
  actions: {
    async login(username, password) {
      this.loading = true;
      try {
        const { data } = await authApi.login(username, password);
        this.token = data.token;
        this.user = data.user;
        tokenStore.set(data.token);
        tokenStore.user.set(data.user);
        return data.user;
      } finally {
        this.loading = false;
      }
    },
    async fetchMe() {
      const { data } = await authApi.me();
      this.user = data;
      tokenStore.user.set(data);
      return data;
    },
    logout() {
      this.token = '';
      this.user = null;
      tokenStore.clear();
    },
  },
});
