<template>
  <view class="page">
    <!-- ===== 竖向时间轴:左侧轴点 + era 标题,右侧非遗卡片 ===== -->
    <view class="era-block" v-for="(group, gi) in groups" :key="group.era">
      <view class="era-row">
        <!-- 左侧轴线与节点 -->
        <view class="era-axis">
          <view class="era-dot"></view>
          <view class="era-line" v-if="gi < groups.length - 1"></view>
        </view>
        <!-- 年代标题 + 数量 -->
        <view class="era-head">
          <text class="era-title">{{ group.era }}</text>
          <text class="era-count">{{ group.count }} 项非遗</text>
        </view>
      </view>
      <!-- 该年代下的非遗卡片(纵向列表) -->
      <view class="era-items">
        <view class="card tl-card" v-for="it in group.items" :key="it.id" @click="goDetail(it.id)">
          <!-- 包一层定位容器,承载「AI 生成」角标 -->
          <view class="tl-img-wrap">
            <image
              v-if="!it._fail"
              class="tl-img"
              :src="mediaUrl(it.cover)"
              mode="aspectFill"
              lazy-load
              @error="it._fail = true"
            />
            <!-- 封面 404 兜底:纯色占位 -->
            <view v-else class="img-fallback tl-img">
              <text class="fallback-txt">图生成中…</text>
            </view>
            <!-- AIGC 素材可见标识(评分硬指标):真实图片展示时才标 -->
            <view v-if="!it._fail" class="ai-tag">AI 生成</view>
          </view>
          <view class="tl-info">
            <view class="tl-title">{{ it.title }}</view>
            <view class="tl-tags">
              <text class="tag tag-red">{{ it.category }}</text>
            </view>
          </view>
          <text class="tl-arrow">›</text>
        </view>
        <view v-if="group.items.length === 0" class="empty"><text>该年代暂无收录</text></view>
      </view>
    </view>

    <!-- 加载 / 空状态 -->
    <view class="loading-tip" v-if="loading"><text>加载中…</text></view>
    <view v-if="!loading && groups.length === 0" class="empty">
      <text>时间轴暂无数据,请确认后端已启动</text>
    </view>
  </view>
</template>

<script>
// 时间轴页:GET /api/timeline,按 先秦/汉唐/宋元/明清/传承至今 顺序竖向展示
import { getTimeline, mediaUrl } from '../../utils/api'

export default {
  data() {
    return {
      groups: [],   // [{era, count, items:[{id,title,cover,category}]}]
      loading: false
    }
  },
  onLoad() {
    this.loadTimeline()
  },
  methods: {
    mediaUrl,
    async loadTimeline() {
      this.loading = true
      try {
        const data = await getTimeline()
        // 预置 _fail 标记,封面加载失败时切纯色占位
        this.groups = (data || []).map(g => Object.assign({}, g, {
          items: (g.items || []).map(it => Object.assign({}, it, { _fail: false }))
        }))
      } catch (e) {
        // 失败提示由 api.js 统一处理
      } finally {
        this.loading = false
      }
    },
    // 点击卡片跳详情
    goDetail(id) {
      uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
    }
  }
}
</script>

<style>
/* 年代块 */
.era-block {
  margin-top: 24rpx;
}
/* 轴线 + 标题行 */
.era-row {
  display: flex;
  flex-direction: row;
  margin: 0 24rpx;
}
.era-axis {
  width: 60rpx;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.era-dot {
  width: 20rpx;
  height: 20rpx;
  margin-top: 16rpx;
  border-radius: 50%;
  background: #b5442e;
  box-shadow: 0 0 0 6rpx rgba(181, 68, 46, 0.12);
}
.era-line {
  flex: 1;
  width: 2rpx;
  margin-top: 8rpx;
  background: #e3ddd0;
}
.era-head {
  flex: 1;
  display: flex;
  flex-direction: row;
  align-items: baseline;
  padding-bottom: 8rpx;
}
.era-title {
  font-size: 34rpx;
  font-weight: 700;
  color: #b5442e;
}
.era-count {
  margin-left: 16rpx;
  font-size: 24rpx;
  color: #a09584;
}
/* 卡片列表区(整体左移,贴着轴线) */
.era-items {
  margin: 0 24rpx 0 60rpx;
}
/* 年代卡片:左图右文 + 箭头 */
.tl-card {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin: 0 0 20rpx;
}
.tl-img {
  width: 140rpx;
  height: 140rpx;
  border-radius: 12rpx;
}
.tl-img-wrap {
  position: relative;
  width: 140rpx;
  height: 140rpx;
  flex-shrink: 0;
}
/* 「AI 生成」角标(AIGC 素材可见标识,与首页/详情页同款风格) */
.ai-tag {
  position: absolute;
  top: 10rpx;
  right: 10rpx;
  z-index: 2;
  font-size: 18rpx;
  line-height: 1.2;
  color: #ffffff;
  background: rgba(181, 68, 46, 0.85);
  padding: 4rpx 10rpx;
  border-radius: 8rpx;
}
.tl-info {
  flex: 1;
  margin-left: 20rpx;
  min-width: 0;
}
.tl-title {
  font-size: 30rpx;
  font-weight: 600;
  color: #3f3a35;
  margin-bottom: 12rpx;
}
.tl-arrow {
  font-size: 40rpx;
  color: #c9c0b2;
  margin-left: 12rpx;
  flex-shrink: 0;
}
</style>
