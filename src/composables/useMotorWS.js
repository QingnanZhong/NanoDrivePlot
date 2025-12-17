import { ref, onUnmounted } from 'vue'
import { useWebSocket } from "@vueuse/core"
import { decodeInfoMessage } from "@/proto/motorCom.js"

export function useMotorWS(chartUpdater) {
    const wsUrl = ref('ws://192.168.1.35/ws')
    const connectBtnText = ref("Connect")
    const loading = ref(false)

    const { status, data, send, open, close } = useWebSocket(wsUrl, {
        immediate: false,
        autoReconnect: {
            retries: 3,
            delay: 1000,
            onFailed() {
                connectBtnText.value = "Failed"
                loading.value = false
            },
        },
        onConnected(ws) {
            ws.binaryType = "arraybuffer"
            loading.value = false
            connectBtnText.value = "Disconnect"
        },
        onDisconnected() {
            connectBtnText.value = "Connect"
            loading.value = false
        },
        onError() {
            connectBtnText.value = "Error"
            loading.value = false
        },
        onMessage(ws, event) {
            if (!(event.data instanceof ArrayBuffer)) return

            try {
                const bytes = new Uint8Array(event.data)
                const msg = decodeInfoMessage(bytes)

                if (chartUpdater) {
                    // [修复] 强制映射 ID，确保图表有数据
                    // 0: Actual Speed (Red)
                    // 1: Position or Current (Green) - 可选，这里暂时不传
                    // 2: Target (Purple) - 由 App.vue 传入
                    
                    chartUpdater({
                        id: 0, // 强制将速度数据画在第0条线(Phase A)上
                        vel: msg.velocity, 
                        pos: msg.position,
                        torque: msg.torque,
                        vol: msg.dc_bus,
                        // [新增] 映射三相电流值 (对应 proto 中的 float phase_a/b/c)
                        phase_a: msg.phase_a,
                        phase_b: msg.phase_b,
                        phase_c: msg.phase_c,
                        time: msg.timestamp_ms || Date.now()
                    })
                }
            } catch (e) {
                console.warn("Decode Error:", e)
            }
        },
    })

    onUnmounted(() => {
        close()
    })

    return {
        wsUrl,
        status,
        loading,
        connectBtnText,
        open,
        close,
        send
    }
}