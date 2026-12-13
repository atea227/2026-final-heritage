<template>
  <view class="page" v-if="detail">
    <!-- ===== 顶部图集 swiper(media 里 image 类型,首屏兜底用 cover) ===== -->
    <view class="gallery-wrap">
      <swiper
        class="gallery-swiper"
        circular
        :duration="400"
        indicator-dots
        indicator-color="rgba(255,255,255,0.4)"
        indicator-active-color="#b5442e"
      >
        <swiper-item v-for="(m, i) in galleryList" :key="i">
          <image
            v-if="!m._fail"
            class="gallery-img"
            :src="mediaUrl(m.url)"
            mode="aspectFill"
            lazy-load
            @error="m._fail = true"
          />
          <!-- 素材 404 兜底:纯色占位,避免白屏 -->
          <view v-else class="img-fallback gallery-img">
            <text class="fallback-txt">图集素材生成中…</text>
          </view>
        </swiper-item>
      </swiper>
      <!-- AIGC 素材可见标识(评分硬指标) -->
      <view class="ai-corner">图集 · AI 生成</view>
    </view>

    <!-- ===== 标题信息卡 ===== -->
    <view class="card head-card">
      <view class="head-title">{{ detail.title }}</view>
      <view class="head-tags">
        <text class="tag tag-red">{{ detail.category }}</text>
        <text class="tag tag-green" v-if="detail.province">{{ detail.province }}</text>
        <text class="tag tag-gray" v-if="detail.era">{{ detail.era }}</text>
        <text class="tag tag-red" v-if="detail.level">{{ detail.level }}</text>
      </view>
      <view class="head-views">👁 浏览量 {{ detail.views }}</view>
    </view>

    <!-- ===== AI 数字讲解员模块(本作亮点) ===== -->
    <view class="card ai-card">
      <view class="ai-corner ai-badge">AI 生成</view>
      <view class="ai-row">
        <!-- 圆形数字人头像(logo.webp,加载失败降级为纯色圆) -->
        <view class="ai-avatar-wrap">
          <image
            v-if="!avatarFail"
            class="ai-avatar"
            :src="mediaUrl('/static/images/logo.webp')"
            mode="aspectFill"
            @error="avatarFail = true"
          />
          <view v-else class="ai-avatar avatar-fallback">
            <text class="avatar-txt">AI</text>
          </view>
          <!-- 播放中的声波动画 -->
          <view class="ai-wave" v-if="playing">
            <view class="wave-bar" v-for="n in 5" :key="n" :style="waveStyle(n)"></view>
          </view>
        </view>
        <view class="ai-info">
          <view class="ai-name">AI 数字讲解员</view>
          <view class="ai-desc">为您语音讲解「{{ detail.title }}」</view>
          <button class="ai-btn" :class="{ 'ai-btn-stop': playing }" @click="togglePlay">
            {{ playing ? '■ 停止讲解' : '▶ 播放讲解' }}
          </button>
        </view>
      </view>
      <!-- 打字机字幕:播放时逐字显示讲解文案(后端 summary) -->
      <view class="ai-caption" v-if="captionText">
        <text>{{ captionText }}</text>
        <text v-if="playing" class="caret">▌</text>
      </view>
    </view>

    <!-- ===== 正文:按 \n 分段渲染 ===== -->
    <view class="card">
      <view class="sec-title">非遗简介</view>
      <view class="para" v-for="(p, i) in paragraphs" :key="i">{{ p }}</view>
    </view>

    <!-- ===== 留言列表(仅 approved,分页加载) ===== -->
    <view class="card comment-card">
      <view class="sec-title">留言({{ commentTotal }})</view>
      <view class="comment" v-for="c in comments" :key="c.id">
        <view class="comment-head">
          <text class="comment-nick">{{ c.nickname }}</text>
          <text class="comment-time">{{ c.created_at }}</text>
        </view>
        <view class="comment-body">{{ c.content }}</view>
      </view>
      <view v-if="comments.length === 0 && !commentLoading" class="empty">
        <text>还没有留言,来说两句吧~</text>
      </view>
      <view class="loading-tip" v-if="commentLoading"><text>加载中…</text></view>
      <view class="loading-tip" v-if="comments.length > 0 && commentFinished"><text>— 没有更多留言了 —</text></view>
    </view>

    <!-- 底部留白,避免被固定留言条遮挡 -->
    <view class="bottom-space"></view>

    <!-- ===== 底部固定留言条 ===== -->
    <view class="comment-bar">
      <input
        class="bar-input bar-input-nick"
        v-model="form.nickname"
        placeholder="昵称"
        maxlength="20"
      />
      <input
        class="bar-input bar-input-content"
        v-model="form.content"
        placeholder="写下你的感受…"
        maxlength="200"
        confirm-type="send"
        @confirm="submitComment"
      />
      <button class="bar-btn" :disabled="submitting" @click="submitComment">发送</button>
    </view>
  </view>

  <!-- 详情未加载 / 加载失败时的兜底 -->
  <view class="page" v-else>
    <view class="empty"><text>{{ loadFailed ? '内容不存在或加载失败' : '加载中…' }}</text></view>
  </view>
