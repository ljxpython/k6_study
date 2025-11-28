# FastAPI压测服务项目

## 项目结构
```
k6_study/
├── main.py                      # FastAPI压测服务主文件
├── Makefile                    # 服务管理Makefile
├── run.py                      # 服务启动脚本
├── start_service.sh            # 后台服务启动脚本
├── test_service.py             # 服务测试脚本
├── k6_scripts/                 # K6压测脚本目录
│   ├── load_test.js            # 基础压测脚本
│   ├── delay_test.js           # 延迟测试脚本
│   └── error_test.js           # 错误处理测试脚本
├── k6_usage_guide.md           # k6使用指南
├── USAGE_GUIDE.md              # 详细使用指南
├── PROJECT_SUMMARY.md          # 项目总结
├── pyproject.toml              # Python项目配置
└── README.md                   # 项目说明
```

## 快速开始

### 1. 启动服务
```bash
# 使用Makefile启动服务（推荐）
make start

# 或者直接启动
uv run uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### 2. 运行压测
```bash
# 基础压测
k6 run k6_scripts/load_test.js

# 延迟测试
k6 run k6_scripts/delay_test.js

# 错误处理测试
k6 run k6_scripts/error_test.js
```

## API端点

### 基础端点
- `GET /` - 服务状态
- `GET /health` - 健康检查
- `GET /api/simple` - 简单响应
- `GET /api/items/{id}` - 获取商品
- `POST /api/items` - 创建商品

### 高级测试端点
- `POST /api/delay` - 延迟响应
- `GET /api/unstable` - 随机错误（30%失败率）
- `GET /api/large-response` - 大数据响应（100KB）
- `POST /api/memory?size_mb=10` - 内存压力测试

## 特性

✅ **uv虚拟环境管理** - 使用uv进行Python环境管理
✅ **FastAPI高性能** - 异步处理，支持高并发
✅ **多样化测试场景** - 延迟、错误、大数据、内存压力
✅ **k6集成** - 专业的压测工具集成
✅ **实时监控** - 健康检查和状态监控

## 使用场景

1. **性能基准测试** - 测试API响应时间和吞吐量
2. **并发压力测试** - 验证系统在高并发下的稳定性
3. **延迟容忍测试** - 测试系统对慢响应的处理能力
4. **错误恢复测试** - 验证系统的错误处理机制
5. **资源消耗测试** - 监控系统在压力下的资源使用情况

## 📋 使用Makefile管理

```bash
# 查看所有可用命令
make help

# 安装依赖
make install

# 启动服务
make start

# 停止服务
make stop

# 查看服务状态
make status

# 运行基础测试
make test

# 运行压测
make k6-basic     # 基础压测
make k6-delay     # 延迟测试
make k6-error     # 错误测试
```

服务启动后，可以访问 http://127.0.0.1:8000 进行测试和压测！


