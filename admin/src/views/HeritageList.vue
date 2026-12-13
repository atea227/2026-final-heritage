<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getHeritageList,
  createHeritage,
  updateHeritage,
  deleteHeritage,
  getHeritageMedia,
  createMedia,
  deleteMedia
} from '../api/modules'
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

// ---------- 图集管理弹窗(契约 01 #14/#15/#16) ----------

// 素材类型映射:中文名 + 列表 tag 颜色(契约 01 #15:type 取值 image/audio/video)
const MEDIA_TYPE_MAP = {
  image: { label: '图片', tag: 'primary' },
  audio: { label: '音频', tag: 'success' },
  video: { label: '视频', tag: 'warning' }
}
const MEDIA_TYPE_OPTIONS = ['image', 'audio', 'video']

// 既有素材清单(契约 02 §6 静态资源,不造文件):
// 新增表单的 url 下拉按 type 联动 —— 选哪组素材,就列哪组路径
const MEDIA_ASSET_POOL = {
  image: [
    { value: '/static/images/cover-paper-cut.webp', label: '封面 · 中国剪纸' },
    { value: '/static/images/cover-peking-opera.webp', label: '封面 · 京剧' },
    { value: '/static/images/cover-shadow-puppet.webp', label: '封面 · 皮影戏' },
    { value: '/static/images/cover-suzhou-embroidery.webp', label: '封面 · 苏绣' },
    { value: '/static/images/cover-longquan-celadon.webp', label: '封面 · 龙泉青瓷' },
    { value: '/static/images/cover-dragon-boat.webp', label: '封面 · 端午节' },
    { value: '/static/images/cover-solar-terms.webp', label: '封面 · 二十四节气' },
    { value: '/static/images/cover-kunqu-opera.webp', label: '封面 · 昆曲' },
    { value: '/static/images/banner-1.webp', label: '横幅 · banner-1' },
    { value: '/static/images/banner-2.webp', label: '横幅 · banner-2' },
    { value: '/static/images/logo.webp', label: '站点 · logo' }
  ],
  audio: [
    { value: '/static/audio/narr-1.mp3', label: '讲解 · narr-1' },
    { value: '/static/audio/narr-2.mp3', label: '讲解 · narr-2' },
    { value: '/static/audio/narr-3.mp3', label: '讲解 · narr-3' },
    { value: '/static/audio/narr-4.mp3', label: '讲解 · narr-4' },
    { value: '/static/audio/narr-5.mp3', label: '讲解 · narr-5' },
    { value: '/static/audio/narr-6.mp3', label: '讲解 · narr-6' },
    { value: '/static/audio/narr-7.mp3', label: '讲解 · narr-7' },
    { value: '/static/audio/narr-8.mp3', label: '讲解 · narr-8' }
  ],
  video: [
    { value: '/static/video/intro.mp4', label: '视频 · intro' }
  ]
}

// 弹窗状态
const mediaVisible = ref(false)
const mediaRow = ref(null) // 当前正在管理图集的非遗项目行
const mediaLoading = ref(false)
const mediaList = ref([]) // 接口 14 返回的素材数组(按 sort asc)
const mediaSubmitting = ref(false)
const mediaFormRef = ref()

// 新增素材表单:字段与契约 01 #15 body 一致(title/sort 可选)
const emptyMediaForm = () => ({ type: 'image', title: '', url: '', sort: 0 })
const mediaForm = reactive(emptyMediaForm())

// 图集表单校验:url 必填(契约 01 #15 明确 url 必填),标题可选
const mediaRules = {
  url: [{ required: true, message: '请选择素材地址', trigger: 'change' }]
}

// 当前类型对应的素材下拉选项(类型 → url 联动的数据源)
const mediaUrlOptions = computed(() => MEDIA_ASSET_POOL[mediaForm.type] || [])

// 切换类型后清空已选 url,避免跨组残留(如音频组里还留着图片路径)
const handleMediaTypeChange = () => {
  mediaForm.url = ''
}

// 打开图集弹窗:记录当前行,重置表单,并拉取该项目素材列表
const openMedia = (row) => {
  mediaRow.value = row
  Object.assign(mediaForm, emptyMediaForm())
  mediaVisible.value = true
  loadMediaList()
}

// 拉取图集列表(接口 14:data 为素材数组)
const loadMediaList = async () => {
  mediaLoading.value = true
  try {
    mediaList.value = (await getHeritageMedia(mediaRow.value.id)) || []
  } finally {
    mediaLoading.value = false
  }
}

