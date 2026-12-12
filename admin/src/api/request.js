import axios from 'axios'
import { ElMessage } from 'element-plus'

// 后端服务地址(契约 01 §0:Express 起在 http://localhost:3001)
export const BASE_URL = 'http://localhost:3001'

// 静态素材前缀:接口里存的是相对路径(如 /static/images/xxx.webp),展示时用 BASE_URL 拼接
export const STATIC_BASE_URL = BASE_URL

// 登录态持久化键名(契约 02 §3:localStorage 键名 shiyi_admin)
export const AUTH_STORAGE_KEY = 'shiyi_admin'

// 创建 axios 实例:所有请求走同一个封装,统一带 token、统一处理错误
const request = axios.create({
  baseURL: BASE_URL,
  timeout: 10000 // 10 秒超时,防止后端未启动时页面一直转圈
})

// 从 localStorage 读取登录信息(pinia 与本地存储双写,刷新不丢)
export function loadAuthLocal() {
  try {
    return JSON.parse(localStorage.getItem(AUTH_STORAGE_KEY)) || null
  } catch (e) {
    // 本地存储内容损坏时按未登录处理
    return null
  }
}

// 清空本地登录态(退出登录 / token 失效时调用)
export function clearAuthLocal() {
  localStorage.removeItem(AUTH_STORAGE_KEY)
}

// 请求拦截器:统一在请求头带上 Bearer token(契约 01 §0 鉴权约定)
request.interceptors.request.use((config) => {
  const auth = loadAuthLocal()
  if (auth && auth.token) {
    config.headers.Authorization = `Bearer ${auth.token}`
  }
  return config
})

// 响应拦截器:统一拆包 { code, message, data }
request.interceptors.response.use(
  (response) => {
    const res = response.data
    // 业务成功:直接把 data 部分交给调用方
    if (res.code === 0) {
      return res.data
    }
    // 业务失败(如 1001 参数错误 / 1002 资源不存在):统一弹错误提示并 reject
    ElMessage.error(res.message || '请求失败,请稍后重试')
    return Promise.reject(new Error(res.message || '请求失败'))
  },
  (error) => {
    // HTTP 401:未登录或 token 失效 → 清登录态并跳回登录页
    if (error.response && error.response.status === 401) {
      clearAuthLocal()
      ElMessage.error('登录已失效,请重新登录')
      // 整页跳转最简单可靠,同时把 pinia 里的旧状态一并冲掉
      window.location.href = '/login'
      return Promise.reject(error)
    }
    // 其它 HTTP 错误(后端未启动 / 500 等):给出通用提示
    ElMessage.error(error.response ? `请求失败(${error.response.status})` : '网络异常,请确认后端服务已启动')
    return Promise.reject(error)
  }
)

export default request
