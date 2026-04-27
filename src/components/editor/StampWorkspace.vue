<template>
  <!-- 导出格式弹窗 -->
  <div v-if="showFormatDialog" class="legal-dialog-overlay" @click.self="closeFormatDialog">
    <div class="legal-dialog">
      <h3>{{ t('stamp.exportFormat.title') }}</h3>
      <div class="legal-content">
        <p>{{ t('stamp.exportFormat.description') }}</p>
        <div class="format-options">
          <button
            v-for="format in exportFormats"
            :key="format.value"
            type="button"
            class="format-button"
            :class="{ active: selectedFormat === format.value }"
            @click="selectedFormat = format.value"
          >
            <span class="format-icon">{{ format.icon }}</span>
            <span class="format-name">{{ format.name }}</span>
            <span class="format-desc">{{ format.desc }}</span>
          </button>
        </div>
        <div v-if="selectedFormat === 'jpeg'" class="quality-setting">
          <label>{{ t('stamp.exportFormat.quality') }}: {{ jpegQuality }}%</label>
          <input
            type="range"
            v-model.number="jpegQuality"
            min="10"
            max="100"
            step="5"
            class="quality-slider"
          />
        </div>
        <div class="size-setting">
          <div class="size-setting-header">
            <label>{{ t('stamp.exportFormat.sizeTitle') }}</label>
            <button class="size-reset" type="button" @click="resetExportSize">
              {{ t('stamp.exportFormat.resetSize') }}
            </button>
          </div>
          <div class="ratio-setting">
            <label>{{ t('stamp.exportFormat.ratioTitle') }}</label>
            <div class="ratio-options">
              <button
                v-for="option in ratioOptions"
                :key="option.value"
                type="button"
                class="ratio-button"
                :class="{ active: selectedRatio === option.value }"
                @click="applyRatio(option.value)"
              >
                {{ option.label }}
              </button>
            </div>
            <p class="ratio-hint">{{ t('stamp.exportFormat.ratioHint') }}</p>
          </div>
          <div class="size-inputs">
            <div class="size-field">
              <span>{{ t('stamp.exportFormat.width') }} (px)</span>
              <input
                type="number"
                v-model.number="exportWidth"
                :min="MIN_EXPORT_SIZE"
                :max="MAX_EXPORT_SIZE"
                @input="handleWidthInput"
                @change="handleWidthInput"
              />
            </div>
            <div class="size-field">
              <span>{{ t('stamp.exportFormat.height') }} (px)</span>
              <input
                type="number"
                v-model.number="exportHeight"
                :min="MIN_EXPORT_SIZE"
                :max="MAX_EXPORT_SIZE"
                @input="handleHeightInput"
                @change="handleHeightInput"
              />
            </div>
          </div>
          <p class="size-hint">
            {{ t('stamp.exportFormat.sizeHint', { width: Math.round(defaultExportWidth) || 0, height: Math.round(defaultExportHeight) || 0 }) }}
          </p>
          <p class="size-hint">
            {{ t('stamp.exportFormat.sizeLimit', { min: MIN_EXPORT_SIZE, max: MAX_EXPORT_SIZE }) }}
          </p>
        </div>
      </div>
      <div class="dialog-buttons">
        <button @click="closeFormatDialog" class="cancel-button">{{ t('stamp.exportFormat.cancel') }}</button>
        <button @click="confirmExport" class="confirm-button">{{ t('stamp.exportFormat.export') }}</button>
      </div>
    </div>
  </div>

  <!-- 导出模板元信息弹窗 -->
  <div v-if="showTemplateMetaDialog" class="legal-dialog-overlay" @click.self="closeTemplateMetaDialog">
    <div class="legal-dialog">
      <h3>{{ t('homepage.canvas.exportTemplate') }}</h3>
      <div class="legal-content">
        <div class="meta-field">
          <label>{{ t('stamp.templateMeta.titlePrompt') }}</label>
          <input
            v-model="templateTitle"
            type="text"
            class="meta-input"
            :placeholder="t('stamp.templateMeta.titlePrompt')"
          />
        </div>
        <div class="meta-field">
          <label>{{ t('stamp.templateMeta.categoryPrompt') }}</label>
          <input
            v-model="templateCategories"
            type="text"
            class="meta-input"
            :placeholder="t('stamp.templateMeta.categoryPrompt')"
          />
        </div>
      </div>
      <div class="dialog-buttons">
        <button @click="closeTemplateMetaDialog" class="cancel-button">
          {{ t('stamp.exportFormat.cancel') }}
        </button>
        <button @click="confirmSaveTemplate" class="confirm-button">
          {{ t('stamp.exportFormat.export') }}
        </button>
      </div>
    </div>
  </div>

  <!-- 主内容区域：三栏布局（可复用） -->
  <div class="main-workspace">
    <!-- 顶部快速工具栏 -->
    <div class="top-toolbar" v-if="isDrawStampUtilsReady">
      <div class="toolbar-center">
        <button class="toolbar-btn" type="button" @click="toolbarAddCompany">
          <span class="toolbar-icon">文</span>
          <span class="toolbar-label">{{ t('elementList.buttons.addCompany') }}</span>
        </button>
        <button class="toolbar-btn" type="button" @click="toolbarAddStampType">
          <span class="toolbar-icon">章</span>
          <span class="toolbar-label">{{ t('elementList.buttons.addStampType') }}</span>
        </button>
        <button class="toolbar-btn" type="button" @click="toolbarAddInnerCircle">
          <span class="toolbar-icon">◎</span>
          <span class="toolbar-label">{{ t('elementList.buttons.addInnerCircle') }}</span>
        </button>
        <button class="toolbar-btn" type="button" @click="toolbarAddImage">
          <span class="toolbar-icon">🖼️</span>
          <span class="toolbar-label">{{ t('elementList.buttons.addImage') }}</span>
        </button>
        <button class="toolbar-btn" type="button" @click="toolbarAddSvg">
          <span class="toolbar-icon">SVG</span>
          <span class="toolbar-label">{{ t('elementList.buttons.uploadSvg') }}</span>
        </button>
        <button class="toolbar-btn" type="button" @click="toolbarAddHorizontalLine">
          <span class="toolbar-icon">─</span>
          <span class="toolbar-label">{{ t('elementList.buttons.addHorizontalLine') }}</span>
        </button>
        <button class="toolbar-btn" type="button" @click="toolbarAddVerticalLine">
          <span class="toolbar-icon">│</span>
          <span class="toolbar-label">{{ t('elementList.buttons.addVerticalLine') }}</span>
        </button>
      </div>
    </div>

    <div class="stamp-draw-container">
