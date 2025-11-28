import http from 'k6/http';
import { check, sleep } from 'k6';

// 错误处理测试配置
export let options = {
  vus: 10,        // 10个虚拟用户
  duration: '2m', // 持续2分钟
  thresholds: {
    http_req_failed: ['rate>0.2'], // 期望有20%以上的失败率（用于测试不稳定接口）
  },
};

const BASE_URL = 'http://localhost:8000';

export default function () {
  // 1. 测试不稳定接口（预期会失败）
  let unstableResponse = http.get(`${BASE_URL}/api/unstable`);
  
  // 不稳定接口可能成功也可能失败，都算是预期行为
  if (unstableResponse.status === 200) {
    check(unstableResponse, {
      'unstable success response': (r) => r.status === 200,
    });
  } else if (unstableResponse.status === 500) {
    check(unstableResponse, {
      'unstable error response': (r) => r.status === 500,
      'unstable has error detail': (r) => JSON.parse(r.body).detail !== undefined,
    });
  }

  // 2. 测试不存在的资源（404错误）
  let notFoundResponse = http.get(`${BASE_URL}/api/items/99999`);
  check(notFoundResponse, {
    'not found status is 404': (r) => r.status === 404,
    'not found has error detail': (r) => JSON.parse(r.body).detail === 'Item not found',
  });

  // 3. 测试内存限制（400错误）
  let memoryPayload = JSON.stringify({
    size_mb: 200 // 超过100MB限制
  });
  
  let memoryResponse = http.post(`${BASE_URL}/api/memory`, memoryPayload, {
    headers: { 'Content-Type': 'application/json' },
  });
  
  check(memoryResponse, {
    'memory limit status is 400': (r) => r.status === 400,
    'memory limit has error message': (r) => {
      let body = JSON.parse(r.body);
      return body.detail && body.detail.includes('不能超过100MB');
    },
  });

  // 4. 测试正常请求确保服务正常工作
  let healthResponse = http.get(`${BASE_URL}/health`);
  check(healthResponse, {
    'health check always works': (r) => r.status === 200,
  });

  sleep(1);
}