</template>

<script>
// 详情页:图集 + 信息卡 + AI 数字讲解员(音频优先 / 语音合成降级 + 打字机字幕)+ 正文分段 + 留言
import { getHeritageDetail, getComments, postComment, mediaUrl } from '../../utils/api'

export default {
  data() {
    return {
      id: '',               // 详情 id(路由参数)
      detail: null,         // 详情数据
      galleryList: [],      // 图集(image 类型,兜底 cover)
      paragraphs: [],       // 正文分段(content 按 \n 拆分)
      loadFailed: false,    // 详情加载失败标记

      // AI 讲解员相关状态
      avatarFail: false,    // 头像加载失败标记
      playing: false,       // 是否播放中
      captionText: '',      // 打字机字幕文本
      audioCtx: null,       // InnerAudioContext 实例
      fallbackTimer: null,  // 音频降级兜底定时器
      typeTimer: null,      // 打字机定时器
      typeIdx: 0,           // 打字机当前字数

      // 留言相关状态
      comments: [],
      commentTotal: 0,
      commentPage: 1,
      commentPageSize: 10,
      commentLoading: false,
      commentFinished: false,

      // 底部留言表单
      form: { nickname: '', content: '' },
      submitting: false
    }
  },
  onLoad(options) {
    // 接收列表页传来的 id
    this.id = options.id
    this.loadDetail()
    this.loadComments(true)
  },
  onReachBottom() {
    // 触底加载更多留言
    if (!this.commentLoading && !this.commentFinished) {
      this.loadComments(false)
    }
  },
  onUnload() {
    // 离开页面停止一切播放
    this.stopAll()
  },
  onHide() {
    // 页面隐藏时也停止播放
    this.stopAll()
  },
  methods: {
    mediaUrl,
    // ---------- 数据加载 ----------
    async loadDetail() {
      try {
        const data = await getHeritageDetail(this.id)
        this.detail = data
        // 正文按 \n 分段(过滤空段)
        this.paragraphs = String((data && data.content) || '')
          .split('\n')
          .map(s => s.trim())
          .filter(Boolean)
        // 图集:media 里 image 类型;为空时首屏兜底用封面图
        const media = (data && data.media) || []
        const imgs = media.filter(m => m.type === 'image')
        const rows = imgs.length > 0
          ? imgs
          : [{ type: 'image', url: (data && data.cover) || '', title: '封面' }]
        this.galleryList = rows.map(m => Object.assign({}, m, { _fail: false }))
      } catch (e) {
        // 1002 资源不存在等:api.js 已 toast,这里标记失败展示兜底文案
        this.loadFailed = true
      }
    },
    async loadComments(reset) {
      if (this.commentLoading) return
      this.commentLoading = true
      try {
        if (reset) {
          this.commentPage = 1
          this.commentFinished = false
        }
        const data = await getComments(this.id, {
          page: this.commentPage,
          pageSize: this.commentPageSize
        })
        const rows = (data && data.list) || []
        this.commentTotal = (data && data.total) || 0
        this.comments = reset ? rows : this.comments.concat(rows)
        if (rows.length === 0 || (this.commentTotal > 0 && this.comments.length >= this.commentTotal)) {
          this.commentFinished = true
        }
      } catch (e) {
        // 失败提示由 api.js 统一处理
      } finally {
        this.commentLoading = false
      }
    },
    // ---------- AI 数字讲解员 ----------
    // 播放 / 停止总入口
    togglePlay() {
      if (this.playing) {
        this.stopAll()
        return
      }
      this.playing = true
      this.startTypewriter()      // 打字机字幕随播放启动
      this.playAudioOrFallback()  // 优先音频,失败自动降级
    },
    // 优先播放后端预生成讲解音频 /static/audio/narr-<id>.mp3
    // onCanplay 判断素材存在并播放;onError / 超时(素材未生成)自动降级为语音合成
    playAudioOrFallback() {
      const self = this
      let settled = false
      const fallback = () => {
        if (!settled) {
          settled = true
          clearTimeout(self.fallbackTimer)
          self.fallbackSpeech()
        }
      }
      try {
        const audio = uni.createInnerAudioContext()
        this.audioCtx = audio
        audio.src = mediaUrl('/static/audio/narr-' + this.id + '.mp3')
        // 音频可播放:说明素材存在,开始播放
        audio.onCanplay(() => {
          settled = true
          clearTimeout(self.fallbackTimer)
          audio.play()
        })
        // 素材不存在 / 播放失败:自动降级
        audio.onError(() => fallback())
        // 音频自然播完:复位按钮与字幕(stopAll 内会清打字机定时器与语音合成)
        audio.onEnded(() => {
          settled = true
          clearTimeout(self.fallbackTimer)
          self.stopAll()
        })
        // 3 秒兜底:素材异步生成中可能长时间无回调
        this.fallbackTimer = setTimeout(fallback, 3000)
      } catch (e) {
        // createInnerAudioContext 异常:直接降级
        fallback()
      }
    },
    // 降级方案:H5 用 window.speechSynthesis 朗读 summary
    fallbackSpeech() {
      // #ifdef H5
      try {
        const synth = window.speechSynthesis
        if (!synth) return
        const text = (this.detail && this.detail.summary) || ''
        const u = new SpeechSynthesisUtterance(text)
        u.lang = 'zh-CN'
        u.rate = 1
        // 朗读结束自动停止整套播放状态
        u.onend = () => { if (this.playing) this.stopAll() }
        u.onerror = () => { if (this.playing) this.stopAll() }
        synth.cancel()
        synth.speak(u)
      } catch (e) {
        // 浏览器不支持语音合成:仅保留打字机字幕
      }
      // #endif
    },
    // 打字机字幕:每 100ms 显示一个字,文案直接用后端 summary
    startTypewriter() {
      this.stopTypewriter()
      const text = (this.detail && this.detail.summary) || ''
      this.captionText = ''
      this.typeIdx = 0
      this.typeTimer = setInterval(() => {
        if (this.typeIdx >= text.length) {
          // 字幕打完即停打字机(音频/语音继续)
          this.stopTypewriter()
          return
        }
        this.typeIdx++
        this.captionText = text.slice(0, this.typeIdx)
      }, 100)
    },
    stopTypewriter() {
      if (this.typeTimer) {
        clearInterval(this.typeTimer)
        this.typeTimer = null
      }
    },
    // 停止一切播放(音频 / 语音合成 / 打字机)
    stopAll() {
      this.stopTypewriter()
      clearTimeout(this.fallbackTimer)
      try {
        if (this.audioCtx) {
          this.audioCtx.stop()
          this.audioCtx.destroy()
          this.audioCtx = null
        }
      } catch (e) { /* 忽略销毁异常 */ }
      // #ifdef H5
      try {
        if (window.speechSynthesis) window.speechSynthesis.cancel()
      } catch (e) { /* 忽略 */ }
      // #endif
      this.playing = false
      this.captionText = ''
    },
    // 声波动画样式(按序号错开动画)
    waveStyle(n) {
      return { 'animation-delay': (n * 0.12) + 's' }
    },
    // ---------- 留言 ----------
    async submitComment() {
      const nick = (this.form.nickname || '').trim()
      const content = (this.form.content || '').trim()
      if (!nick) {
        uni.showToast({ title: '请填写昵称', icon: 'none' })
        return
      }
      if (!content) {
        uni.showToast({ title: '请填写留言内容', icon: 'none' })
        return
      }
      this.submitting = true
      try {
        await postComment(this.id, { nickname: nick, content })
        // 提交后状态为 pending,不直接出现在列表里
        uni.showToast({ title: '已提交,审核通过后展示', icon: 'none', duration: 2500 })
        this.form.nickname = ''
        this.form.content = ''
      } catch (e) {
        // 失败提示由 api.js 统一处理
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style>
/* ===== 图集 ===== */
.gallery-wrap {
  position: relative;
  margin: 24rpx;
}
.gallery-swiper,
.gallery-img {
  width: 100%;
  height: 420rpx;
  border-radius: 16rpx;
}
/* 「AI 生成」角标(评分硬指标:素材可见标识) */
.ai-corner {
  position: absolute;
  top: 16rpx;
  right: 16rpx;
  z-index: 2;
  font-size: 20rpx;
  color: #ffffff;
  background: rgba(181, 68, 46, 0.85);
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
}

/* ===== 标题信息卡 ===== */
.head-title {
  font-size: 40rpx;
  font-weight: 700;
  color: #3f3a35;
}
.head-tags {
  margin-top: 16rpx;
}
.head-views {
  margin-top: 16rpx;
  font-size: 24rpx;
  color: #a09584;
}

/* ===== AI 数字讲解员 ===== */
.ai-card {
  position: relative;
  overflow: hidden;
}
.ai-badge {
  top: 16rpx;
  right: 16rpx;
}
.ai-row {
  display: flex;
  flex-direction: row;
  align-items: center;
}
.ai-avatar-wrap {
  position: relative;
  width: 140rpx;
  height: 140rpx;
  flex-shrink: 0;
}
.ai-avatar {
  width: 140rpx;
  height: 140rpx;
  border-radius: 50%;
  border: 4rpx solid #e3ddd0;
}
.avatar-fallback {
  background: linear-gradient(135deg, #b5442e 0%, #d76a4f 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}
.avatar-txt {
  color: #ffffff;
  font-size: 40rpx;
  font-weight: 700;
}
/* 播放中的声波条 */
.ai-wave {
  position: absolute;
  bottom: -8rpx;
  left: 50%;
  transform: translateX(-50%);
  display: flex;
  flex-direction: row;
  align-items: flex-end;
}
.wave-bar {
  width: 8rpx;
  height: 20rpx;
  margin: 0 3rpx;
  border-radius: 4rpx;
  background: #b5442e;
  animation: wave 0.9s ease-in-out infinite;
}
@keyframes wave {
  0%, 100% { height: 12rpx; opacity: 0.5; }
  50%      { height: 28rpx; opacity: 1; }
}
.ai-info {
  flex: 1;
  margin-left: 28rpx;
  min-width: 0;
}
.ai-name {
  font-size: 32rpx;
  font-weight: 600;
  color: #3f3a35;
}
.ai-desc {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #8a8f8d;
}
.ai-btn {
  margin-top: 20rpx;
  width: 240rpx;
  height: 64rpx;
  line-height: 64rpx;
  font-size: 26rpx;
  color: #ffffff;
  background: #b5442e;
  border-radius: 999rpx;
  padding: 0;
}
.ai-btn-stop {
  background: #5f7d76;
}
/* 打字机字幕 */
.ai-caption {
  margin-top: 24rpx;
  padding: 20rpx;
  background: #faf7f2;
  border-radius: 12rpx;
  font-size: 26rpx;
  color: #5f5348;
  min-height: 60rpx;
}
.caret {
  color: #b5442e;
  animation: blink 1s step-end infinite;
}
@keyframes blink {
  0%, 100% { opacity: 1; }
  50%      { opacity: 0; }
}

/* ===== 正文段落 ===== */
.para {
  font-size: 28rpx;
  color: #5f5348;
  margin-bottom: 20rpx;
  text-align: justify;
}

/* ===== 留言 ===== */
.comment {
  padding: 20rpx 0;
  border-bottom: 1rpx solid #f0ebe1;
}
.comment:last-child {
  border-bottom: none;
}
.comment-head {
  display: flex;
  flex-direction: row;
  justify-content: space-between;
}
.comment-nick {
  font-size: 26rpx;
  font-weight: 600;
  color: #b5442e;
}
.comment-time {
  font-size: 22rpx;
  color: #a09584;
}
.comment-body {
  margin-top: 10rpx;
  font-size: 26rpx;
  color: #5f5348;
}

/* ===== 底部固定留言条 ===== */
.bottom-space {
  height: 140rpx;
}
.comment-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 10;
  display: flex;
  flex-direction: row;
  align-items: center;
  padding: 16rpx 24rpx;
  padding-bottom: calc(16rpx + env(safe-area-inset-bottom));
  background: #ffffff;
  box-shadow: 0 -4rpx 16rpx rgba(90, 62, 54, 0.08);
}
.bar-input {
  height: 64rpx;
  line-height: 64rpx;
  background: #faf7f2;
  border-radius: 32rpx;
  padding: 0 24rpx;
  font-size: 26rpx;
  color: #3f3a35;
}
.bar-input-nick {
  width: 180rpx;
  flex-shrink: 0;
}
.bar-input-content {
  flex: 1;
  margin-left: 16rpx;
}
.bar-btn {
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
</style>