<!-- 左侧：元素列表 -->
<ElementList
      v-if="isDrawStampUtilsReady"
      ref="elementListRef"
      :drawStampUtils="drawStampUtils"
      @selectElement="handleSelectElement"
      @update-config="handleElementListUpdate"
      @refresh="handleElementListRefresh"
    />
    <div v-else class="side-panel-loading">
      <div class="loading-spinner"></div>
      <span>{{ t('common.loading') }}</span>
    </div>

    <!-- 中间：Canvas 绘制区域 -->
    <div class="canvas-area">
      <div class="canvas-header">
        <div class="canvas-tabs">
          <div class="canvas-tab active">
            <span>Canvas #0</span>
          </div>
        </div>
      </div>
      <div class="canvas-wrapper">
        <canvas ref="stampCanvas" width="600" height="600"></canvas>
      </div>
      <div class="canvas-footer">
        <input
          ref="templateFileInput"
          type="file"
          accept=".json"
          style="display: none"
          @change="loadTemplateFile"
        />
        <button class="canvas-action-btn" @click="triggerTemplateFileLoad" :title="t('homepage.canvas.importTemplate')">
          <span>📥</span>
        </button>
        <button class="canvas-action-btn" @click="saveCurrentAsTemplate" :title="t('homepage.canvas.exportTemplate')">
          <span>📤</span>
        </button>
        <button class="canvas-action-btn" @click="resetStamp" :title="t('homepage.canvas.resetStamp')">
          <span>♻️</span>
        </button>
        <button
          class="canvas-action-btn"
          @click="saveStampAsPNG"
          :title="t('homepage.canvas.download')"
        >
          <span>💾</span>
        </button>
      </div>
    </div>

    <!-- 右侧：属性编辑器 -->
    <PropertiesPanel
      v-if="isDrawStampUtilsReady"
      ref="propertiesPanelRef"
      :drawStampUtils="drawStampUtils"
      :selectedElement="selectedElement"
      :elementType="selectedElementType"
      :elementIndex="selectedElementIndex"
      @updateDrawStamp="updateDrawStamp"
    />
    <div v-else class="right-panel-loading">
      <div class="loading-spinner"></div>
      <span>{{ t('common.loading') }}</span>
    </div>
    </div>
    
  </div>
  
  <!-- 26.4.26 模板组件👇 -->
  <SelfTemplate
    :defaultTemplates="defaultTemplates"
    :currentTemplateIndex="currentTemplateIndex"
    @load-template="loadSelectedTemplate"
    @save-template="saveCurrentAsTemplate"
    @updateTemplates="handleElementListUpdate"
  />
  <!-- 26.4.26 模板组件👆 -->

  <!-- 26.4.25 增加模板组件👇 -->
  <div class="template-bar">
    <div class="template-bar-header">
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
          :templates="defaultTemplates"
          :currentIndex="currentTemplateIndex"
          :drawStampUtils="drawStampUtils"
          @close="showTemplateDialog = false"
          @save="saveCurrentAsTemplate"
          @select="loadSelectedTemplate"
        />

        <button class="save-template-btn" @click="saveCurrentAsTemplate">
          <span>💾</span>
          导出模板
        </button>
      </div>
    </div>
    <div class="template-list-horizontal">
        <button class="toolbar-button" @click="showTemplateDialog = true">
          <span class="button-icon">📋</span>
          {{ t('stamp.template.open') }}
        </button>
    </div>
    
    <!-- 模板列表 -->
    <div class="template-category">
      <h4>{{ t('stamp.template.defaultTitle') }}</h4>
      <div class="template-grid">
        <div v-for="(template, index) in filteredTemplates" 
            :key="'default-' + index" 
            class="template-item"
            :class="{ 'active': currentTemplateIndex === (-1 - index) }"
              @click="onSelectTemplate(template)">
          <div class="template-preview">
            <img :src="template.preview" :alt="t('stamp.template.preview')" />
          </div>
          <div class="template-info">
            <span class="template-name">{{ template.name }}</span>
          </div>
        </div>
      </div>
    </div>
  </div>
  <!-- 26.4.25 增加模板组件👆 -->
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, computed, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { DrawStampUtils } from '../../DrawStampUtils'
import { getSystemFonts } from '../../utils/fontUtils'
import { IDrawStampConfig } from '../../DrawStampTypes'
import ElementList from './ElementList.vue'
import PropertiesPanel from './PropertiesPanel.vue'
import { useStampStore } from '../../stores/stampStore'
// 26.4.25 导入模板组件👇
import SelfTemplate from '../SelfTemplate.vue'
import stampTemplate1 from '../../assets/templates/stamp_template1.json'
import stampTemplate2 from '../../assets/templates/stamp_template2.json'
import EditorControls from '../../EditorControls.vue'
import TemplateDialog from '../TemplateDialog.vue'
import stampTemplate_self1 from '../../assets/templates/self/Lion_Circle.json'
import stampTemplate_self2 from '../../assets/templates/self/三角形印章-类型2.json'
import stampTemplate_self3 from '../../assets/templates/self/三角形印章.json'
import stampTemplate_self4 from '../../assets/templates/self/书法印章.json'
import stampTemplate_self5 from '../../assets/templates/self/作废印章.json'
import stampTemplate_self6 from '../../assets/templates/self/内圈菱形.json'
import stampTemplate_self7 from '../../assets/templates/self/出货印章.json'
import stampTemplate_self8 from '../../assets/templates/self/原型印章.json'
import stampTemplate_self9 from '../../assets/templates/self/受控印章.json'
import stampTemplate_self10 from '../../assets/templates/self/圆形印章-样式1.json'
import stampTemplate_self11 from '../../assets/templates/self/圣诞印章.json'
import stampTemplate_self12 from '../../assets/templates/self/带图原型印章.json'
import stampTemplate_self13 from '../../assets/templates/self/心形印章.json'
import stampTemplate_self14 from '../../assets/templates/self/指纹印章.json'
import stampTemplate_self15 from '../../assets/templates/self/指纹章.json'
import stampTemplate_self16 from '../../assets/templates/self/有机印章-圆形.json'
import stampTemplate_self17 from '../../assets/templates/self/有机印章-竖长.json'
import stampTemplate_self18 from '../../assets/templates/self/树叶圆形印章.json'
import stampTemplate_self19 from '../../assets/templates/self/检验日期.json'
import stampTemplate_self20 from '../../assets/templates/self/矩形印章.json'
import stampTemplate_self21 from '../../assets/templates/self/矩形竖向印章.json'
import stampTemplate_self22 from '../../assets/templates/self/矩形虚线印章.json'
import stampTemplate_self23 from '../../assets/templates/self/篆书印章.json'
import stampTemplate_self24 from '../../assets/templates/self/粗边框模板.json'
import stampTemplate_self25 from '../../assets/templates/self/菱形印章.json'
import stampTemplate_self26 from '../../assets/templates/self/菱形印章2.json'
// 26.4.25 导入模板组件👆

