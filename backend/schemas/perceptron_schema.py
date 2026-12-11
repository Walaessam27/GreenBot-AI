
from pydantic import BaseModel, Field


class PredictionRequest(BaseModel):
    soil_moisture_pct: float = Field(ge=0, le=100)
    air_temperature_c: float = Field(ge=10, le=45)
    hours_since_watering: float = Field(ge=0, le=120)


class PredictionResponse(BaseModel):
    prediction: int
    decision: str
    weighted_sum: float


class PlantBedRequest(PredictionRequest):
    bed_id: str


class BatchPredictionRequest(BaseModel):
    beds: list[PlantBedRequest]


class PlantBedResponse(PredictionResponse):
    bed_id: str


class BatchPredictionResponse(BaseModel):
    predictions: list[PlantBedResponse]
    total_beds: int
    water_count: int
    skip_count: int
