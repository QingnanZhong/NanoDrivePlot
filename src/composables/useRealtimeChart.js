import { shallowRef, watch, ref } from 'vue'

export function useRealtimeChart() {
    // [新增] 用于绑定模板中的 <v-chart ref="chartRef" />
    const chartRef = ref(null)
    
    const hasReceivedData = shallowRef(false)
    const MAX_POINTS = 1000 
    const VIEW_POINTS = 100 
    const isPaused = shallowRef(false)

    // 初始配置 (静态)
    const option = shallowRef({
        animation: false, 
        backgroundColor: 'transparent',
        title: {
            show: true,
            text: 'WAITING FOR SIGNAL',
            left: 'center', top: 'center',
            textStyle: { color: 'rgba(148, 163, 184, 0.1)', fontSize: 24, fontFamily: 'monospace', fontWeight: '900', letterSpacing: 6 }
        },
        toolbox: {
            show: true, right: 20, top: 5,
            iconStyle: { borderColor: '#94a3b8', borderWidth: 1.5 },
            emphasis: { iconStyle: { borderColor: '#22d3ee' } },
            feature: { dataZoom: { yAxisIndex: 'none', title: { zoom: 'Zoom', back: 'Undo' } }, restore: { title: 'Reset' }, saveAsImage: { title: 'Save' } }
        },
        dataZoom: [
            { type: 'inside', xAxisIndex: 0, filterMode: 'none', zoomOnMouseWheel: false, moveOnMouseMove: false, moveOnMouseWheel: false },
            { type: 'inside', yAxisIndex: 0, filterMode: 'none', zoomOnMouseWheel: false, moveOnMouseMove: false, moveOnMouseWheel: false }
        ],
        legend: { 
            show: false, 
            data: ['Speed', 'Target', 'Ia', 'Ib', 'Ic'],
            selected: { 'Speed': true, 'Target': true, 'Ia': false, 'Ib': false, 'Ic': false } // 默认只开 Speed 和 Target，避免太乱
        },
        tooltip: { trigger: 'axis', backgroundColor: 'rgba(15, 23, 42, 0.95)', borderColor: '#334155', textStyle: { color: '#e2e8f0', fontSize: 12 }, axisPointer: { type: 'line', lineStyle: { color: '#94a3b8', type: 'dashed' } }, valueFormatter: (value) => value ? value.toFixed(2) : '0.00' },
        grid: { top: 40, right: 20, bottom: 20, left: 50, containLabel: false, borderColor: '#334155', show: true, borderWidth: 0 },
        xAxis: { type: 'time', boundaryGap: false, axisLabel: { color: '#64748b', fontSize: 10, formatter: '{HH}:{mm}:{ss}' }, axisLine: { lineStyle: { color: '#334155' } }, splitLine: { show: true, lineStyle: { color: '#1e293b', width: 1 } } },
        yAxis: { type: 'value', axisLabel: { color: '#64748b', fontSize: 10 }, splitLine: { lineStyle: { color: '#1e293b', width: 1 } }, min: (value) => value.min < -10 ? value.min : -10, max: (value) => value.max > 10 ? value.max : 10 },
        series: [
            { name: 'Speed', type: 'line', smooth: false, showSymbol: false, lineStyle: { width: 2, color: '#ef4444' }, data: [] },
            { name: 'Target', type: 'line', smooth: false, showSymbol: false, lineStyle: { width: 2, color: '#a855f7', type: 'dashed', opacity: 0.8 }, data: [] },
            { name: 'Ia', type: 'line', smooth: false, showSymbol: false, lineStyle: { width: 1.5, color: '#f59e0b' }, data: [] },
            { name: 'Ib', type: 'line', smooth: false, showSymbol: false, lineStyle: { width: 1.5, color: '#10b981' }, data: [] },
            { name: 'Ic', type: 'line', smooth: false, showSymbol: false, lineStyle: { width: 1.5, color: '#3b82f6' }, data: [] }
        ]
    })

    // 本地数据缓存 (不放入 Vue 响应式系统，极大提升性能)
    const localData = {
        0: [], 1: [], 2: [], 3: [], 4: []
    }

    watch(isPaused, (paused) => {
        // 更新交互状态
        if(!chartRef.value) return;
        const inst = chartRef.value;
        
        // 直接 setOption 更新 dataZoom 配置
        inst.setOption({
            dataZoom: [
                { 
                    xAxisIndex: 0, 
                    zoomOnMouseWheel: paused, 
                    moveOnMouseMove: paused, 
                    moveOnMouseWheel: paused,
                    startValue: undefined, // 暂停时解除锁定
                    endValue: undefined
                },
                { 
                    yAxisIndex: 0, 
                    zoomOnMouseWheel: paused, 
                    moveOnMouseMove: paused, 
                    moveOnMouseWheel: paused 
                }
            ]
        });
    })

    function updateChartBatch(dataPoints) {
        if (isPaused.value || dataPoints.length === 0) return;
        
        // 如果图表实例还没好，就先跳过
        if (!chartRef.value) return; 

        if (!hasReceivedData.value) {
            hasReceivedData.value = true
            option.value.title.show = false // 这里为了更新 title，仍然依赖一次响应式更新
            // 但为了保险，直接 setOption 隐藏 title
            chartRef.value.setOption({ title: { show: false } });
        }

        // 1. 处理数据 (操作纯 JS 数组，极快)
        for (const pt of dataPoints) {
            const t = pt.time
            localData[0].push([t, pt.vel])
            localData[1].push([t, pt.target])
            if (pt.phase_a != null) localData[2].push([t, pt.phase_a])
            if (pt.phase_b != null) localData[3].push([t, pt.phase_b])
            if (pt.phase_c != null) localData[4].push([t, pt.phase_c])
        }

        // 2. 清理旧数据
        for (let i = 0; i < 5; i++) {
            const arr = localData[i]
            const overflow = arr.length - MAX_POINTS
            if (overflow > 0) arr.splice(0, overflow)
        }

        // 3. 计算视窗
        const sSpeed = localData[0]
        const len = sSpeed.length
        let startValue, endValue
        
        if (len > 0) {
            endValue = sSpeed[len - 1][0]
            if (len > VIEW_POINTS) startValue = sSpeed[len - VIEW_POINTS][0]
            else startValue = sSpeed[0][0]
        }

        // 4. [核心] 直接调用 ECharts 实例更新
        // 这是最底层的更新方式，绕过 Vue 代理
        chartRef.value.setOption({
            dataZoom: [
                { startValue, endValue }
            ],
            series: [
                { data: localData[0] },
                { data: localData[1] },
                { data: localData[2] },
                { data: localData[3] },
                { data: localData[4] }
            ]
        })
    }

    function clearChart() {
        for(let i=0; i<5; i++) localData[i] = []
        hasReceivedData.value = false
        isPaused.value = false 
        
        if (chartRef.value) {
            chartRef.value.setOption({
                title: { show: true },
                series: [{data:[]}, {data:[]}, {data:[]}, {data:[]}, {data:[]}],
                dataZoom: [{ start: 0, end: 100, startValue: null, endValue: null }]
            })
        }
    }

    return { 
        option, 
        chartRef, // [重要] 必须在 App.vue 绑定这个 ref
        updateChartBatch, 
        clearChart, 
        MAX_POINTS, 
        isPaused 
    }
}