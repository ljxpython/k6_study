from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
import time
import random
import asyncio
from typing import Optional

app = FastAPI(title="压测服务", description="用于k6压测的FastAPI服务")

# 数据模型
class Item(BaseModel):
    name: str
    value: int
    description: Optional[str] = None

class DelayRequest(BaseModel):
    delay_ms: int = 100  # 延迟时间（毫秒）
    cpu_intensive: bool = False  # 是否进行CPU密集型操作

# 简单的内存存储
items_db = {}

@app.get("/")
async def root():
    return {"message": "压测服务已启动", "status": "ready"}

@app.get("/health")
async def health_check():
    return {"status": "healthy", "timestamp": time.time()}

# 简单GET接口 - 用于基础压测
@app.get("/api/simple")
async def simple_endpoint():
    return {"message": "简单响应", "data": [1, 2, 3, 4, 5]}

# 带路径参数的GET接口
@app.get("/api/items/{item_id}")
async def get_item(item_id: int):
    if item_id in items_db:
        return {"item_id": item_id, "data": items_db[item_id]}
    raise HTTPException(status_code=404, detail="Item not found")

# POST接口 - 创建资源
@app.post("/api/items")
async def create_item(item: Item):
    item_id = len(items_db) + 1
    items_db[item_id] = item.dict()
    return {"item_id": item_id, "item": item}

# 延迟响应接口 - 模拟慢响应
@app.post("/api/delay")
async def delayed_response(delay_request: DelayRequest):
    """模拟延迟响应，用于测试超时和并发"""
    delay_seconds = delay_request.delay_ms / 1000
    
    if delay_request.cpu_intensive:
        # CPU密集型操作
        start_time = time.time()
        result = 0
        for i in range(1000000):
            result += i * i
        cpu_time = time.time() - start_time
        await asyncio.sleep(delay_seconds)
        return {
            "message": "CPU密集型操作完成",
            "delay_ms": delay_request.delay_ms,
            "cpu_time_seconds": cpu_time,
            "result": result
        }
    else:
        # 简单延迟
        await asyncio.sleep(delay_seconds)
        return {
            "message": f"延迟{delay_request.delay_ms}ms响应",
            "delay_ms": delay_request.delay_ms
        }

# 随机错误接口 - 模拟不稳定的服务
@app.get("/api/unstable")
async def unstable_endpoint():
    if random.random() < 0.3:  # 30%概率出错
        raise HTTPException(status_code=500, detail="随机服务器错误")
    return {"message": "不稳定接口响应成功"}

# 大数据响应接口
@app.get("/api/large-response")
async def large_response():
    """返回大量数据，用于测试网络传输"""
    large_data = {
        "items": [
            {
                "id": i,
                "name": f"item_{i}",
                "data": "x" * 1000,  # 每个item 1KB数据
                "metadata": {"category": "test", "version": 1.0}
            }
            for i in range(100)  # 总共100KB数据
        ],
        "total": 100
    }
    return large_data

# 内存使用接口 - 模拟内存消耗
@app.post("/api/memory")
async def memory_intensive(size_mb: int = 10):
    """分配指定大小的内存，用于测试内存压力"""
    if size_mb > 100:  # 限制最大100MB
        raise HTTPException(status_code=400, detail="内存大小不能超过100MB")
    
    # 分配内存
    data = "x" * (size_mb * 1024 * 1024)
    return {
        "message": f"分配了{size_mb}MB内存",
        "size_mb": size_mb,
        "data_length": len(data)
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
