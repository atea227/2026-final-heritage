<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { login } from '../api/modules'
import { useAuthStore } from '../stores/auth'

const router = useRouter()
const auth = useAuthStore()

// 登录表单数据与提交状态
const formRef = ref()
const loading = ref(false)
const form = reactive({
  username: '',
  password: ''
})

// 表单校验规则:用户名与密码均必填(密码长度至少 4 位,避免误点)
const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 4, message: '密码长度不能少于 4 位', trigger: 'blur' }
  ]
}

// 提交登录:POST /api/auth/login,成功后 token 与用户信息存 pinia + localStorage
const handleLogin = () => {
  formRef.value.validate(async (valid) => {
    if (!valid) return
    loading.value = true
    try {
      const data = await login({ username: form.username.trim(), password: form.password })
      auth.setAuth(data) // { token, username, nickname, role }
      ElMessage.success(`欢迎回来,${auth.displayName}`)
      router.push('/dashboard')
    } catch (e) {
      // 失败提示已在 axios 响应拦截器统一弹出,这里只负责收尾
    } finally {
      loading.value = false
    }
  })
}
</script>

<template>
  <div class="login-page">
    <!-- 居中卡片登录表单 -->
    <el-card class="login-card" shadow="always">
      <!-- 页面品牌区(任务要求) -->
      <div class="brand">
        <h1 class="brand-title">拾遗 · 非遗数字展馆管理端</h1>
        <p class="brand-sub">Intangible Cultural Heritage Admin</p>
      </div>

      <el-form ref="formRef" :model="form" :rules="rules" label-position="top" size="large" @keyup.enter="handleLogin">
        <el-form-item label="用户名" prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" :prefix-icon="'User'" clearable />
        </el-form-item>
        <el-form-item label="密码" prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            :prefix-icon="'Lock'"
            show-password
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" class="login-btn" :loading="loading" @click="handleLogin">登 录</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <p class="copyright">拾遗 · 非遗文化数字化展示平台 — 管理端</p>
  </div>
</template>

<style scoped>
.login-page {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  /* 深色渐变背景,突出居中卡片 */
  background: linear-gradient(135deg, #1f2d3d 0%, #2b3a4e 50%, #24334a 100%);
}

.login-card {
  width: 400px;
  border-radius: 10px;
}

.brand {
  text-align: center;
  margin-bottom: 22px;
}

.brand-title {
  font-size: 20px;
  color: #303133;
}

.brand-sub {
  margin-top: 6px;
  font-size: 12px;
  color: #909399;
  letter-spacing: 1px;
}

.login-btn {
  width: 100%;
}

.copyright {
  margin-top: 20px;
  color: rgba(255, 255, 255, 0.5);
  font-size: 12px;
}
</style>
