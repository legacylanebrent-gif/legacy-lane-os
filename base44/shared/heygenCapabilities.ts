// EstateSalen capability registry for the HeyGen integration.
// Each entry maps one EstateSalen capability to the provider tools that can back it.
// Support is decided from the tools the authorized account ACTUALLY exposes
// (discovered live via MCP tools/list), never from this list alone.

export const HEYGEN_CAPABILITY_REGISTRY = [
  { key: "account_information", label: "Account information", tools: ["get_current_user"] },
  { key: "credit_balance", label: "Credit balance", tools: ["get_current_user"] },
  {
    key: "bulk_asset_upload",
    label: "Bulk asset uploads",
    tools: ["create_asset_upload_batch", "complete_asset_batch", "get_asset_batch"],
  },
  {
    key: "single_asset_upload",
    label: "Individual asset uploads",
    tools: ["create_asset_upload", "complete_asset_upload"],
  },
  {
    key: "remote_image_import",
    label: "Remote image imports",
    tools: ["get_asset"],
    note: "Provider media inputs accept a public https URL or an uploaded asset id; there is no separate import tool.",
  },
  {
    key: "asset_processing_status",
    label: "Asset processing status",
    tools: ["bulk_asset_statuses", "get_asset_batch"],
  },
  { key: "voice_listing", label: "Voice listing", tools: ["list_voices", "get_voice"] },
  { key: "avatar_listing", label: "Avatar listing", tools: ["list_avatar_groups", "list_avatar_looks"] },
  { key: "brand_kit_listing", label: "Brand kit listing", tools: ["list_brand_kits", "get_brand_kit"] },
  {
    key: "narrated_image_sequences",
    label: "Narrated image sequences",
    tools: ["create_video_from_image", "create_video_from_studio"],
  },
  {
    key: "video_agent",
    label: "Video Agent generation",
    tools: ["create_video_agent", "get_video_agent_session"],
  },
  {
    key: "structured_composition",
    label: "Structured video composition",
    tools: ["create_video_from_studio", "get_video_scenes"],
  },
  {
    key: "template_generation",
    label: "Template-based generation",
    tools: ["list_templates", "generate_from_template"],
  },
  { key: "background_music", label: "Background music", tools: ["search_audio_sounds"] },
  {
    key: "captions",
    label: "Captions",
    tools: ["create_video_from_image"],
    note: "Burned-in captions and SRT output are exposed through the talking-photo tool.",
  },
  { key: "video_processing_status", label: "Video processing status", tools: ["get_video", "bulk_video_statuses"] },
  { key: "video_retrieval", label: "Video retrieval", tools: ["list_videos", "get_video"] },
  {
    key: "video_download",
    label: "Completed video download",
    tools: ["get_video"],
    note: "Download uses the video_url returned by get_video; the provider exposes no separate download tool.",
  },
];

// Tools that spend the company's own HeyGen credits or start a render.
// Phase 1 is discovery only, so these are refused unless the deployment explicitly
// opts in. No video generation is started on the operator's behalf.
export const HEYGEN_BILLABLE_TOOLS = [
  "create_video_agent",
  "create_video_from_avatar",
  "create_video_from_cinematic_avatar",
  "create_video_from_image",
  "create_video_from_studio",
  "create_video_batch",
  "generate_from_template",
  "create_speech",
  "create_video_translation",
  "create_video_translation_batch",
  "create_lipsync",
  "create_lipsync_batch",
  "create_avatar_consent",
  "create_digital_twin",
  "create_photo_avatar",
  "create_prompt_avatar",
  "create_professional_voice",
  "design_voice",
  "clone_voice",
  "create_ai_clipping",
  "convert_speech",
  "create_filler_word_removal",
];

// Read-only tools Phase 1 itself uses (account, inventory of assets, discovery).
export const HEYGEN_PHASE1_READ_TOOLS = [
  "get_current_user",
  "list_voices",
  "list_voice_languages",
  "list_avatar_groups",
  "list_avatar_looks",
  "list_brand_kits",
  "list_brand_glossaries",
  "list_templates",
  "list_videos",
  "get_video",
  "bulk_video_statuses",
  "bulk_asset_statuses",
  "get_asset",
  "get_asset_batch",
];

export function buildCapabilitySummary(toolNames) {
  const available = new Set(Array.isArray(toolNames) ? toolNames : []);
  return HEYGEN_CAPABILITY_REGISTRY.map((capability) => {
    const matched = capability.tools.filter((tool) => available.has(tool));
    return {
      key: capability.key,
      label: capability.label,
      supported: matched.length > 0,
      tools: matched,
      note: capability.note || "",
    };
  });
}

export function toolDiscovered(toolNames, tool) {
  return Array.isArray(toolNames) && toolNames.includes(tool);
}