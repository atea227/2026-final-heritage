import { defineStore } from 'pinia'
import { AUTH_STORAGE_KEY, loadAuthLocal, clearAuthLocal } from '../api/request'

// 登录状态管理:token 与用户信息存 pinia,并同步 localStorage(键名 shiyi_admin)
export const useAuthStore = defineStore('auth', {
  state: () => {
    // 初始值从 localStorage 恢复,页面刷新后登录态不丢
    const local = loadAuthLocal() || {}
    return {
      token: local.token || '',
      username: local.username || '',
      nickname: local.nickname || '',
      role: local.role || ''
    }
  },
  getters: {
    // 是否已登录(路由守卫用它判断)
    isLogin: (state) => !!state.token,
    // 顶栏显示的昵称,兜底用用户名
    displayName: (state) => state.nickname || state.username || '管理员'
  },
  actions: {
    // 登录成功后写入状态并持久化
    setAuth(data) {
      this.token = data.token
      this.username = data.username
      this.nickname = data.nickname
      this.role = data.role
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({ token: data.token, username: data.username, nickname: data.nickname, role: data.role })
      )
    },
    // 退出登录:清 pinia + 清 localStorage
    logout() {
      this.token = ''
      this.username = ''
      this.nickname = ''
      this.role = ''
      clearAuthLocal()
    }
  }
})
