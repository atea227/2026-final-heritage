import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import AdminLayout from '../layout/AdminLayout.vue'
import Login from '../views/Login.vue'
import Dashboard from '../views/Dashboard.vue'
import HeritageList from '../views/HeritageList.vue'
import CommentManage from '../views/CommentManage.vue'
import BannerManage from '../views/BannerManage.vue'

// 路由表:/login 登录页 + 布局路由下挂四个管理页
const routes = [
  {
    path: '/login',
    name: 'login',
    component: Login,
    meta: { title: '登录' }
  },
  {
    path: '/',
    component: AdminLayout,
    redirect: '/dashboard',
    children: [
      { path: 'dashboard', name: 'dashboard', component: Dashboard, meta: { title: '仪表盘' } },
      { path: 'heritage', name: 'heritage', component: HeritageList, meta: { title: '非遗管理' } },
      { path: 'comments', name: 'comments', component: CommentManage, meta: { title: '留言审核' } },
      { path: 'banners', name: 'banners', component: BannerManage, meta: { title: '轮播管理' } }
    ]
  },
  // 兜底:未知路径回仪表盘
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

// 全局前置守卫:无 token 访问管理页 → 重定向 /login;已登录访问 /login → 回仪表盘
router.beforeEach((to) => {
  const auth = useAuthStore()
  if (to.path !== '/login' && !auth.isLogin) {
    return { path: '/login' }
  }
  if (to.path === '/login' && auth.isLogin) {
    return { path: '/dashboard' }
  }
  // 页面标题统一前缀「拾遗管理端」(契约 02 §3)
  document.title = to.meta.title ? `${to.meta.title} - 拾遗管理端` : '拾遗管理端'
  return true
})

export default router
