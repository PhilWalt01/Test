from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel
from typing import List, Optional
import os
import uuid
from datetime import datetime

app = FastAPI(title="Electronic Components Inventory API")

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# MongoDB connection
MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "components_inventory")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

# Pydantic models
class Component(BaseModel):
    id: str = None
    name: str
    reference: str
    description: str
    quantity: int
    unit_price: float
    image_url: Optional[str] = None
    category: Optional[str] = "General"
    minimum_stock: Optional[int] = 5
    created_at: Optional[str] = None
    updated_at: Optional[str] = None

class ComponentCreate(BaseModel):
    name: str
    reference: str
    description: str
    quantity: int
    unit_price: float
    image_url: Optional[str] = None
    category: Optional[str] = "General"
    minimum_stock: Optional[int] = 5

class ComponentUpdate(BaseModel):
    name: Optional[str] = None
    reference: Optional[str] = None
    description: Optional[str] = None
    quantity: Optional[int] = None
    unit_price: Optional[float] = None
    image_url: Optional[str] = None
    category: Optional[str] = None
    minimum_stock: Optional[int] = None

class QuantityUpdate(BaseModel):
    quantity_change: int  # positive for add, negative for remove

def prepare_for_mongo(data):
    """Prepare data for MongoDB storage"""
    if isinstance(data, dict):
        # Convert datetime objects to ISO strings
        for key, value in data.items():
            if isinstance(value, datetime):
                data[key] = value.isoformat()
    return data

def parse_from_mongo(item):
    """Parse data from MongoDB"""
    if item and "_id" in item:
        del item["_id"]  # Remove MongoDB _id
    return item

@app.get("/")
async def root():
    return {"message": "Electronic Components Inventory API"}

@app.get("/api/components", response_model=List[Component])
async def get_components():
    """Get all components"""
    try:
        components = await db.components.find().to_list(length=None)
        return [Component(**parse_from_mongo(comp)) for comp in components]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/components/{component_id}", response_model=Component)
async def get_component(component_id: str):
    """Get a specific component"""
    try:
        component = await db.components.find_one({"id": component_id})
        if not component:
            raise HTTPException(status_code=404, detail="Component not found")
        return Component(**parse_from_mongo(component))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/components", response_model=Component)
async def create_component(component: ComponentCreate):
    """Create a new component"""
    try:
        # Generate UUID and timestamps
        component_id = str(uuid.uuid4())
        now = datetime.now().isoformat()
        
        component_dict = component.dict()
        component_dict.update({
            'id': component_id,
            'created_at': now,
            'updated_at': now
        })
        
        # Prepare for MongoDB
        prepared_data = prepare_for_mongo(component_dict)
        
        # Insert into database
        await db.components.insert_one(prepared_data)
        
        return Component(**component_dict)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/components/{component_id}", response_model=Component)
async def update_component(component_id: str, component_update: ComponentUpdate):
    """Update a component"""
    try:
        # Check if component exists
        existing = await db.components.find_one({"id": component_id})
        if not existing:
            raise HTTPException(status_code=404, detail="Component not found")
        
        # Prepare update data
        update_data = {k: v for k, v in component_update.dict().items() if v is not None}
        update_data['updated_at'] = datetime.now().isoformat()
        
        # Update in database
        await db.components.update_one(
            {"id": component_id},
            {"$set": prepare_for_mongo(update_data)}
        )
        
        # Get updated component
        updated_component = await db.components.find_one({"id": component_id})
        return Component(**parse_from_mongo(updated_component))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.patch("/api/components/{component_id}/quantity", response_model=Component)
async def update_quantity(component_id: str, quantity_update: QuantityUpdate):
    """Update component quantity (add or remove)"""
    try:
        # Check if component exists
        existing = await db.components.find_one({"id": component_id})
        if not existing:
            raise HTTPException(status_code=404, detail="Component not found")
        
        current_quantity = existing.get('quantity', 0)
        new_quantity = current_quantity + quantity_update.quantity_change
        
        # Prevent negative quantities
        if new_quantity < 0:
            raise HTTPException(status_code=400, detail="Quantity cannot be negative")
        
        # Update quantity
        await db.components.update_one(
            {"id": component_id},
            {"$set": {
                "quantity": new_quantity,
                "updated_at": datetime.now().isoformat()
            }}
        )
        
        # Get updated component
        updated_component = await db.components.find_one({"id": component_id})
        return Component(**parse_from_mongo(updated_component))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/components/{component_id}")
async def delete_component(component_id: str):
    """Delete a component"""
    try:
        result = await db.components.delete_one({"id": component_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Component not found")
        return {"message": "Component deleted successfully"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/components/low-stock/alert")
async def get_low_stock_components():
    """Get components with low stock"""
    try:
        # Find components where quantity <= minimum_stock
        low_stock = await db.components.find({
            "$expr": {"$lte": ["$quantity", "$minimum_stock"]}
        }).to_list(length=None)
        
        return [Component(**parse_from_mongo(comp)) for comp in low_stock]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/stats")
async def get_stats():
    """Get inventory statistics"""
    try:
        total_components = await db.components.count_documents({})
        low_stock_count = await db.components.count_documents({
            "$expr": {"$lte": ["$quantity", "$minimum_stock"]}
        })
        
        # Calculate total value
        pipeline = [
            {"$group": {
                "_id": None,
                "total_value": {"$sum": {"$multiply": ["$quantity", "$unit_price"]}},
                "total_quantity": {"$sum": "$quantity"}
            }}
        ]
        
        agg_result = await db.components.aggregate(pipeline).to_list(length=1)
        total_value = agg_result[0]['total_value'] if agg_result else 0
        total_quantity = agg_result[0]['total_quantity'] if agg_result else 0
        
        return {
            "total_components": total_components,
            "low_stock_count": low_stock_count,
            "total_value": round(total_value, 2),
            "total_quantity": total_quantity
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)