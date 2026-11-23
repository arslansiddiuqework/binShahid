import { Schema, model } from "mongoose";
import { COUNTRIES } from "@binshahid/shared/enums";
import { applyJson } from "../../lib/serialize.ts";

/**
 * `chat-sessions` (AI-09): transcripts with tool calls and token use. Card-number-like strings
 * are removed before saving. `tokenHash` identifies the visitor's session without exposing the id.
 */
const messageSchema = new Schema(
  {
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true, maxlength: 4000 },
    toolCalls: [{ _id: false, name: String, input: Schema.Types.Mixed }],
    flagReasons: [String],
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const chatSessionSchema = new Schema(
  {
    tokenHash: { type: String, required: true, select: false },
    country: { type: String, enum: COUNTRIES },
    messages: [messageSchema],
    aiModel: String,
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    /** Cost in micro-USD (integers). */
    costMicros: { type: Number, default: 0 },
    flagged: { type: Boolean, default: false },
    handoff: { type: Boolean, default: false },
    lead: { type: Schema.Types.ObjectId, ref: "Lead" },
  },
  { collection: "chat-sessions", timestamps: true, strict: true },
);
chatSessionSchema.index({ tokenHash: 1 }, { unique: true });
chatSessionSchema.index({ createdAt: -1 });
chatSessionSchema.index({ flagged: 1, createdAt: -1 });
applyJson(chatSessionSchema);

export const ChatSessionModel = model("ChatSession", chatSessionSchema);
