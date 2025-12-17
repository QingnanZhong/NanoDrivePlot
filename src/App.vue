<template>
  <!-- 全屏容器：深色背景，无衬线字体 -->
  <div class="h-screen w-full bg-[#0f172a] text-slate-200 flex overflow-hidden font-sans selection:bg-cyan-500/30">
    
    <!-- 1. 侧边导航栏 -->
    <aside class="w-20 bg-[#1e293b] border-r border-slate-700 flex flex-col items-center py-6 gap-6 z-30 flex-shrink-0 shadow-2xl">
      <!-- Logo -->
      <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-cyan-500/20 mb-4">
        E
      </div>

      <!-- 导航按钮：Dashboard -->
      <button 
        @click="currentView = 'dashboard'"
        :class="['p-3 rounded-2xl transition-all duration-300 group relative', currentView === 'dashboard' ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/40' : 'text-slate-400 hover:bg-slate-800 hover:text-white']"
      >
        <n-icon size="24"><ActivityIcon /></n-icon>
        <span class="absolute left-full ml-4 px-2 py-1 bg-slate-800 text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-slate-700 pointer-events-none z-50 shadow-xl">Dashboard</span>
      </button>

      <!-- 导航按钮：Settings -->
      <button 
        @click="currentView = 'settings'"
        :class="['p-3 rounded-2xl transition-all duration-300 group relative', currentView === 'settings' ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/40' : 'text-slate-400 hover:bg-slate-800 hover:text-white']"
      >
        <n-icon size="24"><SettingsIcon /></n-icon>
        <span class="absolute left-full ml-4 px-2 py-1 bg-slate-800 text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap border border-slate-700 pointer-events-none z-50 shadow-xl">Settings</span>
      </button>

      <!-- 底部退出按钮 -->
      <div class="mt-auto">
        <button class="p-3 text-slate-500 hover:text-slate-300 transition-colors">
          <n-icon size="24"><LogoutIcon /></n-icon>
        </button>
      </div>
    </aside>

    <!-- 主体内容区 -->
    <div class="flex-1 flex flex-col min-w-0 bg-gradient-to-br from-[#0f172a] to-[#131728]" @mouseup="endDrag" @mouseleave="endDrag" @mousemove="onDrag" @touchend="endDrag" @touchmove="onDrag">
      
      <!-- 顶部 Header -->
      <header class="h-16 border-b border-slate-700/50 bg-[#0f172a]/50 backdrop-blur-sm flex items-center justify-between px-8 flex-shrink-0 z-20">
        <div class="flex items-center gap-3">
          <h2 class="text-xl font-semibold tracking-wide text-white">
            {{ currentView === 'dashboard' ? 'Control Dashboard' : 'System Parameters' }}
          </h2>
          <span v-if="loading" class="text-xs text-yellow-500 animate-pulse font-mono">Connecting...</span>
        </div>
        
        <!-- 全局状态指示器 -->
        <div class="flex items-center gap-4">
           
           <!-- 性能监控栏 (Performance Monitor) -->
           <div v-if="connectBtnText === 'Disconnect'" class="flex items-center gap-3 px-3 py-1.5 rounded-full border border-slate-700/50 bg-slate-800/50 backdrop-blur-md font-mono text-xs transition-colors animate-fade-in">
              <span class="text-slate-400">Δt: <span :class="perfStats.avgLatency > 20 ? 'text-yellow-400 font-bold' : 'text-emerald-400'">{{ perfStats.avgLatency }}ms</span></span>
              
              <span class="w-px h-3 bg-slate-600"></span>
              
              <span class="text-slate-400">Freq: <span class="text-cyan-400">{{ perfStats.avgFreq }}Hz</span></span>
           </div>

           <!-- IP 显示 -->
           <div class="flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-700/50 bg-slate-800/50 backdrop-blur-md">
              <div :class="['w-2 h-2 rounded-full shadow-[0_0_8px_currentColor]', connectBtnText === 'Disconnect' ? 'bg-emerald-500 text-emerald-500' : 'bg-red-500 text-red-500']"></div>
              <span class="text-xs font-mono text-slate-300">{{ ipAddr }}</span>
           </div>
           
           <!-- 用户头像 -->
           <div class="w-8 h-8 rounded-full bg-slate-700 border border-slate-600 flex items-center justify-center">
             <n-icon size="16" class="text-slate-400"><UserIcon /></n-icon>
           </div>
        </div>
      </header>

      <!-- 内容视窗 -->
      <main class="flex-1 relative overflow-hidden p-6 scroll-smooth">
        
        <!-- === VIEW 1: Dashboard (仪表盘模式) === -->
        <div v-show="currentView === 'dashboard'" class="h-full flex flex-col gap-4 animate-fade-in">
          
          <!-- 1. 顶部状态卡片 (直接使用 telemetry) -->
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4 flex-shrink-0 h-32">
             
             <!-- Voltage -->
             <div class="bg-[#1e293b]/60 border border-slate-700/50 p-4 rounded-2xl flex items-center gap-4 relative overflow-hidden group hover:border-purple-500/30 transition-colors shadow-lg">
                <div class="absolute inset-0 bg-gradient-to-r from-purple-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div class="p-3 bg-purple-500/20 rounded-xl text-purple-400">
                   <n-icon size="24"><FlashIcon /></n-icon>
                </div>
                <div>
                   <!-- [修改] 直接显示 telemetry.voltage -->
                   <div class="text-3xl font-mono font-bold text-white tracking-tighter">{{ telemetry.voltage.toFixed(1) }}<span class="text-xs text-slate-400 font-sans ml-1">V</span></div>
                   <div class="text-[10px] text-slate-500 font-bold tracking-widest uppercase mt-0.5">Bus Voltage</div>
                </div>
             </div>

             <!-- 动态速度仪表盘 (Speedometer) -->
             <div class="bg-[#1e293b]/60 border border-slate-700/50 rounded-2xl relative overflow-hidden group hover:border-emerald-500/30 transition-colors shadow-lg flex flex-col items-center justify-center py-2">
                <div class="relative w-48 h-24 overflow-hidden">
                   <!-- SVG 仪表盘 -->
                   <svg viewBox="0 0 200 100" class="w-full h-full">
                      <!-- 底层刻度 -->
                      <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="#334155" stroke-width="2" stroke-dasharray="2,4" />
                      <!-- 动态光弧 (随速度变化) -->
                      <path 
                         :d="speedGaugePath" 
                         fill="none" 
                         :stroke="telemetry.speed >= 0 ? '#10b981' : '#f59e0b'" 
                         stroke-width="6" 
                         stroke-linecap="round"
                         class="transition-all duration-0 ease-linear" 
                         style="filter: drop-shadow(0 0 4px rgba(16,185,129,0.3));"
                      />
                      <line x1="20" y1="100" x2="180" y2="100" stroke="#1e293b" stroke-width="1" />
                      <!-- 指针 (随速度旋转) -->
                      <g :transform="`rotate(${speedNeedleAngle} 100 100)`">
                         <path d="M 100 100 L 100 30" stroke="white" stroke-width="2" stroke-linecap="round" />
                         <circle cx="100" cy="100" r="4" fill="white" />
                      </g>
                   </svg>
                   <div class="absolute bottom-0 left-1/2 -translate-x-1/2 text-[10px] text-slate-500 font-mono translate-y-1">0</div>
                </div>
                <!-- 速度数值 -->
                <div class="flex flex-col items-center -mt-2 z-10">
                   <div class="text-2xl font-mono font-bold tracking-tighter tabular-nums" :class="telemetry.speed >= 0 ? 'text-emerald-400' : 'text-amber-400'">
                      {{ Math.round(telemetry.speed) }}<span class="text-xs text-slate-500 font-sans ml-1">RPM</span>
                   </div>
                   <div class="flex items-center gap-2 mt-0.5">
                      <div class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                      <div class="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Velocity</div>
                   </div>
                </div>
             </div>

             <!-- Position -->
             <div class="bg-[#1e293b]/60 border border-slate-700/50 p-4 rounded-2xl flex items-center gap-4 relative overflow-hidden group hover:border-cyan-500/30 transition-colors shadow-lg">
                <div class="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <div class="p-3 bg-cyan-500/20 rounded-xl text-cyan-400">
                   <n-icon size="24"><CompassIcon /></n-icon>
                </div>
                <div>
                   <div class="text-3xl font-mono font-bold text-white tracking-tighter">{{ telemetry.position.toFixed(2) }}<span class="text-xs text-slate-400 font-sans ml-1">Rad</span></div>
                   <div class="text-[10px] text-slate-500 font-bold tracking-widest uppercase mt-0.5">Position</div>
                </div>
             </div>
          </div>

          <!-- 2. 下半部分：控制面板 + 示波器 -->
          <div class="flex-1 flex gap-4 min-h-0">
             
             <!-- Left: 快速控制台 -->
             <div class="w-64 bg-[#1e293b]/80 border border-slate-700/50 rounded-2xl p-4 flex flex-col gap-4 shadow-xl backdrop-blur-sm transition-all">
                <div class="flex items-center gap-2 text-slate-400 text-[10px] font-bold uppercase tracking-wider pb-2 border-b border-slate-700/50">
                   <n-icon><GameConsoleIcon /></n-icon> Command
                </div>

                <!-- 融合版启停按钮 -->
                <button 
                   @click="sendCmd(isEnabled ? 'DISABLE' : 'ENABLE')" 
                   :class="['w-full py-3 rounded-xl font-bold text-base shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 group', 
                     isEnabled 
                       ? 'bg-red-500 hover:bg-red-400 text-white shadow-red-500/30 ring-2 ring-red-500/50' 
                       : 'bg-emerald-500 hover:bg-emerald-400 text-white shadow-emerald-500/30'
                   ]"
                >
                   <n-icon size="20" class="group-hover:scale-110 transition-transform">
                      <component :is="isEnabled ? StopIcon : PlayIcon" />
                   </n-icon>
                   <span>{{ isEnabled ? 'STOP SYSTEM' : 'START SYSTEM' }}</span>
                </button>

                <!-- 目标值设定区域 -->
                <div class="flex-1 flex flex-col gap-3 bg-[#0f172a]/50 p-3 rounded-xl border border-slate-700/30 relative">
                   
                   <!-- 模式切换 -->
                   <div class="bg-slate-900/50 p-0.5 rounded-lg flex border border-slate-700/50">
                      <button v-for="mode in ['Pos', 'Vel', 'Torque']" :key="mode" @click="changeMode(mode)" :class="['flex-1 py-1 text-[10px] font-bold rounded-md transition-all', controlMode === mode ? 'bg-cyan-600 text-white shadow' : 'text-slate-500 hover:text-slate-300']">{{ mode }}</button>
                   </div>

                   <div class="flex-1 flex flex-col justify-center items-center py-2 relative w-full">
                      <!-- MODE 1: 位置 (环形) -->
                      <div v-if="controlMode === 'Pos'" class="relative w-40 h-40 flex items-center justify-center select-none" ref="knobRef" @mousedown="startDrag" @touchstart="startDrag">
                         <svg viewBox="0 0 100 100" class="w-full h-full pointer-events-none z-10">
                            <circle cx="50" cy="50" r="44" stroke="#1e293b" stroke-width="6" fill="none" />
                            <defs><linearGradient id="posGradient" x1="0%" y1="0%" x2="100%" y2="0%"><stop offset="0%" stop-color="#06b6d4" /><stop offset="100%" stop-color="#3b82f6" /></linearGradient></defs>
                            <circle cx="50" cy="50" r="44" stroke="url(#posGradient)" stroke-width="6" fill="none" stroke-linecap="round" :stroke-dasharray="knobDashArray" :stroke-dashoffset="knobDashOffset" transform="rotate(-90 50 50)" :class="['transition-all ease-out', isDraggingKnob ? 'duration-0' : 'duration-300']"/>
                         </svg>
                         <div class="absolute w-full h-full rounded-full pointer-events-none z-20" :class="['transition-transform ease-out', isDraggingKnob ? 'duration-0' : 'duration-300']" :style="{ transform: `rotate(${knobRotationDeg}deg)` }">
                            <div class="w-4 h-4 bg-white rounded-full shadow-[0_0_10px_rgba(255,255,255,0.8)] absolute top-[3px] left-1/2 -translate-x-1/2 cursor-grab active:cursor-grabbing pointer-events-auto hover:scale-125 transition-transform border-2 border-slate-800"></div>
                         </div>
                         <div class="absolute flex flex-col items-center pointer-events-none z-0">
                            <span class="text-xl font-mono font-bold text-white tracking-tighter leading-none">{{ Math.round(targetValue || 0) }}<span class="text-xs text-slate-500 font-normal ml-0.5">°</span></span>
                            <div class="flex items-center gap-1 mt-1"><span class="text-[10px] text-cyan-500 font-bold bg-cyan-500/10 px-1.5 rounded">{{ ((targetValue || 0) / 360).toFixed(1) }} Revs</span></div>
                         </div>
                      </div>

                      <!-- MODE 2: 速度/力矩 (滑块) -->
                      <div v-else class="w-full px-1">
                         <n-config-provider :theme="theme">
                            <div class="relative w-full mb-5 flex flex-col items-center">
                               <n-input-number 
                                  v-model:value="targetValue" 
                                  :show-button="false" 
                                  class="font-mono text-4xl bg-transparent border-none custom-input-number text-center w-full p-0 leading-none" 
                                  placeholder="0" 
                               />
                               <div class="text-[10px] text-slate-500 text-center font-bold mt-1 uppercase tracking-widest border border-slate-700/50 px-2 py-0.5 rounded bg-slate-800/30">{{ controlMode === 'Vel' ? 'RPM' : 'Amps' }}</div>
                            </div>
                            <n-slider v-model:value="targetValue" :min="controlMode === 'Vel' ? -3000 : -20" :max="controlMode === 'Vel' ? 3000 : 20" :step="controlMode === 'Vel' ? 10 : 0.1" :tooltip="false" class="w-full" />
                            <div class="flex justify-between text-[10px] text-slate-600 mt-2 font-mono px-1"><span>{{ controlMode === 'Vel' ? '-3k' : '-20' }}</span><span class="text-slate-500">0</span><span>{{ controlMode === 'Vel' ? '+3k' : '+20' }}</span></div>
                         </n-config-provider>
                         <button @click="targetValue = 0" class="w-full mt-4 py-1.5 rounded-lg bg-slate-800 text-[10px] font-bold text-slate-400 hover:bg-slate-700 hover:text-white transition-colors border border-slate-700/50">ZERO</button>
                      </div>
                   </div>
                </div>

                <!-- 实时监测：三相电流 & 力矩 (Status Monitor) -->
                <div class="mt-auto flex flex-col gap-2">
                   <!-- Phase Currents -->
                   <div class="bg-[#0f172a]/80 border border-slate-700/50 rounded-xl p-3 flex flex-col gap-2">
                      <div class="flex items-center justify-between text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                         <span>Phase Currents</span>
                         <span class="text-cyan-500">Amps</span>
                      </div>
                      <div class="grid grid-cols-3 gap-1 text-center font-mono text-xs">
                         <!-- [修改] 直接显示 telemetry.phase_a -->
                         <div class="bg-slate-800/50 rounded py-1 border border-slate-700/30 text-amber-300">
                            A: {{ telemetry.phase_a.toFixed(1) }}
                         </div>
                         <div class="bg-slate-800/50 rounded py-1 border border-slate-700/30 text-emerald-300">
                            B: {{ telemetry.phase_b.toFixed(1) }}
                         </div>
                         <div class="bg-slate-800/50 rounded py-1 border border-slate-700/30 text-blue-300">
                            C: {{ telemetry.phase_c.toFixed(1) }}
                         </div>
                      </div>
                   </div>

                   <!-- Status / Alert -->
                   <div v-if="motorStatus.code === 0" class="flex items-center justify-between text-[10px] bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
                      <span class="text-emerald-400 font-bold tracking-wider">STATUS</span>
                      <span class="text-emerald-400 font-mono flex items-center gap-1.5">
                         <span class="relative flex h-1.5 w-1.5"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span><span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span></span>
                         NORMAL
                      </span>
                   </div>
                   <div v-else class="bg-red-500/10 border border-red-500/50 rounded-lg p-2.5 flex items-start gap-2.5 animate-pulse transition-all">
                      <div class="p-1 bg-red-500/20 rounded text-red-500 shrink-0 mt-0.5"><n-icon size="16"><WarningIcon /></n-icon></div>
                      <div class="overflow-hidden"><div class="text-[10px] text-red-400 font-bold uppercase tracking-wider mb-0.5">Alert</div><div class="text-xs text-red-200 font-mono leading-tight break-all">{{ motorStatus.msg }}</div></div>
                   </div>
                </div>
             </div>

             <!-- Right: 示波器 -->
             <div class="flex-1 bg-[#1e293b]/40 border border-slate-700/50 rounded-2xl flex flex-col shadow-inner backdrop-blur-sm relative overflow-hidden">
                <div class="px-4 py-2 flex items-center gap-4 border-b border-slate-700/30 bg-[#1e293b]/30 overflow-x-auto">
                   <div class="flex gap-2 shrink-0">
                      <!-- 5个通道按钮 -->
                      <button @click="toggleChannel('Speed')" :class="['px-2 py-1 rounded text-[10px] font-bold border transition-all', channelState['Speed'] ? 'bg-red-500/10 border-red-500/40 text-red-400' : 'bg-transparent border-slate-700 text-slate-600']">Speed</button>
                      <button @click="toggleChannel('Target')" :class="['px-2 py-1 rounded text-[10px] font-bold border transition-all', channelState['Target'] ? 'bg-purple-500/10 border-purple-500/40 text-purple-400' : 'bg-transparent border-slate-700 text-slate-600']">Target</button>
                      <button @click="toggleChannel('Ia')" :class="['px-2 py-1 rounded text-[10px] font-bold border transition-all', channelState['Ia'] ? 'bg-amber-500/10 border-amber-500/40 text-amber-400' : 'bg-transparent border-slate-700 text-slate-600']">Ia</button>
                      <button @click="toggleChannel('Ib')" :class="['px-2 py-1 rounded text-[10px] font-bold border transition-all', channelState['Ib'] ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400' : 'bg-transparent border-slate-700 text-slate-600']">Ib</button>
                      <button @click="toggleChannel('Ic')" :class="['px-2 py-1 rounded text-[10px] font-bold border transition-all', channelState['Ic'] ? 'bg-blue-500/10 border-blue-500/40 text-blue-400' : 'bg-transparent border-slate-700 text-slate-600']">Ic</button>
                   </div>
                   <div class="ml-auto flex items-center gap-3 border-l border-slate-700/30 pl-4 shrink-0">
                      <button @click="isPaused = !isPaused" :class="['p-1 rounded-lg transition-all', isPaused ? 'text-yellow-400 bg-yellow-400/10' : 'text-slate-400 hover:text-white']" title="Pause/Resume"><n-icon size="16"><component :is="isPaused ? PlayIcon : PauseIcon" /></n-icon></button>
                      <span class="text-[10px] font-mono text-slate-500">{{ MAX_POINTS }}pts</span>
                   </div>
                </div>
                <!-- ECharts 容器 (绑定 ref) -->
                <div class="flex-1 relative w-full h-full min-h-0">
                   <v-chart ref="chartRef" class="absolute inset-0 w-full h-full" :option="option" autoresize />
                   <div class="absolute inset-0 pointer-events-none grid-bg opacity-10"></div>
                </div>
             </div>
          </div>
        </div>

        <!-- === VIEW 2: Settings === -->
        <div v-show="currentView === 'settings'" class="h-full max-w-4xl mx-auto animate-fade-in overflow-y-auto">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
             <!-- 连接设置 -->
             <div class="bg-[#1e293b] border border-slate-700 rounded-3xl p-6 shadow-xl">
                <h3 class="text-white font-bold text-lg mb-6 flex items-center gap-2"><n-icon class="text-cyan-500"><ConnectIcon /></n-icon> Connection</h3>
                <n-config-provider :theme="theme">
                   <div class="space-y-4">
                      <n-input v-model:value="ipAddr" placeholder="192.168.1.x" size="large" class="custom-input"><template #prefix>IP</template></n-input>
                      <n-button @click="handleClick" :loading="loading" :type="connectBtnText === 'Disconnect' ? 'error' : 'primary'" class="w-full h-12 text-base font-bold shadow-lg" block><template #icon><n-icon><ConnectIcon /></n-icon></template>{{ connectBtnText }}</n-button>
                   </div>
                </n-config-provider>
             </div>
             <!-- 电机参数 -->
             <div class="bg-[#1e293b] border border-slate-700 rounded-3xl p-6 shadow-xl flex flex-col">
                <h3 class="text-white font-bold text-lg mb-6 flex items-center gap-2"><n-icon class="text-purple-500"><SettingsAdjustIcon /></n-icon> Motor Params</h3>
                <div class="space-y-4 flex-1">
                   <div class="group"><label class="text-xs text-slate-400 font-bold mb-1 block">Phase Resistance (Ω)</label><n-config-provider :theme="theme"><n-input-number v-model:value="params.resistance" :show-button="false" placeholder="0.00" class="custom-input font-mono" /></n-config-provider></div>
                   <div class="group"><label class="text-xs text-slate-400 font-bold mb-1 block">Phase Inductance (H)</label><n-config-provider :theme="theme"><n-input-number v-model:value="params.inductance" :show-button="false" placeholder="0.0000" class="custom-input font-mono" /></n-config-provider></div>
                   <div class="group"><label class="text-xs text-slate-400 font-bold mb-1 block">Pole Pairs</label><n-config-provider :theme="theme"><n-input-number v-model:value="params.polePairs" :show-button="false" placeholder="0" class="custom-input font-mono" /></n-config-provider></div>
                </div>
                <div class="flex gap-3 mt-6 pt-4 border-t border-slate-700/50">
                   <button class="flex-1 py-2 rounded-lg bg-slate-700 text-slate-300 text-sm font-bold hover:bg-slate-600">Read</button>
                   <button class="flex-1 py-2 rounded-lg bg-purple-600 text-white text-sm font-bold hover:bg-purple-500">Write</button>
                </div>
             </div>
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, reactive, computed, onMounted, onUnmounted, triggerRef } from 'vue'
import { darkTheme, NConfigProvider, NInput, NButton, NIcon, NInputNumber, NSlider } from 'naive-ui'
import { 
  Activity as ActivityIcon, Settings as SettingsIcon, Logout as LogoutIcon, Flash as FlashIcon, Meter as SpeedIcon, Compass as CompassIcon,
  Connect as ConnectIcon, GameConsole as GameConsoleIcon, Play as PlayIcon, Stop as StopIcon, Pause as PauseIcon,
  SettingsAdjust as SettingsAdjustIcon, User as UserIcon, WarningAlt as WarningIcon
} from '@vicons/carbon'
import { useMotorWS } from '@/composables/useMotorWS.js'
// 确保 useRealtimeChart 已经更新为 shallowRef 版本
import { useRealtimeChart } from '@/composables/useRealtimeChart.js'
import { encodeCommand } from "@/proto/motorCom.js" 

