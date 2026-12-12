<template>
  <view class="page">
    <!-- ===== 平台介绍 ===== -->
    <view class="card intro-card">
      <view class="logo-row">
        <image
          v-if="!logoFail"
          class="logo"
          :src="mediaUrl('/static/images/logo.webp')"
          mode="aspectFill"
          @error="logoFail = true"
        />
        <!-- logo 加载失败时用文字圆标兜底 -->
        <view v-else class="logo logo-fallback"><text class="logo-txt">拾</text></view>
        <view class="intro-txt">
          <view class="intro-title">拾遗 · 非遗数字展馆</view>
          <view class="intro-desc">让千年非遗,在指尖「活」起来</view>
        </view>
      </view>
      <view class="para">
        「拾遗」是一个非物质文化遗产数字化展示平台,收录民间美术、传统戏剧、
        传统技艺、民俗四大类目的国家级非遗项目,提供项目详情、年代时间轴、
        留言互动等功能。
      </view>
      <view class="para">
        平台创新引入「AI 数字讲解员」:为每个非遗项目提供 AI 生成的语音讲解与
        打字机字幕,让传统技艺以更生动的方式走近年轻人。
      </view>
    </view>

    <!-- ===== 素材声明卡(评分硬指标) ===== -->
    <view class="card declare-card">
      <view class="sec-title">素材来源声明</view>
      <view class="declare-item">🖼 本平台图片素材由 AIGC 生成</view>
      <view class="declare-item">🔊 音频讲解由 AI 语音合成</view>
      <view class="declare-note">
        页面中出现的全部图片与音频均为 AI 生成内容,仅用于教学演示;
        各素材展示处均已标注「AI 生成」标识。
      </view>
    </view>

    <!-- ===== 视频介绍区(素材生成中 / 加载失败时自动隐藏播放器) ===== -->
    <view class="card">
      <view class="sec-title">视频介绍</view>
      <video
        v-if="showVideo"
        class="intro-video"
        :src="mediaUrl('/static/video/intro.mp4')"
        controls
        object-fit="contain"
        @error="showVideo = false"
      ></video>
      <view v-else class="empty">
        <text>视频素材生成中,敬请期待…</text>
      </view>
    </view>

    <!-- 页脚 -->
    <view class="footer">拾遗 · 非遗数字展馆 · 网页前端综合大作业</view>
  </view>
</template>

<script>
// 关于页:平台介绍 + 素材声明 + 视频介绍
import { mediaUrl } from '../../utils/api'

export default {
  data() {
    return {
      logoFail: false,   // logo 加载失败标记
      showVideo: true    // 视频加载失败(onError)时隐藏播放器
    }
  },
  methods: {
    mediaUrl
  }
}
</script>

<style>
/* logo 行 */
.logo-row {
  display: flex;
  flex-direction: row;
  align-items: center;
  margin-bottom: 24rpx;
}
.logo {
  width: 110rpx;
  height: 110rpx;
  border-radius: 50%;
  flex-shrink: 0;
}
.logo-fallback {
  background: linear-gradient(135deg, #b5442e 0%, #d76a4f 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}
.logo-txt {
  color: #ffffff;
  font-size: 48rpx;
  font-weight: 700;
}
.intro-txt {
  margin-left: 24rpx;
}
.intro-title {
  font-size: 34rpx;
  font-weight: 700;
  color: #3f3a35;
}
.intro-desc {
  margin-top: 8rpx;
  font-size: 24rpx;
  color: #8a8f8d;
}
.para {
  font-size: 26rpx;
  color: #5f5348;
  margin-bottom: 16rpx;
  text-align: justify;
}

/* 素材声明卡 */
.declare-card {
  border: 1rpx solid rgba(181, 68, 46, 0.25);
  background: #fffdf9;
}
.declare-item {
  font-size: 28rpx;
  color: #b5442e;
  font-weight: 600;
  margin-bottom: 14rpx;
}
.declare-note {
  font-size: 22rpx;
  color: #a09584;
  line-height: 1.7;
}

/* 视频区 */
.intro-video {
  width: 100%;
  height: 400rpx;
  border-radius: 12rpx;
}

/* 页脚 */
.footer {
  text-align: center;
  font-size: 22rpx;
  color: #a09584;
  padding: 20rpx 0 60rpx;
}
</style>
