"""CereBRO's ordered, provider-specific LiteLLM gateway."""
import asyncio
import os
from threading import Lock

os.environ.setdefault("LITELLM_LOCAL_MODEL_COST_MAP", "True")

from app.config import (
    GROQ_API_KEY, GROQ_MODEL, GEMINI_API_KEY, GEMINI_MODEL,
    OPENAI_API_KEY, GATEWAY_ROUTING_STRATEGY,
)
from app.logger import get_logger

log = get_logger("backend.gateway")


class GatewayUnavailable(RuntimeError):
    """Safe user-facing failure, without raw provider responses or credentials."""

    def __init__(self):
        super().__init__("AI service is temporarily unavailable. Please try again.")


def _model_name(provider, name):
    return name if name.startswith(provider + "/") else f"{provider}/{name}"


def _configured_models():
    # Provider order is intentional: don't load-balance Groq and Gemini in one
    # group or point a fallback back into the failing group.
    return [
        (group, model, key)
        for group, model, key in [
            ("groq-primary", _model_name("groq", GROQ_MODEL), GROQ_API_KEY),
            ("gemini-fallback", _model_name("gemini", GEMINI_MODEL), GEMINI_API_KEY),
            ("openai-fallback", "openai/gpt-4o-mini", OPENAI_API_KEY),
        ]
        if key
    ]


def initialize_router():
    configured = _configured_models()
    if not configured:
        raise GatewayUnavailable()
    from litellm import Router

    model_list = [
        {"model_name": group, "litellm_params": {"model": model, "api_key": key}}
        for group, model, key in configured
    ]
    for group, _, _ in configured:
        log.info("Gateway: configured provider group %s", group)
    # The gateway below performs one ordered attempt per configured provider
    # so that each hop can receive its own supported optional parameters.
    return Router(
        model_list=model_list,
        routing_strategy=GATEWAY_ROUTING_STRATEGY,
        num_retries=0,
        timeout=30.0,
        fallbacks=[],
    )


router = None
_router_lock = Lock()


def _get_router():
    # The lock and heavyweight construction run only on a worker thread.
    global router
    with _router_lock:
        if router is None:
            router = initialize_router()
        return router


def _provider_kwargs(group, kwargs):
    request = dict(kwargs)
    request["model"] = group
    # Gemini 3.8 Flash rejects optional temperature through LiteLLM.
    # Never globally drop parameters (e.g. JSON response format or tools).
    if group == "gemini-fallback":
        request.pop("temperature", None)
    return request


def _record_failure(group, exc):
    # Don't log provider messages, request/response bodies, URLs or API keys.
    log.warning("Gateway provider %s failed (%s)", group, type(exc).__name__)


def _is_safety_rejection(exc):
    return type(exc).__name__ in {
        "ContentPolicyViolationError", "SafetyError", "SafetyViolationError",
    }


async def _stream_attempts(active_router, routes, args, kwargs):
    for group in routes:
        emitted = False
        try:
            stream = await active_router.acompletion(*args, **_provider_kwargs(group, kwargs))
            async for chunk in stream:
                emitted = True
                yield chunk
            return
        except Exception as exc:
            _record_failure(group, exc)
            # After emitting any stream chunk, never mix a fallback response
            # with the partial original response or retry a safety rejection.
            if emitted or _is_safety_rejection(exc):
                raise GatewayUnavailable() from None
    raise GatewayUnavailable() from None


async def gateway_acompletion(*args, **kwargs):
    """Order Groq -> configured Gemini -> existing configured OpenAI fallback."""
    routes = [group for group, _, _ in _configured_models()]
    if not routes:
        raise GatewayUnavailable()
    # Existing learners pass GROQ_MODEL (or its prefixed equivalent). Use the
    # configured route, not an arbitrary provider name from the caller.
    requested = kwargs.pop("model", None)
    allowed = {None, GROQ_MODEL, _model_name("groq", GROQ_MODEL), "primary-model"}
    if requested not in allowed:
        raise GatewayUnavailable()
    try:
        active_router = router if router is not None else await asyncio.to_thread(_get_router)
    except Exception as exc:
        _record_failure("initialization", exc)
        raise GatewayUnavailable() from None

    if kwargs.get("stream"):
        return _stream_attempts(active_router, routes, args, kwargs)
    for group in routes:
        try:
            return await active_router.acompletion(*args, **_provider_kwargs(group, kwargs))
        except Exception as exc:
            _record_failure(group, exc)
            if _is_safety_rejection(exc):
                raise GatewayUnavailable() from None
    raise GatewayUnavailable() from None