const currentView = ref('dashboard')
const theme = darkTheme
const controlMode = ref('Vel') 
const targetValue = ref(0) 
const isEnabled = ref(false) 

// Telemetry
const telemetry = reactive({ 
  voltage: 24.0, speed: 0, position: 0, 
  phase_a: 0, phase_b: 0, phase_c: 0, torque: 0 
})

// Performance Stats
const perfStats = reactive({ latency: 0, freq: 0, avgFreq: 0, avgLatency: 0, lastTime: 0 })
const latencyBuffer = []
const BUFFER_SIZE = 10 

// --- Gauge Logic ---
const MAX_GAUGE_SPEED = 3000
const speedNeedleAngle = computed(() => {
  let percent = telemetry.speed / MAX_GAUGE_SPEED
  if (percent > 1) percent = 1
  if (percent < -1) percent = -1
  return percent * 90
})
const speedGaugePath = computed(() => {
  const cx = 100, cy = 100, r = 80
  const angle = speedNeedleAngle.value 
  const startX = 100, startY = 20
  const angleRad = (angle - 90) * (Math.PI / 180)
  const endX = cx + r * Math.cos(angleRad)
  const endY = cy + r * Math.sin(angleRad)
  const sweep = angle >= 0 ? 1 : 0
  if (Math.abs(angle) < 1) return `M ${startX} ${startY} L ${startX} ${startY}`
  return `M ${startX} ${startY} A ${r} ${r} 0 0 ${sweep} ${endX} ${endY}`
})

