import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Builds an encouraging, momentum-first launch plan for an estate sale operator.
// It never reads or writes launch records itself — it returns a plan the page
// saves, so the operator owns the record and the roadmap stays theirs.

const ALLOWED_DAYS = [30, 45, 90];

const PLAN_SCHEMA = {
  type: 'object',
  properties: {
    headline: { type: 'string' },
    encouragement: { type: 'string' },
    stages: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          day_start: { type: 'integer' },
          day_end: { type: 'integer' },
          focus: { type: 'string' },
          tasks: { type: 'array', items: { type: 'string' } },
          win: { type: 'string' },
        },
        required: ['name', 'day_start', 'day_end', 'focus', 'tasks', 'win'],
      },
    },
  },
  required: ['headline', 'encouragement', 'stages'],
};

function stageCountFor(days) {
  if (days === 30) return 4;
  if (days === 45) return 5;
  return 6;
}

function cleanList(value, max) {
  if (!Array.isArray(value)) return [];
  return value.filter((v) => typeof v === 'string' && v.trim()).slice(0, max).map((v) => v.trim());
}

// The page must always have a stage for today, so the returned roadmap is
// normalized to cover day 1 through the last day with no gaps.
function normalizeStages(stages, planDays) {
  const rows = Array.isArray(stages) ? stages : [];
  const cleaned = rows
    .map((s) => ({
      name: String(s?.name || 'Next stage').slice(0, 60),
      day_start: Math.max(1, Math.round(Number(s?.day_start) || 1)),
      day_end: Math.max(1, Math.round(Number(s?.day_end) || 1)),
      focus: String(s?.focus || '').slice(0, 220),
      tasks: cleanList(s?.tasks, 5),
      win: String(s?.win || '').slice(0, 200),
    }))
    .filter((s) => s.day_end >= s.day_start)
    .sort((a, b) => a.day_start - b.day_start)
    .slice(0, 8);

  const out = [];
  let cursor = 1;
  for (const s of cleaned) {
    if (cursor > planDays) break;
    const start = Math.max(cursor, s.day_start);
    const end = Math.min(planDays, Math.max(start, s.day_end));
    out.push({ ...s, day_start: start, day_end: end });
    cursor = end + 1;
  }
  if (!out.length) {
    return [{
      name: 'First steps',
      day_start: 1,
      day_end: planDays,
      focus: 'Pick one thing that moves you toward a seller conversation today, then do it.',
      tasks: ['Define the service you want to sell', 'Write down who you can call this week', 'Capture one real opportunity in the pipeline'],
      win: 'One service you can describe out loud and a short list of people to talk to.',
    }];
  }
  if (cursor <= planDays) {
    out[out.length - 1].day_end = planDays;
  }
  return out;
}

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const planDays = ALLOWED_DAYS.includes(Number(body.plan_days)) ? Number(body.plan_days) : 90;
    const day = Math.min(planDays, Math.max(1, Math.round(Number(body.day) || 1)));
    const openSteps = cleanList(body.open_steps, 8);
    const services = cleanList(body.services, 6);
    const conversations = Math.max(0, Math.round(Number(body.conversations) || 0));
    const projects = Math.max(0, Math.round(Number(body.projects) || 0));

    const prompt = `You are a warm, experienced estate sale business coach. You are writing a launch plan for one estate sale company owner.

PLAN LENGTH: ${planDays} days.
TODAY IS DAY ${day} OF THE PLAN.

THEIR SITUATION
- Company: ${String(body.company_name || 'a new estate sale company').slice(0, 120)}
- Services they have set up: ${services.join(', ') || 'none described yet'}
- Seller conversations captured so far: ${conversations}
- Projects started so far: ${projects}
- Setup steps not done yet: ${openSteps.join('; ') || 'none outstanding'}

WRITE a ${stageCountFor(planDays)}-stage plan covering day 1 to day ${planDays}, in order, with no gaps and no overlaps between stages.

TONE RULES — these matter more than anything else:
- Warm, confident and practical. You believe this operator can do this.
- Never use the words blocked, failing, behind, overdue, must fix, warning, non-compliant, or "you should have".
- Unfinished setup is the next thing that makes selling easier, never an obstacle or a reason they cannot start.
- Never suggest they need to be finished or perfect before talking to a seller.

EACH STAGE NEEDS
- name: 2-3 words, active and hopeful (e.g. "First conversations", "Your first project").
- focus: one sentence, at most 20 words, about what this stage is really about.
- tasks: 3 practical actions they can take during that stage, each under 14 words and starting with a verb. Use the tools they already have (services, agreement documents, equipment list, professional network, sale pipeline, sale preparation, checkout, sale review).
- win: one short line describing what they will have by the end of the stage.

Also write:
- headline: a short, motivating title for the whole plan (max 10 words).
- encouragement: one sentence (max 25 words) that meets them exactly where they are on day ${day} and points forward.

Return only the structured plan.`;

    const result = await base44.integrations.Core.InvokeLLM({ prompt, response_json_schema: PLAN_SCHEMA });
    const parsed = typeof result === 'string' ? JSON.parse(result) : result;

    return Response.json({
      plan: {
        plan_days: planDays,
        headline: String(parsed?.headline || `Your ${planDays}-day launch path`).slice(0, 140),
        encouragement: String(parsed?.encouragement || 'One clear step at a time — you are closer than it feels.').slice(0, 260),
        stages: normalizeStages(parsed?.stages, planDays),
      },
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}