const props = defineProps<{
  /** 传入的印章模板配置，用于初始化或联动 */
  modelValue?: IDrawStampConfig | null
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: IDrawStampConfig): void
  (e: 'selectElement', payload: { id: string; type: string; index: number }): void
}>()

const { t } = useI18n()
const stampStore = useStampStore()

// 控制内部逻辑是否已就绪
const isDrawStampUtilsReady = ref(false)
const propertiesPanelRef = ref<InstanceType<typeof PropertiesPanel> | null>(null)
const elementListRef = ref<any | null>(null)

// 选中的元素
const selectedElement = ref<string>('')
const selectedElementType = ref<string>('')
const selectedElementIndex = ref<number>(-1)

// 处理元素选择（对外联动）
const handleSelectElement = (elementId: string, elementType: string, index: number) => {
  selectedElement.value = elementId
  selectedElementType.value = elementType
  selectedElementIndex.value = index
  emit('selectElement', { id: elementId, type: elementType, index })
}

// 处理元素列表配置更新
const handleElementListUpdate = () => {
  // 配置已通过 stampStore 更新，这里触发重新绘制
  drawStamp()
}

// 处理元素列表刷新
const handleElementListRefresh = () => {
  // 刷新绘制
  drawStamp()
}

// 顶部工具栏快速添加元素
const toolbarAddCompany = () => {
  elementListRef.value?.addCompanyItem?.()
}

const toolbarAddStampType = () => {
  elementListRef.value?.addStampTypeItem?.()
}

const toolbarAddInnerCircle = () => {
  elementListRef.value?.addInnerCircle?.()
}

const toolbarAddImage = () => {
  elementListRef.value?.addImage?.()
}

const toolbarAddSvg = () => {
  elementListRef.value?.triggerSvgUpload?.()
}

const toolbarAddHorizontalLine = () => {
  elementListRef.value?.addLine?.('horizontal')
}

const toolbarAddVerticalLine = () => {
  elementListRef.value?.addLine?.('vertical')
}

const stampCanvas = ref<any | null>(null)
const templateFileInput = ref<HTMLInputElement | null>(null)
const MM_PER_PIXEL = 10 // 毫米换算像素
const isDraggable = ref(false) // 是否开启拖动
const showFormatDialog = ref(false)
const selectedFormat = ref<'png' | 'jpeg' | 'svg'>('png')
const jpegQuality = ref(92)
const MIN_EXPORT_SIZE = 100
const MAX_EXPORT_SIZE = 4096
const defaultExportWidth = ref(0)
const defaultExportHeight = ref(0)
const exportWidth = ref(0)
const exportHeight = ref(0)
const selectedRatio = ref<'original' | 'square' | '4:3' | '16:9' | 'custom'>('original')

// 导出模板元信息弹窗状态
const showTemplateMetaDialog = ref(false)
const templateTitle = ref('')
const templateCategories = ref('')
const pendingTemplateConfig = ref<IDrawStampConfig | null>(null)

const exportFormats = computed(() => [
  { value: 'png' as const, name: 'PNG', icon: '🖼️', desc: t('stamp.exportFormat.pngDesc') },
  { value: 'jpeg' as const, name: 'JPEG', icon: '📷', desc: t('stamp.exportFormat.jpegDesc') },
  { value: 'svg' as const, name: 'SVG', icon: '📐', desc: t('stamp.exportFormat.svgDesc') }
])

const ratioOptions = computed(() => [
  { value: 'original' as const, label: t('stamp.exportFormat.ratioOriginal') },
  { value: 'square' as const, label: t('stamp.exportFormat.ratioSquare') },
  { value: '4:3' as const, label: '4 : 3' },
  { value: '16:9' as const, label: '16 : 9' },
  { value: 'custom' as const, label: t('stamp.exportFormat.ratioCustom') }
])

const getRatioValue = (ratio: 'original' | 'square' | '4:3' | '16:9'): number => {
  if (ratio === 'square') return 1
  if (ratio === '4:3') return 4 / 3
  if (ratio === '16:9') return 16 / 9
  const baseWidth = Math.max(defaultExportWidth.value || MIN_EXPORT_SIZE, MIN_EXPORT_SIZE)
  const baseHeight = Math.max(defaultExportHeight.value || MIN_EXPORT_SIZE, MIN_EXPORT_SIZE)
  return baseWidth / baseHeight
}

