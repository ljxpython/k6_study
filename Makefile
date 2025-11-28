# FastAPI压测服务 Makefile

# 配置变量
PORT ?= 8000
HOST ?= 127.0.0.1

# 颜色输出
GREEN := \033[0;32m
RED := \033[0;31m
YELLOW := \033[0;33m
BLUE := \033[0;34m
NC := \033[0m # No Color

.PHONY: help install start stop status test clean k6-basic k6-delay k6-error

# 默认目标
help:
	@echo "$(BLUE)FastAPI压测服务管理$(NC)"
	@echo "======================"
	@echo ""
	@echo "$(GREEN)安装和配置:$(NC)"
	@echo "  make install      - 安装项目依赖"
	@echo ""
	@echo "$(GREEN)服务管理:$(NC)"
	@echo "  make start        - 启动服务 (默认端口8000)"
	@echo "  make start PORT=8080 - 启动服务 (指定端口)"
	@echo "  make stop         - 停止服务"
	@echo "  make status       - 查看服务状态"
	@echo ""
	@echo "$(GREEN)测试:$(NC)"
	@echo "  make test         - 运行基础测试"
	@echo ""
	@echo "$(GREEN)压测:$(NC)"
	@echo "  make k6-basic     - 运行基础压测"
	@echo "  make k6-delay     - 运行延迟测试"
	@echo "  make k6-error     - 运行错误测试"

# 安装依赖
install:
	@echo "$(BLUE)安装项目依赖...$(NC)"
	uv sync
	@echo "$(GREEN)✅ 依赖安装完成$(NC)"

# 启动服务 - 使用后台启动脚本
start:
	@echo "$(BLUE)启动FastAPI服务...$(NC)"
	@if lsof -Pi :$(PORT) -sTCP:LISTEN -t >/dev/null 2>&1; then \
		echo "$(RED)❌ 端口 $(PORT) 被占用$(NC)"; \
		exit 1; \
	fi
	@bash -c "uv run uvicorn main:app --host $(HOST) --port $(PORT) --reload > service.log 2>&1 & echo \$$! > .service.pid"
	@sleep 3
	@if ps -p $$(cat .service.pid) > /dev/null 2>&1; then \
		echo "$(GREEN)✅ 服务启动成功！$(NC)"; \
		echo "$(BLUE)🌐 访问地址: http://$(HOST):$(PORT)$(NC)"; \
		echo "$(BLUE)📚 API文档: http://$(HOST):$(PORT)/docs$(NC)"; \
		echo "$(BLUE)🔍 健康检查: http://$(HOST):$(PORT)/health$(NC)"; \
		echo "$(BLUE)📋 进程PID: $$(cat .service.pid)$(NC)"; \
		echo "$(BLUE)📄 查看日志: tail -f service.log$(NC)"; \
	else \
		echo "$(RED)❌ 服务启动失败$(NC)"; \
		rm -f .service.pid; \
		exit 1; \
	fi

# 停止服务
stop:
	@echo "$(BLUE)停止FastAPI服务...$(NC)"
	@if [ -f .service.pid ]; then \
		PID=$$(cat .service.pid); \
		if ps -p $$PID > /dev/null 2>&1; then \
			kill $$PID; \
			echo "$(GREEN)✅ 服务已停止 (PID: $$PID)$(NC)"; \
		else \
			echo "$(YELLOW)⚠️  进程不存在$(NC)"; \
		fi; \
		rm -f .service.pid; \
	else \
		echo "$(YELLOW)⚠️  没有找到运行中的服务$(NC)"; \
	fi

# 查看服务状态
status:
	@if lsof -Pi :8000 -sTCP:LISTEN -t >/dev/null 2>&1; then \
		echo "$(GREEN)✅ 服务正在运行$(NC)"; \
		echo "$(BLUE)🌐 访问地址: http://$(HOST):8000$(NC)"; \
		if curl -s http://$(HOST):8000/health > /dev/null 2>&1; then \
			echo "$(GREEN)💚 健康检查: 正常$(NC)"; \
		else \
			echo "$(RED)💔 健康检查: 无法连接$(NC)"; \
		fi; \
	else \
		echo "$(RED)❌ 服务未运行$(NC)"; \
	fi

# 运行基础测试
test:
	@echo "$(BLUE)运行基础测试...$(NC)"
	@if curl -s http://$(HOST):8000/health > /dev/null 2>&1; then \
		echo "$(GREEN)✅ 健康检查: 通过$(NC)"; \
	else \
		echo "$(RED)❌ 健康检查: 失败$(NC)"; \
		exit 1; \
	fi
	@if curl -s http://$(HOST):8000/api/simple | grep -q "简单响应"; then \
		echo "$(GREEN)✅ 简单API: 通过$(NC)"; \
	else \
		echo "$(RED)❌ 简单API: 失败$(NC)"; \
		exit 1; \
	fi
	@echo "$(GREEN)✅ 所有API测试通过$(NC)"

# 运行k6压测
k6-basic:
	@echo "$(BLUE)运行基础压测...$(NC)"
	@if command -v k6 >/dev/null 2>&1; then \
		k6 run k6_scripts/load_test.js; \
	else \
		echo "$(RED)❌ k6未安装，请先安装k6$(NC)"; \
		echo "$(BLUE)安装指南: https://k6.io/docs/getting-started/installation/$(NC)"; \
		exit 1; \
	fi

k6-delay:
	@echo "$(BLUE)运行延迟测试...$(NC)"
	@if command -v k6 >/dev/null 2>&1; then \
		k6 run k6_scripts/delay_test.js; \
	else \
		echo "$(RED)❌ k6未安装$(NC)"; \
		exit 1; \
	fi

k6-error:
	@echo "$(BLUE)运行错误测试...$(NC)"
	@if command -v k6 >/dev/null 2>&1; then \
		k6 run k6_scripts/error_test.js; \
	else \
		echo "$(RED)❌ k6未安装$(NC)"; \
		exit 1; \
	fi

# 清理
clean:
	@echo "$(BLUE)清理临时文件...$(NC)"
	@pkill -f uvicorn || true
	@rm -f .service.pid service.log
	@rm -rf __pycache__ .pytest_cache
	@find . -name "*.pyc" -delete
	@find . -name "*.pyo" -delete
	@echo "$(GREEN)✅ 清理完成$(NC)"