// --- Knob Logic ---
const knobRef = ref(null)
const isDraggingKnob = ref(false)
const lastDragAngle = ref(0)
const radius = 44
const circumference = 2 * Math.PI * radius

const knobRotationDeg = computed(() => {
  let a = (targetValue.value || 0) % 360
  if (a < 0) a += 360
  return a
})
const knobDashArray = computed(() => `${circumference} ${circumference}`)
const knobDashOffset = computed(() => {
  const angle = (targetValue.value || 0) % 360
  const normalizedAngle = angle < 0 ? angle + 360 : angle
  return circumference - (normalizedAngle / 360) * circumference
})

function getRawAngle(event, element) {
  const rect = element.getBoundingClientRect()
  const centerX = rect.left + rect.width / 2
  const centerY = rect.top + rect.height / 2
  const clientX = event.touches ? event.touches[0].clientX : event.clientX
  const clientY = event.touches ? event.touches[0].clientY : event.clientY
  const dx = clientX - centerX
  const dy = clientY - centerY
  let angleRad = Math.atan2(dy, dx)
  let angleDeg = angleRad * (180 / Math.PI)
  angleDeg += 90 
  if (angleDeg < 0) angleDeg += 360
  return angleDeg
}

function startDrag(event) {
  if (!knobRef.value || controlMode.value !== 'Pos') return
  isDraggingKnob.value = true
  lastDragAngle.value = getRawAngle(event, knobRef.value)
  window.addEventListener('mousemove', onDrag)
  window.addEventListener('mouseup', endDrag)
  window.addEventListener('touchmove', onDrag)
  window.addEventListener('touchend', endDrag)
}

