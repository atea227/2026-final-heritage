<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getBannerList, createBanner, deleteBanner } from '../api/modules'
import { STATIC_BASE_URL } from '../api/request'

// 状态映射(banners.status 默认 published)
const STATUS_MAP = {
  published: { label: '已上架', tag: 'success' },
  draft: { label: '未上架', tag: 'info' }
}

// 图片下拉:契约 02 §6 的既有素材路径(两张轮播图 + logo + 8 张封面),不造图片文件
const IMAGE_OPTIONS = [
  { value: '/static/images/banner-1.webp', label: '轮播图 1' },
  { value: '/static/images/banner-2.webp', label: '轮播图 2' },
  { value: '/static/images/logo.webp', label: '平台 Logo' },
  { value: '/static/images/cover-paper-cut.webp', label: '封面 · 中国剪纸' },
  { value: '/static/images/cover-peking-opera.webp', label: '封面 · 京剧' },
  { value: '/static/images/cover-shadow-puppet.webp', label: '封面 · 皮影戏' },
  { value: '/static/images/cover-suzhou-embroidery.webp', label: '封面 · 苏绣' },
  { value: '/static/images/cover-longquan-celadon.webp', label: '封面 · 龙泉青瓷' },
  { value: '/static/images/cover-dragon-boat.webp', label: '封面 · 端午节' },
  { value: '/static/images/cover-solar-terms.webp', label: '封面 · 二十四节气' },
  { value: '/static/images/cover-kunqu-opera.webp', label: '封面 · 昆曲' }
]

// 静态资源完整地址:相对路径 + BASE_URL 拼接(契约 01 §0)
const fullUrl = (url) => (url ? STATIC_BASE_URL + url : '')

// ---------- 列表(GET /api/admin/banners 返回全部,不分页) ----------

const loading = ref(false)
const list = ref([])

const loadList = async () => {
  loading.value = true
  try {
    list.value = (await getBannerList()) || []
  } finally {
    loading.value = false
  }
}

// 上下架:契约未提供轮播图更新接口(只有 20/21/22),
// 因此用「删除旧记录 + 按新状态重建」实现开关,保持其余字段不变。
const handleStatusSwitch = async (row) => {
  try {
    await deleteBanner(row.id)
    await createBanner({
      title: row.title,
      image: row.image,
      link: row.link,
      sort: row.sort,
      status: row.status // el-switch 已把行内 status 改成新值
    })
    ElMessage.success(row.status === 'published' ? '已上架' : '已下架')
    loadList() // 重建后 id 变化,刷新列表对齐
  } catch (e) {
    loadList() // 任一步失败则刷新回滚显示
  }
}

// ---------- 新增 / 删除 ----------

const dialogVisible = ref(false)
const submitting = ref(false)
const formRef = ref()

const emptyForm = () => ({
  title: '',
  image: '',
  link: '',
  sort: 0,
  status: 'published'
})
const form = reactive(emptyForm())

// 表单校验:image 必填(契约 01 #21)
const rules = {
  image: [{ required: true, message: '请选择轮播图片', trigger: 'change' }]
}

const openCreate = () => {
  Object.assign(form, emptyForm())
  dialogVisible.value = true
}

const handleSubmit = () => {
  formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      await createBanner({
        title: form.title.trim(),
        image: form.image,
        link: form.link.trim(),
        sort: Number(form.sort) || 0,
        status: form.status
      })
      ElMessage.success('新增成功')
      dialogVisible.value = false
      loadList()
    } finally {
      submitting.value = false
    }
  })
}

// 删除:二次确认
const handleDelete = (row) => {
  ElMessageBox.confirm(`确定删除轮播图「${row.title || row.image}」吗?删除后不可恢复。`, '删除确认', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      await deleteBanner(row.id)
      ElMessage.success('删除成功')
      loadList()
    })
    .catch(() => {
      // 用户取消
    })
}

onMounted(loadList)
</script>

<template>
  <div>
    <el-card shadow="never">
      <template #header>
        <div class="header-row">
          <b>轮播图列表</b>
          <el-button type="primary" plain @click="openCreate"><el-icon><Plus /></el-icon>新增轮播图</el-button>
        </div>
      </template>

      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column label="图片" width="180">
          <template #default="{ row }">
            <!-- 轮播图 + 「AI 生成」合规角标(素材可见标识,评分硬指标) -->
            <div class="banner-thumb">
              <img :src="fullUrl(row.image)" alt="轮播图" />
              <el-tag class="ai-badge" size="small" type="warning" effect="dark">AI 生成</el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.title || '—' }}</template>
        </el-table-column>
        <el-table-column prop="link" label="跳转链接" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">{{ row.link || '—' }}</template>
        </el-table-column>
        <el-table-column prop="sort" label="排序" width="80" />
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="STATUS_MAP[row.status]?.tag || 'info'" size="small">
              {{ STATUS_MAP[row.status]?.label || row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="上架开关" width="90">
          <template #default="{ row }">
            <el-switch
              v-model="row.status"
              active-value="published"
              inactive-value="draft"
              @change="handleStatusSwitch(row)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="170" />
        <el-table-column label="操作" width="90" fixed="right">
          <template #default="{ row }">
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty><el-empty description="暂无轮播图" /></template>
      </el-table>
    </el-card>

    <!-- 新增轮播图弹窗 -->
    <el-dialog v-model="dialogVisible" title="新增轮播图" width="520px" destroy-on-close>
      <el-form ref="formRef" :model="form" :rules="rules" label-width="82px">
        <el-form-item label="图片" prop="image">
          <div class="img-field">
            <el-select v-model="form.image" placeholder="请选择图片(既有素材)" class="img-select">
              <el-option v-for="i in IMAGE_OPTIONS" :key="i.value" :label="i.label" :value="i.value" />
            </el-select>
            <div v-if="form.image" class="img-preview">
              <img :src="fullUrl(form.image)" alt="轮播图预览" />
              <el-tag class="ai-badge" size="small" type="warning" effect="dark">AI 生成</el-tag>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="如:拾遗平台欢迎你" maxlength="50" />
        </el-form-item>
        <el-form-item label="跳转链接" prop="link">
          <el-input v-model="form.link" placeholder="如:/heritage/1(可空)" maxlength="100" />
        </el-form-item>
        <el-form-item label="排序" prop="sort">
          <el-input-number v-model="form.sort" :min="0" :max="9999" controls-position="right" />
        </el-form-item>
        <el-form-item label="状态" prop="status">
          <el-radio-group v-model="form.status">
            <el-radio value="published">上架</el-radio>
            <el-radio value="draft">下架</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.header-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

/* 轮播图缩略图:16:5 横幅观感 + object-fit cover(契约 02 §5 图片规范) */
.banner-thumb {
  position: relative;
  width: 160px;
  height: 72px;
}

.banner-thumb img {
  width: 160px;
  height: 72px;
  object-fit: cover;
  border-radius: 4px;
  display: block;
}

.ai-badge {
  position: absolute;
  left: 0;
  bottom: 0;
  border-radius: 3px 0 4px 0;
}

.img-field {
  width: 100%;
}

.img-select {
  width: 100%;
}

.img-preview {
  position: relative;
  margin-top: 8px;
  width: 220px;
  height: 100px;
}

.img-preview img {
  width: 220px;
  height: 100px;
  object-fit: cover;
  border-radius: 6px;
  display: block;
}

.img-preview .ai-badge {
  left: 0;
  bottom: 0;
  border-radius: 0 4px 0 6px;
}
</style>
