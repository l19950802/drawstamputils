<!-- 布局 -->
<template>
  <div class="template-bar">
    <div class="template-header">
      <h4>📋 {{ t('stamp.template.select') }}</h4>
      <div class="template-bar-actions">
        <input type="text" class="template-search-input" placeholder="搜索模板名称或标签" v-model="templateSearchKeyword">
        <button class="load-template-btn" @click="showTemplateDialog = true"> 
          <span>📂</span>
          加载模板文件
        </button>
        <!-- 使用模板弹窗组件 -->
        <TemplateDialog
          :show="showTemplateDialog"
          :templates="getTemplates()"
          :currentIndex="getCurrenTemplatetIndex()"
          :drawStampUtils="drawStampUtils"
          @close="showTemplateDialog = false"
          @save="saveCurrentAsTemplate"
          @select="onSelectTemplate"
        />
        <button class="save-template-btn" @click="saveCurrentAsTemplate">
          <span>💾</span>
          导出模板
        </button>
      </div>
    </div>
    <!-- 模板列表 -->
    <div class="template-container">
      <div 
        class="template-category"
        v-for="(items, categoryName) in categorizedTemplates"
        :key="categoryName"
      >
        <!-- 折叠标题栏 -->
        <div class="category-header" @click="toggleCategory(categoryName)">
          <h4>
            <span class="toggle-icon">
              {{ foldedCategories.includes(categoryName) ? '+' : '-' }}
            </span>
            {{ categoryName }}
          </h4>
        </div>

        <!-- 模板内容（折叠控制） -->
        <div 
          class="template-grid"
          v-show="!foldedCategories.includes(categoryName)"
        >
          <div 
            v-for="(template) in items" 
            :key="template.name"
            class="template-item"
            :class="{ active: getCurrenTemplatetIndex() === -1 - getRealIndex(template) }"
            @click="onSelectTemplate(template)"
          >
            <div class="template-preview">
              <img :src="template.preview" alt="预览" />
            </div>
            <div class="template-info">
              <span class="template-name">{{ template.title ?? template.name }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<!-- 脚本 -->
<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import { IDrawStampConfig } from '../DrawStampTypes'
import { onMounted, ref, computed, Ref } from 'vue'
import { DrawStampUtils } from '../DrawStampUtils'
import TemplateDialog from './TemplateDialog.vue'
// 添加默认模板
// import stampTemplate1 from '../assets/templates/stamp_template1.json'
// import stampTemplate2 from '../assets/templates/stamp_template2.json'
// 添加其他组件

const { t } = useI18n()

// 模板接口
interface Template {
  name: string
  preview: string
  config: IDrawStampConfig
  title?: string
  category?: string
}

// 父类传递变量接口
interface Props {
  templates?: Template[]
  currentIndex?: number
  drawStampUtils: any // 添加 drawStampUtils 属性
}

// 声明父类传递变量
const props = defineProps<Props>()

// 声明父类传递事件
const emit = defineEmits<{
  (e: 'saveTemplate'): void
  (e: 'updateTemplates', templates: Template[]): void
  (e: 'select', templateList: Template[], template: Template, indexRef?: Ref<number>): void
}>()

// 保存事件复用父组件保存事件
const saveCurrentAsTemplate = () => {
  emit('saveTemplate')
}

// 选择事件复用父组件选择事件
const onSelectTemplate = (template: Template) => {
  // 判断是否传入currentIndex，未传入则不传参，父类使用父类声明索引对象
  emit('select',getTemplates(), template, props.currentIndex?undefined:currentTemplateIndex)
}

// 添加模板弹窗控制
const showTemplateDialog = ref(false)


// 生成模板预览图
const generateTemplatePreview = async (template: Template) => {
  // 临时创建一个 canvas 生成预览图
  const tempCanvas = document.createElement('canvas')
  tempCanvas.width = 500
  tempCanvas.height = 500
  const tempDrawStampUtils = new DrawStampUtils(tempCanvas, 8)
  
  // 关闭标尺显示
  if (template.config.ruler) {
    template.config.ruler.showRuler = false
  }
  
  // 设置模板配置
  tempDrawStampUtils.setDrawConfigs(template.config)
  tempDrawStampUtils.refreshStamp()
  
  // 生成预览图
  template.preview = tempCanvas.toDataURL('image/png')
}

// 👇 自动批量导入所有模板（核心代码）
// 批量导入所有模板
const templateModules = import.meta.glob([
  '../assets/templates/*.json',
  '../assets/templates/self/*.json'
], { eager: true })

const defaultTemplates: Template[] = Object.entries(templateModules).map(([path, module]) => {
  const fileName = path.split('/').pop() || 'template'
  const name = fileName.replace('.json', '')
  const data = (module as { default: IDrawStampConfig }).default;
  return {
    name: name,
    preview: '',
    config: data,
    title: data.title??undefined,
    category: data.category??undefined
  }
})
// 存储【折叠的分类名称】
const foldedCategories = ref<string[]>([])
// 切换折叠/展开
const toggleCategory = (categoryName: string) => {
  const index = foldedCategories.value.indexOf(categoryName)
  if (index > -1) {
    // 已折叠 → 展开
    foldedCategories.value.splice(index, 1)
  } else {
    // 已展开 → 折叠
    foldedCategories.value.push(categoryName)
  }
}

// 自动分组
const categorizedTemplates = computed(() => {
  const groups: Record<string, Template[]> = {}
  filteredTemplates.value.forEach(tpl => {
    const cat = tpl.category || t('stamp.template.defaultTitle')
    if (!groups[cat]) groups[cat] = []
    groups[cat].push(tpl)
  })
  return groups
})

// 获取真实索引（保证 active 正确）
const getRealIndex = (tpl: Template) => {
  return filteredTemplates.value.findIndex(item => item === tpl)
}


// 动态引用模板列表
const getTemplates = () => {
  return props.templates?props.templates:defaultTemplates
}

// 添加模板相关的响应式数据
const currentTemplateIndex = ref(-1)
// 动态获取索引
const getCurrenTemplatetIndex = () => {
  return props.currentIndex?props.currentIndex:currentTemplateIndex.value
}


// 模板选择事件

// 从本地存储加载模板列表
const loadTemplatesFromStorage = async () => {
  // 生成默认模板的预览图
  await Promise.all(getTemplates().map(async (template) => {
    // 临时创建一个 canvas 生成预览图
    const tempCanvas = document.createElement('canvas')
    tempCanvas.width = 500
    tempCanvas.height = 500
    const tempDrawStampUtils = new DrawStampUtils(tempCanvas, 8)
    template.config.ruler.showRuler = false;
    // 设置模板配置
    tempDrawStampUtils.setDrawConfigs(template.config)
    tempDrawStampUtils.refreshStamp()
    
    // 生成预览图
    template.preview = tempCanvas.toDataURL('image/png')
  }))
  console.log("defaultTemplates", getTemplates())
  setTimeout(() => {
    emit('updateTemplates', getTemplates())
  }, 500)
}

// 在组件挂载时加载模板
onMounted(() => {
  loadTemplatesFromStorage()
})


// 增加搜索框事件
const templateSearchKeyword = ref('')
const filteredTemplates = computed(() => {
  if (!templateSearchKeyword.value.trim()) {
    // 无搜索词时返回全部模板
    return getTemplates()
  }
  const keyword = templateSearchKeyword.value.trim().toLowerCase()
  // 匹配模板名称（忽略大小写）
  return getTemplates().filter(template => 
    template.name.toLowerCase().includes(keyword)
  )
})

</script>

<!-- 样式 -->
<style scoped>

  /* 模板区域 */
  .template-bar {
      background: #fff;
      border-top: 2px solid #e0e0e0;
      padding: 20px;
      flex-shrink: 0;
      box-shadow: 0 -2px 12px #00000014;
      display: flex;
      flex-direction: column;
  }
  /* 模板区域头部 */
  .template-bar-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      padding-bottom: 12px;
      border-bottom: 1px solid #e0e0e0;
  }
  /* 头部功能区 */
  .template-bar-actions {
      display: flex;
      gap: 12px;
      align-items: center;
  }
  
  /* 标题 */
  .template-header h4 {
    margin: 0;
    color: #333;
  }

  /* 搜索框 */
  .template-search-input {
      width: 220px;
      padding: 6px 10px;
      border-radius: 999px;
      border: 1px solid #d1d5db;
      font-size: 13px;
      outline: none;
      transition: all .2s ease;
  }
  /* 加载模板按钮 */
  .load-template-btn {
      padding: 8px 16px;
      border: 1px solid #1890ff;
      border-radius: 6px;
      background: #fff;
      color: #1890ff;
      display: flex;
      align-items: center;
      gap: 6px;
      cursor: pointer;
      transition: all .3s;
  }
  /* 保存按钮 */
  .save-template-btn {
      padding: 8px 16px;
      border: 1px solid #52c41a;
      border-radius: 6px;
      background: #fff;
      color: #52c41a;
      cursor: pointer;
      font-size: 14px;
      font-weight: 500;
      transition: all .2s;
      display: flex;
      align-items: center;
      gap: 6px;
  }
  
  /* 模板分组标题 */
  .template-category h4 {
    cursor: pointer;
    text-align: left;
    color: #333;
  }

  /* 模板列表 */
  .template-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 16px;
    padding: 16px;
    max-height: 400px;
    overflow-y: auto;
  }
  /* 模板框 */
  .template-item {
    border: 1px solid #eee;
    border-radius: 8px;
    padding: 12px;
    cursor: pointer;
    transition: all 0.3s;
    max-height: 200px;
  }
  /* 模板框鼠标悬浮 */
  .template-item:hover {
    border-color: #1890ff;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  }
  /* 模板框选中 */
  .template-item.active {
    border-color: #1890ff;
    background-color: #e6f7ff;
  }
  /* 模板预览 */
  .template-preview {
    width: 100%;
    aspect-ratio: 1;
    margin-bottom: 8px;
  }
  /* 模板预览图片 */
  .template-preview img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  /* 其他样式 */
  @media (max-width: 1440px) {
    .template-list {
      column-count: 1;
    }
  }
</style> 