function onDrag(event) {
  if (!isDraggingKnob.value || !knobRef.value) return
  event.preventDefault()
  const currentAngle = getRawAngle(event, knobRef.value)
  let delta = currentAngle - lastDragAngle.value
  if (delta > 180) delta -= 360
  if (delta < -180) delta += 360
  if (controlMode.value === 'Pos') {
    targetValue.value = (targetValue.value || 0) + Math.round(delta)
  }
  lastDragAngle.value = currentAngle
}

function endDrag() {
  isDraggingKnob.value = false
  window.removeEventListener('mousemove', onDrag)
  window.removeEventListener('mouseup', endDrag)
  window.removeEventListener('touchmove', onDrag)
  window.removeEventListener('touchend', endDrag)
}

const ipAddr = ref("192.168.1.35")
const params = ref({ resistance: 5.91, inductance: 0.00123, polePairs: 11 })
const motorStatus = reactive({ code: 0, msg: 'System Ready' })

// [修改] 通道定义对应图表
const channelState = reactive({ 
  'Speed': true, 
  'Target': true, 
  'Ia': false, 
  'Ib': false, 
  'Ic': false 
})

// [重要] 解构出 chartRef 和 updateChartBatch
const { option, chartRef, updateChartBatch, updateChart, clearChart, MAX_POINTS, isPaused } = useRealtimeChart()

