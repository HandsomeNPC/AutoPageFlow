import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import {resolve} from 'path'
import {fileURLToPath} from 'url'
import {copyFileSync} from 'fs'

const __dirname = fileURLToPath(new URL('.', import.meta.url))

// 复制扩展文件到 dist
function copyExtensionFiles() {
    return {
        name: 'copy-extension-files',
        closeBundle() {
            const dist = resolve(__dirname, 'dist')
            copyFileSync(resolve(__dirname, 'manifest.json'), resolve(dist, 'manifest.json'))
            copyFileSync(resolve(__dirname, 'service-worker.js'), resolve(dist, 'service-worker.js'))
        }
    }
}

export default defineConfig({
    plugins: [vue(), copyExtensionFiles()],
    resolve: {
        alias: {
            '@': resolve(__dirname, 'src')
        }
    }
})
