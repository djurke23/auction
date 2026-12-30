import {defineConfig} from 'vite'
export default defineConfig({define:{'import.meta.env.VITE_TABLE_API':JSON.stringify('/api/table')}})