// 控制图表显示 (直接调用 setOption 更新)
function toggleChannel(key) {
  channelState[key] = !channelState[key]
  
  if (chartRef.value) {
    chartRef.value.setOption({
      legend: { selected: { ...channelState } }
    })
  }
}

// ----------------------------------------------------------------------
// 渲染循环
// ----------------------------------------------------------------------
const dataQueue = [] 
let animationFrameId = null
const FPS = 30
const FRAME_INTERVAL = 1000 / FPS
let lastFrameTime = 0

function handleDataUpdate(data) {
  const now = performance.now()
  
  // Inject target
  data.target = targetValue.value 
  dataQueue.push(data)

  if (perfStats.lastTime > 0) {
    const dt = now - perfStats.lastTime
    latencyBuffer.push(dt)
    if (latencyBuffer.length > BUFFER_SIZE) latencyBuffer.shift()
    const avgDt = latencyBuffer.reduce((a, b) => a + b, 0) / latencyBuffer.length
    perfStats.latency = Math.round(dt)
    perfStats.avgLatency = Math.round(avgDt)
    if (avgDt > 1) perfStats.avgFreq = Math.round(1000 / avgDt)
  }
  perfStats.lastTime = now
}

function renderLoop(timestamp) {
  const elapsed = timestamp - lastFrameTime

  if (elapsed >= FRAME_INTERVAL) {
      lastFrameTime = timestamp - (elapsed % FRAME_INTERVAL)

      if (dataQueue.length > 0) {
        // 批量更新图表
        if (typeof updateChartBatch === 'function') {
            updateChartBatch([...dataQueue])
        } else {
            dataQueue.forEach(d => updateChart(d))
        }
        
        // 更新遥测数据
        const latest = dataQueue[dataQueue.length - 1]
        if (latest) {
            telemetry.speed = latest.vel || 0
            telemetry.position = latest.pos || 0
            if (latest.vol !== undefined) telemetry.voltage = latest.vol
            if (latest.phase_a !== undefined) telemetry.phase_a = latest.phase_a
            if (latest.phase_b !== undefined) telemetry.phase_b = latest.phase_b
            if (latest.phase_c !== undefined) telemetry.phase_c = latest.phase_c
            if (latest.torque !== undefined) telemetry.torque = latest.torque
        }
        dataQueue.length = 0
      }
  }
  
  animationFrameId = requestAnimationFrame(renderLoop)
}