// 新增素材(接口 15):成功后提示、重置表单并刷新列表,方便连续录入
const handleMediaSubmit = () => {
  mediaFormRef.value.validate(async (valid) => {
    if (!valid) return
    mediaSubmitting.value = true
    try {
      await createMedia(mediaRow.value.id, {
        type: mediaForm.type,
        title: mediaForm.title.trim(),
        url: mediaForm.url,
        sort: Number(mediaForm.sort) || 0
      })
      ElMessage.success('素材已添加')
      Object.assign(mediaForm, emptyMediaForm())
      loadMediaList()
    } finally {
      mediaSubmitting.value = false
    }
  })
}

// 删除素材(接口 16):二次确认后删除并刷新列表
const handleMediaDelete = (row) => {
  ElMessageBox.confirm(
    `确定删除素材「${row.title || row.url}」吗?删除后不可恢复。`,
    '删除素材',
    { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
  )
    .then(async () => {
      await deleteMedia(row.id)
      ElMessage.success('素材已删除')
      loadMediaList()
    })
    .catch(() => {
      // 用户取消
    })
}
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
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openMedia(row)">图集</el-button>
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

    <!-- 图集管理弹窗:接口 14/15/16,维护当前非遗项目的图片/音频/视频素材 -->
    <el-dialog
      v-model="mediaVisible"
      :title="`图集管理 · ${mediaRow ? mediaRow.title : ''}`"
      width="760px"
      destroy-on-close
    >
      <!-- 素材列表:图片类型显示 64px 缩略图 + 「AI 生成」合规角标,音视频显示占位图标 -->
      <el-table v-loading="mediaLoading" :data="mediaList" stripe size="small" max-height="320">
        <el-table-column label="内容" width="90">
          <template #default="{ row }">
            <div v-if="row.type === 'image'" class="thumb">
              <img :src="fullUrl(row.url)" class="thumb-img" alt="素材" />
              <el-tag class="ai-badge" size="small" type="warning" effect="dark">AI 生成</el-tag>
            </div>
            <div v-else-if="row.type === 'audio'" class="media-placeholder">
              <el-icon :size="22"><Headset /></el-icon>
            </div>
            <div v-else class="media-placeholder">
              <el-icon :size="22"><VideoPlay /></el-icon>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="80">
          <template #default="{ row }">
            <el-tag :type="MEDIA_TYPE_MAP[row.type]?.tag || 'info'" size="small">
              {{ MEDIA_TYPE_MAP[row.type]?.label || row.type }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="标题" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">{{ row.title || '—' }}</template>
        </el-table-column>
        <el-table-column prop="url" label="素材地址" min-width="210" show-overflow-tooltip />
        <el-table-column prop="sort" label="排序" width="70" />
        <el-table-column label="操作" width="80">
          <template #default="{ row }">
            <el-button link type="danger" @click="handleMediaDelete(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty><el-empty description="该项目暂无素材,可在下方添加" :image-size="60" /></template>
      </el-table>

      <!-- 新增素材表单:url 下拉与类型联动,只列该类型的既有素材 -->
      <el-divider content-position="left">新增素材</el-divider>
      <el-form ref="mediaFormRef" :model="mediaForm" :rules="mediaRules" label-width="82px">
        <el-row :gutter="12">
          <el-col :span="8">
            <el-form-item label="类型" prop="type">
              <el-select v-model="mediaForm.type" style="width: 100%" @change="handleMediaTypeChange">
                <el-option v-for="t in MEDIA_TYPE_OPTIONS" :key="t" :label="MEDIA_TYPE_MAP[t].label" :value="t" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="标题" prop="title">
              <el-input v-model="mediaForm.title" placeholder="选填,如:剪纸讲解音频" maxlength="50" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="排序" prop="sort">
              <el-input-number v-model="mediaForm.sort" :min="0" :max="9999" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="素材" prop="url">
          <el-select v-model="mediaForm.url" placeholder="请选择既有素材" style="width: 100%">
            <el-option v-for="a in mediaUrlOptions" :key="a.value" :label="a.label" :value="a.value" />
          </el-select>
        </el-form-item>
        <div class="media-form-actions">
          <el-button type="primary" :loading="mediaSubmitting" @click="handleMediaSubmit">添加素材</el-button>
        </div>
      </el-form>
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

/* 图集弹窗:音视频素材的 64px 占位图标块 */
.media-placeholder {
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #c0c4cc;
  background: #f5f7fa;
  border-radius: 4px;
}

/* 图集弹窗:新增素材按钮靠右 */
.media-form-actions {
  display: flex;
  justify-content: flex-end;
}
</style>
