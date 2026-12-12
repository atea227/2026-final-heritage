<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getHeritageList, createHeritage, updateHeritage, deleteHeritage } from '../api/modules'
import { STATIC_BASE_URL } from '../api/request'

// ---------- 常量(与契约 00/02 对齐) ----------

// 分类下拉(契约 00:category 取值)
const CATEGORY_OPTIONS = ['民间美术', '传统戏剧', '传统技艺', '民俗']
// 年代下拉(契约 00:era 取值,契约 01 §1-6 固定顺序)
const ERA_OPTIONS = ['先秦', '汉唐', '宋元', '明清', '传承至今']
// 级别下拉(种子数据出现 国家级 / 人类非遗,补充省级、市级供选择)
const LEVEL_OPTIONS = ['国家级', '省级', '市级', '人类非遗']
// 状态映射:published 上架 / draft 草稿(契约 00)
const STATUS_MAP = {
  published: { label: '已上架', tag: 'success' },
  draft: { label: '草稿', tag: 'info' }
}

// 封面下拉:契约 02 §6 的 8 张既有封面路径,不造图片文件
const COVER_OPTIONS = [
  { value: '/static/images/cover-paper-cut.webp', label: '封面 · 中国剪纸' },
  { value: '/static/images/cover-peking-opera.webp', label: '封面 · 京剧' },
  { value: '/static/images/cover-shadow-puppet.webp', label: '封面 · 皮影戏' },
  { value: '/static/images/cover-suzhou-embroidery.webp', label: '封面 · 苏绣' },
  { value: '/static/images/cover-longquan-celadon.webp', label: '封面 · 龙泉青瓷' },
  { value: '/static/images/cover-dragon-boat.webp', label: '封面 · 端午节' },
  { value: '/static/images/cover-solar-terms.webp', label: '封面 · 二十四节气' },
  { value: '/static/images/cover-kunqu-opera.webp', label: '封面 · 昆曲' }
]

// 静态资源完整地址:接口存相对路径,展示时用 BASE_URL 拼接(契约 01 §0)
const fullUrl = (url) => (url ? STATIC_BASE_URL + url : '')

// ---------- 列表查询 ----------

const loading = ref(false)
const list = ref([])
const total = ref(0)
const query = reactive({
  page: 1,
  pageSize: 10,
  keyword: '',
  status: ''
})

// 拉取列表(含草稿):关键字搜索 + 状态筛选 + 分页
const loadList = async () => {
  loading.value = true
  try {
    const data = await getHeritageList({
      page: query.page,
      pageSize: query.pageSize,
      keyword: query.keyword || undefined,
      status: query.status || undefined
    })
    list.value = data.list || []
    total.value = data.total || 0
  } finally {
    loading.value = false
  }
}

// 搜索按钮:回到第一页再查
const handleSearch = () => {
  query.page = 1
  loadList()
}

// 切换分页
const handlePageChange = () => loadList()

// 上下架快捷开关:直接把行内新 status 提交,失败则刷新列表回滚
const handleStatusSwitch = async (row) => {
  try {
    await updateHeritage(row.id, { status: row.status })
    ElMessage.success(row.status === 'published' ? '已上架' : '已下架为草稿')
  } catch (e) {
    loadList() // 提交失败时刷新,回滚开关显示
  }
}

// ---------- 新增 / 编辑弹窗 ----------

const dialogVisible = ref(false)
const submitting = ref(false)
const editingId = ref(null) // null = 新增,数字 = 编辑
const formRef = ref()

// 弹窗表单:字段与契约 01 #11/#12 完全一致
const emptyForm = () => ({
  title: '',
  category: '',
  province: '',
  era: '',
  level: '国家级',
  summary: '',
  content: '',
  cover: '',
  status: 'draft',
  sort: 0
})
const form = reactive(emptyForm())

// 表单校验:title / category 必填(契约 01 #11)
const rules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  category: [{ required: true, message: '请选择分类', trigger: 'change' }]
}

