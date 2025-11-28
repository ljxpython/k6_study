import http from 'k6/http';
import { check, sleep } from 'k6';

// 测试配置
export let options = {
  stages: [
    { duration: '30s', target: 10 },  // 10个用户持续30秒
    { duration: '1m', target: 50 },   // 增加到50个用户持续1分钟
    { duration: '30s', target: 0 },   // 减少到0个用户
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95%的请求响应时间小于500ms
    http_req_failed: ['rate<0.1'],    // 错误率小于10%
  },
};

const BASE_URL = 'http://localhost:8000';

export default function () {
  // 1. 测试健康检查接口
  let healthResponse = http.get(`${BASE_URL}/health`);
  check(healthResponse, {
    'health status is 200': (r) => r.status === 200,
    'health response time < 200ms': (r) => r.timings.duration < 200,
  });

  // 2. 测试简单GET接口
  let simpleResponse = http.get(`${BASE_URL}/api/simple`);
  check(simpleResponse, {
    'simple status is 200': (r) => r.status === 200,
    'simple has correct data': (r) => JSON.parse(r.body).data.length === 5,
  });

  // 3. 测试POST接口
  let payload = JSON.stringify({
    name: `测试商品_${Date.now()}`,
    value: Math.floor(Math.random() * 1000),
    description: 'k6压测创建的商品'
  });
  
  let postResponse = http.post(`${BASE_URL}/api/items`, payload, {
    headers: { 'Content-Type': 'application/json' },
  });
  
  check(postResponse, {
    'post status is 200': (r) => r.status === 200,
    'post returns item_id': (r) => JSON.parse(r.body).item_id > 0,
  });

  // 4. 测试延迟接口（少量请求）
  if (Math.random() < 0.1) { // 10%的概率测试延迟接口
    let delayPayload = JSON.stringify({
      delay_ms: Math.floor(Math.random() * 1000) + 100, // 100-1100ms延迟
      cpu_intensive: Math.random() < 0.3 // 30%概率CPU密集型
    });
    
    let delayResponse = http.post(`${BASE_URL}/api/delay`, delayPayload, {
      headers: { 'Content-Type': 'application/json' },
    });
    
    check(delayResponse, {
      'delay status is 200': (r) => r.status === 200,
      'delay response valid': (r) => JSON.parse(r.body).message !== undefined,
    });
  }

  // 5. 测试大数据接口（少量请求）
  if (Math.random() < 0.05) { // 5%的概率测试大数据接口
    let largeResponse = http.get(`${BASE_URL}/api/large-response`);
    check(largeResponse, {
      'large response status is 200': (r) => r.status === 200,
      'large response has 100 items': (r) => JSON.parse(r.body).total === 100,
    });
  }

  sleep(1); // 每个VU等待1秒
}