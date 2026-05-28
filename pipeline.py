"""
NLP Pipeline
Combines all NLP tasks into a single enrichment call per post.
"""

import re
import logging
from typing import Optional

from langdetect import detect, LangDetectException
from textblob import TextBlob
from deep_translator import GoogleTranslator
from sentence_transformers import SentenceTransformer
from transformers import pipeline as hf_pipeline

logger = logging.getLogger(__name__)

# ── Passport / travel keywords for gibberish filter ───────────────────────────
DOMAIN_KEYWORDS = {
    "passport", "visa", "renewal", "tatkal", "appointment", "travel",
    "document", "application", "embassy", "consulate", "psp", "seva",
    "immigration", "citizenship", "id", "identity"
}

# ── Category keyword mapping ──────────────────────────────────────────────────
CATEGORY_RULES = {
    "tatkal": ["tatkal", "urgent passport", "express passport"],
    "renewal": ["renewal", "renew passport", "passport expired", "reissue"],
    "appointment": ["appointment", "booking", "slot", "schedule", "camp"],
    "visa": ["visa", "h1b", "student visa", "tourist visa", "work permit"],
    "scam_fraud": ["scam", "fraud", "fake", "cheat", "stolen", "hacked", "phishing"],
    "government_announcements": ["government", "ministry", "mea", "official", "announced", "notification", "circular"],
    "travel_issues": ["delay", "stuck", "problem", "issue", "complaint", "cancelled", "refused"],
    "application": ["apply", "application", "first passport", "new passport", "form"],
    "news": ["news", "report", "article", "update", "press", "media"],
    "personal_experiences": ["my passport", "i applied", "i got", "share", "experience", "story"],
}

LANG_MAP = {
    "en": "english", "hi": "hindi", "pa": "punjabi", "es": "spanish",
    "fr": "french", "de": "german", "ar": "arabic", "zh": "chinese",
    "ru": "russian", "ja": "japanese",
}