const clampExportSize = (value: number, fallback: number) => {
  if (!value || Number.isNaN(value)) return fallback
  return Math.min(Math.max(value, MIN_EXPORT_SIZE), MAX_EXPORT_SIZE)
}

const applyRatio = (ratio: 'original' | 'square' | '4:3' | '16:9' | 'custom') => {
  selectedRatio.value = ratio
  if (ratio === 'custom') {
    return
  }
  const baseWidth = clampExportSize(defaultExportWidth.value, MIN_EXPORT_SIZE)
  const ratioValue = getRatioValue(ratio)
  exportWidth.value = Math.round(baseWidth)
  exportHeight.value = Math.round(baseWidth / ratioValue)
  exportHeight.value = clampExportSize(exportHeight.value, MIN_EXPORT_SIZE)
}

const resetExportSize = () => {
  applyRatio('original')
}

const handleWidthInput = () => {
  const fallback = Math.round(defaultExportWidth.value) || MIN_EXPORT_SIZE
  exportWidth.value = clampExportSize(exportWidth.value, fallback)
  if (selectedRatio.value !== 'custom') {
    const ratioValue = getRatioValue(selectedRatio.value)
    exportHeight.value = Math.round(exportWidth.value / ratioValue)
    exportHeight.value = clampExportSize(exportHeight.value, Math.round(defaultExportHeight.value) || MIN_EXPORT_SIZE)
  }
}

const handleHeightInput = () => {
  const fallback = Math.round(defaultExportHeight.value) || MIN_EXPORT_SIZE
  exportHeight.value = clampExportSize(exportHeight.value, fallback)
  if (selectedRatio.value !== 'custom') {
    const ratioValue = getRatioValue(selectedRatio.value)
    exportWidth.value = Math.round(exportHeight.value * ratioValue)
    exportWidth.value = clampExportSize(exportWidth.value, Math.round(defaultExportWidth.value) || MIN_EXPORT_SIZE)
  }
}

// 绘制工具
let drawStampUtils: DrawStampUtils
// 标记当前是否为父组件驱动的配置同步，避免 v-model 循环更新
let isUpdatingFromParent = false

// 获取所有文字路径（公司名称、编码和印章类型）
let allTextPaths: any[] = []
let companyTextPaths: any[] = []
let codeTextPaths: any[] = []
let stampTypeTextPaths: any[] = []
let taxNumberTextPaths: any[] = []

// 初始化绘制印章参数
const initDrawStampUtils = () => {
  drawStampUtils = new DrawStampUtils(stampCanvas.value, MM_PER_PIXEL)

  // 如果父组件传入了模板配置，优先使用该配置初始化
  if (props.modelValue) {
    const initialConfig = JSON.parse(JSON.stringify(props.modelValue)) as IDrawStampConfig
    drawStampUtils.setDrawConfigs(initialConfig)
    stampStore.setConfig(initialConfig)
  } else {
    stampStore.setConfig(drawStampUtils.getDrawConfigs())
  }
}

const syncConfigToParent = () => {
  if (!drawStampUtils || isUpdatingFromParent) return
  const currentConfig = drawStampUtils.getDrawConfigs()
  emit('update:modelValue', currentConfig)
}

const drawStamp = (refreshSecurityPattern: boolean = false, refreshOld: boolean = false, refreshRoughEdge: boolean = false) => {
  // 使用 drawStampUtils 进行绘制
  drawStampUtils.refreshStamp(refreshSecurityPattern, refreshOld, refreshRoughEdge)

  // 确保拖动设置与当前状态一致
  drawStampUtils.setDraggable(isDraggable.value)
  stampStore.setConfig(drawStampUtils.getDrawConfigs())
  syncConfigToParent()

  // 更新文字路径
  companyTextPaths = drawStampUtils.drawCompanyUtils.getTextPaths()
  codeTextPaths = drawStampUtils.drawCodeUtils.getTextPaths()
  stampTypeTextPaths = drawStampUtils.drawStampTypeUtils.getTextPaths()
  taxNumberTextPaths = drawStampUtils.drawTaxNumberUtils.getTextPaths()
  allTextPaths = [...companyTextPaths, ...codeTextPaths, ...stampTypeTextPaths, ...taxNumberTextPaths]
}

// 触发文件选择
const triggerTemplateFileLoad = () => {
  templateFileInput.value?.click()
}

// 加载模板文件
const loadTemplateFile = async (event: Event) => {
  const inputEl = event.target as HTMLInputElement
  if (!inputEl.files?.length || !drawStampUtils) return

  try {
    const file = inputEl.files[0]
    const text = await file.text()
    const config = JSON.parse(text) as IDrawStampConfig

    // 设置新的配置
    const newConfig = JSON.parse(JSON.stringify(config)) as IDrawStampConfig
    newConfig.ruler.showRuler = true
    newConfig.ruler.showFullRuler = true
    newConfig.ruler.showSideRuler = true
    newConfig.ruler.showCrossLine = true
    newConfig.ruler.showCurrentPositionText = true
    newConfig.ruler.showDashLine = true

    if (config.company) {
      newConfig.company.startAngle = config.company.startAngle
      newConfig.company.rotateDirection = config.company.rotateDirection
    }

    if (!newConfig.svgList) {
      newConfig.svgList = []
    }

    drawStampUtils.setDrawConfigs(newConfig)
    stampStore.setConfig(newConfig)
    syncConfigToParent()
    drawStamp()

    // 更新编辑器控件
    await nextTick()
    propertiesPanelRef.value?.restoreDrawConfigs()
  } catch (error) {
    console.error(t('errors.loadTemplateFailed') + ':', error)
    alert(t('errors.loadTemplateFailed'))
  } finally {
    // 清除文件选择，以便可以再次选择同一个文件
    inputEl.value = ''
  }
}

