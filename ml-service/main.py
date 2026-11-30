
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(
    title="Government Scheme Gap Detector",
    description="AI-powered welfare eligibility prediction service",
    version="1.0.0"
)

# Allow communication from React during development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Government Scheme Gap Detector AI Service",
        "status": "Running"
    }


@app.get("/api/health")
def health_check():
    return {
        "success": True,
        "service": "FastAPI ML Service",
        "status": "Healthy"
    }


@app.get("/api/model/status")
def model_status():
    return {
        "model_loaded": False,
        "message": "ML model will be integrated in the next phase"
    }