// 打开新增弹窗
const openCreate = () => {
  editingId.value = null
  Object.assign(form, emptyForm())
  dialogVisible.value = true
}

// 打开编辑弹窗:把行数据回填进表单
const openEdit = (row) => {
  editingId.value = row.id
  Object.assign(form, emptyForm(), {
    title: row.title,
    category: row.category,
    province: row.province,
    era: row.era,
    level: row.level,
    summary: row.summary,
    content: row.content,
    cover: row.cover,
    status: row.status,
    sort: row.sort
  })
  dialogVisible.value = true
}

// 提交表单:按 editingId 决定新增或编辑
const handleSubmit = () => {
  formRef.value.validate(async (valid) => {
    if (!valid) return
    submitting.value = true
    try {
      // 只提交契约里存在的字段
      const payload = {
        title: form.title.trim(),
        category: form.category,
        province: form.province,
        era: form.era,
        level: form.level,
        summary: form.summary,
        content: form.content,
        cover: form.cover,
        status: form.status,
        sort: Number(form.sort) || 0
      }
      if (editingId.value === null) {
        await createHeritage(payload)
        ElMessage.success('新增成功')
      } else {
        await updateHeritage(editingId.value, payload)
        ElMessage.success('保存成功')
      }
      dialogVisible.value = false
      loadList()
    } finally {
      submitting.value = false
    }
  })
}