// 保存图片（本地下载，无后端限制）
const saveStampAsPNG = () => {
  if (!drawStampUtils) return
  const baseSize = drawStampUtils.getExportBaseSize()
  defaultExportWidth.value = Math.round(baseSize.width)
  defaultExportHeight.value = Math.round(baseSize.height)
  resetExportSize()
  selectedFormat.value = 'png'
  jpegQuality.value = 92

  showFormatDialog.value = true
}

const closeFormatDialog = () => {
  showFormatDialog.value = false
}

const confirmExport = async () => {
  closeFormatDialog()

  if (!drawStampUtils) return
  const width = clampExportSize(exportWidth.value, Math.round(defaultExportWidth.value) || MIN_EXPORT_SIZE)
  const height = clampExportSize(exportHeight.value, Math.round(defaultExportHeight.value) || MIN_EXPORT_SIZE)
  const quality = selectedFormat.value === 'jpeg' ? jpegQuality.value / 100 : 0.92

  // 执行下载
  drawStampUtils.saveStampAsPNG(selectedFormat.value, quality, Math.round(width), Math.round(height))
}

const resetStamp = () => {
  if (!drawStampUtils) return
  const blankConfig = JSON.parse(JSON.stringify(drawStampUtils.getDrawConfigs())) as IDrawStampConfig
  blankConfig.companyList = []
  blankConfig.company.companyName = ''
  blankConfig.stampTypeList = []
  blankConfig.stampCode.code = ''
  blankConfig.stampCodeList = []
  blankConfig.taxNumber.code = ''
  blankConfig.imageList = []
  blankConfig.lineList = []
  blankConfig.innerCircleList = []
  blankConfig.svgList = []
  blankConfig.drawStar.drawStar = false
  blankConfig.drawStar.starPositionX = 0
  blankConfig.company.shape = 'ellipse'
  if (blankConfig.companyList) {
    blankConfig.companyList.forEach(company => company.shape = 'ellipse')
  }
  blankConfig.securityPattern.openSecurityPattern = false
  blankConfig.roughEdge.drawRoughEdge = false
  blankConfig.agingEffect.applyAging = false
  blankConfig.agingEffect.agingEffectParams = []
  blankConfig.openManualAging = false
  blankConfig.width = 40
  blankConfig.height = 40

  drawStampUtils.setDrawConfigs(blankConfig)
  stampStore.setConfig(blankConfig)
  syncConfigToParent()
  selectedElement.value = ''
  selectedElementType.value = ''
  selectedElementIndex.value = -1
  drawStamp()
  handleSelectElement('basic-settings', 'basic', 0)
}

// 清理未启用的效果数组，减小模板文件大小
const cleanConfigForTemplate = (config: IDrawStampConfig): IDrawStampConfig => {
  const cleanedConfig = JSON.parse(JSON.stringify(config)) as IDrawStampConfig

  // 如果做旧效果未开启，删除做旧参数数组
  if (cleanedConfig.agingEffect && !cleanedConfig.agingEffect.applyAging) {
    (cleanedConfig.agingEffect as any).agingEffectParams = undefined
  }

  // 如果毛边效果未开启，删除毛边参数数组
  if (cleanedConfig.roughEdge && !cleanedConfig.roughEdge.drawRoughEdge) {
    (cleanedConfig.roughEdge as any).roughEdgeParams = undefined
  }

  // 如果防伪纹路未开启，删除防伪纹路参数数组
  if (cleanedConfig.securityPattern && !cleanedConfig.securityPattern.openSecurityPattern) {
    (cleanedConfig.securityPattern as any).securityPatternParams = undefined
  }

  return cleanedConfig
}

// 导出当前设置为模板（弹出元信息对话框）
const saveCurrentAsTemplate = () => {
  if (!drawStampUtils) return

  const currentConfig = drawStampUtils.getDrawConfigs()
  // 清理未启用的效果数组
  const cleanedConfig = cleanConfigForTemplate(currentConfig)

  // 预填标题
  const defaultTitle =
    cleanedConfig.title ||
    cleanedConfig.stampType?.stampType ||
    cleanedConfig.company?.companyName ||
    ''
  templateTitle.value = defaultTitle

  // 预填分类（多个分类使用空格分隔）
  const defaultCategories = Array.isArray(cleanedConfig.categories)
    ? cleanedConfig.categories.join(' ')
    : cleanedConfig.category || ''
  templateCategories.value = defaultCategories

  pendingTemplateConfig.value = cleanedConfig
  showTemplateMetaDialog.value = true
}

const closeTemplateMetaDialog = () => {
  showTemplateMetaDialog.value = false
  pendingTemplateConfig.value = null
}

const confirmSaveTemplate = () => {
  if (!pendingTemplateConfig.value) {
    closeTemplateMetaDialog()
    return
  }

  const config = pendingTemplateConfig.value

  const title = templateTitle.value.trim()
  if (title) {
    config.title = title
  }

  const categoriesInput = templateCategories.value.trim()
  if (categoriesInput) {
    const parts = categoriesInput.split(/\s+/).filter(Boolean)
    if (parts.length > 0) {
      config.category = parts[0]
      config.categories = parts
    }
  }

  // 使用紧凑格式（无缩进和换行）来减小文件大小，并排除 undefined 字段
  const jsonStr = JSON.stringify(config, (_key, value) => {
    // JSON.stringify 会自动排除 undefined 值，所以直接返回 value 即可
    return value
  })
  const blob = new Blob([jsonStr], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  const safeTitle = (config.title && config.title.trim()) || 'stamp_template'
  // 将中文标题中的空格替换为下划线，避免文件名问题
  const fileName = `${safeTitle.replace(/\s+/g, '_')}.json`
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)

  closeTemplateMetaDialog()
}

