import './assets/main.css'

import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import VChart, { THEME_KEY } from "vue-echarts";
import * as echarts from 'echarts/core';
// 引入柱状图图表，图表后缀都为 Chart
import { BarChart, LineChart } from 'echarts/charts';
// 引入标题，提示框，直角坐标系，数据集，内置数据转换器组件，组件后缀都为 Component
import {
  TitleComponent,
  TooltipComponent,
  GridComponent,
  LegendComponent,
  DataZoomComponent,
  DatasetComponent,
  TransformComponent,
  ToolboxComponent
} from 'echarts/components';
// 标签自动布局、全局过渡动画等特性
import { LabelLayout, UniversalTransition } from 'echarts/features';
// 引入 Canvas 渲染器，注意引入 CanvasRenderer 或者 SVGRenderer 是必须的一步
import { CanvasRenderer } from 'echarts/renderers';
// 注册必须的组件
echarts.use([
  TitleComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  GridComponent,
  DatasetComponent,
  TransformComponent,
  ToolboxComponent,
  BarChart,
  LineChart,
  LabelLayout,
  UniversalTransition,
  CanvasRenderer
]);

import {
  // create naive ui
  create,
  // component
  NButton,
  NInput,
  NConfigProvider,
  NFlex,
  NIcon,
  NSlider
} from 'naive-ui'

import { protobuf } from "protobufjs"

const app = createApp(App)
app.component('v-chart', VChart)
const naive = create({
  components: [NSlider, NButton, NInput, NConfigProvider, NFlex, NIcon]
})
app.use(naive)

app.use(router)
app.mount('#app')
