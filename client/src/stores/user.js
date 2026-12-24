import { defineStore } from 'pinia';
import { userApi } from '@/api/index.js';
import { userTokenStore } from '@/api/http.js';

const VIP_LABELS = { 1: '月度会员', 2: '季度会员', 3: '年度会员' };

export const useUserStore = defineStore('user', {
  state: () => ({
    token: userTokenStore.get(),
    user: userTokenStore.user.get(),
    loading: false,
  }),
  getters: {
    isAuthed: (state) => Boolean(state.token),
    isVip: (state) => Boolean(state.user?.isVip),
    displayName: (state) => state.user?.nickname || '风友',
    account: (state) => state.user?.phone || state.user?.email || '',
    vipLabel: (state) => VIP_LABELS[state.user?.vipLevel] || '普通用户',
    initial: (state) => (state.user?.nickname || '风').slice(0, 1),
  },
  actions: {
    persist(payload) {
      this.token = payload.token;
      this.user = payload.user;
      userTokenStore.set(payload.token);
      userTokenStore.user.set(payload.user);
    },
    async loginByPassword(account, password) {
      this.loading = true;
      try {
        const { data } = await userApi.loginByPassword(account, password);
        this.persist(data);
        return data.user;
      } finally {
        this.loading = false;
      }
    },
    async loginByCode(channel, target, code) {
      this.loading = true;
      try {
        const { data } = await userApi.loginByCode(channel, target, code);
        this.persist(data);
        return data.user;
      } finally {
        this.loading = false;
      }
    },
    async register(payload) {
      this.loading = true;
      try {
        const { data } = await userApi.register(payload);
        return data;
      } finally {
        this.loading = false;
      }
    },
    async fetchMe() {
      const { data } = await userApi.me();
      this.user = data;
      userTokenStore.user.set(data);
      return data;
    },
    setUser(user) {
      this.user = user;
      userTokenStore.user.set(user);
    },
    logout() {
      this.token = '';
      this.user = null;
      userTokenStore.clear();
    },
  },
});
