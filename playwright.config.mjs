import {defineConfig} from '@playwright/test'
export default defineConfig({
  testDir:'tests', testMatch:'*.spec.mjs', timeout:65000, workers:1,
  outputDir:'.cache/playwright',reporter:'list',
  webServer:{
    timeout:180000,
    command:'.venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8826 --no-access-log --ws-max-size 8192',
    url:'http://127.0.0.1:8826/api/status',reuseExistingServer:false,
  },
  use:{channel:'chrome',locale:'zh-CN',headless:true,baseURL:'http://127.0.0.1:8826',viewport:{width:1440,height:954}},
})
