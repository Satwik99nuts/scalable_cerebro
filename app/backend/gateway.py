"""
CereBro Enterprise LLM Gateway
Provides load-balancing, automatic fallbacks, and single integration point for LiteLLM.
"""

import asyncio
import os
from threading import Lock
os.environ.setdefault("LITELLM_LOCAL_MODEL_COST_MAP", "True")

from app.config import (
    GROQ_API_KEY, 
    GROQ_MODEL, 
    GEMINI_API_KEY, 
    OPENAI_API_KEY, 
    GATEWAY_ROUTING_STRATEGY
)
from app.logger import get_logger

log = get_logger("backend.gateway")

def initialize_router():
    """Builds and initializes the LiteLLM Router with fallback configurations."""
    
    model_list = []
    
    # Primary Model (Groq)
    if GROQ_API_KEY:
        model_name = GROQ_MODEL if GROQ_MODEL.startswith("groq/") else f"groq/{GROQ_MODEL}"
        model_list.append({
            "model_name": "primary-model",
            "litellm_params": {
                "model": model_name,
                "api_key": GROQ_API_KEY,
            }
        })
        log.info(f"Gateway: Added Primary Model node: {model_name}")

    # Fallback 1 (Gemini)
    if GEMINI_API_KEY:
        model_list.append({
            "model_name": "primary-model", # same group to enable internal load balancing/fallback
            "litellm_params": {
                "model": "gemini/gemini-3.8-flash",
                "api_key": GEMINI_API_KEY,
            }
        })
        log.info("Gateway: Added Fallback Model node: gemini/gemini-3.8-flash")

    # Fallback 2 (OpenAI)
    if OPENAI_API_KEY:
        model_list.append({
            "model_name": "primary-model",
            "litellm_params": {
                "model": "openai/gpt-4o-mini",
                "api_key": OPENAI_API_KEY,
            }
        })
        log.info("Gateway: Added Fallback Model node: openai/gpt-4o-mini")

    if not model_list:
        raise RuntimeError("No LLM provider configured")

    from litellm import Router
    router = Router(
        model_list=model_list,
        routing_strategy=GATEWAY_ROUTING_STRATEGY,
        num_retries=3,          # standard retry limits as requested
        timeout=30.0,           # fallback if groq hangs longer than 30s
        fallbacks=[{"primary-model": ["primary-model"]}] # Ensures it falls back through list
    )
    
    return router


# Global Router Instance
router = None
_router_lock = Lock()


def _get_router():
    # This may perform a heavyweight import and synchronous client setup.
    # The lock is acquired only on a background thread, never the event loop.
    global router
    with _router_lock:
        if router is None:
            router = initialize_router()
        return router


async def gateway_acompletion(*args, **kwargs):
    """
    Unified async completion wrapper through the Gateway.
    Defaults to targeting the 'primary-model' group if `model` is not explicitly overridden.
    """
    if "model" not in kwargs or kwargs["model"] == GROQ_MODEL or kwargs["model"].endswith(GROQ_MODEL):
        kwargs["model"] = "primary-model"
    
    try:
        active_router = router if router is not None else await asyncio.to_thread(_get_router)
        return await active_router.acompletion(*args, **kwargs)
    except Exception as e:
        log.error(f"Gateway Router failed all fallbacks: {e}")
        raise

