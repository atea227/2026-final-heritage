<template>
  <view class="page">
    <!-- ===== 顶部轮播(GET /api/banners) ===== -->
    <view class="banner-wrap" v-if="banners.length">
      <swiper
        class="banner-swiper"
        circular
        autoplay
        :interval="4000"
        :duration="500"
        indicator-dots
        indicator-color="rgba(255,255,255,0.4)"
        indicator-active-color="#b5442e"
      >
        <swiper-item v-for="b in banners" :key="b.id">
          <image
            v-if="!b._fail"
            class="banner-img"
            :src="mediaUrl(b.image)"
            mode="aspectFill"
            lazy-load
            @error="b._fail = true"
            @click="goBanner(b)"
          />
          <!-- 素材 404 兜底:纯色占位,避免白屏 -->
          <view v-else class="img-fallback banner-img">
            <text class="fallback-txt">轮播素材生成中…</text>
          </view>
        </swiper-item>
      </swiper>
    </view>
    <!-- 无轮播数据时的占位 -->
    <view class="banner-wrap" v-else>
      <view class="img-fallback banner-img">
        <text class="fallback-txt">{{ bannerLoaded ? '暂无轮播内容' : '轮播素材生成中…' }}</text>
      </view>
    </view>

    <!-- ===== 分类横向滚动栏(点击切换筛选) ===== -->
    <scroll-view class="cat-bar" scroll-x>
      <view class="cat-list">
        <view
          v-for="c in categories"
          :key="c"
          class="cat-item"
          :class="{ active: c === currentCat }"
          @click="switchCat(c)"
        >{{ c }}</view>
      </view>
    </scroll-view>

    <!-- ===== 非遗卡片列表 ===== -->
    <view class="list">
      <view class="card item" v-for="it in list" :key="it.id" @click="goDetail(it.id)">
        <image
          v-if="!it._fail"
          class="item-img"
          :src="mediaUrl(it.cover)"
          mode="aspectFill"
          lazy-load
          @error="it._fail = true"
        />
        <view v-else class="img-fallback item-img">
          <text class="fallback-txt">封面生成中…</text>
        </view>
        <view class="item-info">
          <view class="item-title">{{ it.title }}</view>
          <view class="item-tags">
            <text class="tag tag-red">{{ it.category }}</text>
            <text class="tag tag-green" v-if="it.era">{{ it.era }}</text>
          </view>
          <view class="item-summary">{{ it.summary }}</view>
          <view class="item-views">👁 浏览量 {{ it.views }}</view>
        </view>
      </view>
    </view>

    <!-- 空状态 / 分页提示 -->
    <view v-if="!loading && list.length === 0" class="empty">
      <text>该分类下暂无收录内容</text>
    </view>
    <view class="loading-tip" v-if="loading"><text>加载中…</text></view>
    <view class="loading-tip" v-if="!loading && list.length > 0 && finished"><text>— 已经到底啦 —</text></view>
  </view>
</template>

<script>
// 首页:轮播 + 分类筛选 + 卡片列表 + 触底加载更多
import { getBanners, getHeritageList, mediaUrl } from '../../utils/api'

export default {
  data() {
    return {
      banners: [],            // 轮播数据
      bannerLoaded: false,    // 轮播是否已请求完成
      categories: ['全部', '民间美术', '传统戏剧', '传统技艺', '民俗'], // 分类(与后端数据一致)
      currentCat: '全部',     // 当前选中分类
      list: [],               // 非遗卡片列表
      page: 1,                // 当前页码
      pageSize: 10,           // 每页条数
      total: 0,               // 总条数
      loading: false,         // 请求中标记
      finished: false         // 是否已加载完全部
    }
  },
  onLoad() {
    this.loadBanners()
    this.loadList(true)
  },
  // 触底加载下一页
  onReachBottom() {
    if (!this.loading && !this.finished) {
      this.loadList(false)
    }
  },
  methods: {
    mediaUrl,
    // 加载轮播
    async loadBanners() {
      try {
        const data = await getBanners()
        // 预置 _fail 标记,图片加载失败时切纯色占位
        this.banners = (data || []).map(b => Object.assign({}, b, { _fail: false }))
      } catch (e) {
        // api.js 已统一 toast,这里只需保证页面不空
      } finally {
        this.bannerLoaded = true
      }
    },
    // 加载非遗列表;reset=true 时回到第 1 页(切换分类)
    async loadList(reset) {
      if (this.loading) return
      this.loading = true
      try {
        if (reset) {
          this.page = 1
          this.finished = false
        }
        const params = { page: this.page, pageSize: this.pageSize }
        // 「全部」时不带 category 参数
        if (this.currentCat !== '全部') params.category = this.currentCat
        const data = await getHeritageList(params)
        const rows = ((data && data.list) || []).map(it => Object.assign({}, it, { _fail: false }))
        this.total = (data && data.total) || 0
        if (reset) {
          this.list = rows
        } else {
          this.list = this.list.concat(rows)
        }
        // 已加载条数达到 total(或本页为空)则不再加载
        const loaded = reset ? rows.length : this.list.length
        if (rows.length === 0 || (this.total > 0 && loaded >= this.total)) {
          this.finished = true
        }
      } catch (e) {
        // 失败提示由 api.js 统一处理
      } finally {
        this.loading = false
      }
    },
    // 切换分类:重置列表
    switchCat(c) {
      if (c === this.currentCat) return
      this.currentCat = c
      this.loadList(true)
    },
    // 跳转详情页
    goDetail(id) {
      uni.navigateTo({ url: '/pages/detail/detail?id=' + id })
    },
    // 轮播点击:link 若为详情 id 则跳详情
    goBanner(b) {
      if (b.link && /^\d+$/.test(String(b.link))) {
        this.goDetail(b.link)
      }
    }
  }
}
</script>

<style>
/* 轮播区 */
.banner-wrap {
  margin: 24rpx;
}
.banner-swiper,
.banner-img {
  width: 100%;
  height: 320rpx;
  border-radius: 16rpx;
}
.banner-empty {
  height: 200rpx;
}

/* 分类横向滚动栏 */
.cat-bar {
  margin: 0 24rpx 24rpx;
  white-space: nowrap;
}
.cat-list {
  display: flex;
  flex-direction: row;
}
.cat-item {
  display: inline-block;
  padding: 12rpx 32rpx;
  margin-right: 16rpx;
  border-radius: 32rpx;
  font-size: 26rpx;
  color: #5f7d76;
  background: #ffffff;
  border: 1rpx solid #e3ddd0;
}
.cat-item.active {
  color: #ffffff;
  background: #b5442e;
  border-color: #b5442e;
}

/* 卡片列表:左图右文 */
.item {
  display: flex;
  flex-direction: row;
  align-items: stretch;
}
.item-img {
  width: 220rpx;
  height: 220rpx;
  border-radius: 12rpx;
  flex-shrink: 0;
}
.item-info {
  flex: 1;
  margin-left: 20rpx;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
}
.item-title {
  font-size: 32rpx;
  font-weight: 600;
  color: #3f3a35;
}
.item-tags {
  margin-top: 8rpx;
}
.item-summary {
  font-size: 24rpx;
  color: #8a8f8d;
  margin-top: 8rpx;
  /* 简介只显示一行,超出省略 */
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.item-views {
  font-size: 22rpx;
  color: #a09584;
  margin-top: 8rpx;
}
</style>
