"""
Fine-tuning script using LoRA/PEFT on educational Q&A data.
Run: python models/fine_tune.py

Requirements: GPU with 8GB+ VRAM recommended (or use Google Colab).
"""
import json
import os
from datasets import Dataset
from transformers import (
    AutoTokenizer,
    AutoModelForCausalLM,
    TrainingArguments,
    Trainer,
    DataCollatorForLanguageModeling,
)
from peft import LoraConfig, get_peft_model, TaskType, prepare_model_for_kbit_training
import torch

# ── Config ────────────────────────────────────────────────────────────────────
BASE_MODEL = "mistralai/Mistral-7B-Instruct-v0.2"  # or "meta-llama/Llama-2-7b-chat-hf"
OUTPUT_DIR = "./models/fine_tuned"
DATA_FILE = "./models/training_data.jsonl"

LORA_CONFIG = LoraConfig(
    task_type=TaskType.CAUSAL_LM,
    r=16,               # LoRA rank — higher = more params, better quality
    lora_alpha=32,
    target_modules=["q_proj", "v_proj", "k_proj", "o_proj"],
    lora_dropout=0.05,
    bias="none",
)

TRAINING_ARGS = TrainingArguments(
    output_dir=OUTPUT_DIR,
    num_train_epochs=3,
    per_device_train_batch_size=2,
    gradient_accumulation_steps=4,
    learning_rate=2e-4,
    fp16=True,
    logging_steps=10,
    save_steps=100,
    save_total_limit=2,
    warmup_ratio=0.03,
    lr_scheduler_type="cosine",
    report_to="none",
)


def load_training_data(path: str) -> Dataset:
    """Load JSONL file with {"instruction": ..., "response": ...} format."""
    records = []
    with open(path) as f:
        for line in f:
            line = line.strip()
            if line:
                records.append(json.loads(line))
    return Dataset.from_list(records)


def format_prompt(example: dict) -> dict:
    """Format into Mistral instruction format."""
    text = f"<s>[INST] {example['instruction']} [/INST] {example['response']} </s>"
    return {"text": text}


def fine_tune():
    print(f"Loading base model: {BASE_MODEL}")
    tokenizer = AutoTokenizer.from_pretrained(BASE_MODEL, trust_remote_code=True)
    tokenizer.pad_token = tokenizer.eos_token

    model = AutoModelForCausalLM.from_pretrained(
        BASE_MODEL,
        load_in_4bit=True,          # 4-bit quantization via bitsandbytes
        torch_dtype=torch.float16,
        device_map="auto",
        trust_remote_code=True,
    )
    model = prepare_model_for_kbit_training(model)
    model = get_peft_model(model, LORA_CONFIG)
    model.print_trainable_parameters()

    # Load and tokenize data
    dataset = load_training_data(DATA_FILE)
    dataset = dataset.map(format_prompt)

    def tokenize(example):
        return tokenizer(example["text"], truncation=True, max_length=512, padding="max_length")

    tokenized = dataset.map(tokenize, batched=True, remove_columns=dataset.column_names)

    trainer = Trainer(
        model=model,
        args=TRAINING_ARGS,
        train_dataset=tokenized,
        data_collator=DataCollatorForLanguageModeling(tokenizer, mlm=False),
    )

    print("Starting fine-tuning...")
    trainer.train()

    # Save LoRA adapter
    model.save_pretrained(OUTPUT_DIR)
    tokenizer.save_pretrained(OUTPUT_DIR)
    print(f"✅ Fine-tuned model saved to {OUTPUT_DIR}")


if __name__ == "__main__":
    fine_tune()