// 更新印章绘制，从 PropertiesPanel 组件中调用
const updateDrawStamp = (newConfig: IDrawStampConfig, refreshSecurityPattern: boolean, refreshOld: boolean, refreshRoughEdge: boolean) => {
  drawStampUtils.setDrawConfigs(newConfig)
  drawStampUtils.refreshStamp(refreshSecurityPattern, refreshOld, refreshRoughEdge)
  stampStore.setConfig(newConfig)
  syncConfigToParent()
}

// 修改字体预览更新函数
const updateFontPreview = (event: Event) => {
  const element = event.target as HTMLElement
  const fontFamily = element.tagName === 'SELECT'
    ? (element as HTMLSelectElement).value
    : (element as HTMLInputElement).value

  element.style.setProperty('--current-font', fontFamily)

  // 如果是 select 变化，同步更新 input
  if (element.tagName === 'SELECT') {
    const inputEl = element.parentElement?.querySelector('.font-input') as HTMLInputElement
    if (inputEl) {
      inputEl.value = fontFamily
      inputEl.style.setProperty('--current-font', fontFamily)
    }
  }

  // 如果 input 变化，同步更新 select
  if (element.tagName === 'INPUT') {
    const selectEl = element.parentElement?.querySelector('.font-select') as HTMLSelectElement
    if (selectEl) {
      selectEl.value = fontFamily
      selectEl.style.setProperty('--current-font', fontFamily)
    }
  }
}

// 添加鼠标移动检测
const handleMouseMove = (event: MouseEvent) => {
  if (!drawStampUtils?.canvas) return

  const rect = drawStampUtils.canvas.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top

  // 检查是否悬停在文字上
  let isOverText = false
  for (const textPath of allTextPaths) {
    if (x >= textPath.bounds.x &&
        x <= textPath.bounds.x + textPath.bounds.width &&
        y >= textPath.bounds.y &&
        y <= textPath.bounds.y + textPath.bounds.height) {
      isOverText = true
      drawStampUtils.canvas.style.cursor = 'pointer'
      return
    }
  }

  if (!isOverText) {
    drawStampUtils.canvas.style.cursor = 'default'
  }
}

// 添加点击事件处理
const handleCanvasClick = (event: MouseEvent) => {
  if (!drawStampUtils?.canvas) return

  const rect = drawStampUtils.canvas.getBoundingClientRect()
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top

  // 检查点击的文字
  for (const textPath of allTextPaths) {
    if (x >= textPath.bounds.x &&
        x <= textPath.bounds.x + textPath.bounds.width &&
        y >= textPath.bounds.y &&
        y <= textPath.bounds.y + textPath.bounds.height) {
      // 可以在这里添加点击文字的处理逻辑
      // 打印文字信息
      console.log('点击的文字:', textPath.text)
      console.log('文字路径:', textPath.path)
      console.log('文字边界:', textPath.bounds)
      console.log('文字类型:', textPath.type)

      // 根据文字类型处理点击
      
      /* 26.4.25 增加模板组件事件👇 */
      if (textPath.type === 'company') {
        const companyIndex = findCompanyIndexByText(textPath.text)
        if (companyIndex !== -1) {
          const editorControlsRef = editorControlsRef.value
          if (editorControlsRef) {
            editorControlsRef.scrollToCompanyText(companyIndex)
          }
        }
      } else if (textPath.type === 'code') {
        // 点击编码文字时，展开编码设置组
        const editorControlsRef = editorControlsRef.value
        if (editorControlsRef) {
          editorControlsRef.scrollToCode()
        }
      } else if (textPath.type === 'stampType') {
        // 点击印章类型文字时，展开印章类型设置组
        const stampTypeIndex = findStampTypeIndexByText(textPath.text)
        if (stampTypeIndex !== -1) {
          const editorControlsRef = editorControlsRef.value
          if (editorControlsRef) {
            editorControlsRef.scrollToStampType(stampTypeIndex)
          }
        }
      } else if (textPath.type === 'taxNumber') {
        // 点击税号文字时，展开税号设置组
        const editorControlsRef = editorControlsRef.value
        if (editorControlsRef) {
          editorControlsRef.scrollToTaxNumber()
        }
      }
      /* 26.4.25 增加模板组件事件👆 */

      return
    }
  }
}

// 父组件如果更新了传入的模板配置，这里做一次同步
watch(
  () => props.modelValue,
  (newVal) => {
    if (!drawStampUtils || !newVal) return
    const cloned = JSON.parse(JSON.stringify(newVal)) as IDrawStampConfig
    isUpdatingFromParent = true
    try {
      drawStampUtils.setDrawConfigs(cloned)
      stampStore.setConfig(cloned)
      // 这里仅刷新画面，但不会通过 syncConfigToParent 再次向父组件回推，避免递归
      drawStamp(false, false, false)
    } finally {
      isUpdatingFromParent = false
    }
  }
)

// 在组件挂载时初始化
onMounted(async () => {
  initDrawStampUtils()
  await getSystemFonts()

  // 设置初始拖动状态
  drawStampUtils.setDraggable(isDraggable.value)
  if (stampCanvas.value) {
    stampCanvas.value.style.cursor = isDraggable.value ? 'move' : 'default'
  }

  drawStamp()
  // 初始化所有字体选择器的预览
  document.querySelectorAll('.font-select, .font-input').forEach((element) => {
    if (element instanceof HTMLElement) {
      updateFontPreview({ target: element } as unknown as Event)
    }
  })
  isDrawStampUtilsReady.value = true

  // 默认选中基础设置
  await nextTick()
  handleSelectElement('basic-settings', 'basic', 0)

  window.addEventListener('mousemove', handleMouseMove)
  drawStampUtils?.canvas?.addEventListener('click', handleCanvasClick)

  
  /* 26.4.25 增加模板组件事件👇 */
  // 加载模板列表，这里是预览的模板列表
  loadTemplatesFromStorage(defaultTemplates)
  /* 26.4.25 增加模板组件事件👆 */

})

