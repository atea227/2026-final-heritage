<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getCommentList, updateCommentStatus, deleteComment } from '../api/modules'

// 留言状态映射(契约 00:pending / approved / rejected)
const STATUS_MAP = {
  pending: { label: '待审', tag: 'warning' },
  approved: { label: '已通过', tag: 'success' },
  rejected: { label: '已驳回', tag: 'danger' }
}

// ---------- 列表查询 ----------

const loading = ref(false)
const list = ref([])
const total = ref(0)
const query = reactive({
  page: 1,
  pageSize: 10,
  status: ''
})

// 拉取留言列表(GET /api/admin/comments,响应含 heritageTitle)
const loadList = async () => {
  loading.value = true
  try {
    const data = await getCommentList({
      page: query.page,
      pageSize: query.pageSize,
      status: query.status || undefined
    })
    list.value = data.list || []
    total.value = data.total || 0
  } finally {
    loading.value = false
  }
}

// 状态筛选变化:回第一页再查
const handleFilter = () => {
  query.page = 1
  loadList()
}

const handlePageChange = () => loadList()

// ---------- 审核操作 ----------

// 通过留言:轻确认即可(操作可再驳回,但仍按规范给二次确认)
const handleApprove = (row) => {
  ElMessageBox.confirm(`确定通过「${row.nickname}」的留言吗?通过后将展示在前台详情页。`, '通过确认', {
    confirmButtonText: '通过',
    cancelButtonText: '取消',
    type: 'info'
  })
    .then(async () => {
      await updateCommentStatus(row.id, 'approved')
      ElMessage.success('已通过')
      loadList()
    })
    .catch(() => {
      // 用户取消
    })
}

// 驳回留言:危险操作,二次确认(type warning)
const handleReject = (row) => {
  ElMessageBox.confirm(`确定驳回「${row.nickname}」的留言吗?驳回后前台不再展示。`, '驳回确认', {
    confirmButtonText: '驳回',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      await updateCommentStatus(row.id, 'rejected')
      ElMessage.success('已驳回')
      loadList()
    })
    .catch(() => {
      // 用户取消
    })
}

// 删除留言:危险操作,二次确认(type warning),不可恢复
const handleDelete = (row) => {
  ElMessageBox.confirm(`确定删除「${row.nickname}」的这条留言吗?删除后不可恢复。`, '删除确认', {
    confirmButtonText: '删除',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(async () => {
      await deleteComment(row.id)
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
    <!-- 状态筛选工具栏 -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <span class="toolbar-label">状态筛选</span>
        <el-select v-model="query.status" placeholder="全部状态" clearable class="status-select" @change="handleFilter">
          <el-option label="待审" value="pending" />
          <el-option label="已通过" value="approved" />
          <el-option label="已驳回" value="rejected" />
        </el-select>
        <el-button type="primary" @click="handleFilter">查询</el-button>
      </div>
    </el-card>

    <!-- 留言表格 -->
    <el-card shadow="never">
      <el-table v-loading="loading" :data="list" stripe>
        <el-table-column prop="nickname" label="昵称" width="130" show-overflow-tooltip />
        <el-table-column prop="content" label="留言内容" min-width="240" show-overflow-tooltip />
        <el-table-column prop="heritageTitle" label="所属非遗" width="130" show-overflow-tooltip />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="STATUS_MAP[row.status]?.tag || 'info'" size="small">
              {{ STATUS_MAP[row.status]?.label || row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="时间" width="170" />
        <el-table-column label="操作" width="170" fixed="right">
          <template #default="{ row }">
            <el-button link type="success" :disabled="row.status === 'approved'" @click="handleApprove(row)">通过</el-button>
            <el-button link type="warning" :disabled="row.status === 'rejected'" @click="handleReject(row)">驳回</el-button>
            <el-button link type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
        <template #empty><el-empty description="暂无留言" /></template>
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
        @size-change="handleFilter"
      />
    </el-card>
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

.toolbar-label {
  color: #606266;
  font-size: 14px;
}

.status-select {
  width: 140px;
}

.pager {
  margin-top: 14px;
  justify-content: flex-end;
}
</style>
