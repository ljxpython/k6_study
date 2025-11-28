import http from 'k6/http';
import { check, sleep } from 'k6';

// 延迟测试专用配置
export let options = {
  stages: [
    { duration: '20s', target: 20 },   // 20个用户
    { duration: '1m', target: 50 },    // 增加到50个用户
    { duration: '20s', target: 0 },    // 减少到0
  ],
  thresholds: {
    http_req_duration: ['p(95)<1000'], // 95%的请求在1秒内完成
    http_req_failed: ['rate<0.05'],      // 错误率小于5%
  },
};

const BASE_URL = 'http://localhost:8000';

export default function () {
  // 测试不同延迟时间的接口
  const delays = [100, 300, 500, 800, 1000]; // 毫秒
  
  delays.forEach(delay => {
    let payload = JSON.stringify({
      delay_ms: delay,
      cpu_intensive: false
    });
    
    let response = http.post(`${BASE_URL}/api/delay`, payload, {
      headers: { 'Content-Type': 'application/json' },
      timeout: '5s', // 5秒超时
    });
    
    check(response, {
      [`delay_${delay}ms status is 200`]: (r) => r.status === 200,
      [`delay_${delay}ms response time > ${delay}ms`]: (r) => r.timings.duration >= delay,
      [`delay_${delay}ms response time < ${delay + 200}ms`]: (r) => r.timings.duration <= delay + 200,
    });
  });

  // 测试CPU密集型操作（少量请求）
  if (Math.random() < 0.1) {
    let cpuPayload = JSON.stringify({
      delay_ms: 200,
      cpu_intensive: true
    });
    
    let cpuResponse = http.post(`${BASE_URL}/api/delay`, cpuPayload, {
      headers: { 'Content-Type': 'application/json' },
      timeout: '10s', // CPU密集型操作可能需要更长时间
    });
    
    check(cpuResponse, {
      'cpu intensive status is 200': (r) => r.status === 200,
      'cpu intensive has cpu_time': (r) => {
        let body = JSON.parse(r.body);
        return body.cpu_time_seconds !== undefined;
      },
    });
  }

  sleep(2); // 较长的间隔时间
}