// 在组件卸载时移除事件监听
onUnmounted(() => {
  window.removeEventListener('mousemove', handleMouseMove)
  drawStampUtils?.canvas?.removeEventListener('click', handleCanvasClick)
})


/* 26.4.25 增加模板组件事件👇 */
// 添加模板弹窗控制
const showTemplateDialog = ref(false)
// 添加模板相关的类型定义
interface Template {
  name: string;
  preview: string;
  config: IDrawStampConfig;
}
// 添加默认模板的类型定义和数据
const defaultTemplates: Template[] = [
  {
    name: '印章1',
    preview: '',
    config: stampTemplate1 as IDrawStampConfig
  },{
    name: '印章2',
    preview: '',
    config: stampTemplate2 as IDrawStampConfig
  }
  ,{
    name: '自用印章1',
    preview: '',
    config: stampTemplate_self1 as IDrawStampConfig
  },{
    name: '自用印章2',
    preview: '',
    config: stampTemplate_self2 as IDrawStampConfig
  },{
    name: '自用印章3',
    preview: '',
    config: stampTemplate_self3 as IDrawStampConfig
  },{
    name: '自用印章4',
    preview: '',
    config: stampTemplate_self4 as IDrawStampConfig
  },{
    name: '自用印章5',
    preview: '',
    config: stampTemplate_self5 as IDrawStampConfig
  },{
    name: '自用印章6',
    preview: '',
    config: stampTemplate_self6 as IDrawStampConfig
  },{
    name: '自用印章7',
    preview: '',
    config: stampTemplate_self7 as IDrawStampConfig
  },{
    name: '自用印章8',
    preview: '',
    config: stampTemplate_self8 as IDrawStampConfig
  },{
    name: '自用印章9',
    preview: '',
    config: stampTemplate_self9 as IDrawStampConfig
  },{
    name: '自用印章10',
    preview: '',
    config: stampTemplate_self10 as IDrawStampConfig
  },{
    name: '自用印章11',
    preview: '',
    config: stampTemplate_self11 as IDrawStampConfig
  },{
    name: '自用印章12',
    preview: '',
    config: stampTemplate_self12 as IDrawStampConfig
  },{
    name: '自用印章13',
    preview: '',
    config: stampTemplate_self13 as IDrawStampConfig
  },{
    name: '自用印章14',
    preview: '',
    config: stampTemplate_self14 as IDrawStampConfig
  },{
    name: '自用印章15',
    preview: '',
    config: stampTemplate_self15 as IDrawStampConfig
  },{
    name: '自用印章16',
    preview: '',
    config: stampTemplate_self16 as IDrawStampConfig
  },{
    name: '自用印章17',
    preview: '',
    config: stampTemplate_self17 as IDrawStampConfig
  },{
    name: '自用印章18',
    preview: '',
    config: stampTemplate_self18 as IDrawStampConfig
  },{
    name: '自用印章19',
    preview: '',
    config: stampTemplate_self19 as IDrawStampConfig
  },{
    name: '自用印章20',
    preview: '',
    config: stampTemplate_self20 as IDrawStampConfig
  },{
    name: '自用印章21',
    preview: '',
    config: stampTemplate_self21 as IDrawStampConfig
  },{
    name: '自用印章22',
    preview: '',
    config: stampTemplate_self22 as IDrawStampConfig
  },{
    name: '自用印章23',
    preview: '',
    config: stampTemplate_self23 as IDrawStampConfig
  },{
    name: '自用印章24',
    preview: '',
    config: stampTemplate_self24 as IDrawStampConfig
  },{
    name: '自用印章25',
    preview: '',
    config: stampTemplate_self25 as IDrawStampConfig
  },{
    name: '自用印章26',
    preview: '',
    config: stampTemplate_self26 as IDrawStampConfig
  }
]
// 添加模板相关的响应式数据
const currentTemplateIndex = ref(-1)

const editorControlsRef = ref<InstanceType<typeof EditorControls> | null>(null)
// 加载模板，从模板弹窗选中模板，需要将模板的值设置到左边设置里面
const loadSelectedTemplate = (template: Template) => {
  try {
    isDrawStampUtilsReady.value = false
    // 绘制印章
    drawStampUtils = new DrawStampUtils(stampCanvas.value, MM_PER_PIXEL)
    drawStamp()
    // 初始化所有字体选择器的预览
    document.querySelectorAll('.font-select, .font-input').forEach((element) => {
      if (element instanceof HTMLElement) {
        updateFontPreview({ target: element } as unknown as Event);
      }
    });
    isDrawStampUtilsReady.value = true
    window.addEventListener('mousemove', handleMouseMove)
    drawStampUtils?.canvas?.addEventListener('click', handleCanvasClick)

    // 将选中的config进行设置
    const newConfig = JSON.parse(JSON.stringify(template.config)) as IDrawStampConfig
    newConfig.ruler.showRuler = true
    newConfig.ruler.showFullRuler = true
    newConfig.ruler.showSideRuler = true
    newConfig.ruler.showCrossLine = true
    newConfig.ruler.showCurrentPositionText = true
    newConfig.ruler.showDashLine = true
    newConfig.company.startAngle = template.config.company.startAngle
    newConfig.company.rotateDirection = template.config.company.rotateDirection

    drawStampUtils.setDrawConfigs(newConfig)
    drawStamp()
    // drawStampUtils.refreshStamp()
    setTimeout(() => {
      isDrawStampUtilsReady.value = true
      console.log("refresh editor controls")
      editorControlsRef.value?.restoreDrawConfigs()
    }, 100)

    // 更新当前选中的模板索引（使用负数表示默认模板）
    currentTemplateIndex.value = -1 - defaultTemplates.findIndex(t => t === template)
  } catch (error) {
    console.error('加载默认模板失败:', error)
    alert('加载默认模板失败')
  }
}
// 查找文字对应的公司索引
const findCompanyIndexByText = (text: string) => {
  return drawStampUtils.getDrawConfigs().companyList.findIndex(
    company => company.companyName.includes(text)
  )
}
// 从本地存储加载模板列表
const loadTemplatesFromStorage = (templateList: Template[]) => {
  console.info(templateList.length)
  // 生成默认模板的预览图
  templateList.forEach(async (template) => {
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
  })
}
const onSelectTemplate = (template: Template) => {
  loadSelectedTemplate(template)
}
// 增加搜索框事件
const templateSearchKeyword = ref('')
const filteredTemplates = computed(() => {
  if (!templateSearchKeyword.value.trim()) {
    // 无搜索词时返回全部模板
    return defaultTemplates
  }
  const keyword = templateSearchKeyword.value.trim().toLowerCase()
  // 匹配模板名称（忽略大小写）
  return defaultTemplates.filter(template => 
    template.name.toLowerCase().includes(keyword)
  )
})
/* 26.4.25 增加模板组件事件👆 */

