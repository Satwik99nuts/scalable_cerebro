import type { Message } from "@/components/ChatArea";

// Hard-coded synthetic conversation. No model, user input, network or database.
export const previewMessages: Message[] = [
  { id:"sample-user-1", role:"user", content:"Can you explain why plants need sunlight?" },
  { id:"sample-ai-1", role:"assistant",
    content:"## Photosynthesis, step by step\n\nPlants use sunlight as an energy source to make sugars. Chlorophyll absorbs light energy, and the plant uses water and carbon dioxide to produce glucose and oxygen.\n\n- **Light** supplies energy.\n- **Water** and carbon dioxide provide raw materials.\n- **Glucose** stores chemical energy.\n\nThe sample document describes this process on page 4.\n\n`Light + water + carbon dioxide → glucose + oxygen`",
    citations:[{source:"Sample biology notes.pdf",page:4}],
    ragDebug:{pre_rerank_count:2,pre_rerank_order:["Sample biology notes.pdf:p4","Sample biology notes.pdf:p2"],rerank_scores:[.94,.78],latency_ms:116,original_query:"Why do plants need sunlight?",search_query:"Photosynthesis light energy",intent:"example_rag"}
  },
  {id:"sample-user-2",role:"user",content:"Can you tell me a fact that's not in the sample notes?"},
  {id:"sample-ai-2",role:"assistant",content:"I don't have enough evidence in the sample source to support that claim. Please add a relevant source or ask a question about the material provided."},
  {id:"sample-ai-3",role:"assistant",content:"**Sample error state:** The AI service is temporarily unavailable. Please try again."}
];
