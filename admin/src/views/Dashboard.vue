<script setup>
import { onMounted, ref } from 'vue'
import { getStats } from '../api/modules'

// 统计数据(GET /api/admin/stats)
const stats = ref({
  heritageTotal: 0,
  draftCount: 0,
  commentPending: 0,
  totalViews: 0,
  categoryDist: [],
  recentComments: []
})
const loading = ref(false)

// 拉取统计数据:四张卡 + 分类分布 + 最新 5 条留言
const loadStats = async () => {
  loading.value = true
  try {
    stats.value = await getStats()
  } finally {
    loading.value = false
  }
}

onMounted(loadStats)
</script>

<template>
  <div v-loading="loading">
    <!-- 四张统计卡:非遗总数 / 待审留言 / 总浏览量 / 草稿数 -->
    <el-row :gutter="16">
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-info">
            <span class="stat-label">非遗总数</span>
            <span class="stat-value">{{ stats.heritageTotal }}</span>
          </div>
          <el-icon class="stat-icon" color="#409eff"><Collection /></el-icon>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-info">
            <span class="stat-label">待审留言</span>
            <span class="stat-value warn">{{ stats.commentPending }}</span>
          </div>
          <el-icon class="stat-icon" color="#e6a23c"><ChatLineRound /></el-icon>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-info">
            <span class="stat-label">总浏览量</span>
            <span class="stat-value">{{ stats.totalViews }}</span>
          </div>
          <el-icon class="stat-icon" color="#67c23a"><View /></el-icon>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover" class="stat-card">
          <div class="stat-info">
            <span class="stat-label">草稿数</span>
            <span class="stat-value info">{{ stats.draftCount }}</span>
          </div>
          <el-icon class="stat-icon" color="#909399"><Document /></el-icon>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="16" class="mt16">
      <!-- 分类分布:el-progress 横向条形,以最大值为 100% -->
      <el-col :span="12">
        <el-card shadow="never">
          <template #header><b>分类分布</b></template>
          <div v-if="stats.categoryDist && stats.categoryDist.length">
            <div v-for="item in stats.categoryDist" :key="item.category" class="dist-row">
              <span class="dist-name">{{ item.category }}</span>
              <el-progress
                class="dist-bar"
                :percentage="stats.heritageTotal ? Math.round((item.count / stats.heritageTotal) * 100) : 0"
                :stroke-width="14"
              />
              <span class="dist-count">{{ item.count }} 项</span>
            </div>
          </div>
          <el-empty v-else description="暂无数据" :image-size="80" />
        </el-card>
      </el-col>

      <!-- 最新 5 条留言(后端取最新 5 条返回) -->
      <el-col :span="12">
        <el-card shadow="never">
          <template #header><b>最新留言</b></template>
          <el-table v-if="stats.recentComments && stats.recentComments.length" :data="stats.recentComments" size="small">
            <el-table-column prop="nickname" label="昵称" width="110" />
            <el-table-column prop="content" label="内容" show-overflow-tooltip />
            <el-table-column prop="heritageTitle" label="所属非遗" width="110" />
            <el-table-column label="状态" width="86">
              <template #default="{ row }">
                <el-tag v-if="row.status === 'pending'" type="warning" size="small">待审</el-tag>
                <el-tag v-else-if="row.status === 'approved'" type="success" size="small">已通过</el-tag>
                <el-tag v-else type="danger" size="small">已驳回</el-tag>
              </template>
            </el-table-column>
          </el-table>
          <el-empty v-else description="暂无留言" :image-size="80" />
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.stat-card {
  display: flex;
}

/* 卡片内部左右布局:左侧文字,右侧图标 */
.stat-card :deep(.el-card__body) {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-label {
  color: #909399;
  font-size: 13px;
}

.stat-value {
  font-size: 26px;
  font-weight: 700;
  color: #303133;
  margin-top: 6px;
}

.stat-value.warn {
  color: #e6a23c;
}

.stat-value.info {
  color: #909399;
}

.stat-icon {
  font-size: 40px;
}

.mt16 {
  margin-top: 16px;
}

.dist-row {
  display: flex;
  align-items: center;
  margin-bottom: 14px;
}

.dist-name {
  width: 76px;
  color: #606266;
  font-size: 13px;
  flex-shrink: 0;
}

.dist-bar {
  flex: 1;
}

.dist-count {
  width: 56px;
  text-align: right;
  color: #909399;
  font-size: 12px;
  flex-shrink: 0;
}
</style>