</script>

<style scoped>
/* 主工作区：三栏布局 */
.main-workspace {
  display: flex;
  flex-direction: column;
  background: white;
  border-radius: 12px;
  margin-top: 2rem;
  min-height: 600px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.top-toolbar {
  padding: 8px 16px;
  border-bottom: 1px solid #e0e0e0;
  background: #f8f9fa;
  display: flex;
  justify-content: center;
}

.toolbar-center {
  display: flex;
  gap: 12px;
}

.toolbar-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 10px;
  border-radius: 999px;
  border: 1px solid #d0d7de;
  background: #ffffff;
  cursor: pointer;
  font-size: 13px;
  color: #374151;
  transition: all 0.2s ease;
}

.toolbar-btn:hover {
  background: #e6f7ff;
  border-color: #1890ff;
}

.toolbar-icon {
  font-size: 14px;
}

.toolbar-label {
  white-space: nowrap;
}

/* Canvas 区域 */
.canvas-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  overflow: hidden;
}

.canvas-header {
  padding: 8px 16px;
  border-bottom: 1px solid #e0e0e0;
  background: #fafafa;
  flex-shrink: 0;
}

.canvas-tabs {
  display: flex;
  gap: 8px;
}

.canvas-tab {
  padding: 6px 12px;
  background: transparent;
  border: none;
  border-bottom: 2px solid transparent;
  cursor: pointer;
  font-size: 13px;
  color: #666;
  transition: all 0.2s;
}

.canvas-tab.active {
  color: #1890ff;
  border-bottom-color: #1890ff;
}

.canvas-wrapper {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    linear-gradient(45deg, #f0f0f0 25%, transparent 25%),
    linear-gradient(-45deg, #f0f0f0 25%, transparent 25%),
    linear-gradient(45deg, transparent 75%, #f0f0f0 75%),
    linear-gradient(-45deg, transparent 75%, #f0f0f0 75%);
  background-size: 20px 20px;
  background-position: 0 0, 0 10px, 10px -10px, -10px 0px;
}

.canvas-footer {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 12px;
  border-top: 1px solid #e0e0e0;
  background: #fafafa;
  flex-shrink: 0;
}

.canvas-action-btn {
  width: 44px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid #e0e0e0;
  background: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  transition: all 0.2s;
}

.canvas-action-btn:hover {
  background: #e6f7ff;
  border-color: #1890ff;
  transform: scale(1.1);
}

.save-count-small {
  font-size: 12px;
}

.meta-field {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin-bottom: 12px;
}

.meta-input {
  padding: 6px 10px;
  border: 1px solid #d1d5db;
  border-radius: 6px;
  font-size: 13px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.meta-input:focus {
  border-color: #3b82f6;
  box-shadow: 0 0 0 2px rgba(59, 130, 246, 0.15);
  outline: none;
}

/* 左右侧面板 loading 状态 */
.side-panel-loading,
.right-panel-loading {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 16px;
  color: #999;
  font-size: 13px;
}

.loading-spinner {
  width: 18px;
  height: 18px;
  border: 2px solid #e0e0e0;
  border-top-color: #1890ff;
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}

.stamp-draw-container {
  display: flex;
  flex-direction: row;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

.save-count-small {
  font-size: 12px;
}

@media (max-width: 768px) {
  .main-workspace {
    flex-direction: column;
    min-height: auto;
  }

  .canvas-area {
    min-height: 400px;
  }

}
/* 26.4.25 增加模板组件样式👇 */

/* 模板头 */
.template-bar {
    background: #fff;
    border-top: 2px solid #e0e0e0;
    padding: 20px;
    flex-shrink: 0;
    box-shadow: 0 -2px 12px #00000014;
    display: flex;
    flex-direction: column;
}
.template-bar-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    padding-bottom: 12px;
    border-bottom: 1px solid #e0e0e0;
}
.template-bar-actions {
    display: flex;
    gap: 12px;
    align-items: center;
}
.template-search-input {
    width: 220px;
    padding: 6px 10px;
    border-radius: 999px;
    border: 1px solid #d1d5db;
    font-size: 13px;
    outline: none;
    transition: all .2s ease;
}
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

/* 模板列表 */
.template-list-horizontal{
    display: grid;
    gap: 16px;
    overflow-x: auto;
    overflow-y: hidden;
    padding: 8px 0;
    scrollbar-width: thin;
    scrollbar-color: #d0d0d0 #f5f5f5;
    grid-template-columns: repeat(auto-fill,minmax(200px,1fr));
}

.template-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 16px;
  padding: 16px;
  height: 400px;
  overflow-y: auto;
}
.template-item {
  border: 1px solid #eee;
  border-radius: 8px;
  padding: 12px;
  cursor: pointer;
  transition: all 0.3s;
}

.template-item:hover {
  border-color: #1890ff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.template-item.active {
  border-color: #1890ff;
  background-color: #e6f7ff;
}

.template-preview {
  width: 100%;
  aspect-ratio: 1;
  margin-bottom: 8px;
}
.template-preview img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

/* 26.4.25 增加模板组件样式👆 */
</style>