class NLPPipeline:
    def __init__(self):
        logger.info("Loading sentence transformer…")
        self.embedder = SentenceTransformer(
            "sentence-transformers/all-MiniLM-L6-v2",
            cache_folder="./models_cache",
        )
        # We use TextBlob for sentiment (lightweight) and keyword extraction.
        # HuggingFace zero-shot is used as a heavier fallback for category.
        logger.info("Loading zero-shot classifier…")
        self.classifier = hf_pipeline(
            "zero-shot-classification",
            model="valhalla/distilbart-mnli-12-3",
            device=-1,  # CPU
        )
        logger.info("NLP pipeline ready")

    # ── Main analysis ──────────────────────────────────────────────────────────

    def analyse(self, post_id: str, content: str) -> dict:
        content = self._clean(content)

        # 1. Gibberish / spam detection
        is_spam, quality = self._spam_check(content)
        if is_spam:
            return {"id": post_id, "is_spam": True, "quality_score": quality}

        # 2. Language detection
        language = self._detect_language(content)

        # 3. Translate to English if needed (for downstream models)
        en_content = content
        if language != "en":
            try:
                en_content = GoogleTranslator(source="auto", target="en").translate(content[:500])
            except Exception:
                en_content = content

        # 4. Sentiment (TextBlob on English content)
        sentiment = self._sentiment(en_content)

        # 5. Keywords
        keywords = self._extract_keywords(en_content)

        # 6. Category
        category = self._categorise(en_content)

        # 7. Summary
        summary = self.summarise(en_content)

        # 8. Embedding (on original content for multilingual support)
        embedding = self.embedder.encode(content[:512]).tolist()

        return {
            "id": post_id,
            "language": language,
            "sentiment": sentiment,
            "category": category,
            "summary": summary,
            "keywords": keywords,
            "embedding": embedding,
            "is_spam": False,
            "quality_score": quality,
        }

    # ── Sentiment ──────────────────────────────────────────────────────────────

    def _sentiment(self, text: str) -> dict:
        try:
            blob = TextBlob(text)
            score = blob.sentiment.polarity  # -1 to 1
            if score > 0.05:
                label = "positive"
            elif score < -0.05:
                label = "negative"
            else:
                label = "neutral"
            return {"label": label, "score": round(score, 4)}
        except Exception:
            return {"label": "neutral", "score": 0.0}

    # ── Category ──────────────────────────────────────────────────────────────

    def _categorise(self, text: str) -> str:
        text_lower = text.lower()
        # Rule-based first (fast)
        for cat, triggers in CATEGORY_RULES.items():
            if any(t in text_lower for t in triggers):
                return cat
        # Fall back to zero-shot
        try:
            labels = list(CATEGORY_RULES.keys()) + ["other"]
            result = self.classifier(text[:300], candidate_labels=labels)
            return result["labels"][0]
        except Exception:
            return "other"

    # ── Summarisation (extractive) ─────────────────────────────────────────────

    def summarise(self, text: str) -> str:
        """Return a ≤30-word extractive summary."""
        sentences = re.split(r"(?<=[.!?])\s+", text.strip())
        sentences = [s.strip() for s in sentences if len(s.split()) > 3]
        if not sentences:
            return text[:200]
        # Score sentences by keyword overlap
        scored = []
        for s in sentences:
            score = sum(1 for kw in DOMAIN_KEYWORDS if kw in s.lower())
            scored.append((score, s))
        scored.sort(key=lambda x: -x[0])
        best = scored[0][1] if scored else sentences[0]
        words = best.split()
        return " ".join(words[:30]) + ("…" if len(words) > 30 else "")

    # ── Translation ───────────────────────────────────────────────────────────

    def translate(self, text: str, target_lang: str) -> str:
        if target_lang not in LANG_MAP:
            raise ValueError(f"Unsupported language: {target_lang}")
        translated = GoogleTranslator(source="auto", target=target_lang).translate(
            text[:4999]
        )
        return translated or text

    # ── Language detection ────────────────────────────────────────────────────

    def _detect_language(self, text: str) -> str:
        try:
            return detect(text[:200])
        except LangDetectException:
            return "en"

    # ── Keyword extraction ────────────────────────────────────────────────────

    def _extract_keywords(self, text: str) -> list:
        words = re.findall(r"\b[a-z]{4,}\b", text.lower())
        freq = {}
        for w in words:
            freq[w] = freq.get(w, 0) + 1
        stop = {"that", "this", "with", "from", "have", "been", "will", "they", "their", "what", "when", "were", "your", "more", "also"}
        kws = [w for w, c in sorted(freq.items(), key=lambda x: -x[1]) if w not in stop]
        return kws[:10]

    # ── Text cleaning ─────────────────────────────────────────────────────────

    def _clean(self, text: str) -> str:
        text = re.sub(r"http\S+", "", text)
        text = re.sub(r"@\w+", "", text)
        text = re.sub(r"#(\w+)", r"\1", text)
        text = re.sub(r"\s+", " ", text).strip()
        return text

    # ── Spam / gibberish detection ────────────────────────────────────────────

    def _spam_check(self, text: str) -> tuple[bool, float]:
        """Returns (is_spam, quality_score 0-1)"""
        if len(text) < 15:
            return True, 0.0
        # Check character diversity
        unique_chars = len(set(text.lower()))
        if unique_chars < 5:
            return True, 0.0
        # Check repeated character runs
        if re.search(r"(.)\1{6,}", text):
            return True, 0.1
        # Check word count
        words = text.split()
        if len(words) < 3:
            return True, 0.2
        # Check domain relevance
        text_lower = text.lower()
        relevance = sum(1 for kw in DOMAIN_KEYWORDS if kw in text_lower)
        quality = min(1.0, 0.3 + relevance * 0.1 + min(len(words), 50) * 0.01)
        is_spam = quality < 0.25
        return is_spam, round(quality, 2)
