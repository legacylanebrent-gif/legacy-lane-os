// Canonical inbound lead translation: a Houszu lead -> an EstateSalen Lead.
//
// This module is the ONE place the inbound field names are defined. Houszu posts
// in its own vocabulary; every value is mapped here onto fields the Lead entity
// already uses, so nothing downstream (CRM, Lead Center, routing, scoring) needs
// to know that Houszu exists.
//
//   houszu_lead_id            -> external_lead_id   (idempotency key)
//   origin                    -> source + source_system + source_details
//   created_at                -> intake_received_at
//   contact.first_name/last_name -> contact_name_first / contact_name_last / contact_name
//   contact.email             -> contact_email
//   contact.phone             -> contact_phone
//   property.address          -> property_address
//   property.unit             -> property_unit
//   property.city/state/zip   -> property_city / property_state / property_zip
//   property.county           -> property_county
//   property.latitude/longitude -> property_latitude / property_longitude
//   need.intent               -> intent        (Lead intent enum)
//   need.situation            -> situation     (Lead situation enum)
//   need.timeline             -> timeline      (Lead timeline enum)
//   need.services             -> service_type  (Lead service_type enum)
//   need.estimated_value      -> estimated_value
//   need.notes                -> notes
//   agent.* / source.campaign -> source_details + notes (attribution)
//   source.page               -> website_page
//
// A value Houszu does not send is left off. Nothing is invented.

export const HOUSZU_LEAD_CONTRACT_VERSION = '1.0.0';

const INTENTS = ['sell_home', 'buy_home', 'estate_sale', 'find_items', 'invest', 'learn', 'hire_vendor'];
const SITUATIONS = ['probate', 'divorce', 'downsizing', 'relocation', 'foreclosure', 'investment', 'standard'];
const TIMELINES = ['immediate', '1_3_months', '3_6_months', '6_12_months', 'exploring'];

// Houszu service words -> the three service labels this app stores.
const SERVICE_MAP = {
  estate_sale: 'Sale Only',
  sale_only: 'Sale Only',
  full_service: 'Full Service',
  estate_and_real_estate: 'Estate + Real Estate Sale',
  estate_plus_real_estate: 'Estate + Real Estate Sale',
  real_estate_and_estate_sale: 'Estate + Real Estate Sale',
};

// Origins where an agent put the seller forward. Everything else is a form.
const AGENT_ORIGINS = ['agent_referral', 'partner_referral', 'agent_listing', 'agent'];

const clean = (value) => (typeof value === 'string' ? value.trim() : '');

const toNumber = (value) => {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : null;
};

const pickEnum = (value, allowed, fallback) => {
  const v = clean(value).toLowerCase();
  return allowed.includes(v) ? v : fallback;
};

/**
 * Translate one inbound Houszu lead.
 * Returns { ok: true, external_lead_id, lead, warnings } or { ok: false, reason }.
 */