// 删除:二次确认(级联删除图集与留言)
const handleDelete = (row) => {
  ElMessageBox.confirm(
    `确定删除「${row.title}」吗?该项目下的图集与留言将一并删除,不可恢复。`,
    '删除确认',
    { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
  )
    .then(async () => {
      await deleteHeritage(row.id)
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
    <!-- 搜索与筛选工具栏 -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <el-input
          v-model="query.keyword"
          placeholder="按标题 / 简介关键字搜索"
          clearable
          class="search-input"
          @keyup.enter="handleSearch"
          @clear="handleSearch"
        >
          <template #prefix><el-icon><Search /></el-icon></template>
        </el-input>
        <el-select v-model="query.status" placeholder="状态筛选" clearable class="status-select" @change="handleSearch">
          <el-option label="已上架" value="published" />
          <el-option label="草稿" value="draft" />
        </el-select>
        <el-button type="primary" @click="handleSearch">查询</el-button>
        <div class="toolbar-gap" />
        <el-button type="primary" plain @click="openCreate"><el-icon><Plus /></el-icon>新增非遗</el-button>
      </div>
    </el-card>

    <!-- 列表表格 -->
    <el-card shadow="never">
      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column label="封面" width="96">
          <template #default="{ row }">
            <!-- 封面缩略图 + 「AI 生成」合规角标(素材可见标识,评分硬指标) -->
            <div v-if="row.cover" class="thumb">
              <img :src="fullUrl(row.cover)" class="thumb-img" alt="封面" />
              <el-tag class="ai-badge" size="small" type="warning" effect="dark">AI 生成</el-tag>
            </div>
            <span v-else class="no-cover">无封面</span>
          </template>
        </el-table-column>
        <el-table-column prop="title" label="标题" min-width="140" show-overflow-tooltip />
        <el-table-column prop="category" label="分类" width="100" />
        <el-table-column prop="era" label="年代" width="90" />
        <el-table-column prop="level" label="级别" width="90" />
        <el-table-column prop="views" label="浏览量" width="80" />
        <el-table-column label="状态" width="130">
          <template #default="{ row }">
            <el-tag :type="STATUS_MAP[row.status]?.tag || 'info'" size="small">
              {{ STATUS_MAP[row.status]?.label || row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <!-- 上下架快捷开关 -->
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
        <el-table-column prop="updated_at" label="更新时间" width="170" />
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty><el-empty description="暂无数据" /></template>
      </el-table>

      <!-- 分页 -->
      <el-pagination
        class="pager"
        background
        layout="total, sizes, prev, pager, next"
        :total="total"
        :page-sizes="[10, 20, 50]"
        v-model:current-page="query.page"
        v-model:page-size="query.pageSize"
        @current-change="handlePageChange"
        @size-change="handleSearch"
      />
    </el-card>

    <!-- 新增 / 编辑弹窗表单 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingId === null ? '新增非遗项目' : '编辑非遗项目'"
      width="640px"
      destroy-on-close
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-width="82px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="如:中国剪纸" maxlength="50" show-word-limit />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="分类" prop="category">
              <el-select v-model="form.category" placeholder="请选择分类" style="width: 100%">
                <el-option v-for="c in CATEGORY_OPTIONS" :key="c" :label="c" :value="c" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="省份" prop="province">
              <el-input v-model="form.province" placeholder="如:河北 / 全国" maxlength="20" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="年代" prop="era">
              <el-select v-model="form.era" placeholder="请选择年代" clearable style="width: 100%">
                <el-option v-for="e in ERA_OPTIONS" :key="e" :label="e" :value="e" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="级别" prop="level">
              <el-select v-model="form.level" placeholder="请选择级别" style="width: 100%">
                <el-option v-for="l in LEVEL_OPTIONS" :key="l" :label="l" :value="l" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="简介" prop="summary">
          <el-input v-model="form.summary" type="textarea" :rows="2" placeholder="一句话简介(30-60 字)" maxlength="120" show-word-limit />
        </el-form-item>
        <el-form-item label="正文" prop="content">
          <el-input v-model="form.content" type="textarea" :rows="5" placeholder="详情正文,段落用换行分隔" />
        </el-form-item>
        <el-form-item label="封面" prop="cover">
          <!-- 下拉选择后端既有图片路径(契约 02 §6),不在本工程造图片文件 -->
          <div class="cover-field">
            <el-select v-model="form.cover" placeholder="请选择封面图(既有素材)" clearable class="cover-select">
              <el-option v-for="c in COVER_OPTIONS" :key="c.value" :label="c.label" :value="c.value" />
            </el-select>
            <div v-if="form.cover" class="cover-preview">
              <img :src="fullUrl(form.cover)" alt="封面预览" />
              <el-tag class="ai-badge" size="small" type="warning" effect="dark">AI 生成</el-tag>
            </div>
          </div>
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="状态" prop="status">
              <el-radio-group v-model="form.status">
                <el-radio value="published">上架</el-radio>
                <el-radio value="draft">草稿</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="排序" prop="sort">
              <el-input-number v-model="form.sort" :min="0" :max="9999" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting" @click="handleSubmit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.toolbar-card {
  margin-bottom: 16px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
}

.search-input {
  width: 260px;
}

.status-select {
  width: 130px;
}

.toolbar-gap {
  flex: 1;
}

.pager {
  margin-top: 14px;
  justify-content: flex-end;
}

/* 封面缩略图容器:相对定位,角标 absolute 叠在图上 */
.thumb {
  position: relative;
  width: 64px;
  height: 64px;
}

.thumb-img {
  width: 64px;
  height: 64px;
  object-fit: cover;
  border-radius: 4px;
  display: block;
}

.ai-badge {
  position: absolute;
  left: 0;
  bottom: 0;
  /* 缩略图上的角标再小一号 */
  font-size: 8px;
  padding: 0 3px;
  height: 14px;
  line-height: 12px;
  border-radius: 3px 0 4px 0;
}

.no-cover {
  color: #c0c4cc;
  font-size: 12px;
}

/* 弹窗里的封面预览:1:1 + object-fit cover(契约 02 §5 图片规范) */
.cover-field {
  width: 100%;
}

.cover-select {
  width: 100%;
}

.cover-preview {
  position: relative;
  margin-top: 8px;
  width: 120px;
  height: 120px;
}

.cover-preview img {
  width: 120px;
  height: 120px;
  object-fit: cover;
  border-radius: 6px;
  display: block;
}

.cover-preview .ai-badge {
  left: 0;
  bottom: 0;
  border-radius: 0 4px 0 6px;
}
</style>
