import asyncio
import json
import threading
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional

from .config import DATA_FILE, UPLOAD_DIR, is_firestore_configured, FIREBASE_CREDENTIALS_PATH
from .seed_data import build_seed_data


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def gen_id(prefix: str) -> str:
    return f"{prefix}_{uuid.uuid4().hex[:10]}"


class AirBiteStore:
    """Thread-safe persistent store supporting live SSE broadcasts and optional Firestore sync."""

    def __init__(self) -> None:
        self._lock = threading.RLock()
        self._subscribers: List[asyncio.Queue] = []
        self._loop: Optional[asyncio.AbstractEventLoop] = None
        self.data: Dict[str, List[Dict[str, Any]]] = {}
        self.firestore_client = None

        DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
        UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

        self._init_firestore_if_available()
        self._load()

    def _init_firestore_if_available(self) -> None:
        if not is_firestore_configured():
            return
        try:
            import firebase_admin
            from firebase_admin import credentials, firestore

            if not firebase_admin._apps:
                cred = credentials.Certificate(FIREBASE_CREDENTIALS_PATH)
                firebase_admin.initialize_app(cred)
            self.firestore_client = firestore.client()
        except Exception as exc:
            print(f"[AirBite] Firestore init failed, falling back to local demo store: {exc}")
            self.firestore_client = None

    def _load(self) -> None:
        with self._lock:
            if DATA_FILE.exists():
                try:
                    self.data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
                    # Ensure all expected collections exist
                    for key, default_val in build_seed_data().items():
                        self.data.setdefault(key, [])
                    return
                except Exception:
                    pass
            self.data = build_seed_data()
            self._save()

    def _save(self) -> None:
        with self._lock:
            DATA_FILE.write_text(json.dumps(self.data, indent=2, ensure_ascii=False), encoding="utf-8")

    def _mirror_to_firestore(self, collection: str, doc_id: str, doc: Optional[Dict[str, Any]]) -> None:
        if not self.firestore_client:
            return
        try:
            ref = self.firestore_client.collection(collection).document(doc_id)
            if doc is None:
                ref.delete()
            else:
                ref.set(doc)
        except Exception as exc:
            print(f"[AirBite] Firestore mirror warning ({collection}/{doc_id}): {exc}")

    def register_event_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    def subscribe(self) -> asyncio.Queue:
        q: asyncio.Queue = asyncio.Queue()
        self._subscribers.append(q)
        return q

    def unsubscribe(self, q: asyncio.Queue) -> None:
        if q in self._subscribers:
            self._subscribers.remove(q)

    def broadcast(self, event_type: str, payload: Dict[str, Any]) -> None:
        event = {"type": event_type, "payload": payload, "timestamp": utc_now()}
        for q in list(self._subscribers):
            if self._loop and self._loop.is_running():
                self._loop.call_soon_threadsafe(q.put_nowait, event)
            else:
                try:
                    q.put_nowait(event)
                except Exception:
                    pass

    def list(self, collection: str, predicate: Optional[Callable[[Dict[str, Any]], bool]] = None) -> List[Dict[str, Any]]:
        with self._lock:
            items = self.data.get(collection, [])
            if predicate:
                return [dict(x) for x in items if predicate(x)]
            return [dict(x) for x in items]

    def find_one(self, collection: str, predicate: Callable[[Dict[str, Any]], bool]) -> Optional[Dict[str, Any]]:
        with self._lock:
            for item in self.data.get(collection, []):
                if predicate(item):
                    return dict(item)
            return None

    def get_by_id(self, collection: str, item_id: str, id_field: str = "id") -> Optional[Dict[str, Any]]:
        return self.find_one(collection, lambda x: x.get(id_field) == item_id)

    def insert(self, collection: str, doc: Dict[str, Any], id_field: str = "id") -> Dict[str, Any]:
        with self._lock:
            self.data.setdefault(collection, []).append(doc)
            self._save()
            doc_id = str(doc.get(id_field, gen_id("doc")))
            self._mirror_to_firestore(collection, doc_id, doc)
            return dict(doc)

    def update(self, collection: str, item_id: str, patch: Dict[str, Any], id_field: str = "id") -> Optional[Dict[str, Any]]:
        with self._lock:
            items = self.data.get(collection, [])
            for idx, item in enumerate(items):
                if item.get(id_field) == item_id:
                    updated = {**item, **patch}
                    items[idx] = updated
                    self._save()
                    self._mirror_to_firestore(collection, item_id, updated)
                    return dict(updated)
            return None

    def delete(self, collection: str, item_id: str, id_field: str = "id") -> bool:
        with self._lock:
            items = self.data.get(collection, [])
            new_items = [x for x in items if x.get(id_field) != item_id]
            if len(new_items) == len(items):
                return False
            self.data[collection] = new_items
            self._save()
            self._mirror_to_firestore(collection, item_id, None)
            return True


store = AirBiteStore()
