const {defineConfig}=require('@playwright/test');
module.exports=defineConfig({
 testDir:'./tests/e2e',testMatch:'**/*.spec.cjs',timeout:30000,fullyParallel:false,retries:1,
 use:{baseURL:'http://127.0.0.1:3000',trace:'retain-on-failure'},
 webServer:[
  {command:'node scripts/dev-api.cjs',url:'http://127.0.0.1:3001/api/health',reuseExistingServer:false,timeout:120000},
  {command:'npm --prefix website run dev',url:'http://127.0.0.1:3000/new',reuseExistingServer:false,timeout:120000}
 ]
});
