"""
Clustering Service
Groups similar posts using sentence embeddings + DBSCAN.
Maintains an in-memory embedding store for real-time cluster assignment.
"""

import numpy as np
import hashlib
import logging
from sklearn.cluster import DBSCAN
from sklearn.preprocessing import normalize
from collections import defaultdict
from threading import Lock

logger = logging.getLogger(__name__)


class ClusteringService:
    def __init__(self, eps: float = 0.35, min_samples: int = 2):
        """
        eps: DBSCAN neighbourhood radius (cosine similarity based)
        min_samples: minimum posts to form a cluster
        """
        self.eps = eps
        self.min_samples = min_samples
        self._embeddings: list[list[float]] = []
        self._post_ids: list[str] = []
        self._cluster_map: dict[str, str] = {}  # post_id -> cluster_id
        self._lock = Lock()

    # ── Assign a new embedding to nearest cluster ─────────────────────────────

    def assign_cluster(self, embedding: list[float]) -> str:
        """
        Fast nearest-neighbour lookup.
        If distance to nearest existing cluster centroid < eps, join it.
        Otherwise start a new cluster.
        """
        with self._lock:
            vec = np.array(embedding, dtype=np.float32)
            vec = vec / (np.linalg.norm(vec) + 1e-10)

            if not self._embeddings:
                cid = self._new_cluster_id(vec)
                self._embeddings.append(vec.tolist())
                return cid

            matrix = np.array(self._embeddings, dtype=np.float32)
            sims = matrix @ vec  # cosine similarity (vecs already normalised)
            best_idx = int(np.argmax(sims))
            best_sim = float(sims[best_idx])

            if best_sim >= (1 - self.eps):
                # Join existing cluster (reuse its id hash)
                seed = np.array(self._embeddings[best_idx])
                cid = self._vec_to_id(seed)
            else:
                cid = self._new_cluster_id(vec)
                self._embeddings.append(vec.tolist())

            return cid

    # ── Batch re-clustering ───────────────────────────────────────────────────

    def batch_cluster(
        self, post_ids: list[str], embeddings: list[list[float]]
    ) -> dict[str, str]:
        """
        Run DBSCAN on a batch of embeddings.
        Returns dict: post_id -> cluster_id
        """
        if not embeddings:
            return {}

        matrix = np.array(embeddings, dtype=np.float32)
        matrix = normalize(matrix)

        db = DBSCAN(eps=self.eps, min_samples=self.min_samples, metric="cosine")
        labels = db.fit_predict(matrix)

        result = {}
        for pid, label in zip(post_ids, labels):
            if label == -1:
                # Noise point – assign its own unique cluster
                result[pid] = f"solo_{pid[:8]}"
            else:
                result[pid] = f"cluster_{label:04d}"

        return result

    # ── Helpers ───────────────────────────────────────────────────────────────

    def _new_cluster_id(self, vec: np.ndarray) -> str:
        return self._vec_to_id(vec)

    @staticmethod
    def _vec_to_id(vec: np.ndarray) -> str:
        digest = hashlib.md5(vec.astype(np.float32).tobytes()).hexdigest()[:10]
        return f"cluster_{digest}"
