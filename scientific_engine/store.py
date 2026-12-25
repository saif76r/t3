"""Bounded in-memory + optional JSON file store for simulation results."""

from __future__ import annotations

import json
import os
import threading
from collections import OrderedDict
from pathlib import Path
from typing import Any, Dict, Optional

MAX_IN_MEMORY_RESULTS = 200
_lock = threading.Lock()
_memory_store: "OrderedDict[str, Dict[str, Any]]" = OrderedDict()

_persist_dir = os.getenv("SCIENCE_RESULTS_DIR", "").strip()
_persist_path = Path(_persist_dir) if _persist_dir else None


def save_result(result_id: str, payload: Dict[str, Any]) -> None:
    """Store a verified simulation or scenario result under its UUID."""
    with _lock:
        _memory_store[result_id] = payload
        _memory_store.move_to_end(result_id)
        while len(_memory_store) > MAX_IN_MEMORY_RESULTS:
            _memory_store.popitem(last=False)

    if _persist_path is not None:
        _persist_path.mkdir(parents=True, exist_ok=True)
        # Strict safe filename using only alphanumeric, hyphen, underscore
        safe_id = "".join(ch for ch in result_id if ch.isalnum() or ch in ("-", "_"))
        if safe_id:
            target = _persist_path / f"{safe_id}.json"
            target.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def get_result(result_id: str) -> Optional[Dict[str, Any]]:
    """Retrieve a previously stored result by ID, returning None if absent."""
    with _lock:
        item = _memory_store.get(result_id)
        if item is not None:
            _memory_store.move_to_end(result_id)
            return item

    if _persist_path is not None:
        safe_id = "".join(ch for ch in result_id if ch.isalnum() or ch in ("-", "_"))
        if safe_id:
            target = _persist_path / f"{safe_id}.json"
            if target.exists():
                data = json.loads(target.read_text(encoding="utf-8"))
                with _lock:
                    _memory_store[result_id] = data
                return data
    return None
