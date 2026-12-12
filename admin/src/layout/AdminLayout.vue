<script setup>
import { useRouter, useRoute } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const route = useRoute()
const auth = useAuthStore()

// 左侧菜单数据:路由 path 与菜单项一一对应,el-menu 开启 router 模式后点击即跳转
const menus = [
  { path: '/dashboard', title: '仪表盘', icon: 'Odometer' },
  { path: '/heritage', title: '非遗管理', icon: 'Collection' },
  { path: '/comments', title: '留言审核', icon: 'ChatLineRound' },
  { path: '/banners', title: '轮播管理', icon: 'PictureFilled' }
]

// 退出登录:二次确认后清登录态并回登录页
const handleLogout = () => {
  ElMessageBox.confirm('确定要退出登录吗?', '退出确认', {
    confirmButtonText: '退出',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(() => {
      auth.logout()
      ElMessage.success('已退出登录')
      router.push('/login')
    })
    .catch(() => {
      // 用户取消,不做任何事
    })
}
</script>

<template>
  <el-container class="layout">
    <!-- 左侧深色菜单(契约 02 §3:Element Plus 默认风格,干净不花哨) -->
    <el-aside width="220px" class="aside">
      <div class="logo">
        <span class="logo-title">拾遗</span>
        <span class="logo-sub">非遗数字展馆管理端</span>
      </div>
      <el-menu
        router
        :default-active="route.path"
        background-color="#1f2d3d"
        text-color="#bfcbd9"
        active-text-color="#409eff"
        class="menu"
      >
        <el-menu-item v-for="m in menus" :key="m.path" :index="m.path">
          <el-icon><component :is="m.icon" /></el-icon>
          <span>{{ m.title }}</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container class="main-wrap">
      <!-- 顶栏:左侧当前页面名,右侧昵称 + 退出登录 -->
      <el-header class="header">
        <span class="page-name">{{ route.meta.title }}</span>
        <div class="user-area">
          <el-icon class="user-icon"><User /></el-icon>
          <span class="nickname">{{ auth.displayName }}</span>
          <el-button link type="danger" @click="handleLogout">退出登录</el-button>
        </div>
      </el-header>

      <!-- 主内容区:各管理页在这里渲染 -->
      <el-main class="main">
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<style scoped>
.layout {
  height: 100%;
}

.aside {
  background-color: #1f2d3d;
}

.logo {
  height: 64px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #fff;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.logo-title {
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 6px;
}

.logo-sub {
  font-size: 11px;
  color: #8aa0b8;
  margin-top: 4px;
}

.menu {
  border-right: none;
}

.header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  border-bottom: 1px solid #e6e6e6;
}

.page-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.user-area {
  display: flex;
  align-items: center;
  gap: 8px;
}

.user-icon {
  color: #909399;
}

.nickname {
  color: #303133;
}

.main {
  background: #f0f2f5;
  padding: 16px;
}
</style>