export function translateHouszuLead(raw) {
  const payload = raw && typeof raw === 'object' ? raw : {};

  const externalLeadId = clean(payload.houszu_lead_id) || clean(payload.lead_id) || clean(payload.id);
  if (!externalLeadId) {
    return { ok: false, reason: 'houszu_lead_id is required' };
  }

  const contact = payload.contact && typeof payload.contact === 'object' ? payload.contact : {};
  const property = payload.property && typeof payload.property === 'object' ? payload.property : {};
  const need = payload.need && typeof payload.need === 'object' ? payload.need : {};
  const agent = payload.agent && typeof payload.agent === 'object' ? payload.agent : {};
  const source = payload.source && typeof payload.source === 'object' ? payload.source : {};

  const firstName = clean(contact.first_name);
  const lastName = clean(contact.last_name);
  const fullName = [firstName, lastName].filter(Boolean).join(' ');
  const email = clean(contact.email).toLowerCase();
  const phone = clean(contact.phone);

  if (!email && !phone) {
    return { ok: false, reason: 'contact.email or contact.phone is required' };
  }

  const origin = clean(payload.origin).toLowerCase();
  const isAgentLead = AGENT_ORIGINS.includes(origin);
  const agentName = clean(agent.name);
  const brokerage = clean(agent.brokerage);
  const agentEmail = clean(agent.email);
  const agentPhone = clean(agent.phone);
  const campaign = clean(source.campaign);

  const attribution = agentName
    ? `Referred by agent ${agentName}${brokerage ? ` (${brokerage})` : ''}${agentEmail ? ` · ${agentEmail}` : ''}${agentPhone ? ` · ${agentPhone}` : ''}`
    : '';

  const requestedServices = Array.isArray(need.services) ? need.services : [];
  const serviceType = [...new Set(requestedServices
    .map((s) => SERVICE_MAP[clean(s).toLowerCase()])
    .filter(Boolean))];
  const otherServices = requestedServices
    .filter((s) => !SERVICE_MAP[clean(s).toLowerCase()])
    .map((s) => clean(s))
    .filter(Boolean);

  const warnings = [];
  if (clean(need.intent) && !INTENTS.includes(clean(need.intent).toLowerCase())) {
    warnings.push(`intent "${clean(need.intent)}" is not a Lead intent; stored as estate_sale`);
  }
  if (clean(need.situation) && !SITUATIONS.includes(clean(need.situation).toLowerCase())) {
    warnings.push(`situation "${clean(need.situation)}" is not a Lead situation; stored as standard`);
  }
  if (clean(need.timeline) && !TIMELINES.includes(clean(need.timeline).toLowerCase())) {
    warnings.push(`timeline "${clean(need.timeline)}" is not a Lead timeline; stored as exploring`);
  }

  const notes = [
    attribution,
    clean(need.notes),
    otherServices.length > 0 ? `Also asked about: ${otherServices.join(', ')}` : '',
    campaign ? `Campaign: ${campaign}` : '',
  ].filter(Boolean).join('\n');

  const lead = {
    external_lead_id: externalLeadId,
    source_system: 'houszu',
    // Agent-referred sellers are referrals; anything Houszu captured on its own
    // side is not an EstateSalen website lead, so it is marked organic. The real
    // discriminator is source_system = 'houszu'.
    source: isAgentLead ? 'referral' : 'organic',
    source_details: [
      origin ? `Houszu ${origin}` : 'Houszu',
      agentName ? `agent ${agentName}` : '',
      campaign ? `campaign ${campaign}` : '',
      `lead ${externalLeadId}`,
    ].filter(Boolean).join(' · '),
    lead_status: 'submitted',
    intent: pickEnum(need.intent, INTENTS, 'estate_sale'),
    situation: pickEnum(need.situation, SITUATIONS, 'standard'),
    timeline: pickEnum(need.timeline, TIMELINES, 'exploring'),
    intake_received_at: clean(payload.created_at) || new Date().toISOString(),
  };

  if (fullName) lead.contact_name = fullName;
  if (firstName) lead.contact_name_first = firstName;
  if (lastName) lead.contact_name_last = lastName;
  if (email) lead.contact_email = email;
  if (phone) lead.contact_phone = phone;

  if (clean(property.address)) lead.property_address = clean(property.address);
  if (clean(property.unit)) lead.property_unit = clean(property.unit);
  if (clean(property.city)) lead.property_city = clean(property.city);
  if (clean(property.state)) lead.property_state = clean(property.state).toUpperCase();
  if (clean(property.zip)) lead.property_zip = clean(property.zip);
  if (clean(property.county)) lead.property_county = clean(property.county);

  const lat = toNumber(property.latitude);
  const lng = toNumber(property.longitude);
  if (lat !== null) lead.property_latitude = lat;
  if (lng !== null) lead.property_longitude = lng;

  if (serviceType.length > 0) lead.service_type = serviceType;

  const estimatedValue = toNumber(need.estimated_value);
  if (estimatedValue !== null) lead.estimated_value = estimatedValue;

  if (agentName) lead.referring_agent_name = agentName;
  if (agentEmail) lead.referring_agent_email = agentEmail.toLowerCase();

  if (clean(source.page)) lead.website_page = clean(source.page);
  if (notes) lead.notes = notes;

  return { ok: true, external_lead_id: externalLeadId, lead, warnings };
}