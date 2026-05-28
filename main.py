"""
Social Media Intelligence – NLP Microservice
FastAPI service providing: language detection, sentiment analysis,
categorisation, summarisation, translation, embeddings, clustering,
and spam/gibberish detection.
"""

from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
import logging
import os

from services.pipeline import NLPPipeline
from services.clustering import ClusteringService

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(
    title="Social Intel NLP Service",
    description="NLP enrichment pipeline for social media posts",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Singleton services (loaded on startup) ────────────────────────────────────
pipeline: Optional[NLPPipeline] = None
clustering: Optional[ClusteringService] = None


@app.on_event("startup")
async def startup():
    global pipeline, clustering
    logger.info("Loading NLP models…")
    pipeline = NLPPipeline()
    clustering = ClusteringService()
    logger.info("✅ NLP models loaded")


# ── Request/Response schemas ──────────────────────────────────────────────────
class AnalyseRequest(BaseModel):
    id: str
    content: str


class TranslateRequest(BaseModel):
    text: str
    target_lang: str  # en, hi, pa, es, fr, de, ar, zh, ru, ja


class SummariseRequest(BaseModel):
    text: str


class ClusterRequest(BaseModel):
    post_ids: list[str]
    embeddings: list[list[float]]


# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/health")
async def health():
    return {"status": "ok", "models_loaded": pipeline is not None}


@app.post("/analyse")
async def analyse(req: AnalyseRequest):
    """
    Full NLP analysis pipeline for a single post.
    Returns: language, sentiment, category, summary, keywords,
             is_spam, quality_score, embedding
    """
    if not pipeline:
        raise HTTPException(503, "Pipeline not ready")
    try:
        result = pipeline.analyse(req.id, req.content)
        # Assign cluster id based on embedding
        if result.get("embedding") and clustering:
            result["cluster_id"] = clustering.assign_cluster(result["embedding"])
        return result
    except Exception as e:
        logger.error(f"Analyse error [{req.id}]: {e}")
        raise HTTPException(500, str(e))


@app.post("/translate")
async def translate(req: TranslateRequest):
    """Translate text to target language."""
    if not pipeline:
        raise HTTPException(503, "Pipeline not ready")
    try:
        translated = pipeline.translate(req.text, req.target_lang)
        return {"translated": translated, "target_lang": req.target_lang}
    except Exception as e:
        logger.error(f"Translate error: {e}")
        raise HTTPException(500, str(e))


@app.post("/summarise")
async def summarise(req: SummariseRequest):
    """Generate a ≤30-word summary."""
    if not pipeline:
        raise HTTPException(503, "Pipeline not ready")
    try:
        summary = pipeline.summarise(req.text)
        return {"summary": summary}
    except Exception as e:
        raise HTTPException(500, str(e))


@app.post("/cluster")
async def cluster_posts(req: ClusterRequest, background_tasks: BackgroundTasks):
    """Re-cluster a batch of posts and return cluster assignments."""
    if not clustering:
        raise HTTPException(503, "Clustering not ready")
    try:
        assignments = clustering.batch_cluster(req.post_ids, req.embeddings)
        return {"assignments": assignments}
    except Exception as e:
        raise HTTPException(500, str(e))
