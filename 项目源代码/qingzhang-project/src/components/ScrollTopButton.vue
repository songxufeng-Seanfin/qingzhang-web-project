<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import $ from 'jquery'

const visible = ref(false)

// jQuery 只负责独立按钮的滚动监听；使用命名空间便于组件卸载时精准移除。
onMounted(() => {
  $(window).on('scroll.qingzhang', () => {
    visible.value = $(window).scrollTop() > 260
  })
})

// 平滑滚动只控制页面滚动位置，不修改 Vue 管理的列表或表单 DOM。
function backToTop() {
  $('html, body').stop(true).animate({ scrollTop: 0 }, 360)
}

// 组件销毁时解绑事件，避免重复进入页面后累积监听器。
onBeforeUnmount(() => {
  $(window).off('scroll.qingzhang')
})
</script>

<template>
  <transition name="fade-up">
    <el-button v-if="visible" class="scroll-top" circle type="primary" aria-label="回到顶部" @click="backToTop">
      <el-icon><Top /></el-icon>
    </el-button>
  </transition>
</template>