onMounted(() => {
  renderLoop(performance.now())
})

onUnmounted(() => {
  if (animationFrameId) cancelAnimationFrame(animationFrameId)
})

const { wsUrl, loading, connectBtnText, open, close, send } = useMotorWS(handleDataUpdate)

function handleClick() {
  if (connectBtnText.value === "Disconnect") { 
    close(); 
    clearChart(); 
    perfStats.avgFreq = 0;
    perfStats.avgLatency = 0;
    latencyBuffer.length = 0;
  } else { 
    wsUrl.value = `ws://${ipAddr.value}/ws`; 
    open() 
  }
}

function sendCmd(type, value = null) {
  if (connectBtnText.value !== "Disconnect") return
  if (type === 'ENABLE') isEnabled.value = true
  if (type === 'DISABLE') isEnabled.value = false
  const valToSend = value !== null ? value : targetValue.value
  const cmdPayload = {
    timestamp_ms: Date.now(),
    id: 1, 
    enable: isEnabled.value,
    target_position: controlMode.value === 'Pos' ? valToSend : 0,
    target_velocity: controlMode.value === 'Vel' ? valToSend : 0,
    target_torque: controlMode.value === 'Torque' ? valToSend : 0
  }
  try {
    const buffer = encodeCommand(cmdPayload)
    send(buffer)
    console.log("Sent CMD:", type, cmdPayload)
  } catch (e) {
    console.error("Encode/Send Error:", e)
  }
}

watch(targetValue, (newVal) => {
  sendCmd('SET_TARGET', newVal)
})

function changeMode(mode) {
  controlMode.value = mode
  targetValue.value = 0 
  sendCmd('SET_MODE', 0)
}
</script>

<style scoped>
.grid-bg { background-size: 40px 40px; background-image: linear-gradient(to right, rgba(255, 255, 255, 0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.03) 1px, transparent 1px); }
.animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
@keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
:deep(.custom-input .n-input__input-el), :deep(.n-input-number .n-input__input-el), :deep(.custom-input-number .n-input__input-el) { color: #fff !important; }
:deep(.custom-input), :deep(.n-input-number) { background-color: #0f172a !important; border: 1px solid #334155 !important; border-radius: 12px !important; }
:deep(.custom-input:hover), :deep(.n-input-number:hover) { border-color: #06b6d4 !important; }
:deep(.custom-input-number) { border: none !important; background: transparent !important; box-shadow: none !important; }
:deep(.custom-input-number .n-input__border), :deep(.custom-input-number .n-input__state-border) { display: none !important; }
</style>