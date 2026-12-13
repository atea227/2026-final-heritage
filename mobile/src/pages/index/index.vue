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
          <!-- 包一层定位容器,承载「AI 生成」角标 -->
          <view class="banner-box">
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
            <!-- AIGC 素材可见标识(评分硬指标):真实图片展示时才标 -->
            <view v-if="!b._fail" class="ai-tag">AI 生成</view>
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

    <!-- ===== 关键字搜索(需求书 P1:与分类筛选互斥) ===== -->
    <view class="search-bar">
      <input
        class="search-input"
        v-model="keyword"
        placeholder="搜索非遗关键字…"
        confirm-type="search"
        @confirm="doSearch"
      />
      <!-- 搜索态下显示「清空」,一键退出搜索回到分类浏览 -->
      <button v-if="searchMode" class="search-btn search-btn-clear" @click="clearSearch">清空</button>
      <button class="search-btn" @click="doSearch">搜索</button>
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
        <!-- 包一层定位容器,承载「AI 生成」角标 -->
        <view class="item-img-wrap">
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
          <!-- AIGC 素材可见标识(评分硬指标):真实图片展示时才标 -->
          <view v-if="!it._fail" class="ai-tag">AI 生成</view>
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
      <text>{{ searchMode ? '未找到相关非遗' : '该分类下暂无收录内容' }}</text>
    </view>
    <view class="loading-tip" v-if="loading"><text>加载中…</text></view>
    <view class="loading-tip" v-if="!loading && list.length > 0 && finished"><text>— 已经到底啦 —</text></view>
  </view>
</template>

<script>
// 首页:轮播 + 关键字搜索 + 分类筛选 + 卡片列表 + 触底加载更多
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
      finished: false,        // 是否已加载完全部
      keyword: '',            // 搜索框输入内容(双向绑定)
      searchKey: '',          // 已提交生效的搜索关键字
      searchMode: false       // 是否处于搜索态(与分类筛选互斥)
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
        // 搜索态:带 keyword 参数(触底加载更多同样生效,page+1 继续带 keyword)
        if (this.searchMode && this.searchKey) params.keyword = this.searchKey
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
    // 执行关键字搜索:清空当前分类回到「全部」,进入搜索态
    doSearch() {
      const kw = (this.keyword || '').trim()
      if (!kw) {
        uni.showToast({ title: '请输入搜索关键字', icon: 'none' })
        return
      }
      this.searchKey = kw
      this.keyword = kw   // 输入框同步为去掉首尾空格后的关键字
      this.searchMode = true
      this.currentCat = '全部'
      this.loadList(true)
    },
    // 清空搜索:退出搜索态,恢复分类浏览
    clearSearch() {
      this.keyword = ''
      this.searchKey = ''
      this.searchMode = false
      this.loadList(true)
    },
    // 切换分类:重置列表;若处于搜索态则退出搜索(与搜索互斥)
    switchCat(c) {
      const wasSearch = this.searchMode
      this.searchMode = false
      this.searchKey = ''
      this.keyword = ''
      // 点的是当前分类且不在搜索态:无需重复加载
      if (c === this.currentCat && !wasSearch) return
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
.banner-box {
  position: relative;
  width: 100%;
  height: 320rpx;
}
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

/* ===== 「AI 生成」角标(AIGC 素材可见标识,与详情页同款风格) ===== */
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

/* ===== 关键字搜索栏 ===== */
.search-bar {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin: 0 24rpx 20rpx;
}
.search-input {
  flex: 1;
  height: 64rpx;
  line-height: 64rpx;
  background: #ffffff;
  border: 1rpx solid #e3ddd0;
  border-radius: 32rpx;
  padding: 0 28rpx;
  font-size: 26rpx;
  color: #3f3a35;
}
.search-btn {
  margin-left: 16rpx;
  width: 120rpx;
  height: 64rpx;
  line-height: 64rpx;
  font-size: 26rpx;
  color: #ffffff;
  background: #b5442e;
  border-radius: 32rpx;
  padding: 0;
  flex-shrink: 0;
}
.search-btn-clear {
  background: #5f7d76;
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
}
.item-img-wrap {
  position: relative;
  width: 220rpx;
  height: 220rpx;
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
