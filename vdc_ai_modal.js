  document.getElementById("ai-x").onclick = () => { box.style.display = "none"; };
  document.getElementById("ai-trn").onclick = async () => {
    document.getElementById("ai-out").textContent = "Training on Sovereign VDC corpus...";
    const r = await post("/api/ai/train", { epochs: 6 });
    document.getElementById("ai-out").textContent = `Saved ${r.checkpoint} | Chunks: ${r.corpus_chunks} | Vocab: ${r.vocab_size} | Loss: ${r.final_loss}`;
  };
  document.getElementById("ai-ask").onclick = async () => {
    const q = document.getElementById("ai-q").value.trim() || "power and wallet status";
    const r = await post("/api/ai/generate", { prompt: q });
    document.getElementById("ai-out").textContent = r.response;
  };
  window.toggleAIModal = () => { const open = box.style.display === "none"; box.style.display = open ? "block" : "none"; if (open) document.getElementById("ai-ask").click(); };
})();
