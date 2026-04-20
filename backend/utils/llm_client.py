"""
LLM Client — supports Groq (free), OpenAI, HuggingFace, and local models.
Default: Groq with llama-3.3-70b-versatile (free, no credit card needed).

Get a free Groq API key at: https://console.groq.com
"""
import httpx
from config import settings

_local_pipeline = None


async def call_llm(prompt: str, system_prompt: str = "", max_tokens: int = 1024) -> str:
    """Unified LLM call — routes to the configured provider."""
    provider = settings.llm_provider
    if provider == "groq":
        return await _call_groq(prompt, system_prompt, max_tokens)
    elif provider == "openai":
        return await _call_openai(prompt, system_prompt, max_tokens)
    elif provider == "huggingface":
        return await _call_huggingface(prompt, system_prompt, max_tokens)
    elif provider == "local":
        return _call_local(prompt, system_prompt, max_tokens)
    else:
        raise ValueError(f"Unknown LLM provider: {provider}")


async def _call_groq(prompt: str, system_prompt: str, max_tokens: int) -> str:
    """
    Groq — free tier, ultra-fast inference on Llama 3.3 / Mixtral.
    Get key: https://console.groq.com  (no credit card required)
    """
    from groq import AsyncGroq
    client = AsyncGroq(api_key=settings.groq_api_key)
    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})

    response = await client.chat.completions.create(
        model=settings.groq_model,
        messages=messages,
        max_tokens=max_tokens,
        temperature=0.7,
    )
    return response.choices[0].message.content


async def _call_openai(prompt: str, system_prompt: str, max_tokens: int) -> str:
    from openai import AsyncOpenAI
    client = AsyncOpenAI(api_key=settings.openai_api_key)
    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": prompt})

    response = await client.chat.completions.create(
        model="gpt-4o-mini",
        messages=messages,
        max_tokens=max_tokens,
        temperature=0.7,
    )
    return response.choices[0].message.content


async def _call_huggingface(prompt: str, system_prompt: str, max_tokens: int) -> str:
    """HuggingFace Inference Providers (requires paid plan for most models)."""
    full_prompt = (
        f"<s>[INST] {system_prompt}\n\n{prompt} [/INST]"
        if system_prompt
        else f"<s>[INST] {prompt} [/INST]"
    )
    async with httpx.AsyncClient(timeout=60) as client:
        response = await client.post(
            f"https://router.huggingface.co/hf-inference/models/{settings.hf_model_id}/v1/chat/completions",
            headers={"Authorization": f"Bearer {settings.huggingface_api_key}"},
            json={
                "model": settings.hf_model_id,
                "messages": [{"role": "user", "content": full_prompt}],
                "max_tokens": max_tokens,
            },
        )
        response.raise_for_status()
        return response.json()["choices"][0]["message"]["content"]


def _call_local(prompt: str, system_prompt: str, max_tokens: int) -> str:
    """Runs a locally loaded model (requires GPU / enough RAM)."""
    global _local_pipeline
    if _local_pipeline is None:
        from transformers import pipeline
        import torch
        model_dir = settings.fine_tuned_model_dir or settings.hf_model_id
        _local_pipeline = pipeline(
            "text-generation",
            model=model_dir,
            torch_dtype=torch.float16,
            device_map="auto",
        )
    full_prompt = (
        f"[INST] {system_prompt}\n\n{prompt} [/INST]"
        if system_prompt
        else f"[INST] {prompt} [/INST]"
    )
    result = _local_pipeline(full_prompt, max_new_tokens=max_tokens, do_sample=True, temperature=0.7)
    return result[0]["generated_text"].split("[/INST]")[-1].strip()
