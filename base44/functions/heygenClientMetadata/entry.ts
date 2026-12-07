import {
  HEYGEN_CLIENT_ID,
  HEYGEN_CLIENT_URI,
  HEYGEN_ENDPOINTS,
  heygenConfig,
} from "../../shared/heygenService.ts";

// Public OAuth client-metadata document for HeyGen.
//
// HeyGen's authorization server supports client_id_metadata_document, which means the
// OAuth client_id IS the URL of this document. HeyGen fetches it to learn which callback
// it may return to, so EstateSalen is a real client with its own registered callback
// instead of the shared "HeyGen MCP Default" client that refuses our redirect URI.
//
// A client id is public by design: this document holds no secret and no token.
export default async function (req) {
  if (req.method !== "GET") {
    return Response.json({ error: "method_not_allowed" }, { status: 405 });
  }

  const document = {
    client_id: HEYGEN_CLIENT_ID,
    client_name: "EstateSalen",
    client_uri: HEYGEN_CLIENT_URI,
    redirect_uris: [heygenConfig().redirectUri],
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: "none",
    scope: HEYGEN_ENDPOINTS.scope,
  };

  return Response.json(document, {
    headers: {
      "Cache-Control": "public, max-age=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}